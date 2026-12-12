import test from "node:test";
import assert from "node:assert/strict";
import { APSARA_BASE_VOICES } from "../data/apsaraCatalog.ts";
import {
  APSARA_23_ACOUSTIC_PROFILES,
  analyzePcm16kAcoustics,
  buildAcousticClonePlan,
  concatenateHumanizedSpeechChunks,
  hasAudibleWavSignal,
  lookupBuiltinApsara23Profile,
  normalizeWavVoiceClarity,
  splitHumanizedSpeechSegments,
  synthesizeOrganicBreathWav,
  type PcmAcousticStats,
} from "./apsaraAcousticProfile.ts";

const SAMPLE_FEMALE_SRC: PcmAcousticStats = {
  name: "GoogleTranslateKM",
  gender: "female",
  f0Hz: 230,
  centroidHz: 525,
  sylRate: 6.65,
  relDb: [0.2, 11.6, 12.5, 6.9, 0.5, -7.2, -24.2],
  voicedFrames: 42,
};

test("APSARA_23_ACOUSTIC_PROFILES covers all 23 base voices accurately", () => {
  assert.equal(APSARA_BASE_VOICES.length, 23);
  for (const voice of APSARA_BASE_VOICES) {
    const profile = lookupBuiltinApsara23Profile(voice.name);
    assert.ok(profile, `Missing measured profile for ${voice.name}`);
    assert.equal(profile.gender, voice.gender);
    assert.equal(profile.f0Hz, voice.pitchHz);
    assert.equal(profile.relDb.length, 7);
  }
  assert.equal(Object.keys(APSARA_23_ACOUSTIC_PROFILES).length, 23);
});

test("buildAcousticClonePlan produces distinct male/female pitch, formant, and EQ curves", () => {
  const james = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.James,
  });
  const dara = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.Dara,
  });
  const sota = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.Sota,
  });
  const mey = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.Mey,
  });

  assert.equal(james.targetF0Hz, 91);
  assert.equal(dara.targetF0Hz, 151);
  assert.equal(sota.targetF0Hz, 188);
  assert.equal(mey.targetF0Hz, 229);

  assert.ok(james.formantFactor < 0.9, "Male formant should lengthen vocal tract");
  assert.ok(dara.formantFactor < 0.95 && dara.formantFactor > james.formantFactor);
  assert.ok(mey.formantFactor > sota.formantFactor, "Bright Mey should have shorter tract than warm Sota");

  assert.notEqual(
    sota.eqEntries.join(";"),
    mey.eqEntries.join(";"),
    "Sota and Mey should produce distinct spectral EQ envelopes"
  );
  assert.match(james.ffmpegFilterGraph, /rubberband=pitch=[^:]+:tempo=[^:]+:formant=preserved:pitchq=quality/);
  assert.doesNotMatch(james.ffmpegFilterGraph, /window=long|smoothing=on|asoftclip=type=tanh|treble=g=0\.75:f=7200/);
  assert.match(james.ffmpegFilterGraph, /firequalizer=/);
  assert.match(james.ffmpegFilterGraph, /lowpass=f=7600/);
  assert.match(james.ffmpegFilterGraph, /acompressor=threshold=-20dB/);
  assert.doesNotMatch(james.ffmpegFilterGraph, /aecho=0\.88:0\.92:13:0\.05/);
});

test("buildAcousticClonePlan applies clause prosody scaling and preserveNaturalDelivery gently", () => {
  const raisedQuestion = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.Sota,
    clausePitchScale: 1.05,
    clauseTempoScale: 0.98,
  });
  const fallingClose = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.Sota,
    clausePitchScale: 0.95,
    clauseTempoScale: 0.94,
  });
  assert.ok(raisedQuestion.targetF0Hz > fallingClose.targetF0Hz);
  assert.ok(raisedQuestion.tempoFactor > fallingClose.tempoFactor);

  const geminiNatural = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.James,
    emotion: "sad_tearful",
    preserveNaturalDelivery: true,
  });
  assert.ok(geminiNatural.formantFactor > 0.9, "Natural Gemini delivery should preserve vocal tract without heavy warping");
  assert.doesNotMatch(geminiNatural.ffmpegFilterGraph, /vibrato=/);
});

test("ageGroup and emotion modulate F0 and filter chain safely", () => {
  const child = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.Nita,
    ageGroup: "child",
    emotion: "happy_laugh",
  });
  const senior = buildAcousticClonePlan({
    source: SAMPLE_FEMALE_SRC,
    target: APSARA_23_ACOUSTIC_PROFILES.Arun,
    ageGroup: "senior",
    emotion: "sad_tearful",
  });

  assert.ok(child.targetF0Hz > 260);
  assert.ok(child.formantFactor > 1.05);
  assert.ok(senior.targetF0Hz < 110);
  assert.match(senior.ffmpegFilterGraph, /lowpass=f=5400/);
  assert.match(senior.ffmpegFilterGraph, /highpass=f=80/);
});

