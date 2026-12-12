import test from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeAudioExtHint,
  isValidCustomVoiceFilename,
  resolveCustomVoicePath,
} from "./keylessVoiceClone.ts";

test("sanitizeAudioExtHint allows safe audio/video extensions and blocks path traversal", () => {
  assert.equal(sanitizeAudioExtHint(".wav"), ".wav");
  assert.equal(sanitizeAudioExtHint("MP3"), ".mp3");
  assert.equal(sanitizeAudioExtHint("webm"), ".webm");
  assert.equal(sanitizeAudioExtHint("  .M4A "), ".m4a");

  // Traversal & dangerous extensions fall back safely
  assert.equal(sanitizeAudioExtHint("/../../etc/passwd"), ".wav");
  assert.equal(sanitizeAudioExtHint("../evil.sh"), ".wav");
  assert.equal(sanitizeAudioExtHint("..\\payload.exe", ".mp3"), ".mp3");
  assert.equal(sanitizeAudioExtHint(".wav\0/../../etc/shadow"), ".wav");
  assert.equal(sanitizeAudioExtHint("a/b/c/clip.mp4"), ".wav"); // arbitrary filenames fall back safely to .wav
  assert.equal(sanitizeAudioExtHint(undefined, ".ogg"), ".ogg");
  assert.equal(sanitizeAudioExtHint(12345 as unknown as string, ".sh"), ".wav");
});

test("isValidCustomVoiceFilename enforces strict alphanumeric wav filenames", () => {
  assert.equal(isValidCustomVoiceFilename("clone_voice_123.wav"), true);
  assert.equal(isValidCustomVoiceFilename("../manifest.json"), false);
  assert.equal(isValidCustomVoiceFilename("voice.mp3"), false);
  assert.equal(isValidCustomVoiceFilename("a.wav"), false);
});

test("resolveCustomVoicePath rejects traversal attempts", () => {
  assert.equal(resolveCustomVoicePath("/assets/custom-voices/../../package.json"), undefined);
  assert.equal(resolveCustomVoicePath("/assets/custom-voices/manifest.json"), undefined);
  assert.equal(resolveCustomVoicePath("/other/path/clone_123.wav"), undefined);
});
