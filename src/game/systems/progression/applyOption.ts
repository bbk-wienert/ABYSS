import { SLOT_COUNTS } from '@/shared/canon';
import type { ContentRef, ProgressionRulesDef, SpecializationId } from '@/shared/content';
import type { RunBuild } from './runBuild';
import type { OfferOption, OwnedSlot, PoolEntry } from './types';

/*
 * Applies a chosen option to the build (PROGRESSION 2.4 step 4) and describes
 * what the scene has to do (equip, heal, count lightshards …).
 */

export type AppliedReward =
  | {
      readonly type: 'item_gained';
      readonly ref: ContentRef;
      readonly slot: OwnedSlot;
      readonly level: number;
      readonly isNew: boolean;
    }
  | { readonly type: 'evolved'; readonly from: ContentRef; readonly to: ContentRef; readonly level: number }
  | { readonly type: 'relic_gained'; readonly ref: ContentRef; readonly replaced?: ContentRef }
  | { readonly type: 'heal'; readonly maxHealthShare: number }
  /** Counted only in M2 (PROGRESSION 12); paid out from M3 on. */
  | { readonly type: 'lightshards'; readonly amount: number }
  | { readonly type: 'specialization'; readonly specializationId: SpecializationId }
  /** Reroll or banish: a new offer replaces the open one. */
  | { readonly type: 'offer_changed' };

/** Reward of a fallback option (no build change). */
export function rewardFor(option: Extract<OfferOption, { type: 'fallback' }>, rules: ProgressionRulesDef): AppliedReward {
  switch (option.fallbackId) {
    case 'fallback_heal':
      return { type: 'heal', maxHealthShare: rules.fallbacks.healShare };
    case 'fallback_shards':
      return { type: 'lightshards', amount: rules.fallbacks.lightshards };
    case 'fallback_relic_shards':
      return { type: 'lightshards', amount: rules.fallbacks.relicLightshards };
  }
}

export function applyChoiceOption(
  option: OfferOption,
  build: RunBuild,
  pool: ReadonlyMap<ContentRef, PoolEntry>,
  rules: ProgressionRulesDef,
  replaceRelicIndex?: number,
): AppliedReward {
  switch (option.type) {
    case 'fallback':
      return rewardFor(option, rules);
    case 'relic': {
      if (build.relics.length < SLOT_COUNTS.relic || replaceRelicIndex === undefined) {
        build.relics.push(option.ref);
        return { type: 'relic_gained', ref: option.ref };
      }
      const [replaced] = build.relics.splice(replaceRelicIndex, 1, option.ref);
      return { type: 'relic_gained', ref: option.ref, ...(replaced === undefined ? {} : { replaced }) };
    }
    case 'content':
      break;
  }
  if (option.kind === 'new') {
    const entry = pool.get(option.ref);
    const slot = entry?.slot ?? 'passive';
    build.add(option.ref, slot, entry?.maxLevel ?? 1, option.rarity);
    return { type: 'item_gained', ref: option.ref, slot, level: 1, isNew: true };
  }
  const item = build.find(option.targetRef ?? option.ref);
  if (item === undefined) {
    // Cannot happen for options from this system; ignore defensively.
    return { type: 'offer_changed' };
  }
  if (option.kind === 'evolution') {
    const from = item.ref;
    item.evolvedFrom = from;
    item.ref = option.ref;
    item.level = option.level;
    item.maxLevel = option.level;
    return { type: 'evolved', from, to: option.ref, level: option.level };
  }
  item.level = option.level;
  if (option.rarity !== undefined) {
    item.stageRarities.push(option.rarity);
  }
  return { type: 'item_gained', ref: item.ref, slot: item.slot, level: item.level, isNew: false };
}
