import { CLASS_IDS_BY_PATH } from '../canon/classes';
import { PATH_SCHOOLS, SCHOOL_IDS } from '../canon/magic';
import { PATH_IDS, type PathId } from '../canon/paths';
import { WEAPON_FAMILIES } from '../canon/weapons';
import { BOSS_IDS, REGION_BOSS, REGION_IDS } from '../canon/world';
import type { ContentBundle } from './contentBundle';
import type { AbilityDef, ClassDef, RegionDef } from './definitions';
import { checkModifiers, checkTags } from './validateDefinitions';
import { findById } from './validationRules';
import {
  checkNumber,
  checkOneOf,
  isOneOf,
  lookupCanon,
  type IssueCollector,
} from './validation';

/* Cross-references and path rules between M1 definitions (TA 10.5). */

function findAbility(bundle: ContentBundle, id: string): AbilityDef | undefined {
  return findById(bundle.ability, id);
}

function checkClassAbility(
  issues: IssueCollector,
  bundle: ContentBundle,
  classDef: ClassDef,
  path: PathId,
  field: 'classAbilityId' | 'ultimateId',
  expectedActivation: 'active' | 'ultimate',
): void {
  const id = classDef[field];
  if (id === undefined) {
    return;
  }
  const fieldPath = `class[${classDef.id}].${field}`;
  const ability = findAbility(bundle, id);
  if (ability === undefined) {
    issues.error('unknown_reference', fieldPath, `unknown ability "${id}"`);
    return;
  }
  if (ability.activation !== expectedActivation) {
    issues.error('invalid_value', fieldPath, `"${id}" must have activation "${expectedActivation}"`);
  }
  const isAllowedCategory =
    ability.category === 'neutral' ||
    (path === 'steel' && ability.category === 'technique') ||
    (path === 'arcane' && ability.category === 'spell') ||
    path === 'union';
  if (!isAllowedCategory) {
    issues.error('path_rule', fieldPath, `${path} classes cannot use ${String(ability.category)} "${id}"`);
  }
  // An unknown school is reported by checkAbility; includes() is safe for any value.
  if (ability.category === 'spell' && !PATH_SCHOOLS[path].includes(ability.school)) {
    issues.error('path_rule', fieldPath, `school ${String(ability.school)} is not allowed for ${path}`);
  }
  const tags = new Set<string>(ability.tags);
  if (tags.has('summon') && path !== 'arcane') {
    issues.error('path_rule', fieldPath, 'only arcane classes may summon (canon 8.2)');
  }
  if (tags.has('companion') && path !== 'steel') {
    issues.error('path_rule', fieldPath, 'only steel classes may have companions (canon 8.2)');
  }
}

export function checkClass(issues: IssueCollector, bundle: ContentBundle, classDef: ClassDef): void {
  const classPath = `class[${classDef.id}]`;
  checkModifiers(issues, `${classPath}.attributeModifiers`, classDef.attributeModifiers);
  checkTags(issues, classPath, classDef.tags);
  for (const field of ['primarySchool', 'secondarySchool'] as const) {
    const school = classDef[field];
    if (school !== undefined) {
      checkOneOf(issues, `${classPath}.${field}`, SCHOOL_IDS, school, 'school');
    }
  }
  if (classDef.primarySchool !== undefined && classDef.primarySchool === classDef.secondarySchool) {
    issues.error('invalid_value', `${classPath}.secondarySchool`, 'must differ from the primary school');
  }

  // Everything below depends on a known path.
  const path: unknown = classDef.path;
  if (!isOneOf(PATH_IDS, path)) {
    issues.error('invalid_value', `${classPath}.path`, `unknown path "${String(path)}"`);
    return;
  }
  if (!CLASS_IDS_BY_PATH[path].includes(classDef.id)) {
    issues.error('canon_mismatch', `${classPath}.path`, `canon puts "${classDef.id}" on another path`);
  }

  const weapon = findById(bundle.weapon, classDef.startWeaponId);
  if (weapon === undefined) {
    issues.error('unknown_reference', `${classPath}.startWeaponId`, `unknown weapon "${classDef.startWeaponId}"`);
  } else {
    // An unknown family is reported by checkWeapon.
    const familyRule = lookupCanon(WEAPON_FAMILIES, weapon.family);
    if (familyRule !== undefined && !familyRule.paths.includes(path)) {
      issues.error('path_rule', `${classPath}.startWeaponId`, `family ${weapon.family} is not allowed for ${path}`);
    }
  }

  classDef.leadWeaponFamilies.forEach((family, index) => {
    const familyPath = `${classPath}.leadWeaponFamilies[${String(index)}]`;
    const rule = lookupCanon(WEAPON_FAMILIES, family);
    if (rule === undefined) {
      issues.error('invalid_value', familyPath, `unknown weapon family "${String(family)}"`);
    } else if (!rule.paths.includes(path)) {
      issues.error('path_rule', familyPath, `family ${family} is not allowed for ${path}`);
    }
    if (classDef.leadWeaponFamilies.indexOf(family) !== index) {
      issues.error('invalid_value', familyPath, `family "${family}" listed twice`);
    }
  });

  checkClassAbility(issues, bundle, classDef, path, 'classAbilityId', 'active');
  checkClassAbility(issues, bundle, classDef, path, 'ultimateId', 'ultimate');

  const allowedSchools = PATH_SCHOOLS[path];
  if (path !== 'steel' && classDef.primarySchool === undefined) {
    issues.error('path_rule', `${classPath}.primarySchool`, `${path} classes need a primary school`);
  }
  for (const field of ['primarySchool', 'secondarySchool'] as const) {
    const school = classDef[field];
    if (isOneOf(SCHOOL_IDS, school) && !allowedSchools.includes(school)) {
      issues.error('path_rule', `${classPath}.${field}`, `school ${school} is not allowed for ${path}`);
    }
  }
}

export function checkRegion(issues: IssueCollector, bundle: ContentBundle, region: RegionDef): void {
  const path = `region[${region.id}]`;
  checkOneOf(issues, `${path}.bossId`, BOSS_IDS, region.bossId, 'boss');
  // Unknown region ids are reported by checkIds; canon comparisons need a known id.
  const canonBoss = lookupCanon(REGION_BOSS, region.id);
  if (canonBoss !== undefined) {
    if (canonBoss !== region.bossId) {
      issues.error('canon_mismatch', `${path}.bossId`, `canon boss is "${canonBoss}"`);
    }
    const canonOrder = REGION_IDS.indexOf(region.id) + 1;
    if (region.order !== canonOrder) {
      issues.error('canon_mismatch', `${path}.order`, `canon order is ${String(canonOrder)}`);
    }
  }
  checkNumber(issues, `${path}.worldWidth`, region.worldWidth, { greaterThan: 0 });
  checkNumber(issues, `${path}.worldHeight`, region.worldHeight, { greaterThan: 0 });
  checkNumber(issues, `${path}.healthMultiplier`, region.healthMultiplier, { greaterThan: 0 });
  checkNumber(issues, `${path}.damageMultiplier`, region.damageMultiplier, { greaterThan: 0 });
  checkNumber(issues, `${path}.densityMultiplier`, region.densityMultiplier, { greaterThan: 0 });
  region.enemyIds.forEach((id, index) => {
    if (findById(bundle.enemy, id) === undefined) {
      issues.error('unknown_reference', `${path}.enemyIds[${String(index)}]`, `unknown enemy "${id}"`);
    }
  });
}
