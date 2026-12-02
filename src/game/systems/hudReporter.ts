import type { HudSnapshot } from '@/shared/events';
import type { RunState } from '@/shared/state';

/** docs/TECHNICAL_ARCHITECTURE.md 9.2 – `hudUpdated` at most 10 Hz. */
export const HUD_MAX_HZ = 10;

/**
 * Throttles HUD snapshots: at most `maxHz` per second and only when a displayed
 * (rounded) value changed. Allocates only when a snapshot is actually emitted.
 */
export class HudReporter {
  private readonly minIntervalSeconds: number;
  private secondsSinceEmit = 0;
  private isForced = true;
  // Last emitted (rounded) values.
  private health = 0;
  private maxHealth = 0;
  private level = 0;
  private xp = 0;
  private xpToNextLevel = 0;
  private elapsedSeconds = 0;
  private kills = 0;

  constructor(maxHz: number = HUD_MAX_HZ) {
    if (!(maxHz > 0) || !Number.isFinite(maxHz)) {
      throw new RangeError(`maxHz must be a positive finite number, got ${String(maxHz)}`);
    }
    this.minIntervalSeconds = 1 / maxHz;
  }

  /** Makes the next `update` emit regardless of interval and changes (e.g. at run start). */
  reset(): void {
    this.secondsSinceEmit = 0;
    this.isForced = true;
  }

  /**
   * Call once per frame. Returns a new snapshot when one should be sent,
   * otherwise `null`.
   */
  update(deltaSeconds: number, state: RunState, xpToNextLevel: number): HudSnapshot | null {
    this.secondsSinceEmit += deltaSeconds;
    if (!this.isForced && this.secondsSinceEmit < this.minIntervalSeconds) {
      return null;
    }
    // Display values are integers; rounding first avoids updates for decimals.
    const health = Math.ceil(state.health);
    const maxHealth = Math.ceil(state.maxHealth);
    const xp = Math.floor(state.xp);
    const elapsedSeconds = Math.floor(state.elapsedSeconds);
    const hasChanged =
      health !== this.health ||
      maxHealth !== this.maxHealth ||
      state.level !== this.level ||
      xp !== this.xp ||
      xpToNextLevel !== this.xpToNextLevel ||
      elapsedSeconds !== this.elapsedSeconds ||
      state.kills !== this.kills;
    if (!this.isForced && !hasChanged) {
      return null;
    }
    this.isForced = false;
    this.secondsSinceEmit = 0;
    this.health = health;
    this.maxHealth = maxHealth;
    this.level = state.level;
    this.xp = xp;
    this.xpToNextLevel = xpToNextLevel;
    this.elapsedSeconds = elapsedSeconds;
    this.kills = state.kills;
    return { health, maxHealth, level: state.level, xp, xpToNextLevel, elapsedSeconds, kills: state.kills };
  }
}
