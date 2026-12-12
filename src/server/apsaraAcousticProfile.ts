import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type Band7Array = [
  number,
  number,
  number,
  number,
  number,
  number,
  number
];

export interface VoiceAcousticProfile {
  name: string;
  gender: "female" | "male";
  f0Hz: number;
  centroidHz: number;
  sylRate: number;
  /** Relative spectral energy (dB) across 7 bands: [90-180, 180-360, 360-720, 720-1500, 1500-3000, 3000-5000, 5000-7500 Hz] */
  relDb: Band7Array;
}

export const ACOUSTIC_BAND_RANGES: ReadonlyArray<readonly [number, number]> = [
  [90, 180],
  [180, 360],
  [360, 720],
  [720, 1500],
  [1500, 3000],
  [3000, 5000],
  [5000, 7500],
];

export const ACOUSTIC_BAND_CENTERS = [130, 260, 520, 1050, 2100, 3900, 6200] as const;

/**
 * Empirically measured acoustic profiles of all 23 ApsaraVox reference voice samples
 * (fundamental pitch F0, spectral centroid, syllable cadence, and 7-band vocal timbre).
 */
export const APSARA_23_ACOUSTIC_PROFILES: Record<string, VoiceAcousticProfile> = {
  Maly: {
    name: "Maly",
    gender: "female",
    f0Hz: 186,
    centroidHz: 401,
    sylRate: 8.64,
    relDb: [9.4, 12.3, 8.8, 3.8, -1.7, -13.5, -19.2],
  },
  Arun: {
    name: "Arun",
    gender: "male",
    f0Hz: 118,
    centroidHz: 382,
    sylRate: 7.94,
    relDb: [9.2, 11.5, 9.7, 0.6, -1.2, -14.3, -15.5],
  },
  Bora: {
    name: "Bora",
    gender: "male",
    f0Hz: 108,
    centroidHz: 298,
    sylRate: 7.92,
    relDb: [12.6, 10.7, 6.3, 2.2, -1.5, -14.4, -15.9],
  },
  Borey: {
    name: "Borey",
    gender: "male",
    f0Hz: 128,
    centroidHz: 328,
    sylRate: 7.61,
    relDb: [10.1, 12.3, 9.3, 0.7, -3.9, -13.0, -15.5],
  },
  Bosba: {
    name: "Bosba",
    gender: "female",
    f0Hz: 188,
    centroidHz: 390,
    sylRate: 8.32,
    relDb: [6.3, 13.8, 9.1, 2.3, -1.4, -11.0, -19.0],
  },
  Chanda: {
    name: "Chanda",
    gender: "male",
    f0Hz: 136,
    centroidHz: 464,
    sylRate: 8.4,
    relDb: [8.7, 10.2, 9.5, 3.8, 0.4, -10.9, -21.8],
  },
  Dara: {
    name: "Dara",
    gender: "male",
    f0Hz: 151,
    centroidHz: 558,
    sylRate: 8.2,
    relDb: [6.3, 10.6, 9.5, 3.7, 1.2, -3.8, -27.4],
  },
  Emma: {
    name: "Emma",
    gender: "female",
    f0Hz: 168,
    centroidHz: 371,
    sylRate: 7.5,
    relDb: [10.1, 12.0, 7.3, 3.0, -2.9, -14.5, -15.0],
  },
  Ethan: {
    name: "Ethan",
    gender: "male",
    f0Hz: 108,
    centroidHz: 444,
    sylRate: 6.63,
    relDb: [7.6, 10.3, 9.9, 4.3, -1.5, -14.0, -16.4],
  },
  James: {
    name: "James",
    gender: "male",
    f0Hz: 91,
    centroidHz: 308,
    sylRate: 7.8,
    relDb: [11.9, 9.1, 5.1, -0.7, -2.3, -12.3, -10.8],
  },
  Mey: {
    name: "Mey",
    gender: "female",
    f0Hz: 229,
    centroidHz: 753,
    sylRate: 8.45,
    relDb: [-7.8, 8.3, 9.8, 7.1, 1.6, -3.6, -15.4],
  },
  Neary: {
    name: "Neary",
    gender: "female",
    f0Hz: 182,
    centroidHz: 459,
    sylRate: 8.54,
    relDb: [6.3, 10.8, 9.3, 6.5, -5.2, -11.2, -16.4],
  },
  Nita: {
    name: "Nita",
    gender: "female",
    f0Hz: 232,
    centroidHz: 468,
    sylRate: 8.05,
    relDb: [1.1, 12.2, 11.3, 5.8, -2.8, -7.6, -20.0],
  },
  Olivia: {
    name: "Olivia",
    gender: "female",
    f0Hz: 229,
    centroidHz: 581,
    sylRate: 7.35,
    relDb: [2.7, 10.3, 8.6, 6.9, -1.0, -8.3, -19.2],
  },
  Oudom: {
    name: "Oudom",
    gender: "male",
    f0Hz: 133,
    centroidHz: 299,
    sylRate: 7.33,
    relDb: [13.6, 13.4, 9.8, 1.8, -1.9, -18.9, -17.8],
  },
  Phanin: {
    name: "Phanin",
    gender: "female",
    f0Hz: 200,
    centroidHz: 443,
    sylRate: 8.13,
    relDb: [6.8, 11.4, 6.5, 2.9, -1.0, -10.1, -16.6],
  },
  Rithy: {
    name: "Rithy",
    gender: "male",
    f0Hz: 114,
    centroidHz: 597,
    sylRate: 7.95,
    relDb: [5.3, 8.2, 6.9, -2.2, 0.9, -4.3, -14.8],
  },
  Seth: {
    name: "Seth",
    gender: "male",
    f0Hz: 132,
    centroidHz: 533,
    sylRate: 8.11,
    relDb: [3.8, 10.9, 10.9, 3.6, 1.4, -5.8, -24.8],
  },
  Setha: {
    name: "Setha",
    gender: "male",
    f0Hz: 122,
    centroidHz: 471,
    sylRate: 7.75,
    relDb: [8.6, 10.8, 10.2, 3.3, 2.1, -14.3, -20.8],
  },
  Soklin: {
    name: "Soklin",
    gender: "female",
    f0Hz: 186,
    centroidHz: 301,
    sylRate: 7.51,
    relDb: [12.5, 15.3, 12.1, -3.6, -7.3, -11.3, -17.7],
  },
  Sophon: {
    name: "Sophon",
    gender: "male",
    f0Hz: 127,
    centroidHz: 573,
    sylRate: 7.58,
    relDb: [4.4, 10.0, 7.9, 3.2, 0.7, -4.6, -21.6],
  },
  Sota: {
    name: "Sota",
    gender: "female",
    f0Hz: 188,
    centroidHz: 291,
    sylRate: 8.52,
    relDb: [12.0, 16.0, 7.3, 2.5, -4.2, -14.2, -19.4],
  },
  Theary: {
    name: "Theary",
    gender: "female",
    f0Hz: 180,
    centroidHz: 339,
    sylRate: 9.22,
    relDb: [9.8, 14.0, 6.6, 5.0, -7.6, -14.8, -13.0],
  },
};

