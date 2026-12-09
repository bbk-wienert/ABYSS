import type { PathId, RolledRarityId } from '@/shared/canon';
import { toContentRef, type RarityRules, type RelicDef, type RelicId } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import { ROLLED_RARITIES, rollRarity } from './rarity';
import type { OfferOption } from './types';

/*
 * Relic chest (PROGRESSION 2.8): per option a rarity is rolled (luck + source
 * bonus), then a relic of that rarity is drawn uniformly from the unlocked,
 * path-allowed, not owned relics that drop from relic chests. Missing rarity: next lower, then next higher.
 */

export interface RelicDrawRequest {
  readonly relics: readonly RelicDef[];
  readonly unlocked: ReadonlySet<RelicId>;
  readonly owned: ReadonlySet<RelicId>;
  readonly path: PathId;
  readonly optionCount: number;
  readonly luck: number;
  readonly luckBonus: number;
  readonly rarityRules: RarityRules;
}

/** Fallback order for a rolled rarity: itself, lower ones descending, higher ones ascending. */
function rarityOrder(rolled: RolledRarityId): RolledRarityId[] {
  const index = ROLLED_RARITIES.indexOf(rolled);
  return [rolled, ...ROLLED_RARITIES.slice(0, index).reverse(), ...ROLLED_RARITIES.slice(index + 1)];
}

/** Relic options of one chest; fewer if the pool runs out (never `corrupted`). */
export function drawRelicOptions(request: RelicDrawRequest, rng: Rng): OfferOption[] {
  const available = request.relics.filter((relic) => {
    return (
      relic.sources.includes('chest_relic') &&
      relic.rarity !== 'corrupted' &&
      request.unlocked.has(relic.id) &&
      !request.owned.has(relic.id) &&
      relic.paths.includes(request.path)
    );
  });
  const options: OfferOption[] = [];
  for (let slot = 0; slot < request.optionCount && available.length > 0; slot += 1) {
    const rolled = rollRarity(rng, request.luck, request.luckBonus, request.rarityRules);
    for (const rarity of rarityOrder(rolled)) {
      const matching = available.filter((relic) => relic.rarity === rarity);
      if (matching.length > 0) {
        const relic = rng.pick(matching);
        available.splice(available.indexOf(relic), 1);
        options.push({ type: 'relic', ref: toContentRef('relic', relic.id), relicId: relic.id, rarity });
        break;
      }
    }
  }
  return options;
}
