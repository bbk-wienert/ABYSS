import { STATUS_EFFECT_IDS } from '../canon/combat';
import { ON_HIT_CHILDREN_MODES, type EffectDef } from './effects';
import { checkNumber, checkOneOf, type IssueCollector } from './validation';

/*
 * A5b block fields (template: `WeaponBlockExtras` of E1). Called by
 * checkEffect for every block, so weapons, abilities, relics and enemy
 * attacks share the rules. Imports nothing from validateEffects (no cycle).
 */

/** Positive-number rule for a list of optional fields of one object. */
export function checkPositiveFields(
  issues: IssueCollector,
  path: string,
  owner: object,
  fields: readonly string[],
): void {
  const values = owner as Readonly<Record<string, unknown>>;
  for (const field of fields) {
    const value = values[field];
    if (value !== undefined) {
      checkNumber(issues, `${path}.${field}`, typeof value === 'number' ? value : Number.NaN, { greaterThan: 0 });
    }
  }
}

export function checkEffectExtras(issues: IssueCollector, path: string, effect: EffectDef): void {
  if (effect.maxTargets !== undefined) {
    checkNumber(issues, `${path}.maxTargets`, effect.maxTargets, { min: 1, isInteger: true });
  }
  if (effect.onHitChildren !== undefined) {
    checkOneOf(issues, `${path}.onHitChildren`, ON_HIT_CHILDREN_MODES, effect.onHitChildren, 'on-hit children mode');
  }
  const random = effect.randomStatus;
  if (random !== undefined) {
    checkNumber(issues, `${path}.randomStatus.chance`, random.chance, { greaterThan: 0, max: 1 });
    if (random.list.length === 0) {
      issues.error('invalid_value', `${path}.randomStatus.list`, 'needs at least one status');
    }
    random.list.forEach((entry, index) => {
      const entryPath = `${path}.randomStatus.list[${String(index)}]`;
      checkOneOf(issues, `${entryPath}.id`, STATUS_EFFECT_IDS, entry.id, 'status effect');
      checkNumber(issues, `${entryPath}.weight`, entry.weight, { greaterThan: 0 });
    });
  }
  switch (effect.kind) {
    case 'melee':
    case 'zone':
      checkPositiveFields(issues, path, effect, ['width']);
      break;
    case 'projectile':
      checkPositiveFields(issues, path, effect, ['homingRate']);
      if (effect.homingRate !== undefined && effect.homing !== true) {
        issues.error('invalid_value', `${path}.homingRate`, 'homingRate needs homing: true');
      }
      break;
    default:
      break;
  }
}
