import type { EssenceOrbSize, EssenceRules, EssenceSourceId } from '@/shared/content';
import type { RegionId } from '@/shared/canon';

/*
 * Essence values, factors and orb merging (PROGRESSION_SYSTEM.md 2.1, 2.3).
 * Essence and XP are decimals internally; the UI shows them rounded down.
 */

/** 2.3.3 – time factor at the kill time (game seconds). */
export function essenceTimeMultiplier(gameSeconds: number, rules: EssenceRules): number {
  let factor = 1;
  for (const step of rules.timeMultipliers) {
    if (gameSeconds >= step.fromSecond) {
      factor = step.factor;
    }
  }
  return factor;
}

export function essenceRegionMultiplier(regionId: RegionId, rules: EssenceRules): number {
  return rules.regionMultipliers[regionId];
}

export interface EssenceDropContext {
  readonly gameSeconds: number;
  readonly regionId: RegionId;
  /** `revenant` drops the list of its original enemy times `revenantMultiplier`. */
  readonly isRevenant?: boolean;
}

/**
 * Essence orb values dropped by one kill (2.3.2). One value per orb; time and
 * region factor apply only to normal enemies and adds.
 */
export function essenceDropForKill(
  source: EssenceSourceId,
  context: EssenceDropContext,
  rules: EssenceRules,
): number[] {
  const drop = rules.drops[source];
  const factor = drop.scaled
    ? essenceTimeMultiplier(context.gameSeconds, rules) * essenceRegionMultiplier(context.regionId, rules)
    : 1;
  const copies = context.isRevenant === true ? rules.revenantMultiplier : 1;
  const values: number[] = [];
  for (let copy = 0; copy < copies; copy += 1) {
    for (const size of drop.orbs) {
      values.push(rules.orbValues[size] * factor);
    }
  }
  return values;
}

/** 2.1 – `xp_gained = essence × (1 + xp_gain)`, `xp_gain` capped at +100 %. */
export function essenceToXp(essence: number, xpGain: number, rules: EssenceRules): number {
  const gain = Math.min(Math.max(xpGain, 0), rules.xpGainCap);
  return essence * (1 + gain);
}

/** 2.1 – display size of an orb by its (merged) value. */
export function orbSizeForValue(value: number, rules: EssenceRules): EssenceOrbSize {
  if (value >= rules.sizeThresholds.large) {
    return 'large';
  }
  return value >= rules.sizeThresholds.medium ? 'medium' : 'small';
}

export interface OrbPosition {
  readonly x: number;
  readonly y: number;
}

/**
 * 2.1 – merging: with more than `mergeThreshold` orbs in the world a new orb
 * merges into the nearest orb within `mergeRadius`. Returns its index or -1
 * (spawn normally). The caller adds the value; essence is never lost.
 */
export function findMergeTarget(
  orbs: readonly OrbPosition[],
  x: number,
  y: number,
  rules: EssenceRules,
): number {
  if (orbs.length <= rules.mergeThreshold) {
    return -1;
  }
  let best = -1;
  let bestDistanceSq = rules.mergeRadius * rules.mergeRadius;
  orbs.forEach((orb, index) => {
    const dx = orb.x - x;
    const dy = orb.y - y;
    const distanceSq = dx * dx + dy * dy;
    if (distanceSq <= bestDistanceSq) {
      best = index;
      bestDistanceSq = distanceSq;
    }
  });
  return best;
}
