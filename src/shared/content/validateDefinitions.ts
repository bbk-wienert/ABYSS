import { ATTRIBUTE_IDS } from '../canon/attributes';
import { DAMAGE_TYPES } from '../canon/combat';
import { MAX_LEVEL_BY_SLOT } from '../canon/progression';
import { RESOURCE_IDS, SCHOOL_RESOURCE_IDS, type CostResourceId } from '../canon/resources';
import { isTag, type Tag } from '../canon/tags';
import { TARGETING_MODES, WEAPON_FAMILIES } from '../canon/weapons';
import { ENEMY_ROLE_IDS } from '../canon/world';
import type { AttributeDef, EnemyDef, WeaponDef } from './definitions';
import { MODIFIER_MODES, type AttributeModifier } from './modifiers';
import { checkNumber, checkOneOf, isOneOf, lookupCanon, type IssueCollector } from './validation';
import { checkDamageShares } from './validationRules';

/*
 * Per-definition rules that the compiler cannot express, plus helpers shared by
 * the other validators. Abilities: validateAbility.ts; cross-references and
 * path rules between definitions: validateCrossReferences.ts.
 *
 * Content may later come from untyped sources (JSON). Every union-typed value
 * is therefore checked with isOneOf/lookupCanon before it is used as a key, so
 * unknown values become issues instead of TypeErrors.
 */

export const COST_RESOURCE_IDS: readonly CostResourceId[] = [...RESOURCE_IDS, ...SCHOOL_RESOURCE_IDS];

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

export function checkLevelCount(issues: IssueCollector, path: string, count: number, max: number): void {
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

  checkDamageShares(issues, `${path}.damageSplit`, weapon.damageSplit);
  // Category rules need a known family and only look at known damage types.
  const types = new Set(weapon.damageSplit.map((share) => share.type).filter((type) => isOneOf(DAMAGE_TYPES, type)));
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
