import { ATTRIBUTE_CANON_RULES } from '../canon/attributes';
import { CLASS_IDS } from '../canon/classes';
import { DAMAGE_TYPES, PLAYER_STATE_KIND_BY_ID, PLAYER_STATE_KINDS, STACK_RULES } from '../canon/combat';
import { MADNESS_EPISODE_VARIANTS } from '../canon/corruption';
import { MAX_LEVEL_BY_SLOT, RARITY_IDS, type RarityId } from '../canon/progression';
import type { Tag } from '../canon/tags';
import { ENEMY_ROLE_IDS } from '../canon/world';
import type { ContentBundle } from './contentBundle';
import type { PassiveDef, RelicDef, SpecializationDef } from './progressionDefinitions';
import { STATUS_CONTROL_MODES, type PlayerStateDef, type StatusEffectDef } from './statusDefinitions';
import { checkEffect, type EffectContext } from './validateEffects';
import { checkPassiveOfferFields, checkRelicOfferFields } from './validateProgression';
import { checkModifiers, checkTags } from './validateDefinitions';
import { checkPlayerTags, hasId } from './validationRules';
import { checkNumber, checkOneOf, lookupCanon, type IssueCollector } from './validation';

/*
 * Rules for the M2 kinds status_effect, player_state, passive, relic and
 * specialization (TA 17.6). Bosses and audio: validateWorldAudio.ts.
 */

