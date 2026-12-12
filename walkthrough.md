# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Temp File Extension Validation | `server.ts` / `src/server/keylessVoiceClone.ts` | 4607 / 58 | Unsanitized `ext` query and JSON body values were joined directly into temporary filenames before media conversion. | High | Fixed | Added `sanitizeAudioExtHint` with `path.basename`, null-byte stripping, and an explicit media extension allowlist enforced across all conversion and cloning routes. |
| Download & Stream URL Bypass | `src/server/socialDownloader/downloader.ts` | 4488 / 4676 | `/api/download` and `/api/stream` checked YouTube membership via substring match on `url` or `sourceUrl` and only validated non-MP4/non-JPG branches, allowing internal URL fetches if `sourceUrl` looked like YouTube. | High | Fixed | Replaced substring checks with `isTrustedYouTubeUrl` and `unwrapProxyMediaUrl`, enforced `assertSafeExternalUrl` unconditionally for all external URLs, and returned errors directly without falling back to unvalidated fetches. |
| Outbound Redirect & Protocol Controls | `src/server/socialDownloader/downloader.ts` | 139 / 1194 | `curl` helpers could follow redirects to non-HTTP schemes or unverified internal hosts during short-link resolution and creator scans. | High | Fixed | Enforced `--proto '=http,https'`, `--proto-redir '=http,https'`, and `--max-redirs 5` in `execCurl`, plus `hasTrustedHostnameSuffix` + `assertSafeExternalUrl` before every short-link or resolver request. |
| Shared Temp Cookie File | `src/server/socialDownloader/downloader.ts` | 357 | A static world-writable path in `/tmp` was shared across requests for TikTok scraping cookies. | Medium | Fixed | Switched to a private per-process temporary directory (`0o700`) via `getPrivateSsstikCookiePath()`. |
| Creator Identifier Validation | `src/server/socialDownloader/downloader.ts` | 3041 | Douyin creator IDs were interpolated directly into upstream URLs without strict format filtering. | Medium | Fixed | Validated `secUid` against `/^[A-Za-z0-9_-]{4,120}$/` and applied `encodeURIComponent`. |
| Security Headers | `server.ts` | 2307 | Express advertised its framework signature and lacked `nosniff` response headers. | Low | Fixed | Disabled `x-powered-by` and added `X-Content-Type-Options: nosniff` across responses. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts` | Third-party and Gemini API keys are read strictly from server environment variables (`process.env`) and never embedded in client bundles. |
| SSRF & IP Filtering | `src/server/socialDownloader/urlSecurity.ts` | Blocks loopback, RFC 1918 private subnets, link-local metadata endpoints, IPv6-mapped addresses, and DNS rebinding before outbound requests. |
| Custom Voice Asset Routing | `src/server/keylessVoiceClone.ts` | Validates custom voice filenames against a strict alphanumeric regex and confines file reads inside `public/assets/custom-voices`. |
| Byte-Range & Media Parameters | `src/server/socialDownloader/urlSecurity.ts` | Clamps HTTP byte ranges, restricts bitrates/formats/qualities to allowlists, and strips path/header-breaking characters from download filenames. |
| Client Resource & Storage Hygiene | `src/App.tsx`, `src/services/khmerSpeech.ts`, `src/components/VoiceCloningDashboard.tsx` | Releases audio streams, microphone tracks, WebSockets, and abort controllers on unmount; bounds cloned clip audio persisted in browser `localStorage`; uses iframe-safe links instead of popup windows. |

---

## PoC Verification

### 1. Extension Hint Path Traversal on Media Endpoints

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Path Construction from Query/Body Extension Hint |
| Impact | High |
| Affected File | `server.ts:4607`, `src/server/keylessVoiceClone.ts:58` |
| Test Scenario | `POST /api/audio/remove-vocals?ext=/../../etc/passwd` or `POST /api/voice-clone/analyze-sample?ext=../evil.sh` |

#### How It Was Fixed
Added `sanitizeAudioExtHint`, which strips null bytes, isolates `path.basename`, normalizes casing, and checks against a strict 11-item media extension allowlist (falling back to `.wav` or `.mp4` on any non-matching input).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `ext=/../../etc/passwd` enters `server.ts:4607` or `server.ts:5122`. | Query parameter enters handler |
| 2 | Handler calls `sanitizeAudioExtHint(req.query.ext, ".wav")` in `src/server/keylessVoiceClone.ts:58-67`. | Path traversal segments stripped; `"passwd"` fails allowlist check |
| 3 | Helper returns safe default `".wav"` before `path.join(tmpDir, ...)`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Untrusted extension parameters can no longer escape the temporary working directory or introduce invalid suffixes.

---

### 2. YouTube Parameter Bypass & Proxy Unwrapping in `/api/download` and `/api/stream`

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Outbound Request via Parameter Spoofing |
| Impact | High |
| Affected File | `src/server/socialDownloader/downloader.ts:4488,4653-4686` |
| Test Scenario | `GET /api/download?url=http://127.0.0.1:3000/secret&sourceUrl=https://www.youtube.com/shorts/bZlG2jzSxAw&format=jpg` and `GET /api/stream?url=%2Fapi%2Fproxy-media%3Furl%3Dhttp%253A%252F%252F127.0.0.1%253A3000%252Fsecret` |

