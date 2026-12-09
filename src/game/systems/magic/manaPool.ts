import { magicRules } from '@/data/abilities';

/*
 * Mana of the Arcane path (canon 8.4, MAGIC 1.3): 0–100, start 100, +5/s,
 * +1 per hit of the magic weapon (at most +5/s, token bucket), all gains
 * scaled by `resource_gain`. Game time only (`update(dt)`).
 */

export interface ManaRules {
  readonly max: number;
  readonly start: number;
  readonly regenPerSecond: number;
  readonly perMagicWeaponHit: number;
  readonly magicWeaponHitCapPerSecond: number;
}

/** Tolerance for float comparisons of mana amounts. */
const EPSILON = 1e-9;

export class ManaPool {
  readonly rules: ManaRules;
  private value: number;
  /** Hits that may still give mana (refills with the cap per second). */
  private hitBudget: number;

  constructor(rules: ManaRules = magicRules.mana) {
    this.rules = rules;
    this.value = rules.start;
    this.hitBudget = rules.magicWeaponHitCapPerSecond;
  }

  get current(): number {
    return this.value;
  }

  get max(): number {
    return this.rules.max;
  }

  /** Regeneration for `dt` game seconds. */
  update(dt: number, resourceGain: number): void {
    if (dt <= 0) {
      return;
    }
    this.add(this.rules.regenPerSecond * gainFactor(resourceGain) * dt);
    const cap = this.rules.magicWeaponHitCapPerSecond;
    this.hitBudget = Math.min(cap, this.hitBudget + cap * dt);
  }

  /** A hit of the magic weapon (not a tick). Returns the mana gained. */
  onMagicWeaponHit(resourceGain: number): number {
    if (this.hitBudget < 1 - EPSILON) {
      return 0;
    }
    this.hitBudget -= 1;
    const before = this.value;
    this.add(this.rules.perMagicWeaponHit * gainFactor(resourceGain));
    return this.value - before;
  }

  canPay(amount: number): boolean {
    return this.value + EPSILON >= amount;
  }

  /** Pays up to `amount` (never below 0); returns the amount paid. */
  pay(amount: number): number {
    const paid = Math.min(this.value, Math.max(0, amount));
    this.value -= paid;
    return paid;
  }

  add(amount: number): void {
    this.value = Math.min(this.rules.max, Math.max(0, this.value + amount));
  }

  reset(): void {
    this.value = this.rules.start;
    this.hitBudget = this.rules.magicWeaponHitCapPerSecond;
  }
}

function gainFactor(resourceGain: number): number {
  return 1 + Math.max(0, resourceGain);
}
