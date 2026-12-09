import {
  PATH_OFFER_RULES,
  WEAPON_FAMILIES,
  type AbilityCategory,
  type PathId,
  type SchoolId,
  type Tag,
} from '@/shared/canon';

/*
 * Path rule for offers (canon 8.2, PROGRESSION 2.5.3 rule 1) on top of the
 * canon `PATH_OFFER_RULES`. Checked are only `tags`, `school`, mana costs, the
 * weapon family and explicit `paths` – never `synergyTags` (canon 8.2.1, 8.11).
 */

/** Fields the path rule reads. */
export interface PathCheckable {
  readonly paths?: readonly PathId[];
  readonly tags: readonly Tag[];
  readonly school?: SchoolId;
  readonly family?: keyof typeof WEAPON_FAMILIES;
  readonly abilityCategory?: AbilityCategory;
  readonly costsMana: boolean;
}

export function isAllowedForPath(entry: PathCheckable, path: PathId): boolean {
  if (entry.paths !== undefined && !entry.paths.includes(path)) {
    return false;
  }
  const rule = PATH_OFFER_RULES[path];
  if (entry.tags.some((tag) => rule.forbiddenTags.includes(tag))) {
    return false;
  }
  if (entry.school !== undefined && (rule.forbiddenSchools === 'all' || rule.forbiddenSchools.includes(entry.school))) {
    return false;
  }
  if (rule.forbidsManaCost && entry.costsMana) {
    return false;
  }
  if (entry.family !== undefined) {
    const family = WEAPON_FAMILIES[entry.family];
    if (!family.paths.includes(path) || !rule.weaponCategories.includes(family.category)) {
      return false;
    }
  }
  if (entry.abilityCategory !== undefined && !rule.abilityCategories.includes(entry.abilityCategory)) {
    return false;
  }
  return true;
}
