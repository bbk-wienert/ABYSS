import { ATTRIBUTE_IDS } from '../canon/attributes';
import { DAMAGE_TYPES, TECHNIQUE_DAMAGE_TYPES, type DamageType } from '../canon/combat';
import { SCHOOL_DAMAGE_TYPES, SCHOOL_IDS } from '../canon/magic';
import {
  ABILITY_CATEGORIES,
  MAX_LEVEL_BY_SLOT,
  type AbilityActivation,
} from '../canon/progression';
import { RESOURCE_IDS, SCHOOL_RESOURCE_IDS, type CostResourceId } from '../canon/resources';
import { isTag, type Tag } from '../canon/tags';
import { TARGETING_MODES, WEAPON_FAMILIES } from '../canon/weapons';
import { ENEMY_ROLE_IDS } from '../canon/world';
import type { AbilityDef, AttributeDef, EnemyDef, WeaponDef } from './definitions';
import { MODIFIER_MODES, type AttributeModifier } from './modifiers';
import {
  checkNumber,
  checkOneOf,
  isOneOf,
  lookupCanon,
  type IssueCollector,
} from './validation';

/*
 * Per-definition rules that the compiler cannot express. Cross-references and
 * path rules between definitions live in validateContent.ts.
 *
 * Content may later come from untyped sources (JSON). Every union-typed value
 * is therefore checked with isOneOf/lookupCanon before it is used as a key, so
 * unknown values become issues instead of TypeErrors.
 */

const SHARE_SUM_TOLERANCE = 1e-6;

export const COST_RESOURCE_IDS: readonly CostResourceId[] = [...RESOURCE_IDS, ...SCHOOL_RESOURCE_IDS];

const MAX_LEVEL_BY_ACTIVATION: Readonly<Record<AbilityActivation, number>> = {
  auto: MAX_LEVEL_BY_SLOT.ability,
  active: MAX_LEVEL_BY_SLOT.class_ability,
  ultimate: MAX_LEVEL_BY_SLOT.ultimate,
  class_passive: MAX_LEVEL_BY_SLOT.ability,
};

export function checkTags(
  issues: IssueCollector,
  path: string,
  tags: readonly Tag[],
  field: 'tags' | 'synergyTags' = 'tags',
): void {
  const seen = new Set<string>();
  tags.forEach((tag, index) => {
    const tagPath = `${path}.${field}[${String(index)}]`;
    if (typeof tag !== 'string' || !isTag(tag)) {
      issues.error('invalid_value', tagPath, `unknown tag "${String(tag)}"`);
      return;
    }
    if (seen.has(tag)) {
      issues.warning('invalid_value', tagPath, `duplicate tag "${tag}"`);
    }
    seen.add(tag);
  });
}

/** Records unknown damage types; returns only the known ones. */
function knownDamageTypes(
  issues: IssueCollector,
  path: string,
  types: readonly DamageType[],
): DamageType[] {
  const known: DamageType[] = [];
  types.forEach((type, index) => {
    if (checkOneOf(issues, `${path}[${String(index)}]`, DAMAGE_TYPES, type, 'damage type')) {
      known.push(type);
    }
  });
  return known;
}

export function checkModifiers(
  issues: IssueCollector,
  path: string,
  modifiers: readonly AttributeModifier[],
): void {
  modifiers.forEach((modifier, index) => {
    const modifierPath = `${path}[${String(index)}]`;
    checkOneOf(issues, `${modifierPath}.attribute`, ATTRIBUTE_IDS, modifier.attribute, 'attribute');
    checkOneOf(issues, `${modifierPath}.mode`, MODIFIER_MODES, modifier.mode, 'modifier mode');
    checkNumber(issues, `${modifierPath}.value`, modifier.value, {});
  });
}

