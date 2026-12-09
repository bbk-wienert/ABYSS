import { progressionRules } from '@/data';
import { SLOT_COUNTS, type FallbackRewardId, type RarityId } from '@/shared/canon';
import type { ContentRegistry, WeaponDef } from '@/shared/content';
import type { LevelUpOffer, LevelUpOption, LoadoutSnapshot } from '@/shared/events';
import { findRef, maxLevelOf, parseRef, refName, textOrKey } from '../content/contentLabels';
import { formatInteger } from '../text/format';
import { formatText, uiText } from '../text/uiText';

/*
 * Display model of one level-up / chest option (UI 10.2 `ChoiceCard`). Pure:
 * only data lookups and formatting, the values of an option come from the game.
 */

const text = uiText.levelUp;

export type SlotGroup = 'weapons' | 'abilities' | 'passives' | 'relics';

export const SLOT_GROUP_COUNTS: Readonly<Record<SlotGroup, number>> = {
  weapons: SLOT_COUNTS.weapon,
  abilities: SLOT_COUNTS.ability,
  passives: SLOT_COUNTS.passive,
  relics: SLOT_COUNTS.relic,
};

const SLOT_GROUP_LABELS: Readonly<Record<SlotGroup, string>> = {
  weapons: text.slotWeapons,
  abilities: text.slotAbilities,
  passives: text.slotPassives,
  relics: text.slotRelics,
};

export type CardKind =
  | 'weapon'
  | 'spell'
  | 'technique'
  | 'passive'
  | 'relic'
  | 'evolution'
  | 'class_ability'
  | 'ultimate'
  | 'fallback';

const KIND_LABELS: Readonly<Record<CardKind, string>> = {
  weapon: text.kindWeapon,
  spell: text.kindSpell,
  technique: text.kindTechnique,
  passive: text.kindPassive,
  relic: text.kindRelic,
  evolution: text.kindEvolution,
  class_ability: text.kindClassAbility,
  ultimate: text.kindUltimate,
  fallback: text.kindFallback,
};

export interface SlotTarget {
  readonly group: SlotGroup;
  readonly index: number;
  readonly isNew: boolean;
}

export interface CardModel {
  readonly kind: CardKind;
  readonly kindLabel: string;
  readonly name: string;
  /** "Neu" or "Garantiert". */
  readonly badge?: string;
  /** Stage pips before → after (weapons, abilities, passives, class stages). */
  readonly levels?: { readonly from: number; readonly to: number; readonly max: number };
  /** Passives and relics only (canon 8.9, Q14: never weapons or abilities). */
  readonly rarity?: RarityId;
  readonly description: string;
  /** Evolution: "‹Original› + ‹Partner› → ‹Evolution›". */
  readonly recipe?: string;
  readonly slotLine?: string;
  readonly target?: SlotTarget;
  /** Relic with full relic slots: picking asks which relic to replace (PROGRESSION 2.8). */
  readonly needsReplace: boolean;
}

/** All relic slots are taken (only `chest_relic` offers carry `relics`). */
export function relicsFull(offer: LevelUpOffer): boolean {
  return offer.source === 'chest_relic' && (offer.relics?.length ?? 0) >= SLOT_COUNTS.relic;
}

export function fallbackAmount(fallbackId: FallbackRewardId): number {
  const rules = progressionRules.fallbacks;
  switch (fallbackId) {
    case 'fallback_heal':
      return Math.round(rules.healShare * 100);
    case 'fallback_shards':
      return rules.lightshards;
    case 'fallback_relic_shards':
      return rules.relicLightshards;
  }
}

function fallbackModel(fallbackId: FallbackRewardId): CardModel {
  const amount = formatInteger(fallbackAmount(fallbackId));
  const isHeal = fallbackId === 'fallback_heal';
  return {
    kind: 'fallback',
    kindLabel: KIND_LABELS.fallback,
    name: isHeal ? text.fallbackHealName : text.fallbackShardsName,
    description: isHeal ? formatText(text.fallbackHeal, { percent: amount }) : formatText(text.fallbackShards, { amount }),
    needsReplace: false,
  };
}

function groupOfKind(kind: CardKind): SlotGroup | undefined {
  switch (kind) {
    case 'weapon':
    case 'evolution':
      return 'weapons';
    case 'spell':
    case 'technique':
      return 'abilities';
    case 'passive':
      return 'passives';
    case 'relic':
      return 'relics';
    default:
      return undefined;
  }
}

