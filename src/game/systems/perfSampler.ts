/** docs/TECHNICAL_ARCHITECTURE.md 9.2 – `perfStatsUpdated` at most 2 Hz. */
export const PERF_STATS_MAX_HZ = 2;

/**
 * Averages frame times over a fixed window (1 / maxHz seconds). `sample` returns
 * true once per completed window; `fps` and `frameTimeMs` then hold the averages
 * and `maxFrameTimeMs` the longest single frame of that window (P-M2: feed it
 * the unsmoothed `game.loop.rawDelta`). No allocations.
 */
export class PerfSampler {
  private readonly windowMs: number;
  private accumulatedMs = 0;
  private frames = 0;
  private averageFrameTimeMs = 0;
  private windowMaxMs = 0;
  private lastMaxFrameTimeMs = 0;

  constructor(maxHz: number = PERF_STATS_MAX_HZ) {
    if (!(maxHz > 0) || !Number.isFinite(maxHz)) {
      throw new RangeError(`maxHz must be a positive finite number, got ${String(maxHz)}`);
    }
    this.windowMs = 1000 / maxHz;
  }

  /** Average frame time of the last completed window in ms. */
  get frameTimeMs(): number {
    return this.averageFrameTimeMs;
  }

  /** Longest frame of the last completed window in ms. */
  get maxFrameTimeMs(): number {
    return this.lastMaxFrameTimeMs;
  }

  /** Average frames per second of the last completed window (rounded). */
  get fps(): number {
    return this.averageFrameTimeMs > 0 ? Math.round(1000 / this.averageFrameTimeMs) : 0;
  }

  reset(): void {
    this.accumulatedMs = 0;
    this.frames = 0;
    this.averageFrameTimeMs = 0;
    this.windowMaxMs = 0;
    this.lastMaxFrameTimeMs = 0;
  }

  /** Records one frame (raw, unclamped delta in ms). True when a window completed. */
  sample(deltaMs: number): boolean {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      return false;
    }
    this.accumulatedMs += deltaMs;
    this.frames += 1;
    if (deltaMs > this.windowMaxMs) {
      this.windowMaxMs = deltaMs;
    }
    if (this.accumulatedMs < this.windowMs) {
      return false;
    }
    this.averageFrameTimeMs = Math.round((this.accumulatedMs / this.frames) * 100) / 100;
    this.lastMaxFrameTimeMs = Math.round(this.windowMaxMs * 100) / 100;
    this.accumulatedMs = 0;
    this.frames = 0;
    this.windowMaxMs = 0;
    return true;
  }
}