export function checkAttributes(issues: IssueCollector, attributes: readonly AttributeDef[]): void {
  const defined = new Set<string>(attributes.map((attribute) => attribute.id));
  for (const id of ATTRIBUTE_IDS) {
    if (!defined.has(id)) {
      issues.error('missing_definition', `attribute[${id}]`, 'canon attribute has no definition');
    }
  }
  for (const attribute of attributes) {
    const path = `attribute[${attribute.id}]`;
    checkNumber(issues, `${path}.base`, attribute.base, {});
    if (attribute.cap !== null) {
      checkNumber(issues, `${path}.cap`, attribute.cap, { min: attribute.base });
    }
  }
}

function checkLevelCount(issues: IssueCollector, path: string, count: number, max: number): void {
  checkNumber(issues, `${path}.levels.length`, count, { min: 1, max });
}

export function checkWeapon(issues: IssueCollector, weapon: WeaponDef): void {
  const path = `weapon[${weapon.id}]`;
  const familyRule = lookupCanon(WEAPON_FAMILIES, weapon.family);
  if (familyRule === undefined) {
    issues.error('invalid_value', `${path}.family`, `unknown weapon family "${String(weapon.family)}"`);
  }
  checkOneOf(issues, `${path}.targeting`, TARGETING_MODES, weapon.targeting, 'targeting mode');
  checkLevelCount(issues, path, weapon.levels.length, MAX_LEVEL_BY_SLOT.weapon);
  weapon.levels.forEach((level, index) => {
    const levelPath = `${path}.levels[${String(index)}]`;
    checkNumber(issues, `${levelPath}.damage`, level.damage, { min: 0 });
    checkNumber(issues, `${levelPath}.attackInterval`, level.attackInterval, { greaterThan: 0 });
    checkModifiers(issues, `${levelPath}.modifiers`, level.modifiers ?? []);
  });

  const types = new Set<DamageType>();
  let shareSum = 0;
  weapon.damageSplit.forEach((share, index) => {
    const sharePath = `${path}.damageSplit[${String(index)}]`;
    checkNumber(issues, `${sharePath}.share`, share.share, { greaterThan: 0, max: 1 });
    shareSum += share.share;
    if (!checkOneOf(issues, `${sharePath}.type`, DAMAGE_TYPES, share.type, 'damage type')) {
      return;
    }
    if (types.has(share.type)) {
      issues.error('invalid_value', `${path}.damageSplit`, `damage type "${share.type}" listed twice`);
    }
    types.add(share.type);
  });
  if (Math.abs(shareSum - 1) > SHARE_SUM_TOLERANCE) {
    issues.error('invalid_value', `${path}.damageSplit`, `shares must sum to 1, got ${String(shareSum)}`);
  }
  // Category rules need a known family.
  if (familyRule?.category === 'magical' && types.has('physical')) {
    issues.error('path_rule', `${path}.damageSplit`, 'magical weapons deal no physical damage (canon 8.2.4)');
  }
  if (familyRule?.category === 'hybrid' && (!types.has('physical') || types.size < 2)) {
    issues.error('path_rule', `${path}.damageSplit`, 'hybrid weapons split physical and one school type (canon 8.5)');
  }
  if (familyRule?.category === 'physical' && !types.has('physical')) {
    issues.warning('path_rule', `${path}.damageSplit`, 'physical weapon without physical damage');
  }
  checkTags(issues, path, weapon.tags);
}

