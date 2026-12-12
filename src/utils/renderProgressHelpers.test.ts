import test from "node:test";
import assert from "node:assert/strict";
import {
  createDecoderTimestampNormalizer,
  createMonotonicProgressReporter,
  createMonotonicTimestampTracker,
} from "./renderProgressHelpers";

test("createMonotonicProgressReporter never regresses on fallback/retry", () => {
  let fakeNow = 0;
  const emitted: number[] = [];
  const report = createMonotonicProgressReporter(
    (p) => emitted.push(p),
    () => false,
    { minIntervalMs: 100, minStepPct: 4, nowFn: () => fakeNow }
  );

  report(0, true);
  fakeNow += 200;
  report(10);
  fakeNow += 200;
  report(25);
  fakeNow += 200;
  report(45);

  // Simulate fallback Pass 2 restarting from 0% and 10%
  fakeNow += 200;
  report(0, true);
  fakeNow += 200;
  report(10);
  fakeNow += 200;
  report(30);
  fakeNow += 200;
  report(45);

  // Resume advancing beyond high-water mark
  fakeNow += 200;
  report(52);
  fakeNow += 200;
  report(100, true);

  assert.deepEqual(emitted, [0, 10, 25, 45, 52, 100]);
});

test("createMonotonicProgressReporter ignores updates after abort", () => {
  let aborted = false;
  const emitted: number[] = [];
  const report = createMonotonicProgressReporter(
    (p) => emitted.push(p),
    () => aborted
  );

  report(0, true);
  report(45, true);
  aborted = true;
  report(80, true);

  assert.deepEqual(emitted, [0, 45]);
});

test("createMonotonicTimestampTracker guarantees strictly increasing timestamps", () => {
  const tracker = createMonotonicTimestampTracker();
  assert.equal(tracker.nextTimestampUs(0), 0);
  assert.equal(tracker.nextTimestampUs(33_333), 33_333);
  // Out-of-order B-frame or duplicate timestamp is clamped strictly forward
  assert.equal(tracker.nextTimestampUs(33_333), 33_334);
  assert.equal(tracker.nextTimestampUs(16_000), 33_335);
  assert.equal(tracker.nextTimestampUs(66_666), 66_666);
});

test("createDecoderTimestampNormalizer continues smoothly across mid-video PTS resets", () => {
  const norm = createDecoderTimestampNormalizer(33_333, 26_000);

  // First segment: 0ms, 33ms, 66ms, ..., 1000ms
  const r0 = norm.push(1_000_000);
  assert.deepEqual(r0, { accepted: true, normTsUs: 0 });

  const r1 = norm.push(1_033_333);
  assert.deepEqual(r1, { accepted: true, normTsUs: 33_333 });

  // Too-close duplicate frame gets dropped cleanly
  const rDup = norm.push(1_040_000);
  assert.equal(rDup.accepted, false);

  const r2 = norm.push(15_000_000);
  assert.deepEqual(r2, { accepted: true, normTsUs: 14_000_000 });

  // Segment 2 PTS resets back to 0 at ~45% — must NOT drop remaining frames
  const rReset = norm.push(0);
  assert.equal(rReset.accepted, true);
  assert.ok(rReset.normTsUs > 14_000_000);

  const rAfterReset = norm.push(33_333);
  assert.equal(rAfterReset.accepted, true);
  assert.equal(rAfterReset.normTsUs, rReset.normTsUs + 33_333);
});
