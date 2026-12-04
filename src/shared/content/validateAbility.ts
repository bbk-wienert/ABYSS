import { DAMAGE_TYPES, TECHNIQUE_DAMAGE_TYPES, type DamageType } from '../canon/combat';
import { SCHOOL_DAMAGE_TYPES, SCHOOL_IDS } from '../canon/magic';
import { ABILITY_CATEGORIES, MAX_LEVEL_BY_SLOT, type AbilityActivation } from '../canon/progression';
import type { AbilityDef } from './definitions';
import { checkLevelCount, checkTags, COST_RESOURCE_IDS } from './validateDefinitions';
import { checkNumber, checkOneOf, isOneOf, lookupCanon, type IssueCollector } from './validation';

/* Per-definition rules of abilities (canon 8.7, TA 10.5). M2 fields: validateExtendedFields.ts. */

const MAX_LEVEL_BY_ACTIVATION: Readonly<Record<AbilityActivation, number>> = {
  auto: MAX_LEVEL_BY_SLOT.ability,
  active: MAX_LEVEL_BY_SLOT.class_ability,
  ultimate: MAX_LEVEL_BY_SLOT.ultimate,
  class_passive: MAX_LEVEL_BY_SLOT.ability,
};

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
