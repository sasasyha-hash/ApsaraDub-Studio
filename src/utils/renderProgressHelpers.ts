export interface MonotonicProgressOptions {
  minIntervalMs?: number;
  minStepPct?: number;
  nowFn?: () => number;
}

export function createMonotonicProgressReporter(
  onProgress?: (pct: number) => void,
  isAborted?: () => boolean,
  options: MonotonicProgressOptions = {}
): (pct: number, force?: boolean) => void {
  const minIntervalMs = options.minIntervalMs ?? 120;
  const minStepPct = options.minStepPct ?? 4;
  const nowFn = options.nowFn ?? (() => performance.now());

  let maxEmittedPct = -1;
  let lastEmitAt = 0;

  return (pct: number, force = false) => {
    if (!onProgress || isAborted?.()) return;
    const rawClamped = Number.isFinite(pct)
      ? Math.min(100, Math.max(0, Math.round(pct)))
      : 0;
    const clamped =
      maxEmittedPct >= 0 ? Math.max(maxEmittedPct, rawClamped) : rawClamped;
    const now = nowFn();

    if (maxEmittedPct >= 0 && clamped === maxEmittedPct) {
      return;
    }

    if (
      force ||
      maxEmittedPct < 0 ||
      clamped === 100 ||
      now - lastEmitAt >= minIntervalMs ||
      clamped - maxEmittedPct >= minStepPct
    ) {
      maxEmittedPct = clamped;
      lastEmitAt = now;
      onProgress(clamped);
    }
  };
}

export function createMonotonicTimestampTracker() {
  let lastTsUs = -1;
  return {
    nextTimestampUs(rawTsUs: number): number {
      const clean =
        typeof rawTsUs === "number" && Number.isFinite(rawTsUs)
          ? Math.max(0, Math.round(rawTsUs))
          : 0;
      const safe = lastTsUs >= 0 ? Math.max(lastTsUs + 1, clean) : clean;
      lastTsUs = safe;
      return safe;
    },
    getLastTimestampUs(): number {
      return lastTsUs;
    },
  };
}

export function createDecoderTimestampNormalizer(
  frameDurationUs: number,
  minFrameStepUs = 26_000
) {
  const stepUs = Math.max(1000, Math.round(frameDurationUs));
  let baseTsUs: number | null = null;
  let offsetUs = 0;
  let lastRawRelUs = 0;
  let lastOutputUs = -1_000_000;
  let count = 0;

  return {
    push(rawTimestampUs: number): { accepted: boolean; normTsUs: number } {
      const cleanRaw =
        typeof rawTimestampUs === "number" && Number.isFinite(rawTimestampUs)
          ? rawTimestampUs
          : 0;
      if (baseTsUs === null) {
        baseTsUs = cleanRaw;
      }
      const rawRel = cleanRaw - baseTsUs;

      // Detect concatenated-segment timestamp resets or backward PTS jumps
      if (count > 0 && rawRel + offsetUs < lastOutputUs - 250_000) {
        offsetUs = lastOutputUs + stepUs - rawRel;
      } else if (count > 0 && rawRel < lastRawRelUs - 250_000) {
        offsetUs = lastOutputUs + stepUs - rawRel;
      }
      lastRawRelUs = rawRel;

      const normTsUs = Math.max(0, Math.round(rawRel + offsetUs));
      if (count > 0 && normTsUs - lastOutputUs < minFrameStepUs) {
        return { accepted: false, normTsUs };
      }
      lastOutputUs = normTsUs;
      count++;
      return { accepted: true, normTsUs };
    },
  };
}
