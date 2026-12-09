import type { SchoolId } from './magic';
import type { PathId } from './paths';
import type { AbilityCategory } from './progression';
import type { Tag } from './tags';
import type { WeaponCategory } from './weapons';

/**
 * Canon 8.2 (PROGRESSION 2.5.3 rule 1) – what a path may be offered. The offer
 * filter reads only `tags`, `school`, mana costs, the weapon family (canon
 * 8.14) and explicit `paths` – never `synergyTags` (canon 8.2.1, 8.11; DR C09).
 */
export interface PathOfferRule {
  readonly forbiddenTags: readonly Tag[];
  /** `'all'` = no school at all (Steel: no active magic). */
  readonly forbiddenSchools: readonly SchoolId[] | 'all';
  readonly forbidsManaCost: boolean;
  readonly weaponCategories: readonly WeaponCategory[];
  readonly abilityCategories: readonly AbilityCategory[];
}

export const PATH_OFFER_RULES: Readonly<Record<PathId, PathOfferRule>> = {
  steel: {
    forbiddenTags: ['spell', 'summon'],
    forbiddenSchools: 'all',
    forbidsManaCost: true,
    weaponCategories: ['physical'],
    abilityCategories: ['technique'],
  },
  arcane: {
    forbiddenTags: ['technique', 'physical', 'physical_weapon', 'hybrid_weapon'],
    forbiddenSchools: [],
    forbidsManaCost: false,
    weaponCategories: ['magical'],
    abilityCategories: ['spell'],
  },
  union: {
    forbiddenTags: ['bow', 'crossbow', 'staff', 'summoning_catalyst', 'necromancy', 'corruption_magic', 'summon', 'companion'],
    forbiddenSchools: ['necromancy', 'corruption_magic'],
    forbidsManaCost: false,
    weaponCategories: ['physical', 'magical', 'hybrid'],
    abilityCategories: ['spell', 'technique'],
  },
};
