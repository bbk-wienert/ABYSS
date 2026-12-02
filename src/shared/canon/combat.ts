/** Canon 8.5 – closed set of damage types. */
export const DAMAGE_TYPES = [
  'physical',
  'fire',
  'frost',
  'lightning',
  'necrotic',
  'blood',
  'soul',
  'shadow',
  'chaos',
  'corruption',
  'radiant',
] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

/** Canon 8.5 – damage types that additionally carry the `elemental` tag. */
export const ELEMENTAL_DAMAGE_TYPES = ['fire', 'frost', 'lightning'] as const satisfies readonly DamageType[];

/** Canon 8.7 – techniques deal only these damage types. */
export const TECHNIQUE_DAMAGE_TYPES = ['physical', 'radiant'] as const satisfies readonly DamageType[];

/** Canon 8.6 – base status effects. */
export const STATUS_EFFECT_IDS = [
  'bleed',
  'burn',
  'chill',
  'freeze',
  'shock',
  'stun',
  'slow',
  'weaken',
  'armor_break',
  'mark',
  'rot',
  'curse',
  'fear',
  'soul_mark',
  'taint',
] as const;
export type StatusEffectId = (typeof STATUS_EFFECT_IDS)[number];

/** Canon 8.6 – stacking behaviour of status effects. */
export const STACK_RULES = ['refresh', 'stack', 'ignore'] as const;
export type StackRule = (typeof STACK_RULES)[number];
