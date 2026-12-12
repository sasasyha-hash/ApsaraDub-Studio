import test from "node:test";
import assert from "node:assert/strict";
import {
  computePeakCueOccupancy,
  computeScaleXProgress,
  shouldResyncBgmTrack,
  shouldUpdateThrottledUi,
  shouldYieldMainThread,
} from "./playbackSyncHelpers";

test("computeScaleXProgress clamps within [0, 1] cleanly", () => {
  assert.equal(computeScaleXProgress(0, 12), 0);
  assert.equal(computeScaleXProgress(-2, 12), 0);
  assert.equal(computeScaleXProgress(6, 12), 0.5);
  assert.equal(computeScaleXProgress(15, 12), 1);
  assert.equal(computeScaleXProgress(4, 0), 0);
  assert.equal(computeScaleXProgress(Number.NaN, 10), 0);
});

test("shouldUpdateThrottledUi limits high-frequency updates unless forced", () => {
  assert.equal(shouldUpdateThrottledUi(0, 100, 50, false), true);
  assert.equal(shouldUpdateThrottledUi(100, 120, 50, false), false);
  assert.equal(shouldUpdateThrottledUi(100, 150, 50, false), true);
  assert.equal(shouldUpdateThrottledUi(100, 105, 50, true), true);
});

test("shouldResyncBgmTrack guards against seek thrashing within cooldown and threshold", () => {
  const base = {
    isPlaying: true,
    useBgmOnly: true,
    hasBgmUrl: true,
    isBgmPaused: false,
    bgmTimeSec: 3.0,
    videoTimeSec: 3.2,
    lastSeekAtMs: 0,
    nowMs: 5000,
  };
  // Within default 0.45s drift tolerance -> no seek
  assert.equal(shouldResyncBgmTrack(base), false);

  // Beyond drift tolerance and outside cooldown -> resync
  assert.equal(
    shouldResyncBgmTrack({ ...base, videoTimeSec: 3.8 }),
    true
  );

  // Within 1800ms cooldown -> skip resync
  assert.equal(
    shouldResyncBgmTrack({
      ...base,
      videoTimeSec: 4.5,
      lastSeekAtMs: 4200,
      nowMs: 5000,
    }),
    false
  );

  // Paused or not using BGM -> never resync
  assert.equal(
    shouldResyncBgmTrack({ ...base, videoTimeSec: 6.0, useBgmOnly: false }),
    false
  );
  assert.equal(
    shouldResyncBgmTrack({ ...base, videoTimeSec: 6.0, isBgmPaused: true }),
    false
  );
});

test("computePeakCueOccupancy matches unsorted overlapping cues accurately", () => {
  const cues = [
    { startSec: 2.0, endSec: 3.0 },
    { startSec: 0.5, endSec: 1.0 },
    { startSec: 0.8, endSec: 1.5 },
  ];
  // peaksPerSec = 2 -> t = 0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5
  const mask = computePeakCueOccupancy(8, 2, cues);
  assert.deepEqual(Array.from(mask), [0, 1, 1, 1, 1, 1, 1, 0]);
});

test("shouldYieldMainThread respects frame time budget", () => {
  assert.equal(shouldYieldMainThread(0, 100, 12), false);
  assert.equal(shouldYieldMainThread(100, 108, 12), false);
  assert.equal(shouldYieldMainThread(100, 112, 12), true);
});
