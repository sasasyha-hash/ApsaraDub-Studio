export interface CueTimeSpan {
  startSec: number;
  endSec: number;
}

/**
 * Computes a clamped [0..1] scaleX progress ratio so progress bars can animate
 * via GPU-composited transforms instead of triggering per-frame layout widths.
 */
export function computeScaleXProgress(
  currentTimeSec: number,
  durationSec: number
): number {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;
  if (!Number.isFinite(currentTimeSec) || currentTimeSec <= 0) return 0;
  const ratio = currentTimeSec / durationSec;
  if (ratio >= 1) return 1;
  return Number(ratio.toFixed(4));
}

/**
 * Throttles high-frequency DOM/input telemetry updates (like timecode strings and
 * <input type="range"> values) to ~20Hz while allowing immediate updates on seek/pause.
 */
export function shouldUpdateThrottledUi(
  lastUpdateAtMs: number,
  nowMs: number,
  minIntervalMs = 50,
  forceImmediate = false
): boolean {
  if (forceImmediate) return true;
  if (!Number.isFinite(lastUpdateAtMs) || lastUpdateAtMs <= 0) return true;
  return nowMs - lastUpdateAtMs >= minIntervalMs;
}

export interface BgmResyncCheckParams {
  isPlaying: boolean;
  useBgmOnly: boolean;
  hasBgmUrl: boolean;
  isBgmPaused: boolean;
  bgmTimeSec: number;
  videoTimeSec: number;
  lastSeekAtMs: number;
  nowMs: number;
  driftThresholdSec?: number;
  seekCooldownMs?: number;
}

/**
 * Decides whether the Clean BGM <audio> element should seek to re-align with <video>,
 * guarding against micro-drift seek thrashing during smooth playback.
 */
export function shouldResyncBgmTrack(params: BgmResyncCheckParams): boolean {
  const {
    isPlaying,
    useBgmOnly,
    hasBgmUrl,
    isBgmPaused,
    bgmTimeSec,
    videoTimeSec,
    lastSeekAtMs,
    nowMs,
    driftThresholdSec = 0.45,
    seekCooldownMs = 1800,
  } = params;

  if (!isPlaying || !useBgmOnly || !hasBgmUrl || isBgmPaused) {
    return false;
  }
  if (lastSeekAtMs > 0 && nowMs - lastSeekAtMs < seekCooldownMs) {
    return false;
  }
  if (!Number.isFinite(bgmTimeSec) || !Number.isFinite(videoTimeSec)) {
    return false;
  }
  return Math.abs(bgmTimeSec - videoTimeSec) > driftThresholdSec;
}

/**
 * Marks which waveform peak bins fall inside any dialogue cue in O(N + M log M)
 * instead of scanning every cue per peak in O(N * M).
 */
export function computePeakCueOccupancy(
  peakCount: number,
  peaksPerSec: number,
  cues: readonly CueTimeSpan[]
): Uint8Array {
  const safeCount = Math.max(0, Math.floor(peakCount));
  const mask = new Uint8Array(safeCount);
  if (safeCount === 0 || peaksPerSec <= 0 || cues.length === 0) {
    return mask;
  }

  const sorted = [...cues]
    .filter(
      (c) =>
        Number.isFinite(c.startSec) &&
        Number.isFinite(c.endSec) &&
        c.endSec >= c.startSec
    )
    .sort((a, b) => a.startSec - b.startSec);

  let cueIdx = 0;
  for (let i = 0; i < safeCount; i++) {
    const t = i / peaksPerSec;
    while (cueIdx < sorted.length && sorted[cueIdx].endSec < t) {
      cueIdx++;
    }
    if (cueIdx < sorted.length && t >= sorted[cueIdx].startSec && t <= sorted[cueIdx].endSec) {
      mask[i] = 1;
    }
  }
  return mask;
}

/**
 * Cooperative time-slice check for heavy CPU loops (such as waveform/WAV analysis)
 * so video decoding and user interaction remain responsive right after upload.
 */
export function shouldYieldMainThread(
  lastYieldAtMs: number,
  nowMs: number,
  budgetMs = 12
): boolean {
  if (!Number.isFinite(lastYieldAtMs) || lastYieldAtMs <= 0) return false;
  return nowMs - lastYieldAtMs >= budgetMs;
}