export const DEFAULT_GTTS_FEMALE_BASELINE: VoiceAcousticProfile = {
  name: "GoogleTranslateKM",
  gender: "female",
  f0Hz: 230,
  centroidHz: 525,
  sylRate: 6.65,
  relDb: [0.2, 11.6, 12.5, 6.9, 0.5, -7.2, -24.2],
};

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function fftMagnitude512(frame: Float32Array): Float64Array {
  const N = 512;
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
    re[i] = (frame[i] || 0) * w;
  }
  let j = 0;
  for (let i = 0; i < N; i++) {
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
    let m = N >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }
  for (let s = 1; s < N; s <<= 1) {
    const step = -Math.PI / s;
    for (let k = 0; k < s; k++) {
      const wr = Math.cos(k * step);
      const wi = Math.sin(k * step);
      for (let i = k; i < N; i += s << 1) {
        const i2 = i + s;
        const tr = wr * re[i2] - wi * im[i2];
        const ti = wr * im[i2] + wi * re[i2];
        re[i2] = re[i] - tr;
        im[i2] = im[i] - ti;
        re[i] += tr;
        im[i] += ti;
      }
    }
  }
  const mag = new Float64Array(N >> 1);
  for (let i = 0; i < N >> 1; i++) {
    mag[i] = Math.hypot(re[i], im[i]);
  }
  return mag;
}

export interface PcmAcousticStats extends VoiceAcousticProfile {
  voicedFrames: number;
}

/**
 * Measures median fundamental frequency (F0 Hz), spectral centroid, syllable rate,
 * and 7-band relative spectral energy from 16kHz mono float PCM in ~2-4ms.
 */
export function analyzePcm16kAcoustics(
  samples: Float32Array,
  genderHint: "female" | "male" | "auto" = "auto",
  label = "Voice"
): PcmAcousticStats {
  const sr = 16000;
  const frameLen = 512;
  const hop = 256;
  const f0s: number[] = [];
  const bands = [0, 0, 0, 0, 0, 0, 0];
  let totalSpecPower = 0;
  let centroidSum = 0;
  let voicedFrames = 0;
  const frameRms: number[] = [];

  const minLag = Math.floor(
    sr / (genderHint === "male" ? 245 : genderHint === "female" ? 350 : 350)
  );
  const maxLag = Math.floor(
    sr / (genderHint === "male" ? 70 : genderHint === "female" ? 120 : 72)
  );

  for (let start = 0; start + frameLen <= samples.length; start += hop) {
    let sumSq = 0;
    for (let i = 0; i < frameLen; i++) {
      const s = samples[start + i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / frameLen);
    frameRms.push(rms);
    if (rms < 0.024) continue;

    let bestLag = 0;
    let bestR = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let num = 0;
      let d1 = 0;
      let d2 = 0;
      for (let i = 0; i < frameLen - lag; i++) {
        const a = samples[start + i];
        const b = samples[start + i + lag];
        num += a * b;
        d1 += a * a;
        d2 += b * b;
      }
      const r = num / (Math.sqrt(d1 * d2) + 1e-12);
      if (r > bestR) {
        bestR = r;
        bestLag = lag;
      }
    }

    if (bestR > 0.52 && bestLag > 0) {
      f0s.push(sr / bestLag);
      voicedFrames++;

      const mag = fftMagnitude512(samples.subarray(start, start + frameLen));
      const binHz = sr / frameLen;
      for (let b = 0; b < ACOUSTIC_BAND_RANGES.length; b++) {
        const [lo, hi] = ACOUSTIC_BAND_RANGES[b];
        let p = 0;
        const kStart = Math.max(1, Math.floor(lo / binHz));
        const kEnd = Math.min(mag.length - 1, Math.ceil(hi / binHz));
        for (let k = kStart; k <= kEnd; k++) {
          p += mag[k] * mag[k];
        }
        bands[b] += p;
      }
      for (let k = 3; k < mag.length; k++) {
        const p = mag[k] * mag[k];
        totalSpecPower += p;
        centroidSum += k * binHz * p;
      }
    }
  }

  f0s.sort((a, b) => a - b);
  const medianF0 =
    f0s.length > 0 ? f0s[Math.floor(f0s.length * 0.5)] : genderHint === "male" ? 124 : 210;

  const bandDbRaw = bands.map(
    (v) => 10 * Math.log10(v / Math.max(1, voicedFrames) + 1e-12)
  );
  const meanBandDb = bandDbRaw.reduce((a, b) => a + b, 0) / bandDbRaw.length;
  const relDb = bandDbRaw.map((v) =>
    Number((v - meanBandDb).toFixed(1))
  ) as Band7Array;

  const centroid =
    totalSpecPower > 0 ? Math.round(centroidSum / totalSpecPower) : 420;

  let peaks = 0;
  for (let i = 2; i < frameRms.length - 2; i++) {
    if (
      frameRms[i] > 0.04 &&
      frameRms[i] > frameRms[i - 1] &&
      frameRms[i] > frameRms[i + 1] &&
      frameRms[i] > frameRms[i - 2] &&
      frameRms[i] > frameRms[i + 2]
    ) {
      peaks++;
      i += 3;
    }
  }
  const activeSec = Math.max(
    0.45,
    (frameRms.filter((r) => r > 0.024).length * hop) / sr
  );
  const sylRate = clamp(Number((peaks / activeSec).toFixed(2)), 5.0, 11.5);
  const detectedGender: "female" | "male" =
    genderHint === "male" || genderHint === "female"
      ? genderHint
      : medianF0 >= 162
      ? "female"
      : "male";

  return {
    name: label,
    gender: detectedGender,
    f0Hz: Math.round(medianF0),
    centroidHz: centroid,
    sylRate,
    relDb,
    voicedFrames,
  };
}

export async function analyzeMediaFileAcoustics(
  absPath: string,
  genderHint: "female" | "male" | "auto" = "auto",
  label?: string
): Promise<PcmAcousticStats> {
  const { stdout } = await execFileAsync(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-nostdin",
      "-i",
      absPath,
      "-t",
      "20",
      "-ar",
      "16000",
      "-ac",
      "1",
      "-f",
      "s16le",
      "pipe:1",
    ],
    { encoding: "buffer", maxBuffer: 16 * 1024 * 1024, timeout: 12000 }
  );
  const sampleCount = Math.floor(stdout.length / 2);
  const pcm = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    pcm[i] = stdout.readInt16LE(i * 2) / 32768;
  }
  return analyzePcm16kAcoustics(pcm, genderHint, label || path.basename(absPath));
}

const referenceProfileCache = new Map<
  string,
  { sig: string; profile: VoiceAcousticProfile }
>();

export function lookupBuiltinApsara23Profile(
  voiceName?: string
): VoiceAcousticProfile | null {
  const key = String(voiceName || "").trim();
  if (!key) return null;
  if (APSARA_23_ACOUSTIC_PROFILES[key]) {
    return APSARA_23_ACOUSTIC_PROFILES[key];
  }
  const lower = key.toLowerCase();
  for (const [name, profile] of Object.entries(APSARA_23_ACOUSTIC_PROFILES)) {
    if (name.toLowerCase() === lower) return profile;
  }
  return null;
}