export function checkStatusEffect(issues: IssueCollector, status: StatusEffectDef): void {
  const path = `status_effect[${status.id}]`;
  checkOneOf(issues, `${path}.stackRule`, STACK_RULES, status.stackRule, 'stack rule');
  checkNumber(issues, `${path}.maxStacks`, status.maxStacks, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.duration`, status.duration, { greaterThan: 0 });
  if (status.tickInterval !== undefined) {
    checkNumber(issues, `${path}.tickInterval`, status.tickInterval, { greaterThan: 0 });
  }
  if (status.damageType !== undefined) {
    checkOneOf(issues, `${path}.damageType`, DAMAGE_TYPES, status.damageType, 'damage type');
  }
  for (const [role, rule] of Object.entries(status.controlByRole ?? {})) {
    const rulePath = `${path}.controlByRole.${role}`;
    checkOneOf(issues, rulePath, ENEMY_ROLE_IDS, role, 'enemy role');
    if (rule === undefined) {
      continue;
    }
    checkOneOf(issues, `${rulePath}.mode`, STATUS_CONTROL_MODES, rule.mode, 'control mode');
    if (rule.factor !== undefined) {
      checkNumber(issues, `${rulePath}.factor`, rule.factor, { min: 0, max: 1 });
    }
  }
  const excluded: readonly string[] = ATTRIBUTE_CANON_RULES.statusDurationExcluded;
  if (status.affectedByDuration && excluded.includes(status.id)) {
    issues.error('canon_mismatch', `${path}.affectedByDuration`, `"duration" never affects ${status.id} (canon 8.3)`);
  }
  checkTags(issues, path, status.tags);
}

export function checkPlayerState(issues: IssueCollector, state: PlayerStateDef): void {
  const path = `player_state[${state.id}]`;
  if (!checkOneOf(issues, `${path}.kind`, PLAYER_STATE_KINDS, state.kind, 'player state kind')) {
    return;
  }
  const canonKind = lookupCanon(PLAYER_STATE_KIND_BY_ID, state.id);
  if (canonKind !== undefined && canonKind !== state.kind) {
    issues.error('canon_mismatch', `${path}.kind`, `canon kind is "${canonKind}"`);
  }
  switch (state.kind) {
    case 'counter':
      checkNumber(issues, `${path}.maxStacks`, state.maxStacks, { min: 1, isInteger: true });
      break;
    case 'mode': {
      const values = new Set(state.values);
      if (state.values.length < 2 || values.size !== state.values.length) {
        issues.error('invalid_value', `${path}.values`, 'a mode needs at least two distinct values');
      }
      break;
    }
    case 'buff':
      if (state.variant !== undefined) {
        checkOneOf(issues, `${path}.variant`, MADNESS_EPISODE_VARIANTS, state.variant, 'madness variant');
        if (state.id !== 'madness_episode') {
          issues.error('invalid_value', `${path}.variant`, 'only madness_episode has a variant');
        }
      }
      break;
  }
}

function checkRarity(issues: IssueCollector, path: string, rarity: RarityId): void {
  if (checkOneOf(issues, `${path}.rarity`, RARITY_IDS, rarity, 'rarity') && rarity === 'corrupted') {
    issues.error('path_rule', `${path}.rarity`, '"corrupted" is reserved for corruption boons (canon 8.9)');
  }
}

function checkPlayerContentTags(
  issues: IssueCollector,
  path: string,
  tags: readonly Tag[],
  synergyTags: readonly Tag[],
): void {
  checkTags(issues, path, tags);
  checkTags(issues, path, synergyTags, 'synergyTags');
  checkPlayerTags(issues, path, tags);
}

export function checkPassive(issues: IssueCollector, bundle: ContentBundle, passive: PassiveDef): void {
  const path = `passive[${passive.id}]`;
  checkRarity(issues, path, passive.rarity);
  checkNumber(issues, `${path}.levels.length`, passive.levels.length, { min: 1, max: MAX_LEVEL_BY_SLOT.passive });
  passive.levels.forEach((level, index) => {
    checkModifiers(issues, `${path}.levels[${String(index)}].modifiers`, level.modifiers);
  });
  checkPlayerContentTags(issues, path, passive.tags, passive.synergyTags);
  checkPassiveOfferFields(issues, bundle, passive);
  (passive.evolutionPartnerFor ?? []).forEach((ref, index) => {
    const weaponId = ref.startsWith('weapon:') ? ref.slice('weapon:'.length) : undefined;
    if (weaponId === undefined || !hasId(bundle.weapon, weaponId)) {
      issues.error('unknown_reference', `${path}.evolutionPartnerFor[${String(index)}]`, `"${ref}" is not a known weapon:<id>`);
    }
  });
  if (passive.classOnly !== undefined) {
    checkOneOf(issues, `${path}.classOnly`, CLASS_IDS, passive.classOnly, 'class');
  }
  const specializationId = passive.specializationOnly;
  if (specializationId !== undefined && !hasId(bundle.specialization, specializationId)) {
    issues.error('unknown_reference', `${path}.specializationOnly`, `unknown specialization "${specializationId}"`);
  }
}

export function checkRelic(issues: IssueCollector, relic: RelicDef, ctx: EffectContext): void {
  const path = `relic[${relic.id}]`;
  checkRarity(issues, path, relic.rarity);
  relic.effects.forEach((effect, index) => {
    checkEffect(issues, `${path}.effects[${String(index)}]`, effect, ctx);
  });
  checkModifiers(issues, `${path}.modifiers`, relic.modifiers ?? []);
  checkPlayerContentTags(issues, path, relic.tags, relic.synergyTags);
  if (typeof relic.unique !== 'boolean') {
    issues.error('invalid_value', `${path}.unique`, 'must be a boolean');
  }
  checkRelicOfferFields(issues, relic);
}

export function checkSpecialization(issues: IssueCollector, spec: SpecializationDef, ctx: EffectContext): void {
  const path = `specialization[${spec.id}]`;
  checkOneOf(issues, `${path}.classId`, CLASS_IDS, spec.classId, 'class');
  spec.traitEffects.forEach((effect, index) => {
    checkEffect(issues, `${path}.traitEffects[${String(index)}]`, effect, ctx);
  });
  checkModifiers(issues, `${path}.attributeModifiers`, spec.attributeModifiers);
  checkPlayerContentTags(issues, path, spec.tags, spec.synergyTags);
}

