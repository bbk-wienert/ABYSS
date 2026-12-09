import { DAMAGE_TYPES } from '../canon/combat';
import { ENEMY_ROLE_IDS } from '../canon/world';
import type { ContentBundle } from './contentBundle';
import type { EnemyDef } from './definitions';
import {
  ENEMY_ATTACK_PATTERN_KINDS,
  ENEMY_AURA_BUFFS,
  ENEMY_HEALTH_CURVES,
  ENEMY_MOVEMENT_KINDS,
  type EnemyAttackTimingDef,
  type EnemyMovementDef,
} from './enemyDefinitions';
import { isSnakeCaseId } from './ids';
import { checkPositiveFields } from './validateEffectExtras';
import { hasId } from './validationRules';
import { checkNumber, checkOneOf, type IssueCollector } from './validation';
import { SPAWN_PATTERN_IDS } from './waveDefinitions';

/** A5b rules for `EnemyDef.behavior` (template: `enemyProfiles` of G1). */

/** PROGRESSION 2.3.2 – essence drop lists (`EssenceSourceId`). */
export const ESSENCE_SOURCE_IDS = [...ENEMY_ROLE_IDS, 'boss_add', 'abyss_herald'] as const;

const SUB_ROLES = [...ENEMY_ROLE_IDS, 'fast'] as const;

export function checkEnemyBehavior(issues: IssueCollector, bundle: ContentBundle, enemy: EnemyDef): void {
  const behavior = enemy.behavior;
  if (behavior === undefined) {
    return;
  }
  const path = `enemy[${enemy.id}].behavior`;
  if (behavior.subRole !== undefined) {
    checkOneOf(issues, `${path}.subRole`, SUB_ROLES, behavior.subRole, 'sub role');
  }
  checkNumber(issues, `${path}.armor`, behavior.armor, { min: 0 });
  checkNumber(issues, `${path}.knockbackResist`, behavior.knockbackResist, { min: 0, max: 1 });
  checkNumber(issues, `${path}.damagePerMinute`, behavior.damagePerMinute, { min: 0 });
  checkOneOf(issues, `${path}.healthCurve`, ENEMY_HEALTH_CURVES, behavior.healthCurve, 'health curve');
  checkOneOf(issues, `${path}.contactDamageType`, DAMAGE_TYPES, behavior.contactDamageType, 'damage type');
  checkMovement(issues, `${path}.movement`, behavior.movement);
  const blockIds = new Set<string>(enemy.attacks.map((attack) => attack.effectId));
  const timed = new Set<string>();
  behavior.attacks.forEach((attack, index) => {
    const attackPath = `${path}.attacks[${String(index)}]`;
    if (!blockIds.has(attack.effectId)) {
      issues.error('unknown_reference', `${attackPath}.effectId`, `no attack block "${attack.effectId}"`);
    }
    if (timed.has(attack.effectId)) {
      issues.error('duplicate_id', `${attackPath}.effectId`, `attack "${attack.effectId}" timed twice`);
    }
    timed.add(attack.effectId);
    checkAttackTiming(issues, attackPath, attack);
  });
  for (const id of blockIds) {
    if (!timed.has(id)) {
      issues.error('missing_definition', `${path}.attacks`, `attack block "${id}" has no timing`);
    }
  }
  const summon = behavior.summon;
  if (summon !== undefined) {
    if (summon.enemyId === enemy.id || !hasId(bundle.enemy, summon.enemyId)) {
      issues.error('unknown_reference', `${path}.summon.enemyId`, `"${summon.enemyId}" is not another known enemy`);
    }
    checkNumber(issues, `${path}.summon.count`, summon.count, { min: 1, isInteger: true });
    checkNumber(issues, `${path}.summon.maxOwned`, summon.maxOwned, { min: summon.count, isInteger: true });
    checkPositiveFields(issues, `${path}.summon`, summon, ['interval', 'telegraph', 'radiusMax']);
    checkNumber(issues, `${path}.summon.initialDelay`, summon.initialDelay, { min: 0 });
    checkNumber(issues, `${path}.summon.radiusMin`, summon.radiusMin, { min: 0, max: summon.radiusMax });
  }
  const aura = behavior.aura;
  if (aura !== undefined) {
    checkOneOf(issues, `${path}.aura.buff`, ENEMY_AURA_BUFFS, aura.buff, 'aura buff');
    checkNumber(issues, `${path}.aura.radius`, aura.radius, { greaterThan: 0 });
    checkNumber(issues, `${path}.aura.damageTakenReduction`, aura.damageTakenReduction, { greaterThan: 0, max: 1 });
    checkNumber(issues, `${path}.aura.linger`, aura.linger, { min: 0 });
  }
  checkOneOf(issues, `${path}.essenceSource`, ESSENCE_SOURCE_IDS, behavior.essenceSource, 'essence source');
  if (behavior.spawnPatternHint !== undefined) {
    checkOneOf(issues, `${path}.spawnPatternHint`, SPAWN_PATTERN_IDS, behavior.spawnPatternHint, 'spawn pattern');
  }
  if (typeof behavior.artKey !== 'string' || !isSnakeCaseId(behavior.artKey)) {
    issues.error('invalid_id', `${path}.artKey`, `"${String(behavior.artKey)}" is not a snake_case key`);
  }
}