function cardKind(registry: ContentRegistry, option: LevelUpOption & { readonly ref: string }): CardKind {
  if (option.kind === 'evolution') {
    return 'evolution';
  }
  const parsed = parseRef(option.ref);
  if (parsed?.kind === 'ability') {
    const ability = registry.find('ability', parsed.id);
    if (ability?.activation === 'active') {
      return 'class_ability';
    }
    if (ability?.activation === 'ultimate') {
      return 'ultimate';
    }
    return ability?.category === 'technique' ? 'technique' : 'spell';
  }
  switch (parsed?.kind) {
    case 'passive':
      return 'passive';
    case 'relic':
      return 'relic';
    default:
      return 'weapon';
  }
}

function evolutionSource(registry: ContentRegistry, resultId: string): WeaponDef | undefined {
  return registry.all('weapon').find((weapon) => weapon.evolution?.resultId === resultId);
}

function partnerName(registry: ContentRegistry, partner: string): string {
  return partner.includes(':') ? refName(registry, partner) : textOrKey(`attribute.${partner}.name`);
}

export function buildCardModel(
  registry: ContentRegistry,
  offer: LevelUpOffer,
  option: LevelUpOption,
  loadout: LoadoutSnapshot | undefined,
): CardModel {
  if (option.kind === 'fallback') {
    return fallbackModel(option.fallbackId);
  }
  const definition = findRef(registry, option.ref);
  const kind = cardKind(registry, option);
  const name = refName(registry, option.ref);
  const description =
    definition !== undefined && 'descriptionKey' in definition ? textOrKey(definition.descriptionKey) : text.missing;
  const group = groupOfKind(kind);
  const slots = group === undefined || loadout === undefined ? [] : loadout[group];
  const max = maxLevelOf(registry, option.ref);
  const hasRarity = kind === 'passive' || kind === 'relic';
  const rarity = hasRarity
    ? (option.rarity ?? (definition !== undefined && 'rarity' in definition ? definition.rarity : undefined))
    : undefined;

  const base = {
    kind,
    kindLabel: KIND_LABELS[kind],
    name,
    description,
    ...(rarity === undefined ? {} : { rarity }),
  };

  if (option.kind === 'evolution') {
    const parsed = parseRef(option.ref);
    const source = parsed === undefined ? undefined : evolutionSource(registry, parsed.id);
    const sourceName = source === undefined ? undefined : textOrKey(source.nameKey);
    const index = source === undefined ? -1 : slots.findIndex((slot) => slot.ref === `weapon:${source.id}`);
    const recipe =
      source === undefined || sourceName === undefined
        ? undefined
        : source.evolution === undefined
          ? formatText(text.evolutionRecipeShort, { from: sourceName, to: name })
          : formatText(text.evolutionRecipe, {
              from: sourceName,
              partner: partnerName(registry, source.evolution.partner),
              to: name,
            });
    return {
      ...base,
      badge: text.badgeGuaranteed,
      ...(recipe === undefined ? {} : { recipe }),
      ...(sourceName === undefined ? {} : { slotLine: formatText(text.slotReplaces, { name: sourceName }) }),
      ...(index < 0 || group === undefined ? {} : { target: { group, index, isNew: false } }),
      needsReplace: false,
    };
  }

  if (option.kind === 'upgrade') {
    const index = slots.findIndex((slot) => slot.ref === option.ref);
    return {
      ...base,
      levels: { from: Math.max(0, option.level - 1), to: option.level, max },
      slotLine: text.slotNone,
      ...(index < 0 || group === undefined ? {} : { target: { group, index, isNew: false } }),
      needsReplace: false,
    };
  }

  // New item.
  const needsReplace = kind === 'relic' && relicsFull(offer);
  const owned = kind === 'relic' && offer.relics !== undefined ? offer.relics.length : slots.length;
  let slotLine: string | undefined;
  let target: SlotTarget | undefined;
  if (group !== undefined && !needsReplace) {
    const count = Math.max(SLOT_GROUP_COUNTS[group], owned + 1);
    slotLine = formatText(text.slotNew, { slot: SLOT_GROUP_LABELS[group], from: owned, to: owned + 1, max: count });
    if (owned + 1 === count) {
      slotLine = `${slotLine} · ${text.slotLast}`;
    }
    target = { group, index: owned, isNew: true };
  }
  return {
    ...base,
    badge: text.badgeNew,
    ...(max > 1 ? { levels: { from: 0, to: option.level, max } } : {}),
    ...(slotLine === undefined ? {} : { slotLine }),
    ...(target === undefined ? {} : { target }),
    needsReplace,
  };
}
