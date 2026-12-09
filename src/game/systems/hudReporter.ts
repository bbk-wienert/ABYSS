import type { PathResourceId } from '@/shared/canon';
import type { HudSnapshot, ResonanceHitKind } from '@/shared/events';
import type { RunState } from '@/shared/state';

/**
 * C3 fields of `HudSnapshot` (TA 17.8). A reused, mutable object the run
 * systems fill every frame; the reporter rounds and compares.
 */
export class HudExtras {
  pathResourceId: PathResourceId = 'resolve';
  pathResource = 0;
  pathResourceMax = 100;
  pathResourceDecaying = false;
  resonanceLastHit: ResonanceHitKind | null = null;
  spark = 0;
  sparkMax = 100;
  manaWaitingMask = 0;
  lightshards = 0;
}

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
  private pathResourceId: PathResourceId | null = null;
  private pathResource = 0;
  private pathResourceMax = 0;
  private pathResourceDecaying = false;
  private resonanceLastHit: ResonanceHitKind | null = null;
  private spark = 0;
  private sparkMax = 0;
  private manaWaitingMask = 0;
  private lightshards = 0;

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
   * otherwise `null`. With `extras` the C3 fields are included.
   */
  update(deltaSeconds: number, state: RunState, xpToNextLevel: number, extras?: HudExtras): HudSnapshot | null {
    this.secondsSinceEmit += deltaSeconds;
    if (!this.isForced && this.secondsSinceEmit < this.minIntervalSeconds) {
      return null;
    }
    // Display values are integers; rounding first avoids updates for decimals.
    const health = Math.ceil(state.health);
    const maxHealth = Math.ceil(state.maxHealth);
    const xp = Math.floor(state.xp);
    const elapsedSeconds = Math.floor(state.elapsedSeconds);
    let hasChanged =
      health !== this.health ||
      maxHealth !== this.maxHealth ||
      state.level !== this.level ||
      xp !== this.xp ||
      xpToNextLevel !== this.xpToNextLevel ||
      elapsedSeconds !== this.elapsedSeconds ||
      state.kills !== this.kills;
    if (extras !== undefined) {
      hasChanged = hasChanged || this.extrasChanged(extras);
    }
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
    const base = { health, maxHealth, level: state.level, xp, xpToNextLevel, elapsedSeconds, kills: state.kills };
    if (extras === undefined) {
      return base;
    }
    this.storeExtras(extras);
    return {
      ...base,
      pathResourceId: extras.pathResourceId,
      pathResource: this.pathResource,
      pathResourceMax: this.pathResourceMax,
      pathResourceDecaying: this.pathResourceDecaying,
      ...(this.resonanceLastHit === null ? {} : { resonanceLastHit: this.resonanceLastHit }),
      spark: this.spark,
      sparkMax: this.sparkMax,
      manaWaitingMask: this.manaWaitingMask,
      lightshards: this.lightshards,
    };
  }

  private extrasChanged(extras: HudExtras): boolean {
    return (
      extras.pathResourceId !== this.pathResourceId ||
      Math.floor(extras.pathResource) !== this.pathResource ||
      Math.floor(extras.pathResourceMax) !== this.pathResourceMax ||
      extras.pathResourceDecaying !== this.pathResourceDecaying ||
      (extras.pathResourceId === 'resonance' ? extras.resonanceLastHit : null) !== this.resonanceLastHit ||
      Math.floor(extras.spark) !== this.spark ||
      Math.floor(extras.sparkMax) !== this.sparkMax ||
      extras.manaWaitingMask !== this.manaWaitingMask ||
      Math.floor(extras.lightshards) !== this.lightshards
    );
  }

  private storeExtras(extras: HudExtras): void {
    this.pathResourceId = extras.pathResourceId;
    this.pathResource = Math.floor(extras.pathResource);
    this.pathResourceMax = Math.floor(extras.pathResourceMax);
    this.pathResourceDecaying = extras.pathResourceDecaying;
    this.resonanceLastHit = extras.pathResourceId === 'resonance' ? extras.resonanceLastHit : null;
    this.spark = Math.floor(extras.spark);
    this.sparkMax = Math.floor(extras.sparkMax);
    this.manaWaitingMask = extras.manaWaitingMask;
    this.lightshards = Math.floor(extras.lightshards);
  }
}