export async function resolveTargetVoiceAcousticProfile(params: {
  voiceName?: string;
  gender?: string;
  sampleAbsPath?: string;
}): Promise<VoiceAcousticProfile> {
  const builtin = lookupBuiltinApsara23Profile(params.voiceName);
  if (builtin) {
    return builtin;
  }

  const genderHint: "female" | "male" =
    params.gender === "male" ? "male" : "female";

  if (params.sampleAbsPath && fs.existsSync(params.sampleAbsPath)) {
    try {
      const stat = fs.statSync(params.sampleAbsPath);
      const sig = `${stat.size}:${Math.round(stat.mtimeMs)}`;
      const cached = referenceProfileCache.get(params.sampleAbsPath);
      if (cached && cached.sig === sig) {
        return cached.profile;
      }
      const analyzed = await analyzeMediaFileAcoustics(
        params.sampleAbsPath,
        genderHint,
        params.voiceName || "CustomClone"
      );
      if (analyzed.voicedFrames >= 6) {
        const profile: VoiceAcousticProfile = {
          name: analyzed.name,
          gender: analyzed.gender,
          f0Hz: analyzed.f0Hz,
          centroidHz: analyzed.centroidHz,
          sylRate: analyzed.sylRate,
          relDb: analyzed.relDb,
        };
        if (referenceProfileCache.size > 120) {
          const oldest = referenceProfileCache.keys().next().value;
          if (oldest) referenceProfileCache.delete(oldest);
        }
        referenceProfileCache.set(params.sampleAbsPath, { sig, profile });
        return profile;
      }
    } catch {
      // fall through to deterministic fallback profile
    }
  }

  // Fallback for unknown voices without a readable local sample
  return genderHint === "male"
    ? APSARA_23_ACOUSTIC_PROFILES.Arun
    : APSARA_23_ACOUSTIC_PROFILES.Maly;
}

export interface AcousticClonePlan {
  targetF0Hz: number;
  formantFactor: number;
  rubberbandPitch: number;
  tempoFactor: number;
  rubberbandTempo: number;
  eqEntries: string[];
  ffmpegFilterGraph: string;
}

export type BreathSoundKind = "breath" | "sigh" | "gasp" | "laugh";

export type ClauseProsodyRole =
  | "opening"
  | "middle"
  | "rising_question"
  | "exclaim"
  | "falling_close"
  | "sigh_tail";

export interface HumanizedSpeechSegment {
  text: string;
  role: ClauseProsodyRole;
  pitchScale: number;
  tempoScale: number;
  gainScale: number;
  breathBefore?: BreathSoundKind | null;
  breathAfter?: BreathSoundKind | null;
  pauseAfterMs: number;
}

function normalizeTagToBreathKind(tag: string): BreathSoundKind {
  const lower = tag.toLowerCase();
  if (lower === "laugh") return "laugh";
  if (lower === "gasp") return "gasp";
  if (lower === "sigh" || lower === "cry" || lower === "sob") return "sigh";
  return "breath";
}

function isQuestionClause(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (/[?？]$/.test(trimmed)) return true;
  if (/(?:មែនទេ|មែនឬ|ឬទេ|ឬអត់|យ៉ាងណា|ហេតុអ្វី|ហ្អី|អត់|ទេ)[។៕]?$/.test(trimmed)) {
    return true;
  }
  return false;
}

function isExclaimClause(text: string): boolean {
  return /[!！]$/.test(text.trim());
}

function splitLongKhmerClauseAtSpace(clause: string, maxChars = 42): string[] {
  const clean = clause.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars || !clean.includes(" ")) {
    return [clean];
  }
  const spaces: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === " ") spaces.push(i);
  }
  if (spaces.length === 0) return [clean];

  const targetMid = Math.floor(clean.length * 0.5);
  let bestIdx = -1;
  let bestDist = Infinity;
  for (const idx of spaces) {
    const leftLen = idx;
    const rightLen = clean.length - idx - 1;
    if (leftLen < 14 || rightLen < 14) continue;
    const dist = Math.abs(idx - targetMid);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = idx;
    }
  }
  if (bestIdx === -1) return [clean];
  return [clean.slice(0, bestIdx).trim(), clean.slice(bestIdx + 1).trim()];
}

/**
 * Splits a dialogue line into natural human speech clauses with emotional prosody contours,
 * breath/sigh/gasp/laugh cues, and natural conversational pauses.
 */