test("splitHumanizedSpeechSegments extracts vocal tags, question rises, and emotional tails", () => {
  const segments = splitHumanizedSpeechSegments(
    "<gasp> ហេតុអ្វីបានជាបងនិយាយបែបនេះ? <sigh> អូនឈឺចាប់ណាស់...",
    { emotion: "sad_tearful", breathLevel: "expressive", preset: "storyteller" }
  );
  assert.equal(segments.length, 2);
  assert.equal(segments[0].role, "rising_question");
  assert.equal(segments[0].breathBefore, "gasp");
  assert.equal(segments[0].breathAfter, "sigh");
  assert.ok(segments[0].pitchScale > 1.02);
  assert.equal(segments[1].role, "sigh_tail");
  assert.ok(segments[1].pitchScale < 0.98);
  assert.ok(segments[1].tempoScale < 0.96);

  const longLine =
    "ថ្ងៃនេះអាកាសធាតុល្អណាស់ ហើយពួកយើងគួរតែដើរលេងជាមួយគ្នា នៅសួនច្បារមាត់ទន្លេ, បន្ទាប់មកទៅញ៉ាំបាយល្ងាច! តើអ្នកយល់យ៉ាងណាដែរ? សូមប្រាប់ខ្ញុំផងណា។ ខ្ញុំរង់ចាំចម្លើយរបស់អ្នក។";
  const capped = splitHumanizedSpeechSegments(longLine, {
    emotion: "happy_laugh",
    breathLevel: "natural",
    maxSegments: 4,
  });
  assert.ok(capped.length >= 2 && capped.length <= 4);
  assert.ok(capped.some((s) => s.role === "exclaim"));
  assert.ok(capped.some((s) => s.role === "rising_question"));

  const naturalPlain = splitHumanizedSpeechSegments(
    "សួស្តីអ្នកទាំងអស់គ្នា ថ្ងៃនេះខ្ញុំសប្បាយចិត្តណាស់។ សូមអរគុណច្រើន!",
    { emotion: "natural", breathLevel: "natural", maxSegments: 4 }
  );
  assert.ok(naturalPlain.length >= 2);
  assert.ok(
    naturalPlain.every((s) => !s.breathBefore && !s.breathAfter),
    "Ordinary natural sentences should stay clean without synthetic breath bursts"
  );
});

test("synthesizeOrganicBreathWav & concatenateHumanizedSpeechChunks produce smooth non-clipping 48k WAV", () => {
  for (const kind of ["breath", "sigh", "gasp", "laugh"] as const) {
    const wav = synthesizeOrganicBreathWav(kind, {
      gender: kind === "sigh" ? "male" : "female",
      breathLevel: "natural",
    });
    assert.equal(wav.toString("ascii", 0, 4), "RIFF");
    assert.equal(wav.readUInt32LE(24), 48000);
    let peak = 0;
    const total = (wav.length - 44) / 2;
    assert.ok(total > 4000);
    for (let i = 0; i < total; i++) {
      const amp = Math.abs(wav.readInt16LE(44 + i * 2) / 32768);
      if (amp > peak) peak = amp;
    }
    assert.ok(peak > 0.0005 && peak < 0.08, `Expected subtle organic ${kind} peak, got ${peak}`);
  }

  const toneSamples = new Float32Array(24000);
  for (let i = 0; i < toneSamples.length; i++) {
    toneSamples[i] = 0.25 * Math.sin((2 * Math.PI * 195 * i) / 48000);
  }
  const segWav = makeTest16kWav(toneSamples, 48000);
  const stitched = concatenateHumanizedSpeechChunks(
    [
      { wav: segWav, pauseAfterMs: 110, breathBefore: "gasp", breathAfter: "sigh" },
      { wav: segWav, pauseAfterMs: 0 },
    ],
    { gender: "female", breathLevel: "natural", f0Hz: 195 }
  );
  assert.equal(stitched.readUInt32LE(24), 48000);
  assert.ok(stitched.length > segWav.length * 2);
  assert.equal(hasAudibleWavSignal(stitched), true);
});

test("analyzePcm16kAcoustics estimates pitch accurately on harmonic test signal", () => {
  const sr = 16000;
  const f0 = 140;
  const buf = new Float32Array(sr); // 1 second
  for (let i = 0; i < buf.length; i++) {
    const t = i / sr;
    buf[i] =
      0.35 * Math.sin(2 * Math.PI * f0 * t) +
      0.22 * Math.sin(2 * Math.PI * 2 * f0 * t) +
      0.12 * Math.sin(2 * Math.PI * 3 * f0 * t);
  }
  const stats = analyzePcm16kAcoustics(buf, "male", "Test140");
  assert.ok(
    Math.abs(stats.f0Hz - f0) <= 4,
    `Expected ~${f0}Hz, got ${stats.f0Hz}Hz`
  );
  assert.ok(stats.voicedFrames > 20);
});

function makeTest16kWav(samples: Float32Array, sampleRate = 16000): Buffer {
  const dataBytes = samples.length * 2;
  const out = Buffer.alloc(44 + dataBytes);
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
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    out.writeInt16LE(
      clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767),
      44 + i * 2
    );
  }
  return out;
}

test("hasAudibleWavSignal distinguishes silent vs audible PCM WAV buffers", () => {
  const silent = makeTest16kWav(new Float32Array(4000));
  assert.equal(hasAudibleWavSignal(silent), false);

  const quietVoice = new Float32Array(4000);
  for (let i = 0; i < quietVoice.length; i++) {
    quietVoice[i] = 0.04 * Math.sin((2 * Math.PI * 190 * i) / 16000);
  }
  const audible = makeTest16kWav(quietVoice);
  assert.equal(hasAudibleWavSignal(audible), true);
});

test("normalizeWavVoiceClarity boosts quiet voice clearly without clipping", () => {
  const samples = new Float32Array(8000);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = 0.05 * Math.sin((2 * Math.PI * 210 * i) / 16000);
  }
  const quietWav = makeTest16kWav(samples);
  const boostedWav = normalizeWavVoiceClarity(quietWav);

  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.abs(boostedWav.readInt16LE(44 + i * 2) / 32768);
    sumSq += s * s;
    if (s > peak) peak = s;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  assert.ok(rms > 0.16 && rms < 0.3, `Expected strong clear RMS ~0.21, got ${rms.toFixed(3)}`);
  assert.ok(peak <= 0.95, `Expected no clipping, got peak ${peak.toFixed(3)}`);
});
