import { DAMAGE_TYPES } from '../canon/combat';
import { PATH_IDS } from '../canon/paths';
import { RELIC_SOURCE_IDS } from '../canon/progression';
import { RESOURCE_IDS } from '../canon/resources';
import type { ContentBundle, ContentRef } from './contentBundle';
import { PASSIVE_SOURCES, type PassiveDef, type RelicDef, type RelicTriggerDef } from './progressionDefinitions';
import { hasDefinition } from './validationRules';
import { checkNumber, checkOneOf, type IssueCollector } from './validation';

/*
 * Offer fields of passives and relics (PROGRESSION 2.5, 4, 11; A4) and the
 * relic triggers. Called from checkPassive / checkRelic.
 */

const RELIC_TRIGGER_PICKUPS = ['lightshard', 'heal_vial', 'spark_lure'] as const;

/** Non-empty list of known paths, each once. */
function checkPaths(issues: IssueCollector, path: string, paths: readonly string[]): void {
  if (paths.length === 0) {
    issues.error('invalid_value', `${path}.paths`, 'needs at least one path');
  }
  paths.forEach((pathId, index) => {
    if (checkOneOf(issues, `${path}.paths[${String(index)}]`, PATH_IDS, pathId, 'path') && paths.indexOf(pathId) !== index) {
      issues.error('invalid_value', `${path}.paths`, `path "${pathId}" listed twice`);
    }
  });
}

function checkRefs(issues: IssueCollector, bundle: ContentBundle, path: string, refs: readonly ContentRef[] | undefined): void {
  (refs ?? []).forEach((ref, index) => {
    if (!hasDefinition(bundle, ref)) {
      issues.error('unknown_reference', `${path}[${String(index)}]`, `"${ref}" is not a known kind:id`);
    }
  });
}

export function checkPassiveOfferFields(issues: IssueCollector, bundle: ContentBundle, passive: PassiveDef): void {
  const path = `passive[${passive.id}]`;
  checkNumber(issues, `${path}.baseWeight`, passive.baseWeight, { greaterThan: 0 });
  checkNumber(issues, `${path}.minLevel`, passive.minLevel, { min: 1, isInteger: true });
  checkPaths(issues, path, passive.paths);
  checkOneOf(issues, `${path}.source`, PASSIVE_SOURCES, passive.source, 'passive source');
  checkRefs(issues, bundle, `${path}.requires`, passive.requires);
  checkRefs(issues, bundle, `${path}.excludes`, passive.excludes);
  const self = `passive:${passive.id}`;
  if ([...(passive.requires ?? []), ...(passive.excludes ?? [])].includes(self as ContentRef)) {
    issues.error('invalid_value', path, 'requires/excludes must not name the passive itself');
  }
  const excluded = new Set<string>(passive.excludes ?? []);
  if ((passive.requires ?? []).some((ref) => excluded.has(ref))) {
    issues.error('invalid_value', `${path}.excludes`, 'a reference cannot be required and excluded');
  }
}

export function checkRelicOfferFields(issues: IssueCollector, relic: RelicDef): void {
  const path = `relic[${relic.id}]`;
  checkPaths(issues, path, relic.paths);
  for (const field of ['startable', 'inStartPool'] as const) {
    if (typeof relic[field] !== 'boolean') {
      issues.error('invalid_value', `${path}.${field}`, 'must be a boolean');
    }
  }
  relic.sources.forEach((source, index) => {
    checkOneOf(issues, `${path}.sources[${String(index)}]`, RELIC_SOURCE_IDS, source, 'relic source');
  });
  if (relic.sources.length === 0 && !relic.startable) {
    issues.error('invalid_value', `${path}.sources`, 'a relic needs a chest source or must be startable');
  }
  (relic.triggers ?? []).forEach((trigger, index) => {
    checkRelicTrigger(issues, `${path}.triggers[${String(index)}]`, trigger, relic);
  });
}

function checkRelicTrigger(issues: IssueCollector, path: string, trigger: RelicTriggerDef, relic: RelicDef): void {
  switch (trigger.kind) {
    case 'heal_vial_bonus':
      checkNumber(issues, `${path}.maxHealthShare`, trigger.maxHealthShare, { greaterThan: 0, max: 1 });
      return;
    case 'damage_type_bonus':
      checkOneOf(issues, `${path}.damageType`, DAMAGE_TYPES, trigger.damageType, 'damage type');
      checkNumber(issues, `${path}.value`, trigger.value, { greaterThan: 0 });
      return;
    case 'periodic_pickup':
      checkOneOf(issues, `${path}.pickup`, RELIC_TRIGGER_PICKUPS, trigger.pickup, 'pickup');
      checkNumber(issues, `${path}.intervalSeconds`, trigger.intervalSeconds, { greaterThan: 0 });
      checkNumber(issues, `${path}.distance`, trigger.distance, { min: 0 });
      return;
    case 'start_resource':
      checkOneOf(issues, `${path}.resource`, RESOURCE_IDS, trigger.resource, 'resource');
      checkNumber(issues, `${path}.amount`, trigger.amount, { greaterThan: 0 });
      return;
    case 'kill_milestone_damage':
      checkNumber(issues, `${path}.killsPerStep`, trigger.killsPerStep, { min: 1, isInteger: true });
      checkNumber(issues, `${path}.damagePerStep`, trigger.damagePerStep, { greaterThan: 0 });
      checkNumber(issues, `${path}.maxDamage`, trigger.maxDamage, { min: trigger.damagePerStep });
      return;
    case 'regen_without_hit':
      checkNumber(issues, `${path}.delaySeconds`, trigger.delaySeconds, { min: 0 });
      checkNumber(issues, `${path}.maxHealthSharePerSecond`, trigger.maxHealthSharePerSecond, { greaterThan: 0, max: 1 });
      return;
    case 'periodic_hit_discharge':
      checkNumber(issues, `${path}.intervalSeconds`, trigger.intervalSeconds, { greaterThan: 0 });
      checkNumber(issues, `${path}.damagePerLevel`, trigger.damagePerLevel, { min: 0 });
      if (!relic.effects.some((effect) => effect.effectId === trigger.effectId)) {
        issues.error('unknown_reference', `${path}.effectId`, `"${trigger.effectId}" is not one of the relic's effects`);
      }
      return;
    default: {
      const kind: unknown = (trigger as { readonly kind?: unknown }).kind;
      issues.error('invalid_value', `${path}.kind`, `unknown relic trigger "${String(kind)}"`);
    }
  }
}
