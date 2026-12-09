import type { FallbackRewardId } from '@/shared/canon';
import type { ProgressionRulesDef, RelicId } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import { buildCandidates, hasFreeSlot, readyEvolutions, type CandidateContext, type ContentOption } from './candidates';
import { drawContentOptions, pickWeighted, withFallbacks, type DrawGuarantees } from './drawOffer';
import { rollRarity } from './rarity';
import { drawRelicOptions } from './relicOffer';
import type { ProgressionContent, OfferOption, OfferSource } from './types';

/*
 * Builds the options of one offer (PROGRESSION 2.5, 2.6, 2.8). Random numbers
 * come from the dedicated offer stream; `luck` only shifts rarity rolls.
 */

const UPGRADE_FALLBACKS: readonly FallbackRewardId[] = ['fallback_heal', 'fallback_shards'];

export interface OfferFactoryContext extends CandidateContext {
  readonly source: OfferSource;
  readonly content: ProgressionContent;
  readonly optionCount: number;
  readonly luck: number;
  readonly rng: Rng;
  /** G3 state: level-up offers in a row without a new weapon. */
  readonly offersWithoutNewWeapon: number;
  readonly unlockedRelics: ReadonlySet<RelicId>;
}

function guaranteesFor(context: OfferFactoryContext): DrawGuarantees {
  const { guarantees } = context.rules;
  if (context.source !== 'level_up') {
    // Elite chest: G2 applies, a ready evolution has priority (2.8).
    return { buildUp: false, ownedStage: true, newWeapon: false };
  }
  return {
    buildUp: context.level <= guarantees.buildUpMaxLevel,
    ownedStage: true,
    newWeapon:
      context.offersWithoutNewWeapon >= guarantees.weaponPityOffers &&
      context.level < guarantees.weaponPityBelowLevel &&
      hasFreeSlot('weapon', context),
  };
}

function luckBonus(source: OfferSource, rules: ProgressionRulesDef): number {
  if (source === 'chest_elite') return rules.chests.eliteLuckBonus;
  return source === 'chest_relic' ? rules.chests.relicLuckBonus : 0;
}

/** Rolls the rarity of every passive option (2.5.7); one random number each. */
function withPassiveRarities(options: readonly ContentOption[], context: OfferFactoryContext): ContentOption[] {
  const bonus = luckBonus(context.source, context.rules);
  return options.map((option) => {
    if (option.kind === 'evolution' || context.pool.get(option.ref)?.slot !== 'passive') {
      return option;
    }
    return { ...option, rarity: rollRarity(context.rng, context.luck, bonus, context.rules.rarity) };
  });
}

function relicOptions(context: OfferFactoryContext, count: number, exclude: ReadonlySet<string>): OfferOption[] {
  const owned = new Set<RelicId>();
  for (const ref of context.build.relics) owned.add(ref.slice('relic:'.length) as RelicId);
  for (const ref of exclude) owned.add(ref.slice('relic:'.length) as RelicId);
  return drawRelicOptions(
    {
      relics: context.content.relics,
      unlocked: context.unlockedRelics,
      owned,
      path: context.profile.path,
      optionCount: count,
      luck: context.luck,
      luckBonus: luckBonus('chest_relic', context.rules),
      rarityRules: context.rules.rarity,
    },
    context.rng,
  );
}

/** All options of a new offer (or of a reroll, via `rerollPrevious` in the context). */
export function createOfferOptions(context: OfferFactoryContext): OfferOption[] {
  if (context.source === 'chest_relic') {
    const options = relicOptions(context, context.optionCount, new Set());
    return options.length > 0 ? options : [{ type: 'fallback', fallbackId: 'fallback_relic_shards' }];
  }
  const drawn = drawContentOptions(
    {
      candidates: buildCandidates(context),
      evolutions: readyEvolutions(context),
      optionCount: context.optionCount,
      maxEvolutions: context.rules.offer.maxEvolutionsPerOffer,
      maxSameCategory: context.rules.guarantees.maxSameCategory,
      guarantees: guaranteesFor(context),
    },
    context.rng,
  );
  return withFallbacks(withPassiveRarities(drawn, context), context.optionCount, UPGRADE_FALLBACKS);
}

/**
 * 2.6 `banish` – draws one replacement for the banished place, excluding all
 * options still shown. Returns undefined if nothing is left.
 */
export function drawReplacementOption(
  context: OfferFactoryContext,
  shown: readonly OfferOption[],
): OfferOption | undefined {
  const shownRefs = new Set<string>(shown.flatMap((option) => (option.type === 'fallback' ? [] : [option.ref])));
  if (context.source === 'chest_relic') {
    return relicOptions(context, 1, shownRefs)[0];
  }
  const candidates = buildCandidates(context).filter((candidate) => !shownRefs.has(candidate.option.ref));
  const picked = pickWeighted(context.rng, candidates, (candidate) => candidate.weight);
  if (picked !== undefined) {
    return withPassiveRarities([picked.option], context)[0];
  }
  const fallbackId = UPGRADE_FALLBACKS.find(
    (id) => !shown.some((option) => option.type === 'fallback' && option.fallbackId === id),
  );
  return fallbackId === undefined ? undefined : { type: 'fallback', fallbackId };
}