function checkMovement(issues: IssueCollector, path: string, movement: EnemyMovementDef): void {
  if (!checkOneOf(issues, `${path}.kind`, ENEMY_MOVEMENT_KINDS, movement.kind, 'movement')) {
    return;
  }
  switch (movement.kind) {
    case 'seek':
      break;
    case 'weave':
      checkPositiveFields(issues, path, movement, ['amplitude', 'frequency']);
      break;
    case 'flock':
      checkNumber(issues, `${path}.groupMin`, movement.groupMin, { min: 1, isInteger: true });
      checkNumber(issues, `${path}.groupMax`, movement.groupMax, { min: movement.groupMin, isInteger: true });
      checkPositiveFields(issues, path, movement, ['spacing', 'weaveAmplitude', 'weaveFrequency']);
      break;
    case 'keep_range':
      checkNumber(issues, `${path}.min`, movement.min, { min: 0 });
      checkNumber(issues, `${path}.max`, movement.max, { greaterThan: movement.min });
      break;
    case 'follow_allies':
      checkPositiveFields(issues, path, movement, ['minPlayerDistance', 'searchRadius']);
      break;
  }
}

function checkAttackTiming(issues: IssueCollector, path: string, attack: EnemyAttackTimingDef): void {
  const pattern = attack.pattern;
  if (checkOneOf(issues, `${path}.pattern.kind`, ENEMY_ATTACK_PATTERN_KINDS, pattern.kind, 'attack pattern')) {
    if (pattern.kind === 'lines') {
      checkNumber(issues, `${path}.pattern.count`, pattern.count, { min: 1, isInteger: true });
      checkNumber(issues, `${path}.pattern.spreadAngle`, pattern.spreadAngle, { min: 0, max: 360 });
    } else if (pattern.kind === 'charge') {
      checkPositiveFields(issues, `${path}.pattern`, pattern, ['speed', 'width']);
    }
  }
  checkPositiveFields(issues, path, attack, ['triggerRange', 'cooldown', 'statusDuration', 'weight']);
  for (const field of ['activeTime', 'recovery', 'initialCooldown'] as const) {
    checkNumber(issues, `${path}.${field}`, attack[field], { min: 0 });
  }
  if (attack.maxOwnProjectiles !== undefined) {
    checkNumber(issues, `${path}.maxOwnProjectiles`, attack.maxOwnProjectiles, { min: 1, isInteger: true });
  }
  if (attack.durationByDistance !== undefined) {
    checkNumber(issues, `${path}.durationByDistance.speed`, attack.durationByDistance.speed, { greaterThan: 0 });
    checkNumber(issues, `${path}.durationByDistance.extra`, attack.durationByDistance.extra, { min: 0 });
  }
}
