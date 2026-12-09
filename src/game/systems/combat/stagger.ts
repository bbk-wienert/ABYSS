import { COMBAT_RULES } from './combatRules';

/** Boss data the stagger meter needs (ENEMY_BOSS_DESIGN, COMBAT 7.6). */
export interface StaggerProfile {
  readonly threshold: number;
  /** Threshold factor after every stagger (default ×1.5). */
  readonly escalation?: number;
  /** Stagger duration in s (default 2.0). */
  readonly duration?: number;
}

const RULES = COMBAT_RULES.stagger;

/**
 * Stagger meter of one boss or region guardian (COMBAT_SYSTEM.md 7.6).
 *
 * - Points per hit: `stagger_power × stun chance` (expected value, no dice).
 * - Full meter → stagger for `duration`; with `staggerable = false` (critical
 *   attack, phase change) the meter stays full and the stagger starts as soon
 *   as the boss can be staggered again.
 * - After each stagger the meter drops to 0 and the threshold rises ×1.5
 *   (escalation, no lockout). No points while staggered.
 * - After 4 s without points the meter decays by 5 % of the threshold per s.
 *
 * Game time only (Q22); `update` must run every frame.
 */
export class StaggerMeter {
  private thresholdValue: number;
  private readonly escalation: number;
  private readonly duration: number;
  private pointsValue = 0;
  private staggerRemaining = 0;
  private sinceGain = 0;
  private staggerCountValue = 0;

  constructor(profile: StaggerProfile) {
    if (!(profile.threshold > 0)) {
      throw new RangeError('stagger threshold must be positive');
    }
    this.thresholdValue = profile.threshold;
    this.escalation = profile.escalation ?? RULES.defaultEscalation;
    this.duration = profile.duration ?? RULES.defaultDuration;
  }

  get points(): number {
    return this.pointsValue;
  }

  get threshold(): number {
    return this.thresholdValue;
  }

  get isStaggered(): boolean {
    return this.staggerRemaining > 0;
  }

  get staggerTimeLeft(): number {
    return this.staggerRemaining;
  }

  get staggerCount(): number {
    return this.staggerCountValue;
  }

  /** Meter full but waiting for a staggerable moment. */
  get isPending(): boolean {
    return !this.isStaggered && this.pointsValue >= this.thresholdValue;
  }

  /** Vulnerability bonus while staggered (+15 %, 4.5). */
  get vulnerability(): number {
    return this.isStaggered ? RULES.vulnerability : 0;
  }

  /** Adds points of one hit; ignored while staggered. */
  addPoints(points: number): void {
    if (this.isStaggered || !(points > 0)) {
      return;
    }
    this.pointsValue = Math.min(this.thresholdValue, this.pointsValue + points);
    this.sinceGain = 0;
  }

  /**
   * Advances the meter. `canStagger` is false during attacks flagged
   * `staggerable: false` and phase changes. Returns true in the frame a
   * stagger starts.
   */
  update(dt: number, canStagger: boolean): boolean {
    if (dt < 0) {
      return false;
    }
    if (this.staggerRemaining > 0) {
      this.staggerRemaining = Math.max(0, this.staggerRemaining - dt);
      return false;
    }
    if (this.pointsValue >= this.thresholdValue) {
      if (!canStagger) {
        return false;
      }
      this.staggerRemaining = this.duration;
      this.pointsValue = 0;
      this.thresholdValue *= this.escalation;
      this.staggerCountValue += 1;
      this.sinceGain = 0;
      return true;
    }
    this.sinceGain += dt;
    if (this.sinceGain > RULES.decayDelay && this.pointsValue > 0) {
      const decayTime = Math.min(dt, this.sinceGain - RULES.decayDelay);
      const decay = this.thresholdValue * RULES.decayShareOfThresholdPerSecond * decayTime;
      this.pointsValue = Math.max(0, this.pointsValue - decay);
    }
    return false;
  }
}

/** 7.6 – stagger points of one hit: `stagger_power × stun chance` (0 without `stun`). */
export function staggerPointsOfHit(staggerPower: number, stunChance: number): number {
  return stunChance > 0 ? staggerPower * Math.min(1, stunChance) : 0;
}