export function checkAbility(issues: IssueCollector, ability: AbilityDef): void {
  const path = `ability[${ability.id}]`;
  const maxLevel = lookupCanon(MAX_LEVEL_BY_ACTIVATION, ability.activation);
  if (maxLevel === undefined) {
    issues.error('invalid_value', `${path}.activation`, `unknown activation "${String(ability.activation)}"`);
  }
  checkLevelCount(issues, path, ability.levels.length, maxLevel ?? MAX_LEVEL_BY_SLOT.ability);
  ability.levels.forEach((level, index) => {
    const levelPath = `${path}.levels[${String(index)}]`;
    checkNumber(issues, `${levelPath}.damage`, level.damage, { min: 0 });
    checkNumber(issues, `${levelPath}.cooldown`, level.cooldown, { min: 0 });
    if (level.cost !== undefined) {
      checkOneOf(issues, `${levelPath}.cost.resource`, COST_RESOURCE_IDS, level.cost.resource, 'cost resource');
      checkNumber(issues, `${levelPath}.cost.amount`, level.cost.amount, { greaterThan: 0 });
    }
  });
  checkTags(issues, path, ability.tags);
  const damageTypes = knownDamageTypes(issues, `${path}.damageTypes`, ability.damageTypes);

  const tags = new Set<string>(ability.tags);
  const hasSchoolTag = SCHOOL_IDS.some((school) => tags.has(school));
  if (tags.has('summon') && ability.category !== 'spell') {
    issues.error('path_rule', path, 'summons are always spells (canon 8.2.1)');
  }

  // Checked as a plain value first: untyped data may carry any category.
  const category: unknown = ability.category;
  if (!isOneOf(ABILITY_CATEGORIES, category)) {
    issues.error('invalid_value', `${path}.category`, `unknown ability category "${String(category)}"`);
    return;
  }
  if (category === 'neutral' && ability.activation !== 'class_passive') {
    issues.error('invalid_value', `${path}.activation`, 'neutral abilities must be class passives (canon 8.7)');
  }

  switch (ability.category) {
    case 'spell': {
      const schoolTypes = lookupCanon(SCHOOL_DAMAGE_TYPES, ability.school);
      if (schoolTypes === undefined) {
        issues.error('invalid_value', `${path}.school`, `unknown school "${String(ability.school)}"`);
        return;
      }
      if (!tags.has('spell') || !tags.has(ability.school)) {
        issues.error('path_rule', `${path}.tags`, `spells need the tags "spell" and "${ability.school}"`);
      }
      for (const type of damageTypes) {
        if (!schoolTypes.includes(type)) {
          issues.warning('path_rule', `${path}.damageTypes`, `"${type}" is not a ${ability.school} damage type`);
        }
      }
      break;
    }
    case 'technique': {
      if (!tags.has('technique') || tags.has('spell') || hasSchoolTag) {
        issues.error('path_rule', `${path}.tags`, 'techniques need "technique" and no spell or school tag');
      }
      const allowed: readonly DamageType[] = TECHNIQUE_DAMAGE_TYPES;
      for (const type of damageTypes) {
        if (!allowed.includes(type)) {
          issues.error('path_rule', `${path}.damageTypes`, `techniques deal only physical or radiant damage, not "${type}"`);
        }
      }
      break;
    }
    case 'neutral': {
      if (tags.has('spell') || hasSchoolTag) {
        issues.error('path_rule', `${path}.tags`, 'neutral class passives carry no spell or school tag');
      }
      break;
    }
  }
}

export function checkEnemy(issues: IssueCollector, enemy: EnemyDef): void {
  const path = `enemy[${enemy.id}]`;
  checkOneOf(issues, `${path}.role`, ENEMY_ROLE_IDS, enemy.role, 'enemy role');
  checkNumber(issues, `${path}.baseHealth`, enemy.baseHealth, { greaterThan: 0 });
  checkNumber(issues, `${path}.contactDamage`, enemy.contactDamage, { min: 0 });
  checkNumber(issues, `${path}.moveSpeed`, enemy.moveSpeed, { min: 0 });
  checkNumber(issues, `${path}.radius`, enemy.radius, { greaterThan: 0 });
  checkNumber(issues, `${path}.essenceValue`, enemy.essenceValue, { min: 0 });
  const resistances = enemy.resistances ?? {};
  for (const [type, value] of Object.entries(resistances)) {
    const resistancePath = `${path}.resistances.${type}`;
    checkOneOf(issues, resistancePath, DAMAGE_TYPES, type, 'damage type');
    if (value === undefined) {
      continue;
    }
    checkNumber(issues, resistancePath, value, { max: 1 });
    if (type === 'radiant' && value >= 1) {
      issues.error('path_rule', resistancePath, 'no enemy is immune to radiant (canon 8.5)');
    }
  }
  checkTags(issues, path, enemy.tags);
}