export function splitHumanizedSpeechSegments(
  rawText: string,
  opts?: {
    emotion?: string;
    breathLevel?: string;
    preset?: string;
    maxSegments?: number;
  }
): HumanizedSpeechSegment[] {
  const emotion = opts?.emotion || "natural";
  const breathLevel = opts?.breathLevel || "natural";
  const preset = opts?.preset || "storyteller";
  const maxSegments = Math.max(1, Math.min(6, opts?.maxSegments ?? 4));

  const normalized = String(rawText || "")
    .replace(/\|[^|]+\|/g, " ")
    .replace(/\r\n?/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return [];

  // 1. Tokenize text & explicit vocal tags (<breath>, <sigh>, <gasp>, <laugh>, <cry>, <sob>)
  const tagRe = /<(breath|sigh|gasp|laugh|cry|sob)>/gi;
  interface RawChunk {
    text: string;
    breathBefore: BreathSoundKind | null;
    breathAfter: BreathSoundKind | null;
    pauseAfterMs: number;
    hadEllipsis: boolean;
  }

  const tagParts: Array<{ text: string; tagBefore: BreathSoundKind | null; tagAfter: BreathSoundKind | null }> = [];
  let pendingBefore: BreathSoundKind | null = null;
  let lastIdx = 0;

  for (const m of normalized.matchAll(tagRe)) {
    const idx = m.index ?? 0;
    const tagKind = normalizeTagToBreathKind(m[1]);
    const piece = normalized.slice(lastIdx, idx).trim();
    if (piece && /[\p{L}\p{N}]/u.test(piece)) {
      tagParts.push({ text: piece, tagBefore: pendingBefore, tagAfter: tagKind });
      pendingBefore = null;
    } else if (tagParts.length > 0 && !tagParts[tagParts.length - 1].tagAfter) {
      tagParts[tagParts.length - 1].tagAfter = tagKind;
    } else {
      pendingBefore = tagKind;
    }
    lastIdx = idx + m[0].length;
  }
  const tail = normalized.slice(lastIdx).trim();
  if (tail && /[\p{L}\p{N}]/u.test(tail)) {
    tagParts.push({ text: tail, tagBefore: pendingBefore, tagAfter: null });
  }

  if (tagParts.length === 0) {
    const stripped = normalized.replace(tagRe, " ").replace(/\s+/g, " ").trim();
    if (!stripped || !/[\p{L}\p{N}]/u.test(stripped)) return [];
    tagParts.push({ text: stripped, tagBefore: null, tagAfter: null });
  }

  // 2. Further split on natural punctuation (..., —, ;, ។, ៕, !, ?, ,)
  const rawChunks: RawChunk[] = [];
  const puncRe = /(\.{2,}|…|[។៕?!;]+|[,，、—–])/g;

  for (const tp of tagParts) {
    const subParts: Array<{ text: string; pauseMs: number; hadEllipsis: boolean }> = [];
    let pLast = 0;
    for (const pm of tp.text.matchAll(puncRe)) {
      const endPos = (pm.index ?? 0) + pm[0].length;
      const seg = tp.text.slice(pLast, endPos).trim();
      const mark = pm[1];
      if (seg && /[\p{L}\p{N}]/u.test(seg)) {
        const isEllipsis = mark.startsWith("..") || mark === "…";
        const isSentenceEnd = /[។៕?!;]/.test(mark);
        const pauseMs = isEllipsis ? 155 : isSentenceEnd ? 135 : 95;
        subParts.push({ text: seg, pauseMs, hadEllipsis: isEllipsis });
      }
      pLast = endPos;
    }
    const rem = tp.text.slice(pLast).trim();
    if (rem && /[\p{L}\p{N}]/u.test(rem)) {
      subParts.push({ text: rem, pauseMs: 105, hadEllipsis: false });
    }
    if (subParts.length === 0) {
      subParts.push({ text: tp.text, pauseMs: 110, hadEllipsis: false });
    }

    // If a single long Khmer phrase has no punctuation, split softly once at a mid space
    const expanded: Array<{ text: string; pauseMs: number; hadEllipsis: boolean }> = [];
    for (const sp of subParts) {
      const halves = splitLongKhmerClauseAtSpace(sp.text, 44);
      if (halves.length === 2) {
        expanded.push({ text: halves[0], pauseMs: 85, hadEllipsis: false });
        expanded.push({ text: halves[1], pauseMs: sp.pauseMs, hadEllipsis: sp.hadEllipsis });
      } else {
        expanded.push(sp);
      }
    }

    expanded.forEach((sp, idx) => {
      rawChunks.push({
        text: sp.text,
        breathBefore: idx === 0 ? tp.tagBefore : null,
        breathAfter: idx === expanded.length - 1 ? tp.tagAfter : null,
        pauseAfterMs: sp.pauseMs,
        hadEllipsis: sp.hadEllipsis,
      });
    });
  }

  // 3. Merge tiny fragments (< 8 letters/digits) unless separated by an explicit vocal tag
  const merged: RawChunk[] = [];
  for (const chunk of rawChunks) {
    const letterCount = (chunk.text.match(/[\p{L}\p{N}]/gu) || []).length;
    if (
      merged.length > 0 &&
      letterCount < 8 &&
      !chunk.breathBefore &&
      !merged[merged.length - 1].breathAfter
    ) {
      const prev = merged[merged.length - 1];
      prev.text = `${prev.text} ${chunk.text}`.trim();
      prev.breathAfter = chunk.breathAfter;
      prev.pauseAfterMs = chunk.pauseAfterMs;
      prev.hadEllipsis = chunk.hadEllipsis;
    } else {
      merged.push({ ...chunk });
    }
  }

  // Cap at maxSegments while preserving expressive ? / ! / breath boundaries whenever possible
  while (merged.length > maxSegments) {
    let shortestIdx = 0;
    let bestScore = Infinity;
    for (let i = 0; i < merged.length - 1; i++) {
      const a = merged[i];
      const b = merged[i + 1];
      const aTail = a.text.trim();
      const boundaryPenalty =
        (/[?!？！]$/.test(aTail) ? 240 : /[។៕]$/.test(aTail) ? 120 : 0) +
        (a.breathAfter || b.breathBefore ? 300 : 0);
      const score = a.text.length + b.text.length + boundaryPenalty;
      if (score < bestScore) {
        bestScore = score;
        shortestIdx = i;
      }
    }
    const a = merged[shortestIdx];
    const b = merged[shortestIdx + 1];
    merged.splice(shortestIdx, 2, {
      text: `${a.text} ${b.text}`.trim(),
      breathBefore: a.breathBefore,
      breathAfter: b.breathAfter || a.breathAfter,
      pauseAfterMs: b.pauseAfterMs,
      hadEllipsis: b.hadEllipsis || a.hadEllipsis,
    });
  }

  // 4. Assign human prosodic contours & natural breathing
  const total = merged.length;
  const expressiveGain =
    preset === "storyteller" ? 1.25 : preset === "news_anchor" ? 0.85 : 1.05;
  const presetTempoMul =
    preset === "short_reel"
      ? 1.03
      : preset === "teacher"
      ? 0.97
      : preset === "singing"
      ? 0.92
      : 1.0;
  let autoLaughUsed = false;
  let autoBreathsUsed = 0;

  return merged.map((chunk, i): HumanizedSpeechSegment => {
    const isFirst = i === 0;
    const isLast = i === total - 1;
    const isQ = isQuestionClause(chunk.text);
    const isEx = isExclaimClause(chunk.text);
    const isTenderEmotion =
      emotion === "sad_tearful" ||
      emotion === "crying_sobbing" ||
      emotion === "empathetic_comfort" ||
      emotion === "whisper_secret";

    let role: ClauseProsodyRole;
    let rawPitchDelta = 0;
    let tempoScale = 1.0;
    let gainScale = 1.0;

    if (isQ) {
      role = "rising_question";
      rawPitchDelta = emotion === "surprised_gasp" ? 0.058 : 0.042;
      tempoScale = 0.99;
      gainScale = 1.02;
    } else if (isEx) {
      role = "exclaim";
      rawPitchDelta = emotion === "angry_intense" ? 0.032 : 0.04;
      tempoScale = 1.035;
      gainScale = 1.045;
    } else if (isLast) {
      if (isTenderEmotion) {
        role = "sigh_tail";
        rawPitchDelta = -0.038;
        tempoScale = 0.935;
        gainScale = 0.93;
      } else {
        role = "falling_close";
        rawPitchDelta = -0.024;
        tempoScale = 0.955;
        gainScale = 0.965;
      }
    } else if (isFirst) {
      role = "opening";
      rawPitchDelta = 0.022;
      tempoScale = 1.01;
      gainScale = 1.02;
    } else {
      role = "middle";
      rawPitchDelta = i % 2 === 1 ? -0.01 : 0.015;
      tempoScale = 1.0;
      gainScale = 1.0;
    }

    const pitchScale = clamp(
      Number((1 + rawPitchDelta * expressiveGain).toFixed(4)),
      0.9,
      1.11
    );
    const finalTempoScale = clamp(
      Number((tempoScale * presetTempoMul).toFixed(4)),
      0.86,
      1.14
    );

    let breathBefore = chunk.breathBefore;
    let breathAfter = chunk.breathAfter;
    let pauseAfterMs = chunk.pauseAfterMs;

    if (isFirst && !breathBefore) {
      if (emotion === "surprised_gasp") {
        breathBefore = "gasp";
      } else if (emotion === "crying_sobbing") {
        breathBefore = "breath";
      } else if (breathLevel === "expressive" && (isTenderEmotion || total > 1)) {
        breathBefore = emotion === "sad_tearful" ? "sigh" : "breath";
      }
    }

    if (!isLast && !breathAfter && breathLevel !== "subtle") {
      if (emotion === "happy_laugh" && !autoLaughUsed && (isEx || i === 0)) {
        breathAfter = "laugh";
        autoLaughUsed = true;
      } else if (
        (emotion === "sad_tearful" || emotion === "crying_sobbing") &&
        (chunk.hadEllipsis || i === total - 2) &&
        autoBreathsUsed < 2
      ) {
        breathAfter = "sigh";
        autoBreathsUsed++;
      } else if (breathLevel === "expressive" && autoBreathsUsed < 2) {
        breathAfter = "breath";
        autoBreathsUsed++;
      }
    }

    if (breathLevel === "subtle") {
      pauseAfterMs = Math.min(pauseAfterMs, 105);
    } else if (isTenderEmotion) {
      pauseAfterMs = Math.round(pauseAfterMs * 1.2);
    }

    return {
      text: chunk.text,
      role,
      pitchScale,
      tempoScale: finalTempoScale,
      gainScale,
      breathBefore,
      breathAfter,
      pauseAfterMs: isLast ? 0 : pauseAfterMs,
    };
  });
}

export function buildAcousticClonePlan(params: {
  source: PcmAcousticStats;
  target: VoiceAcousticProfile;
  targetPitchHz?: number;
  ageGroup?: string;
  ageYears?: number;
  emotion?: string;
  volAdjust?: number;
  preserveNaturalDelivery?: boolean;
  clausePitchScale?: number;
  clauseTempoScale?: number;
  clauseGainScale?: number;
}): AcousticClonePlan {
  // If raw TTS clip was ultra-short (<4 voiced frames), stabilize against calibrated baseline
  const srcStats: VoiceAcousticProfile =
    params.source.voicedFrames >= 4 ? params.source : DEFAULT_GTTS_FEMALE_BASELINE;

  // 1. Target fundamental pitch (F0 Hz) with optional pitch override, age, and emotion
  let targetF0 = params.target.f0Hz;
  const hasCustomPitch =
    typeof params.targetPitchHz === "number" &&
    Number.isFinite(params.targetPitchHz) &&
    params.targetPitchHz >= 65 &&
    params.targetPitchHz <= 360;
  if (hasCustomPitch && Math.abs(params.targetPitchHz! - targetF0) >= 6) {
    targetF0 = params.targetPitchHz!;
  }

  let ageFormantScale = 1.0;
  let ageRateScale = 1.0;
  let isSenior = false;

  if (
    typeof params.ageYears === "number" &&
    Number.isFinite(params.ageYears) &&
    params.ageYears >= 5 &&
    params.ageYears <= 18
  ) {
    if (params.ageYears <= 11) {
      targetF0 *= 1.24;
      ageFormantScale = 1.12;
      ageRateScale = 1.04;
    } else {
      targetF0 *= 1.1;
      ageFormantScale = 1.04;
      ageRateScale = 1.03;
    }
  } else if (
    typeof params.ageYears === "number" &&
    Number.isFinite(params.ageYears) &&
    params.ageYears >= 60
  ) {
    targetF0 *= 0.91;
    ageFormantScale = 0.97;
    ageRateScale = 0.92;
    isSenior = true;
  } else if (params.ageGroup === "child") {
    targetF0 *= 1.24;
    ageFormantScale = 1.12;
    ageRateScale = 1.04;
  } else if (params.ageGroup === "teen") {
    targetF0 *= 1.1;
    ageFormantScale = 1.04;
    ageRateScale = 1.03;
  } else if (params.ageGroup === "senior") {
    targetF0 *= 0.91;
    ageFormantScale = 0.97;
    ageRateScale = 0.92;
    isSenior = true;
  }

  let emoPitchScale = 1.0;
  let emoRateScale = 1.0;
  let volAdjust = (params.volAdjust ?? 1.0) * clamp(params.clauseGainScale ?? 1.0, 0.75, 1.2);

  switch (params.emotion) {
    case "happy_laugh":
      emoPitchScale = 1.045;
      emoRateScale = 1.05;
      break;
    case "sad_tearful":
    case "crying_sobbing":
      emoPitchScale = 0.945;
      emoRateScale = 0.91;
      break;
    case "angry_intense":
      emoPitchScale = 1.03;
      emoRateScale = 1.07;
      volAdjust *= 1.08;
      break;
    case "surprised_gasp":
      emoPitchScale = 1.075;
      emoRateScale = 1.07;
      break;
    case "whisper_secret":
      emoRateScale = 0.93;
      volAdjust *= 0.86;
      break;
    case "empathetic_comfort":
      emoPitchScale = 0.98;
      emoRateScale = 0.95;
      break;
    case "singing_sweet":
      emoPitchScale = 1.02;
      emoRateScale = 0.94;
      break;
  }

  const clausePitch = clamp(params.clausePitchScale ?? 1.0, 0.88, 1.12);
  const clauseTempo = clamp(params.clauseTempoScale ?? 1.0, 0.84, 1.16);

  targetF0 = clamp(Math.round(targetF0 * emoPitchScale * clausePitch), 72, 330);

  // 2. Vocal-tract formant shift decoupled from fundamental frequency:
  //    Adult male vocal tract is ~13% longer than female vocal tract (0.87x formants),
  //    fine-tuned by each speaker's real measured spectral brightness.
  const srcIsFemale = srcStats.f0Hz >= 155;
  const genderTractBase =
    params.target.gender === "male" && srcIsFemale
      ? 0.87
      : !srcIsFemale && params.target.gender === "female"
      ? 1.14
      : 1.0;
  const brightRatio = clamp(
    Math.pow(
      params.target.centroidHz / Math.max(220, srcStats.centroidHz),
      0.16
    ),
    0.94,
    1.08
  );
  const rawFormantFactor = genderTractBase * brightRatio * ageFormantScale;
  const formantFactor = clamp(
    Number(
      (params.preserveNaturalDelivery
        ? 1 + (rawFormantFactor - 1) * 0.45
        : rawFormantFactor
      ).toFixed(4)
    ),
    0.84,
    1.16
  );

  // 3. Exact pitch factor split cleanly across formant scaling + rubberband
  const rawTotalPitchRatio = targetF0 / Math.max(70, srcStats.f0Hz);
  const totalPitchRatio = params.preserveNaturalDelivery
    ? clamp(1 + (rawTotalPitchRatio - 1) * 0.55, 0.82, 1.22)
    : clamp(rawTotalPitchRatio, 0.38, 1.85);
  const rubberbandPitch = clamp(
    Number((totalPitchRatio / formantFactor).toFixed(4)),
    0.42,
    1.75
  );

  // 4. Natural speaking cadence matching sample sylRate + clause phrasing tempo
  const baseCadenceRatio = clamp(
    1 + (params.target.sylRate / Math.max(4.5, srcStats.sylRate) - 1) * 0.48,
    0.91,
    1.2
  );
  const tempoFactor = params.preserveNaturalDelivery
    ? clamp(
        Number(((0.97 + (emoRateScale - 1) * 0.5) * clauseTempo).toFixed(4)),
        0.86,
        1.14
      )
    : clamp(
        Number((baseCadenceRatio * ageRateScale * emoRateScale * clauseTempo).toFixed(4)),
        0.82,
        1.24
      );
  const rubberbandTempo = clamp(
    Number((tempoFactor / formantFactor).toFixed(4)),
    0.72,
    1.55
  );

  // 5. 7-band spectral envelope matching with pitch-shift harmonic tilt compensation
  const octDown =
    totalPitchRatio < 0.86 ? Math.log2(1 / Math.max(0.38, totalPitchRatio)) : 0;
  const expectedPostShiftDb = [...srcStats.relDb] as Band7Array;
  if (octDown > 0) {
    expectedPostShiftDb[0] =
      Math.max(expectedPostShiftDb[0], expectedPostShiftDb[1] - 1.0) + octDown * 4.8;
    expectedPostShiftDb[1] += octDown * 2.1;
    expectedPostShiftDb[3] -= octDown * 1.7;
    expectedPostShiftDb[4] -= octDown * 2.4;
    expectedPostShiftDb[5] -= octDown * 3.0;
    expectedPostShiftDb[6] -= octDown * 3.2;
  }

  const eqStrength = params.preserveNaturalDelivery ? 0.45 : 0.68;
  const eqEntries = ACOUSTIC_BAND_CENTERS.map((freq, idx) => {
    const diff = params.target.relDb[idx] - expectedPostShiftDb[idx];
    const maxBoost = idx === 6 ? (totalPitchRatio < 0.78 ? 0 : 1.5) : idx === 5 ? 3.2 : 6.4;
    const minCut = idx >= 4 ? -4.5 : -6.0;
    const gain = clamp(Number((diff * eqStrength).toFixed(2)), minCut, maxBoost);
    return `entry(${freq},${gain})`;
  });
  eqEntries.unshift("entry(60,-12)");
  eqEntries.push("entry(8200,-5.5)");

  const srFormant = Math.round(48000 * formantFactor);
  const filters: string[] = ["aresample=48000", "highpass=f=80"];

  // Skip asetrate resampling when vocal tract length already matches to preserve natural phase
  if (Math.abs(formantFactor - 1.0) >= 0.022) {
    filters.push(`asetrate=${srFormant}`, "aresample=48000");
  }

  // Use clean Rubberband pitch/formant settings without window=long/smoothing=on
  // which triggers FFmpeg 4.4.2 librubberband buffer-resize clicks/pops on clauses.
  if (
    Math.abs(rubberbandPitch - 1.0) >= 0.015 ||
    Math.abs(rubberbandTempo - 1.0) >= 0.015
  ) {
    filters.push(
      `rubberband=pitch=${rubberbandPitch}:tempo=${rubberbandTempo}:formant=preserved:pitchq=quality`
    );
  }

  filters.push(`firequalizer=gain_entry='${eqEntries.join(";")}'`);

  // Studio Vocal Chain: chest warmth, tame nasal boxiness, tame MP3 coder hiss/harshness
  if (params.target.gender === "male") {
    filters.push(
      "equalizer=f=155:t=q:w=1.1:g=2.0",
      "equalizer=f=280:t=q:w=1.2:g=0.8"
    );
  } else {
    filters.push("equalizer=f=225:t=q:w=1.15:g=1.3");
  }
  filters.push("equalizer=f=1080:t=q:w=1.35:g=-1.5");
  filters.push("equalizer=f=3850:t=q:w=1.4:g=-1.6");

  if (totalPitchRatio < 0.72) {
    // Restore consonant clarity & smooth phase sheen on deep male conversions
    filters.push(
      "equalizer=f=2350:t=q:w=1.25:g=1.4",
      "equalizer=f=4900:t=q:w=1.4:g=-2.2"
    );
  } else if (
    params.emotion !== "sad_tearful" &&
    params.emotion !== "crying_sobbing" &&
    !isSenior
  ) {
    filters.push("equalizer=f=2800:t=q:w=1.3:g=0.8");
  }

  let hasCustomLowpass = false;
  // Emotion-driven organic vocal inflection & acoustic texture (no stiff robotic vibrato)
  switch (params.emotion) {
    case "happy_laugh":
      filters.push("equalizer=f=3200:t=q:w=1.2:g=1.0");
      break;
    case "sad_tearful":
      filters.push("lowpass=f=6800", "equalizer=f=210:t=q:w=1.0:g=1.5");
      hasCustomLowpass = true;
      if (!params.preserveNaturalDelivery) {
        filters.push("vibrato=f=4.1:d=0.015");
      }
      break;
    case "crying_sobbing":
      filters.push("lowpass=f=6400", "equalizer=f=215:t=q:w=1.0:g=1.6");
      hasCustomLowpass = true;
      if (!params.preserveNaturalDelivery) {
        filters.push("vibrato=f=4.3:d=0.025");
      }
      break;
    case "angry_intense":
      filters.push(
        "equalizer=f=215:t=q:w=1.1:g=1.8",
        "equalizer=f=2400:t=q:w=1.25:g=1.4"
      );
      break;
    case "surprised_gasp":
      filters.push("equalizer=f=3400:t=q:w=1.2:g=1.0");
      break;
    case "whisper_secret":
      filters.push(
        "highpass=f=135",
        "lowpass=f=6800",
        "equalizer=f=2650:t=q:w=1.1:g=1.4"
      );
      hasCustomLowpass = true;
      break;
    case "empathetic_comfort":
      filters.push("lowpass=f=7300", "equalizer=f=205:t=q:w=1.0:g=1.6");
      hasCustomLowpass = true;
      break;
    case "singing_sweet":
      filters.push("vibrato=f=4.9:d=0.075", "aecho=0.88:0.92:28|54:0.06|0.03");
      break;
  }

  if (isSenior) {
    filters.push("lowpass=f=5400");
    hasCustomLowpass = true;
  } else if (!hasCustomLowpass) {
    // Strip 7.6kHz+ MP3 coding hiss/aliasing from compressed TTS streams
    filters.push("lowpass=f=7600");
  }

  // Clean, transparent dynamic-preserving studio leveler (no softclip/echo noise-floor lift)
  filters.push("acompressor=threshold=-20dB:ratio=1.5:attack=16:release=180:makeup=1.08");
  if (Math.abs(volAdjust - 1.0) > 0.025) {
    filters.push(`volume=${clamp(volAdjust, 0.55, 1.5).toFixed(2)}`);
  }

  return {
    targetF0Hz: targetF0,
    formantFactor,
    rubberbandPitch,
    tempoFactor,
    rubberbandTempo,
    eqEntries,
    ffmpegFilterGraph: filters.join(","),
  };
}

interface ParsedPcm16Wav {
  numChannels: number;
  sampleRate: number;
  dataOffset: number;
  dataSize: number;
}

function parsePcm16Wav(wavBuffer: Buffer): ParsedPcm16Wav | null {
  if (!Buffer.isBuffer(wavBuffer) || wavBuffer.length <= 44) return null;
  if (
    wavBuffer.toString("ascii", 0, 4) !== "RIFF" ||
    wavBuffer.toString("ascii", 8, 12) !== "WAVE"
  ) {
    return null;
  }
  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;
  let offset = 12;

  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.toString("ascii", offset, offset + 4);
    const chunkSize = wavBuffer.readUInt32LE(offset + 4);
    const payloadStart = offset + 8;
    if (chunkId === "fmt " && payloadStart + 16 <= wavBuffer.length) {
      audioFormat = wavBuffer.readUInt16LE(payloadStart);
      numChannels = wavBuffer.readUInt16LE(payloadStart + 2);
      sampleRate = wavBuffer.readUInt32LE(payloadStart + 4);
      bitsPerSample = wavBuffer.readUInt16LE(payloadStart + 14);
    } else if (chunkId === "data") {
      dataOffset = payloadStart;
      dataSize = Math.min(chunkSize, wavBuffer.length - payloadStart);
      break;
    }
    offset = payloadStart + chunkSize + (chunkSize % 2);
  }

  if (
    audioFormat !== 1 ||
    bitsPerSample !== 16 ||
    numChannels < 1 ||
    sampleRate < 8000 ||
    dataOffset < 0 ||
    dataSize < numChannels * 2
  ) {
    return null;
  }
  return { numChannels, sampleRate, dataOffset, dataSize };
}

