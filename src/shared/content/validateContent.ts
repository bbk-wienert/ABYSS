import { ATTRIBUTE_IDS } from '../canon/attributes';
import { CLASS_IDS, CLASS_IDS_BY_PATH } from '../canon/classes';
import { PATH_SCHOOLS, SCHOOL_IDS } from '../canon/magic';
import { PATH_IDS, type PathId } from '../canon/paths';
import { WEAPON_FAMILIES } from '../canon/weapons';
import { BOSS_IDS, REGION_BOSS, REGION_IDS } from '../canon/world';
import { CONTENT_KINDS, type ContentBundle, type ContentKind } from './contentBundle';
import type { AbilityDef, ClassDef, RegionDef } from './definitions';
import { isSnakeCaseId } from './ids';
import {
  checkAbility,
  checkAttributes,
  checkEnemy,
  checkModifiers,
  checkTags,
  checkWeapon,
} from './validateDefinitions';
import {
  checkNumber,
  checkOneOf,
  createIssueCollector,
  guardStructure,
  isOneOf,
  lookupCanon,
  type IssueCollector,
  type ValidationReport,
} from './validation';

/** Canon-fixed ID sets; open kinds (weapon, ability, enemy) are only format-checked. */
const CANON_IDS: Partial<Record<ContentKind, ReadonlySet<string>>> = {
  attribute: new Set<string>(ATTRIBUTE_IDS),
  class: new Set<string>(CLASS_IDS),
  region: new Set<string>(REGION_IDS),
};

/**
 * Validates the complete content bundle at startup and in tests. Never throws:
 * unknown union values are reported as `invalid_value`, definitions of the
 * wrong shape (e.g. malformed JSON) as `invalid_structure`. A bundle whose
 * top-level kinds are not arrays is reported as `invalid_structure` as well.
 * Runs once, so it favours clarity over speed.
 */
export function validateContent(bundle: ContentBundle): ValidationReport {
  const issues = createIssueCollector();
  if (!hasArrayKinds(issues, bundle)) {
    return issues.report();
  }
  checkIds(issues, bundle);
  guardStructure(issues, 'attribute', () => {
    checkAttributes(issues, bundle.attribute);
  });
  bundle.weapon.forEach((weapon, index) => {
    guardStructure(issues, `weapon[${String(index)}]`, () => {
      checkWeapon(issues, weapon);
    });
  });
  bundle.ability.forEach((ability, index) => {
    guardStructure(issues, `ability[${String(index)}]`, () => {
      checkAbility(issues, ability);
    });
  });
  bundle.enemy.forEach((enemy, index) => {
    guardStructure(issues, `enemy[${String(index)}]`, () => {
      checkEnemy(issues, enemy);
    });
  });
  bundle.class.forEach((classDef, index) => {
    guardStructure(issues, `class[${String(index)}]`, () => {
      checkClass(issues, bundle, classDef);
    });
  });
  bundle.region.forEach((region, index) => {
    guardStructure(issues, `region[${String(index)}]`, () => {
      checkRegion(issues, bundle, region);
    });
  });
  return issues.report();
}

function hasArrayKinds(issues: IssueCollector, bundle: ContentBundle): boolean {
  let isComplete = true;
  for (const kind of CONTENT_KINDS) {
    const definitions: unknown = (bundle as Partial<ContentBundle> | null | undefined)?.[kind];
    if (!Array.isArray(definitions)) {
      issues.error('invalid_structure', kind, `content kind "${kind}" must be an array`);
      isComplete = false;
    }
  }
  return isComplete;
}

function checkIds(issues: IssueCollector, bundle: ContentBundle): void {
  for (const kind of CONTENT_KINDS) {
    const seen = new Set<string>();
    const canonIds = CANON_IDS[kind];
    const definitions: readonly { readonly id: unknown }[] = bundle[kind];
    definitions.forEach((definition, index) => {
      const path = `${kind}[${String(index)}]`;
      const id: unknown = (definition as { readonly id?: unknown } | null | undefined)?.id;
      if (typeof id !== 'string' || !isSnakeCaseId(id)) {
        issues.error('invalid_id', path, `"${String(id)}" is not a snake_case id`);
        return;
      }
      if (canonIds !== undefined && !canonIds.has(id)) {
        issues.error('canon_mismatch', path, `"${id}" is not a canon ${kind} id`);
      }
      if (seen.has(id)) {
        issues.error('duplicate_id', path, `duplicate ${kind} id "${id}"`);
      }
      seen.add(id);
    });
  }
}

/**
 * Null-safe lookup by id, so one malformed entry (reported by its own guard)
 * does not break the reference checks of other definitions.
 */
function findById<T extends { readonly id: string }>(
  definitions: readonly T[],
  id: unknown,
): T | undefined {
  return definitions.find(
    (definition) => (definition as T | null | undefined)?.id === id,
  );
}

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

function checkClass(issues: IssueCollector, bundle: ContentBundle, classDef: ClassDef): void {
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

function checkRegion(issues: IssueCollector, bundle: ContentBundle, region: RegionDef): void {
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
