import type { AttributeId } from '@/shared/canon';
import {
  toContentRef,
  type AbilityDef,
  type ContentRef,
  type OfferRules,
  type PassiveDef,
  type WeaponDef,
} from '@/shared/content';
import type { PoolEntry, ProgressionContent } from './types';

/*
 * Normalises weapons, automatic abilities and passives into offer entries
 * (PROGRESSION 2.5.2). Evolution results are never offered as new weapons.
 */

function weaponEntry(weapon: WeaponDef, byId: ReadonlyMap<string, WeaponDef>): PoolEntry {
  const evolution = weapon.evolution;
  const result = evolution === undefined ? undefined : byId.get(evolution.resultId);
  return {
    ref: toContentRef('weapon', weapon.id),
    slot: 'weapon',
    category: 'weapon',
    baseWeight: weapon.baseWeight,
    minLevel: 1,
    maxLevel: weapon.levels.length,
    tags: weapon.tags,
    synergyTags: weapon.synergyTags,
    family: weapon.family,
    costsMana: false,
    requires: [],
    excludes: [],
    ...(evolution === undefined || result === undefined
      ? {}
      : {
          evolution: {
            partner: evolution.partner,
            resultRef: toContentRef('weapon', result.id),
            resultLevel: Math.max(1, result.levels.length),
          },
        }),
    modifiedAttributes: [],
  };
}

function abilityEntry(ability: AbilityDef, rules: OfferRules): PoolEntry {
  return {
    ref: toContentRef('ability', ability.id),
    slot: 'ability',
    category: 'ability',
    baseWeight: rules.defaultBaseWeight,
    minLevel: 1,
    maxLevel: ability.levels.length,
    tags: ability.tags,
    synergyTags: ability.synergyTags,
    ...(ability.category === 'spell' ? { school: ability.school } : {}),
    abilityCategory: ability.category,
    costsMana: ability.levels.some((level) => level.cost?.resource === 'mana'),
    requires: [],
    excludes: [],
    modifiedAttributes: [],
  };
}

function passiveEntry(passive: PassiveDef): PoolEntry {
  const attributes = new Set<AttributeId>();
  for (const level of passive.levels) {
    for (const modifier of level.modifiers) {
      attributes.add(modifier.attribute);
    }
  }
  const isClassPassive = passive.classOnly !== undefined || passive.specializationOnly !== undefined;
  return {
    ref: toContentRef('passive', passive.id),
    slot: 'passive',
    category: isClassPassive ? 'class' : 'passive',
    baseWeight: passive.baseWeight,
    minLevel: passive.minLevel,
    maxLevel: passive.levels.length,
    paths: passive.paths,
    tags: passive.tags,
    synergyTags: passive.synergyTags,
    costsMana: false,
    ...(passive.classOnly === undefined ? {} : { classOnly: passive.classOnly }),
    ...(passive.specializationOnly === undefined ? {} : { specializationOnly: passive.specializationOnly }),
    requires: passive.requires ?? [],
    excludes: passive.excludes ?? [],
    modifiedAttributes: [...attributes],
  };
}

/** All offerable entries of the content, keyed by ref, in content order. */
export function buildOfferPool(content: ProgressionContent, rules: OfferRules): ReadonlyMap<ContentRef, PoolEntry> {
  const weaponsById = new Map<string, WeaponDef>(content.weapons.map((weapon) => [weapon.id, weapon]));
  const evolutionResults = new Set<string>();
  for (const weapon of content.weapons) {
    if (weapon.evolution !== undefined) {
      evolutionResults.add(weapon.evolution.resultId);
    }
  }
  const pool = new Map<ContentRef, PoolEntry>();
  const add = (entry: PoolEntry): void => {
    pool.set(entry.ref, entry);
  };
  content.weapons.filter((weapon) => !evolutionResults.has(weapon.id)).forEach((weapon) => {
    add(weaponEntry(weapon, weaponsById));
  });
  content.abilities.filter((ability) => ability.activation === 'auto').forEach((ability) => {
    add(abilityEntry(ability, rules));
  });
  content.passives.forEach((passive) => {
    add(passiveEntry(passive));
  });
  return pool;
}