function encodeMono16BitWav(samples: Float32Array, sampleRate = 48000): Buffer {
  const dataBytes = samples.length * 2;
  const out = Buffer.allocUnsafe(44 + dataBytes);
  out.write("RIFF", 0, "ascii");
  out.writeUInt32LE(36 + dataBytes, 4);
  out.write("WAVE", 8, "ascii");
  out.write("fmt ", 12, "ascii");
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36, "ascii");
  out.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < samples.length; i++) {
    const c = clamp(samples[i], -0.995, 0.995);
    out.writeInt16LE(c < 0 ? Math.round(c * 32768) : Math.round(c * 32767), 44 + i * 2);
  }
  return out;
}

/**
 * Applies a smooth raised-cosine fade-in and fade-out to a 16-bit PCM WAV
 * so phrase starts and ends never click or cut abruptly.
 */
export function applySmoothEdgeFadeWav(
  wavBuffer: Buffer,
  fadeInMs = 10,
  fadeOutMs = 35
): Buffer {
  const info = parsePcm16Wav(wavBuffer);
  if (!info || info.numChannels !== 1) return wavBuffer;
  const totalSamples = Math.floor(info.dataSize / 2);
  if (totalSamples < 120) return wavBuffer;

  const fadeInSamples = Math.min(
    Math.floor(totalSamples * 0.25),
    Math.round((info.sampleRate * Math.max(0, fadeInMs)) / 1000)
  );
  const fadeOutSamples = Math.min(
    Math.floor(totalSamples * 0.35),
    Math.round((info.sampleRate * Math.max(0, fadeOutMs)) / 1000)
  );

  const out = Buffer.from(wavBuffer);
  for (let i = 0; i < fadeInSamples; i++) {
    const gain = 0.5 * (1 - Math.cos((Math.PI * i) / Math.max(1, fadeInSamples)));
    const pos = info.dataOffset + i * 2;
    const s = Math.round(out.readInt16LE(pos) * gain);
    out.writeInt16LE(clamp(s, -32768, 32767), pos);
  }
  for (let i = 0; i < fadeOutSamples; i++) {
    const idx = totalSamples - 1 - i;
    const gain = 0.5 * (1 - Math.cos((Math.PI * i) / Math.max(1, fadeOutSamples)));
    const pos = info.dataOffset + idx * 2;
    const s = Math.round(out.readInt16LE(pos) * gain);
    out.writeInt16LE(clamp(s, -32768, 32767), pos);
  }
  return out;
}

