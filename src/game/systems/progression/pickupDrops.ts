import type { BonusDropRules, ChanceDropRule } from '@/shared/content';
import type { RegionId } from '@/shared/canon';
import type { Rng } from '@/shared/utils';

/*
 * Pickups besides essence on a normal kill (PROGRESSION 2.1): lightshards,
 * heal vials and spark lures. Chances × (1 + luck / luckDivisor).
 */

export interface KillDrops {
  /** Lightshards dropped (already × region factor, at least 1). */
  readonly lightshards: number;
  readonly healVial: boolean;
  readonly sparkLure: boolean;
}

const NO_DROPS: KillDrops = { lightshards: 0, healVial: false, sparkLure: false };

/** Lightshards of one pickup in a region (× factor, rounded, at least 1). */
export function lightshardsPerPickup(regionId: RegionId, rules: BonusDropRules): number {
  return Math.max(1, Math.round(rules.lightshardRegionFactors[regionId]));
}

/** Rolls the bonus drops of normal kills; remembers the minimum intervals. */
export class KillDropRoller {
  private readonly rng: Rng;
  private readonly rules: BonusDropRules;
  private lastHealVial = Number.NEGATIVE_INFINITY;
  private lastSparkLure = Number.NEGATIVE_INFINITY;

  constructor(rng: Rng, rules: BonusDropRules) {
    this.rng = rng;
    this.rules = rules;
  }

  /** Always consumes three random numbers, so drop luck never shifts later rolls. */
  roll(gameSeconds: number, luck: number, regionId: RegionId): KillDrops {
    const luckFactor = 1 + Math.max(0, luck) / this.rules.luckDivisor;
    const shard = this.rng.next() < this.rules.lightshard.chance * luckFactor;
    const heal = this.passes(this.rules.healVial, luckFactor, gameSeconds, this.lastHealVial);
    const lure = this.passes(this.rules.sparkLure, luckFactor, gameSeconds, this.lastSparkLure);
    if (!shard && !heal && !lure) {
      return NO_DROPS;
    }
    if (heal) {
      this.lastHealVial = gameSeconds;
    }
    if (lure) {
      this.lastSparkLure = gameSeconds;
    }
    return {
      lightshards: shard ? lightshardsPerPickup(regionId, this.rules) : 0,
      healVial: heal,
      sparkLure: lure,
    };
  }

  private passes(rule: ChanceDropRule, luckFactor: number, now: number, last: number): boolean {
    const hit = this.rng.next() < rule.chance * luckFactor;
    return hit && now - last >= rule.minIntervalSeconds;
  }
}
