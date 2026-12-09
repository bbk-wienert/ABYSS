import type { PathId } from './paths';

/** Canon 8.7 – weapon categories. */
export const WEAPON_CATEGORIES = ['physical', 'magical', 'hybrid'] as const;
export type WeaponCategory = (typeof WEAPON_CATEGORIES)[number];

/** Canon 8.14 – weapon families. The family ID is also its tag. */
export const WEAPON_FAMILY_IDS = [
  'sword',
  'greatsword',
  'dagger',
  'twin_blades',
  'axe',
  'spear',
  'halberd',
  'hammer',
  'shield',
  'bow',
  'crossbow',
  'staff',
  'wand',
  'arcane_focus',
  'summoning_catalyst',
  'soul_focus',
  'rune_blade',
  'blood_blade',
  'elemental_blade',
] as const;
export type WeaponFamilyId = (typeof WEAPON_FAMILY_IDS)[number];

export interface WeaponFamilyRule {
  readonly category: WeaponCategory;
  readonly paths: readonly PathId[];
}

const PHYSICAL_MELEE: WeaponFamilyRule = { category: 'physical', paths: ['steel', 'union'] };
const PHYSICAL_RANGED: WeaponFamilyRule = { category: 'physical', paths: ['steel'] };
const MAGICAL_ARCANE_ONLY: WeaponFamilyRule = { category: 'magical', paths: ['arcane'] };
const MAGICAL_SHARED: WeaponFamilyRule = { category: 'magical', paths: ['arcane', 'union'] };
const HYBRID: WeaponFamilyRule = { category: 'hybrid', paths: ['union'] };

/** Canon 8.14 – category and allowed paths per family. */
export const WEAPON_FAMILIES: Readonly<Record<WeaponFamilyId, WeaponFamilyRule>> = {
  sword: PHYSICAL_MELEE,
  greatsword: PHYSICAL_MELEE,
  dagger: PHYSICAL_MELEE,
  twin_blades: PHYSICAL_MELEE,
  axe: PHYSICAL_MELEE,
  spear: PHYSICAL_MELEE,
  halberd: PHYSICAL_MELEE,
  hammer: PHYSICAL_MELEE,
  shield: PHYSICAL_MELEE,
  bow: PHYSICAL_RANGED,
  crossbow: PHYSICAL_RANGED,
  staff: MAGICAL_ARCANE_ONLY,
  wand: MAGICAL_SHARED,
  arcane_focus: MAGICAL_SHARED,
  summoning_catalyst: MAGICAL_ARCANE_ONLY,
  soul_focus: MAGICAL_SHARED,
  rune_blade: HYBRID,
  blood_blade: HYBRID,
  elemental_blade: HYBRID,
};

/** Canon 2.3 – targeting behaviour of automatic weapons. */
export const TARGETING_MODES = ['nearest', 'facing', 'cursor', 'random', 'around'] as const;
export type TargetingMode = (typeof TARGETING_MODES)[number];

/** Canon 2.3 – abilities may additionally use `densest`, `most_status` and `self`. */
export const ABILITY_TARGETING_MODES = [...TARGETING_MODES, 'densest', 'most_status', 'self'] as const;
export type AbilityTargetingMode = (typeof ABILITY_TARGETING_MODES)[number];

/**
 * Q14, DR C15 (WEAPON 3, PROGRESSION 2.5.4) – offer weight of a weapon instead
 * of a rarity: family standard 100, variant 70, master weapon 45. Weapons only;
 * abilities and passives use free data values (default 100). `luck` never
 * changes it.
 */
export const WEAPON_BASE_WEIGHTS = [100, 70, 45] as const;
export type WeaponBaseWeight = (typeof WEAPON_BASE_WEIGHTS)[number];
