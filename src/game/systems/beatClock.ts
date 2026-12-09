import type { BeatDef } from '@/shared/content';
import type { BeatInfo } from '@/shared/events';

/** Tolerance for beat times compared with game time summed from frame deltas. */
const TIME_EPSILON = 1e-9;

/**
 * Game-owned beat (TA 17.5): counts beats on GameClock game time, so pause,
 * dialogs and hit-stop hold it automatically. Beat `n` falls on game time
 * `n × 60 / bpm`; beat 0 is the start of the clock (game time 0).
 *
 * Usage per frame (allocation-free):
 * `for (let i = beat.nextBeat(now); i >= 0; i = beat.nextBeat(now)) { … }`
 * No Phaser import.
 */
export class BeatClock {
  readonly bpm: number;
  readonly beatsPerBar: number;
  /** Game seconds per beat. */
  readonly period: number;
  private nextIndex = 0;

  constructor(beat: BeatDef) {
    if (!(beat.bpm > 0) || !Number.isFinite(beat.bpm)) {
      throw new RangeError(`bpm must be a positive finite number, got ${String(beat.bpm)}`);
    }
    if (!Number.isInteger(beat.beatsPerBar) || beat.beatsPerBar < 1) {
      throw new RangeError(`beatsPerBar must be a positive integer, got ${String(beat.beatsPerBar)}`);
    }
    this.bpm = beat.bpm;
    this.beatsPerBar = beat.beatsPerBar;
    this.period = 60 / beat.bpm;
  }

  /** Index of the next beat that has not been reported yet. */
  get upcomingIndex(): number {
    return this.nextIndex;
  }

  /** Back to beat 0 at game time 0. */
  reset(): void {
    this.nextIndex = 0;
  }

  /**
   * Returns the index of the next beat reached by `gameTime` and consumes it,
   * or -1 when no further beat is due. Call until -1 (several beats per frame
   * only after unusually long frames).
   */
  nextBeat(gameTime: number): number {
    if (this.beatTime(this.nextIndex) > gameTime + TIME_EPSILON) {
      return -1;
    }
    const index = this.nextIndex;
    this.nextIndex += 1;
    return index;
  }

  /** Game time in s of beat `index`. */
  beatTime(index: number): number {
    return index * this.period;
  }

  /** 0-based position of beat `index` in its bar. */
  beatInBar(index: number): number {
    return index % this.beatsPerBar;
  }

  /**
   * `regionBeat` payload of beat `index` (new object per emit, ≤ 2 Hz). The
   * tempo includes the global time factor (`bpm × timeScale`, TA 17.5).
   */
  createBeatInfo(index: number, timeScale: number): BeatInfo {
    return {
      beatIndex: index,
      beatInBar: this.beatInBar(index),
      beatsPerBar: this.beatsPerBar,
      bpm: this.bpm * timeScale,
      gameTime: this.beatTime(index),
    };
  }
}