/**
 * Generates organic, multi-formant filtered human breath / sigh / gasp / soft chuckle PCM
 * at 48kHz mono using vocal-tract airflow turbulence (zero electronic sine-beeps).
 */
export function synthesizeOrganicBreathWav(
  kind: BreathSoundKind,
  opts?: { gender?: string; breathLevel?: string; f0Hz?: number }
): Buffer {
  const sr = 48000;
  const isFemale = opts?.gender !== "male";
  const breathLevel = opts?.breathLevel || "natural";
  const levelScale =
    breathLevel === "expressive" ? 1.25 : breathLevel === "subtle" ? 0.55 : 0.9;

  const durationSec =
    kind === "sigh"
      ? 0.255
      : kind === "gasp"
      ? 0.14
      : kind === "laugh"
      ? 0.245
      : 0.13;
  const numSamples = Math.round(sr * durationSec);
  const buf = new Float32Array(numSamples);

  // Deterministic LCG PRNG for smooth pink-ish vocal-tract airflow
  let seed = (kind.charCodeAt(0) * 1315423911 + (isFemale ? 7919 : 3571)) >>> 0;
  const nextRand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  // 3 vocal-tract airflow formants (pharynx, oral cavity, soft palate air)
  const f1 = isFemale ? 510 : 400;
  const f2 = isFemale ? 1440 : 1160;
  const f3 = isFemale ? 2750 : 2320;

  const makeBandpass = (fc: number, q: number) => {
    const w0 = (2 * Math.PI * fc) / sr;
    const alpha = Math.sin(w0) / (2 * q);
    const cosW0 = Math.cos(w0);
    const a0 = 1 + alpha;
    return {
      b0: alpha / a0,
      b1: 0,
      b2: -alpha / a0,
      a1: (-2 * cosW0) / a0,
      a2: (1 - alpha) / a0,
      x1: 0,
      x2: 0,
      y1: 0,
      y2: 0,
    };
  };

  const bp1 = makeBandpass(f1, 2.4);
  const bp2 = makeBandpass(f2, 2.8);
  const bp3 = makeBandpass(f3, 3.4);
  const runBp = (f: ReturnType<typeof makeBandpass>, x: number) => {
    const y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
    f.x2 = f.x1;
    f.x1 = x;
    f.y2 = f.y1;
    f.y1 = y;
    return y;
  };

  let pink = 0;
  let warmLp = 0;
  const baseGain =
    (kind === "sigh" ? 0.028 : kind === "gasp" ? 0.032 : kind === "laugh" ? 0.034 : 0.024) *
    levelScale;

  for (let i = 0; i < numSamples; i++) {
    const t = i / numSamples;
    const white = nextRand();
    pink = 0.965 * pink + 0.035 * white;

    let env: number;
    if (kind === "gasp") {
      env = t < 0.24 ? Math.sin((Math.PI * t) / 0.48) : Math.pow(1 - (t - 0.24) / 0.76, 1.65);
    } else if (kind === "sigh") {
      env = t < 0.16 ? Math.sin((Math.PI * t) / 0.32) : Math.pow(1 - (t - 0.16) / 0.84, 1.45);
    } else if (kind === "laugh") {
      // 3 quick organic airy chuckle exhalations ("ha-ha-ha")
      const pulse = Math.pow(Math.max(0, Math.sin(Math.PI * t * 3)), 1.5);
      env = pulse * Math.sin(Math.PI * t);
    } else {
      env = Math.pow(Math.sin(Math.PI * t), 1.35);
    }

    const airSource = pink * 0.82 + white * 0.18;
    const formants =
      runBp(bp1, airSource) * 0.62 +
      runBp(bp2, airSource) * 0.28 +
      runBp(bp3, white * 0.45) * 0.1;

    // Smooth low-pass rolloff removes harsh air static
    warmLp = 0.5 * warmLp + 0.5 * formants;
    buf[i] = warmLp * env * baseGain;
  }

  return applySmoothEdgeFadeWav(encodeMono16BitWav(buf, sr), 16, 28);
}

