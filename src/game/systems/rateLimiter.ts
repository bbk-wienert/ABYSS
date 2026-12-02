/**
 * Allows at most `maxHz` acquisitions per second, based on timestamps passed in
 * by the caller (ms). Used for events that are triggered from outside the game
 * loop, e.g. loader progress.
 */
export interface RateLimiter {
  /** True if enough time has passed since the last successful acquisition. */
  tryAcquire(nowMs: number): boolean;
  /** Forgets the last acquisition; the next `tryAcquire` succeeds. */
  reset(): void;
}

export function createRateLimiter(maxHz: number): RateLimiter {
  if (!(maxHz > 0) || !Number.isFinite(maxHz)) {
    throw new RangeError(`maxHz must be a positive finite number, got ${String(maxHz)}`);
  }
  const minIntervalMs = 1000 / maxHz;
  let lastMs = Number.NEGATIVE_INFINITY;
  return {
    tryAcquire(nowMs: number): boolean {
      if (nowMs - lastMs < minIntervalMs) {
        return false;
      }
      lastMs = nowMs;
      return true;
    },
    reset(): void {
      lastMs = Number.NEGATIVE_INFINITY;
    },
  };
}
