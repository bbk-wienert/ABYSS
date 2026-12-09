import { COMBAT_CANON_LIMITS } from '@/shared/canon';
import { COMBAT_RULES } from './combatRules';

/*
 * Knockback and pull (COMBAT_SYSTEM.md 7.5, 12.1 `pull`, canon 8.6).
 * Enemies never knock the player back; pulls on the player are telegraphed,
 * at most 120 u/s per source and in sum, and while slowed at most 60 % of the
 * current player speed.
 */

/** Receives the resulting impulse: velocity in u/s for `duration` game seconds. */
export type ImpulseSink = (target: number, velocityX: number, velocityY: number, duration: number) => void;

/**
 * Knockback budget per enemy: at most one impulse per 0.25 s; of all impulses
 * of one frame the strongest wins. `knockback_resist` 1 (bosses) = immune.
 */
export class KnockbackBudget {
  private readonly pendingStrength: Float64Array;
  private readonly pendingX: Float64Array;
  private readonly pendingY: Float64Array;
  private readonly lastImpulse: Float64Array;
  private readonly pendingList: Int32Array;
  private pendingCount = 0;

  constructor(capacity: number) {
    this.pendingStrength = new Float64Array(capacity);
    this.pendingX = new Float64Array(capacity);
    this.pendingY = new Float64Array(capacity);
    this.lastImpulse = new Float64Array(capacity).fill(Number.NEGATIVE_INFINITY);
    this.pendingList = new Int32Array(capacity);
  }

  /** Queues a knockback of `force` u along (dirX, dirY) after resistance. */
  push(target: number, force: number, resist: number, dirX: number, dirY: number): void {
    if (target < 0 || target >= this.pendingStrength.length) {
      return;
    }
    const strength = force * (1 - Math.min(1, Math.max(0, resist)));
    if (!(strength > 0)) {
      return;
    }
    const length = Math.hypot(dirX, dirY);
    const current = this.pendingStrength[target] ?? 0;
    if (current === 0) {
      this.pendingList[this.pendingCount] = target;
      this.pendingCount += 1;
    }
    if (strength > current) {
      this.pendingStrength[target] = strength;
      this.pendingX[target] = length > 0 ? dirX / length : 1;
      this.pendingY[target] = length > 0 ? dirY / length : 0;
    }
  }

  /** Applies the strongest pending impulse per target if the budget allows. */
  flush(now: number, sink: ImpulseSink): void {
    const duration = COMBAT_RULES.knockback.impulseDuration;
    for (let index = 0; index < this.pendingCount; index += 1) {
      const target = this.pendingList[index] ?? -1;
      const strength = this.pendingStrength[target] ?? 0;
      this.pendingStrength[target] = 0;
      if (now - (this.lastImpulse[target] ?? Number.NEGATIVE_INFINITY) < COMBAT_RULES.knockback.budgetInterval - 1e-9) {
        continue;
      }
      this.lastImpulse[target] = now;
      const speed = strength / duration;
      sink(target, (this.pendingX[target] ?? 0) * speed, (this.pendingY[target] ?? 0) * speed, duration);
    }
    this.pendingCount = 0;
  }

  /** Forgets the budget of a target (despawn, slot reuse). */
  reset(target: number): void {
    if (target >= 0 && target < this.lastImpulse.length) {
      this.lastImpulse[target] = Number.NEGATIVE_INFINITY;
      this.pendingStrength[target] = 0;
    }
  }
}

/** Pull strength on an enemy after resistance; bosses (resist 1) are immune. */
export function enemyPullSpeed(strength: number, knockbackResist: number): number {
  return Math.max(0, strength) * (1 - Math.min(1, Math.max(0, knockbackResist)));
}

/**
 * Sums the pulls on the player within one frame and applies the canon caps:
 * each source ≤ 120 u/s, the sum ≤ 120 u/s, and while the player is slowed
 * the sum ≤ 60 % of the current speed. Movement input stays effective.
 */
export class PlayerPullAccumulator {
  private sumX = 0;
  private sumY = 0;
  /** Resulting velocity of the last `resolve`. */
  velocityX = 0;
  velocityY = 0;

  add(dirX: number, dirY: number, strength: number): void {
    const length = Math.hypot(dirX, dirY);
    if (!(length > 0) || !(strength > 0)) {
      return;
    }
    const speed = Math.min(strength, COMBAT_CANON_LIMITS.playerPullMaxSpeed);
    this.sumX += (dirX / length) * speed;
    this.sumY += (dirY / length) * speed;
  }

  /** Caps the frame's sum and clears it. `currentSpeed` is the player's speed after slows. */
  resolve(currentSpeed: number, isSlowed: boolean): void {
    let cap: number = COMBAT_CANON_LIMITS.playerPullMaxSpeed;
    if (isSlowed) {
      cap = Math.min(cap, Math.max(0, currentSpeed) * COMBAT_CANON_LIMITS.playerPullMaxShareOfCurrentSpeed);
    }
    const length = Math.hypot(this.sumX, this.sumY);
    const scale = length > cap && length > 0 ? cap / length : 1;
    this.velocityX = this.sumX * scale;
    this.velocityY = this.sumY * scale;
    this.sumX = 0;
    this.sumY = 0;
  }
}