/**
 * Concatenates multiple 48kHz mono PCM WAV segments with smooth micro-fades,
 * natural inter-clause pauses, and optional organic pre/post breath sounds.
 */
export function concatenateHumanizedSpeechChunks(
  items: Array<{
    wav: Buffer;
    pauseAfterMs?: number;
    breathBefore?: BreathSoundKind | null;
    breathAfter?: BreathSoundKind | null;
  }>,
  opts?: { gender?: string; breathLevel?: string; f0Hz?: number }
): Buffer {
  const sr = 48000;
  const pcmParts: Buffer[] = [];
  let totalDataBytes = 0;

  const appendBreath = (kind: BreathSoundKind) => {
    const breathWav = synthesizeOrganicBreathWav(kind, opts);
    const bInfo = parsePcm16Wav(breathWav);
    if (bInfo && bInfo.dataSize > 0) {
      const bSlice = breathWav.subarray(bInfo.dataOffset, bInfo.dataOffset + bInfo.dataSize);
      pcmParts.push(bSlice);
      totalDataBytes += bSlice.length;
    }
  };

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.breathBefore) {
      appendBreath(item.breathBefore);
      const preGapBytes = Math.round((sr * 22) / 1000) * 2;
      pcmParts.push(Buffer.alloc(preGapBytes));
      totalDataBytes += preGapBytes;
    }

    const faded = applySmoothEdgeFadeWav(item.wav, 8, 24);
    const info = parsePcm16Wav(faded);
    if (info && info.sampleRate === sr && info.numChannels === 1 && info.dataSize > 0) {
      const slice = faded.subarray(info.dataOffset, info.dataOffset + info.dataSize);
      pcmParts.push(slice);
      totalDataBytes += slice.length;
    }

    const isLast = i === items.length - 1;
    if (item.breathAfter) {
      appendBreath(item.breathAfter);
    }

    const pauseMs = Math.max(0, Math.round(item.pauseAfterMs ?? (isLast ? 0 : 115)));
    if (pauseMs > 0 && !isLast) {
      const silenceBytes = Math.round((sr * pauseMs) / 1000) * 2;
      if (silenceBytes > 0) {
        pcmParts.push(Buffer.alloc(silenceBytes));
        totalDataBytes += silenceBytes;
      }
    }
  }

  if (totalDataBytes === 0 && items[0]?.wav) {
    return items[0].wav;
  }

  const header = Buffer.allocUnsafe(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + totalDataBytes, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sr, 24);
  header.writeUInt32LE(sr * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(totalDataBytes, 40);
  return Buffer.concat([header, ...pcmParts], 44 + totalDataBytes);
}