#### How It Was Fixed
Replaced substring checks on `url` and `sourceUrl` with `unwrapProxyMediaUrl` and strict hostname validation (`isTrustedYouTubeUrl`), restricted local YouTube media synthesis to `mp4`/`mp3` on verified YouTube domains, and ran `assertSafeExternalUrl` unconditionally for every external target.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Crafted request hits `/api/download` (`downloader.ts:4653`) or `/api/stream` (`downloader.ts:4488`). | `unwrapProxyMediaUrl` extracts `http://127.0.0.1:3000/secret` |
| 2 | `isTrustedYouTubeUrl(rawVideoUrl)` checks only the actual target hostname (`127.0.0.1`), ignoring spoofed `sourceUrl`. | Returns `false` (`isYouTubeMedia = false`) |
| 3 | `assertSafeExternalUrl(rawVideoUrl)` checks IP classification in `urlSecurity.ts`. | Throws `SecurityValidationError` (HTTP `403`) — **Handled Safely** |

#### Conclusion
**Fix Verified** - Spoofed `sourceUrl` parameters, lookalike domains, and nested `/api/proxy-media` wrappers cannot bypass internal IP blocking.

---

### 3. Outbound Short-Link Redirect & Curl Protocol Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unrestricted Outbound Fetch & Redirect Handling |
| Impact | High |
| Affected File | `src/server/socialDownloader/downloader.ts:139,1194,2467,2538,3041` |
| Test Scenario | Submitting a URL such as `https://evil-tiktok.com/@creator` or an external short link redirecting to `file:///etc/passwd` or `http://169.254.169.254/latest/meta-data/` |

#### How It Was Fixed
Injected `--proto '=http,https'`, `--proto-redir '=http,https'`, and `--max-redirs 5` into every `execCurl` invocation, and verified both hostname suffixes (`hasTrustedHostnameSuffix`) and DNS-resolved IP safety (`assertSafeExternalUrl`) prior to calling external endpoints.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with untrusted host or internal redirect arrives at resolver/scanner entry point. | Host check runs via `hasTrustedHostnameSuffix` |
| 2 | URL passes syntax check only if hostname is an allowed platform domain and DNS resolves solely to public IPs via `assertSafeExternalUrl`. | Untrusted/internal hosts rejected before curl runs |
| 3 | For valid hosts, `execCurl` enforces `CURL_SAFE_PROTO_FLAGS` so non-HTTP redirects are dropped at the transport layer. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither lookalike domains nor downstream HTTP redirects can reach local services or non-HTTP protocols.
