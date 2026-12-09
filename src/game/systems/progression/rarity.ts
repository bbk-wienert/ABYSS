import { ROLLED_RARITY_IDS, type RolledRarityId } from '@/shared/canon';
import type { RarityRules } from '@/shared/content';
import type { Rng } from '@/shared/utils';

/** Rolled rarities from low to high (canon 8.9; `corrupted` is never rolled). */
export const ROLLED_RARITIES: readonly RolledRarityId[] = ROLLED_RARITY_IDS;

/** 2.5.8 – `L = min(maxEffectiveLuck, luck + sourceBonus)`. */
export function effectiveLuck(luck: number, sourceBonus: number, rules: RarityRules): number {
  return Math.min(rules.maxEffectiveLuck, Math.max(0, luck + sourceBonus));
}

/** 2.5.8 – weight per rarity for the effective luck `L`. */
export function rarityWeights(effective: number, rules: RarityRules): Record<RolledRarityId, number> {
  const weight = (rarity: RolledRarityId): number => {
    const rule = rules.weights[rarity];
    return rule.base * (1 + (rule.luckScale * effective) / rules.luckDivisor);
  };
  return { common: weight('common'), rare: weight('rare'), epic: weight('epic'), legendary: weight('legendary') };
}

/** Rolls one rarity. Consumes exactly one random number (luck never shifts the stream). */
export function rollRarity(rng: Rng, luck: number, sourceBonus: number, rules: RarityRules): RolledRarityId {
  const weights = rarityWeights(effectiveLuck(luck, sourceBonus, rules), rules);
  const total = ROLLED_RARITIES.reduce((sum, rarity) => sum + weights[rarity], 0);
  let roll = rng.next() * total;
  for (const rarity of ROLLED_RARITIES) {
    roll -= weights[rarity];
    if (roll < 0) {
      return rarity;
    }
  }
  return 'legendary';
}
