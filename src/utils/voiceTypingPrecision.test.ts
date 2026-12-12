import assert from "node:assert/strict";
import test from "node:test";
import {
  buildConversationalContextBundle,
  computeWordCountSmart,
  deduplicateBoundaryPhrases,
  evaluateVerbatimCoverage,
  extractTailContext,
  normalizeDialogueTurns,
  normalizeGlossaryTerms,
  planSilenceBoundaryWindows,
  polishConversationalKhmerLine,
} from "./voiceTypingPrecision";

test("normalizeGlossaryTerms splits mixed delimiters and deduplicates cleanly", () => {
  const terms = normalizeGlossaryTerms("ព្រះនាង, មេទ័ពលី，小美\nព្រះនាង; Emperor Wu");
  assert.deepEqual(terms, ["ព្រះនាង", "មេទ័ពលី", "小美", "Emperor Wu"]);
});

test("extractTailContext keeps trailing context without breaking mid-word", () => {
  const tail = extractTailContext(
    "ឃ្លាទីមួយនិយាយអំពីព្រះនាង។ ឃ្លាទីពីរនិយាយអំពីមេទ័ពលីដែលត្រឡប់មកវិញ",
    36
  );
  assert.ok(tail.length <= 36);
  assert.ok(tail.length > 0);
});

test("computeWordCountSmart counts Khmer, Chinese, and English words accurately", () => {
  assert.equal(computeWordCountSmart("Hello world today!"), 3);
  assert.equal(computeWordCountSmart("你好世界。"), 4);
  const kmCount = computeWordCountSmart("សួស្តី បងប្អូន ទាំងអស់គ្នា។");
  assert.ok(kmCount >= 3);
});

test("planSilenceBoundaryWindows snaps chunk cuts to lowest-energy silence valley", () => {
  const peaksPerSec = 10;
  const totalSec = 60;
  const peaks = new Array<number>(totalSec * peaksPerSec).fill(0.55);
  // Carve a silent pause around 24.5s..25.5s (bins 245..255)
  for (let b = 244; b <= 256; b++) {
    peaks[b] = 0.01;
  }
  const windows = planSilenceBoundaryWindows(peaks, peaksPerSec, totalSec, {
    targetChunkSec: 26,
    searchMarginSec: 4,
    padSec: 0.25,
  });
  assert.ok(windows.length >= 2);
  // First window endSec should snap near the silence valley ~25.0s + 0.25s pad
  assert.ok(windows[0].endSec >= 24.4 && windows[0].endSec <= 26.0);
  assert.ok(windows[0].valleyEnergy <= 0.02);
  // Second window starts slightly padded before cut so no word onset is clipped
  assert.ok(windows[1].startSec < windows[0].endSec);
});

test("deduplicateBoundaryPhrases removes duplicate boundary overlap without removing later repeats", () => {
  const existing = [
    { startSec: 1.0, endSec: 3.0, originalText: "你好，请问去哪里？" },
    { startSec: 23.0, endSec: 25.0, originalText: "我马上回来。" },
  ];
  const incoming = [
    { startSec: 24.8, endSec: 25.4, originalText: "我马上回来！" },
    { startSec: 26.0, endSec: 28.0, originalText: "不要走太远。" },
    { startSec: 40.0, endSec: 42.0, originalText: "我马上回来。" },
  ];
  const merged = deduplicateBoundaryPhrases(existing, incoming);
  assert.equal(merged.length, 4);
  assert.equal(merged[2].originalText, "不要走太远。");
  assert.equal(merged[3].originalText, "我马上回来。");
});

test("evaluateVerbatimCoverage flags significant word drops against prepass", () => {
  const pre = "Today we must inspect every single word carefully in this video clip without skipping";
  const good = evaluateVerbatimCoverage(pre, [
    "Today we must inspect every single word",
    "carefully in this video clip without skipping",
  ]);
  assert.equal(good.needsRecovery, false);
  assert.ok(good.coverageRatio >= 0.9);

  const dropped = evaluateVerbatimCoverage(pre, ["Today inspect clip"]);
  assert.equal(dropped.needsRecovery, true);
  assert.ok(dropped.coverageRatio < 0.58);
});

test("normalizeDialogueTurns and buildConversationalContextBundle cap and format recent turns", () => {
  const turns = normalizeDialogueTurns(
    [
      { speakerLabel: "S1", originalText: "Hello!", translatedText: "សួស្តី!" },
      { speakerLabel: "S2", originalText: "How are you?", translatedText: "តើបងសុខសប្បាយទេ?" },
      { originalText: "   " },
      { speakerLabel: "S1", originalText: "I am fine.", translatedText: "ខ្ញុំសុខសប្បាយទេ។" },
      { speakerLabel: "S2", originalText: "Let's go!", translatedText: "តោះពួកយើងទៅ!" },
      { speakerLabel: "S1", originalText: "Wait for me.", translatedText: "ចាំខ្ញុំផង។" },
    ],
    4
  );

  assert.equal(turns.length, 4);
  assert.equal(turns[0].originalText, "How are you?");
  assert.equal(turns[3].translatedText, "ចាំខ្ញុំផង។");

  const bundle = buildConversationalContextBundle(turns, "", "", 4);
  assert.equal(bundle.recentTurns.length, 4);
  assert.match(bundle.previousContext, /Wait for me\./);
  assert.match(bundle.previousTranslationContext, /ចាំខ្ញុំផង។/);
  assert.match(bundle.formattedDialogueTail, /\[S2\] "How are you\?" → "តើបងសុខសប្បាយទេ\?"/);
});

test("polishConversationalKhmerLine strips Thai leakage, normalizes spacing, and removes duplicate lead-in echoes", () => {
  const cleanedThai = polishConversationalKhmerLine("សួស្តីครับបងប្រុស  ។តើសុខសប្បាយទេ？");
  assert.doesNotMatch(cleanedThai, /[\u0E00-\u0E7F]/);
  assert.equal(cleanedThai, "សួស្តីបងប្រុស។ តើសុខសប្បាយទេ?");

  const trimmedEcho = polishConversationalKhmerLine(
    "តើបងសុខសប្បាយទេ ខ្ញុំមកដល់ហើយ។",
    "សួស្តី! តើបងសុខសប្បាយទេ"
  );
  assert.equal(trimmedEcho, "ខ្ញុំមកដល់ហើយ។");
});

