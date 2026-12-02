import { describe, expect, it } from 'vitest';
import {
  ATTRIBUTE_IDS,
  CLASS_IDS,
  CLASS_IDS_BY_PATH,
  PATH_IDS,
  PATH_SCHOOLS,
  REGION_BOSS,
  REGION_IDS,
  SCHOOL_DAMAGE_TYPES,
  SCHOOL_IDS,
  STARTER_CLASS_IDS,
  WEAPON_FAMILIES,
  WEAPON_FAMILY_IDS,
} from '@/shared/canon';

function hasNoDuplicates(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

describe('canon tables', () => {
  it('lists 20 unique attributes and 28 unique classes', () => {
    expect(ATTRIBUTE_IDS).toHaveLength(20);
    expect(hasNoDuplicates(ATTRIBUTE_IDS)).toBe(true);
    expect(CLASS_IDS).toHaveLength(28);
    expect(hasNoDuplicates(CLASS_IDS)).toBe(true);
  });

  it('assigns every class to exactly one path', () => {
    const assigned = PATH_IDS.flatMap((path) => CLASS_IDS_BY_PATH[path]);

    expect([...assigned].sort()).toEqual([...CLASS_IDS].sort());
  });

  it('has exactly one starter class per path', () => {
    for (const path of PATH_IDS) {
      const starters = STARTER_CLASS_IDS.filter((id) => CLASS_IDS_BY_PATH[path].includes(id));
      expect(starters, path).toHaveLength(1);
    }
  });

  it('gives every region a distinct boss', () => {
    const bosses = REGION_IDS.map((region) => REGION_BOSS[region]);

    expect(hasNoDuplicates(bosses)).toBe(true);
  });

  it('allows every weapon family on at least one path', () => {
    for (const family of WEAPON_FAMILY_IDS) {
      expect(WEAPON_FAMILIES[family].paths.length, family).toBeGreaterThan(0);
    }
  });

  it('gives every school damage types and keeps steel without schools', () => {
    for (const school of SCHOOL_IDS) {
      expect(SCHOOL_DAMAGE_TYPES[school].length, school).toBeGreaterThan(0);
    }
    expect(PATH_SCHOOLS.steel).toEqual([]);
    expect(PATH_SCHOOLS.union.every((school) => PATH_SCHOOLS.arcane.includes(school))).toBe(true);
  });
});
