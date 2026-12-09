import type { StatusEffectId } from '@/shared/canon';
import type { Rng } from '@/shared/utils';
import { magicRules, type MisfireId } from '@/data/abilities';

/*
 * Chaos roll (MAGIC 9.2): damage multiplier ×0.6–1.6 per cast, misfire 12 %
 * with a weighted side effect, random status from the chaos list. All rolls
 * use the injected run rng (seeded, reproducible).
 */

export type ChaosRules = typeof magicRules.chaos;

export class ChaosRoller {
  readonly rules: ChaosRules;
  private readonly rng: Rng;
  /** Factor of the next chaos cast after a `pent_surge` misfire. */
  private nextFactor = 1;

  constructor(rng: Rng, rules: ChaosRules = magicRules.chaos) {
    this.rng = rng;
    this.rules = rules;
  }

  /** Damage multiplier of one cast; ultimates use the narrowed range (MAGIC 1.6). */
  rollDamage(isUltimate: boolean): number {
    const min = isUltimate ? this.rules.ultimateRollMin : this.rules.rollMin;
    const max = isUltimate ? this.rules.ultimateRollMax : this.rules.rollMax;
    return min + this.rng.next() * (max - min);
  }

  /** Misfire of one cast or null. Ultimates never misfire. */
  rollMisfire(isUltimate: boolean): MisfireId | null {
    if (isUltimate || this.rng.next() >= this.rules.misfireChance) {
      return null;
    }
    return pickWeighted(this.rules.misfires, this.rng.next())?.id ?? null;
  }

  /** Random status of the chaos list (weighted). */
  rollStatus(): StatusEffectId {
    return pickWeighted(this.rules.statusList, this.rng.next())?.id ?? 'burn';
  }

  rollInt(min: number, max: number): number {
    return this.rng.nextInt(min, max);
  }

  rollChance(chance: number): boolean {
    return chance > 0 && this.rng.next() < chance;
  }

  /** Consumes the stored `pent_surge` factor (1 when none is stored). */
  takeSurge(): number {
    const factor = this.nextFactor;
    this.nextFactor = 1;
    return factor;
  }

  storeSurge(factor: number): void {
    this.nextFactor = factor;
  }

  reset(): void {
    this.nextFactor = 1;
  }
}

/** Picks an entry by weight with a roll in [0, 1). No allocation. */
export function pickWeighted<T extends { readonly weight: number }>(entries: readonly T[], roll: number): T | undefined {
  let total = 0;
  for (const entry of entries) {
    total += entry.weight;
  }
  let rest = roll * total;
  for (const entry of entries) {
    rest -= entry.weight;
    if (rest < 0) {
      return entry;
    }
  }
  return entries[entries.length - 1];
}
