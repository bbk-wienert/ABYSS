import { DEFAULT_TIME_SCALE } from '@/shared/canon';
import { MAX_DELTA_SECONDS } from './frameTime';

export interface GameClockOptions {
  /** Global time factor (canon 2.4); defaults to `DEFAULT_TIME_SCALE`. */
  readonly timeScale?: number;
  /** Largest real step in seconds that is turned into game time (TA 17.4, proposal 0.1 s). */
  readonly maxStepSeconds?: number;
}

/**
 * The single time source for game logic (docs/TECHNICAL_ARCHITECTURE.md 17.4).
 * Call `advance(rawDeltaMs)` once per frame; everything with gameplay effect
 * reads `dt` (game seconds of this frame) and `now` (game seconds since reset).
 *
 * - `dt = 0` while paused or during an active hit-stop.
 * - Otherwise `dt = min(realDelta, maxStep) × timeScale`.
 * - A hit-stop runs in **real** time (not scaled) and does not stack: the
 *   longer remaining duration wins. The part of a frame after the hit-stop
 *   ended still becomes game time.
 *
 * No Phaser import, no allocations.
 */
export class GameClock {
  private readonly maxStepSeconds: number;
  private scale: number;
  private nowSeconds = 0;
  private dtSeconds = 0;
  private hitStopRemaining = 0;
  private paused = false;
  private hitStopEnabled = true;

  constructor(options: GameClockOptions = {}) {
    const maxStep = options.maxStepSeconds ?? MAX_DELTA_SECONDS;
    if (!(maxStep > 0) || !Number.isFinite(maxStep)) {
      throw new RangeError(`maxStepSeconds must be a positive finite number, got ${String(maxStep)}`);
    }
    this.maxStepSeconds = maxStep;
    this.scale = validateTimeScale(options.timeScale ?? DEFAULT_TIME_SCALE);
  }

  /** Game seconds since the last `reset`. */
  get now(): number {
    return this.nowSeconds;
  }

  /** Game seconds of the last `advance` call. */
  get dt(): number {
    return this.dtSeconds;
  }

  get timeScale(): number {
    return this.scale;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  /** True while a hit-stop freezes game time. */
  get isHitStopped(): boolean {
    return this.hitStopRemaining > 0;
  }

  /** Remaining hit-stop in real seconds. */
  get hitStopRemainingSeconds(): number {
    return this.hitStopRemaining;
  }

  /** Back to time 0, running, no hit-stop. Time scale and the hit-stop setting are kept. */
  reset(): void {
    this.nowSeconds = 0;
    this.dtSeconds = 0;
    this.hitStopRemaining = 0;
    this.paused = false;
  }

  setTimeScale(timeScale: number): void {
    this.scale = validateTimeScale(timeScale);
  }

  /** Setting `hit_stop` (COMBAT C5): when off, `hitStop` does nothing. */
  setHitStopEnabled(isEnabled: boolean): void {
    this.hitStopEnabled = isEnabled;
    if (!isEnabled) {
      this.hitStopRemaining = 0;
    }
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  /** Freezes game time for `durationSeconds` real seconds; the longer remaining duration wins. */
  hitStop(durationSeconds: number): void {
    if (!this.hitStopEnabled || !(durationSeconds > 0) || !Number.isFinite(durationSeconds)) {
      return;
    }
    if (durationSeconds > this.hitStopRemaining) {
      this.hitStopRemaining = durationSeconds;
    }
  }

  /** Advances by one frame of `rawDeltaMs` real milliseconds and returns `dt` in game seconds. */
  advance(rawDeltaMs: number): number {
    let real = Number.isFinite(rawDeltaMs) && rawDeltaMs > 0 ? rawDeltaMs / 1000 : 0;
    if (real > this.maxStepSeconds) {
      real = this.maxStepSeconds;
    }
    if (this.paused) {
      this.dtSeconds = 0;
      return 0;
    }
    if (this.hitStopRemaining > 0) {
      if (real <= this.hitStopRemaining) {
        this.hitStopRemaining -= real;
        real = 0;
      } else {
        real -= this.hitStopRemaining;
        this.hitStopRemaining = 0;
      }
    }
    const dt = real * this.scale;
    this.dtSeconds = dt;
    this.nowSeconds += dt;
    return dt;
  }
}

function validateTimeScale(timeScale: number): number {
  if (!(timeScale > 0) || !Number.isFinite(timeScale)) {
    throw new RangeError(`timeScale must be a positive finite number, got ${String(timeScale)}`);
  }
  return timeScale;
}