/**
 * Verifies that a 16-bit PCM WAV buffer contains real audible speech energy
 * rather than digital silence or a corrupted header-only chunk.
 */
export function hasAudibleWavSignal(
  wavBuffer: Buffer,
  minPeakInt16 = 220,
  minActiveSamples = 60
): boolean {
  const info = parsePcm16Wav(wavBuffer);
  if (!info) return false;
  const totalSamples = Math.floor(info.dataSize / 2);
  if (totalSamples < 80) return false;

  let activeCount = 0;
  let maxPeak = 0;
  for (let i = 0; i < totalSamples; i++) {
    const amp = Math.abs(wavBuffer.readInt16LE(info.dataOffset + i * 2));
    if (amp > maxPeak) maxPeak = amp;
    if (amp >= minPeakInt16) {
      activeCount++;
      if (activeCount >= minActiveSamples && maxPeak >= minPeakInt16) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Brings active speech energy in a 16-bit PCM WAV to a crisp, broadcast-clear target RMS
 * with smooth soft-knee peak limiting so every dubbed line is loud, clear, and consistent.
 */
export function normalizeWavVoiceClarity(
  wavBuffer: Buffer,
  options?: {
    targetRmsDb?: number;
    peakCeiling?: number;
    minGainDb?: number;
    maxGainDb?: number;
  }
): Buffer {
  const info = parsePcm16Wav(wavBuffer);
  if (!info) return wavBuffer;
  const totalSamples = Math.floor(info.dataSize / 2);
  if (totalSamples < 80) return wavBuffer;

  const targetRmsDb = options?.targetRmsDb ?? -13.5;
  const peakCeiling = clamp(options?.peakCeiling ?? 0.94, 0.75, 0.99);
  const minGainDb = options?.minGainDb ?? -6;
  const maxGainDb = options?.maxGainDb ?? 16;

  let activeSumSq = 0;
  let activeCount = 0;
  let overallSumSq = 0;
  for (let i = 0; i < totalSamples; i++) {
    const s = wavBuffer.readInt16LE(info.dataOffset + i * 2) / 32768;
    const sq = s * s;
    overallSumSq += sq;
    if (Math.abs(s) >= 0.012) {
      activeSumSq += sq;
      activeCount++;
    }
  }

  const refRms =
    activeCount >= 80
      ? Math.sqrt(activeSumSq / activeCount)
      : Math.sqrt(overallSumSq / Math.max(1, totalSamples));

  if (!Number.isFinite(refRms) || refRms < 0.002) {
    return wavBuffer;
  }

  const currentDb = 20 * Math.log10(refRms);
  const gainDb = clamp(targetRmsDb - currentDb, minGainDb, maxGainDb);
  const linearGain = Math.pow(10, gainDb / 20);
  if (Math.abs(linearGain - 1.0) < 0.03) {
    return wavBuffer;
  }

  const out = Buffer.from(wavBuffer);
  const kneeStart = peakCeiling * 0.84;
  const kneeRange = Math.max(0.02, peakCeiling - kneeStart);

  for (let i = 0; i < totalSamples; i++) {
    const pos = info.dataOffset + i * 2;
    const raw = wavBuffer.readInt16LE(pos) / 32768;
    let boosted = raw * linearGain;
    const absVal = Math.abs(boosted);
    if (absVal > kneeStart) {
      const excess = absVal - kneeStart;
      const compressed = kneeStart + kneeRange * Math.tanh(excess / kneeRange);
      boosted = boosted >= 0 ? compressed : -compressed;
    }
    const clamped = Math.max(-0.995, Math.min(0.995, boosted));
    out.writeInt16LE(
      clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767),
      pos
    );
  }

  return out;
}
