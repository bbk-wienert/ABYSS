/** Canon 8.9 – rarities. `corrupted` is never rolled normally. */
export const RARITY_IDS = ['common', 'rare', 'epic', 'legendary', 'corrupted'] as const;
export type RarityId = (typeof RARITY_IDS)[number];

/** Canon 8.10 – currencies. Crowns are story progress, not a currency. */
export const CURRENCY_IDS = ['essence', 'lightshards', 'spark_cores'] as const;
export type CurrencyId = (typeof CURRENCY_IDS)[number];

/** Canon 8.10 – pickups and interactables in the world. */
export const PICKUP_IDS = [
  'essence_orb',
  'lightshard',
  'heal_vial',
  'spark_lure',
  'chest',
  'corruption_altar',
] as const;
export type PickupId = (typeof PICKUP_IDS)[number];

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
