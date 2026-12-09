/**
 * Canon 8.9 – rarities. Only passive upgrades and relics have a rarity;
 * weapons and abilities have none (weapons use `baseWeight`, Q14).
 * `corrupted` is never rolled normally.
 */
export const RARITY_IDS = ['common', 'rare', 'epic', 'legendary', 'corrupted'] as const;
export type RarityId = (typeof RARITY_IDS)[number];

/** Canon 8.9 – rarities that are rolled (low to high); `corrupted` never is. */
export const ROLLED_RARITY_IDS = ['common', 'rare', 'epic', 'legendary'] as const satisfies readonly RarityId[];
export type RolledRarityId = (typeof ROLLED_RARITY_IDS)[number];

/** Canon 8.10 – currencies. Crowns are story progress, not a currency. */
export const CURRENCY_IDS = ['essence', 'lightshards', 'spark_cores'] as const;
export type CurrencyId = (typeof CURRENCY_IDS)[number];

/** Canon 8.10 – the three chests; `chest` is only the umbrella object kind. */
export const CHEST_IDS = ['chest_elite', 'chest_relic', 'chest_corrupted'] as const;
export type ChestId = (typeof CHEST_IDS)[number];

/**
 * PROGRESSION 4, 11 – chests a relic can drop from (`relic.sources`). Start
 * relics are marked with `startable` instead.
 */
export const RELIC_SOURCE_IDS = ['chest_relic', 'chest_corrupted'] as const satisfies readonly ChestId[];
export type RelicSourceId = (typeof RELIC_SOURCE_IDS)[number];

/** Canon 8.10 – pickups and interactables in the world. */
export const PICKUP_IDS = [
  'essence_orb',
  'lightshard',
  'heal_vial',
  'spark_lure',
  ...CHEST_IDS,
  'corruption_altar',
  'secret_shrine',
] as const;
export type PickupId = (typeof PICKUP_IDS)[number];

/** Canon 10.2 – meta progression features in the sanctuary. */
export const META_FEATURE_IDS = ['spark_tree', 'codex'] as const;
export type MetaFeatureId = (typeof META_FEATURE_IDS)[number];

/** Canon 8.8 – slot kinds of a run build. */
export const SLOT_KINDS = [
  'weapon',
  'ability',
  'passive',
  'class_ability',
  'ultimate',
  'relic',
  'corruption_boon',
  'specialization',
] as const;
export type SlotKind = (typeof SLOT_KINDS)[number];

/**
 * Canon 8.8 – slots per run (binding canon rule). `weapon` includes the start
 * weapon; class traits add extra weapon slots (Weaponmaster, Broken Oath).
 */
export const SLOT_COUNTS = {
  weapon: 3,
  ability: 3,
  passive: 4,
  class_ability: 1,
  ultimate: 1,
  relic: 6,
  corruption_boon: 5,
  specialization: 1,
} as const satisfies Readonly<Record<SlotKind, number>>;

/**
 * Canon 8.8, PROGRESSION 2.5.5/2.8 – fallback rewards when an offer runs out of
 * candidates (heal, lightshards; relic chest without relics: lightshards).
 */
export const FALLBACK_REWARD_IDS = ['fallback_heal', 'fallback_shards', 'fallback_relic_shards'] as const;
export type FallbackRewardId = (typeof FALLBACK_REWARD_IDS)[number];

/** Canon 8.8 – maximum level per levelled slot kind (binding canon rule). */
export const MAX_LEVEL_BY_SLOT = {
  weapon: 5,
  ability: 5,
  passive: 5,
  class_ability: 3,
  ultimate: 3,
} as const satisfies Partial<Record<SlotKind, number>>;

/** Canon 8.7 – how an ability is triggered. */
export const ABILITY_ACTIVATIONS = ['auto', 'active', 'ultimate', 'class_passive'] as const;
export type AbilityActivation = (typeof ABILITY_ACTIVATIONS)[number];

/**
 * Canon 8.7 – every ability is a spell or a technique; only class passives
 * may be neither (`neutral`).
 */
export const ABILITY_CATEGORIES = ['spell', 'technique', 'neutral'] as const;
export type AbilityCategory = (typeof ABILITY_CATEGORIES)[number];
