import { ATTRIBUTE_IDS } from '../canon/attributes';
import { PLAYER_STATE_IDS } from '../canon/combat';
import { MANA_COST_RULE } from '../canon/resources';
import { ABILITY_TARGETING_MODES, WEAPON_BASE_WEIGHTS } from '../canon/weapons';
import { ENEMY_ROLE_IDS, REGION_EVENT, REGION_MECHANIC } from '../canon/world';
import type { ContentBundle } from './contentBundle';
import type { AbilityDef, ClassDef, EnemyDef, RegionDef, WeaponDef } from './definitions';
import { checkEffect, type EffectContext } from './validateEffects';
import { checkTags } from './validateDefinitions';
import { checkPlayerTags, findById, hasDefinition, hasId } from './validationRules';
import { checkBeat, checkKindTags, checkSfxKeys } from './validateWorldAudio';
import { checkRegionMap } from './validateRegionMap';
import { checkNumber, checkOneOf, isOneOf, lookupCanon, type IssueCollector } from './validation';
import type { RegionSpawnProfileDef } from './worldDefinitions';

/**
 * Rules for the M2 fields of the M1 kinds (TA 17.6). References are looked up
 * null-safely (findById/hasId), so a malformed entry is reported only once.
 */

/**
 * Since A4 (weapon data E1 uses only 100 / 70 / 45) validateContent checks
 * `baseWeight` against `WEAPON_BASE_WEIGHTS`. `false` would fall back to the
 * A3 transition rule `baseWeight > 0`.
 */
export const ENFORCE_WEAPON_BASE_WEIGHTS: boolean = true;

/** Q14, DR C15: a weapon's offer weight is one of `WEAPON_BASE_WEIGHTS`. */
export function checkWeaponBaseWeight(issues: IssueCollector, path: string, baseWeight: number): void {
  if (!(WEAPON_BASE_WEIGHTS as readonly number[]).includes(baseWeight)) {
    issues.error('canon_mismatch', path, `must be one of ${WEAPON_BASE_WEIGHTS.join(' / ')} (Q14), got ${String(baseWeight)}`);
  }
}

export function checkWeaponFields(issues: IssueCollector, bundle: ContentBundle, weapon: WeaponDef, ctx: EffectContext): void {
  const path = `weapon[${weapon.id}]`;
  checkPlayerTags(issues, path, weapon.tags);
  checkTags(issues, path, weapon.synergyTags, 'synergyTags');
  if (ENFORCE_WEAPON_BASE_WEIGHTS) {
    checkWeaponBaseWeight(issues, `${path}.baseWeight`, weapon.baseWeight);
  } else {
    checkNumber(issues, `${path}.baseWeight`, weapon.baseWeight, { greaterThan: 0 });
  }
  const weaponCtx: EffectContext = { ...ctx, isWeapon: true };
  weapon.levels.forEach((level, levelIndex) => {
    level.effects.forEach((effect, index) => {
      checkEffect(issues, `${path}.levels[${String(levelIndex)}].effects[${String(index)}]`, effect, weaponCtx);
    });
  });
  const evolution = weapon.evolution;
  if (evolution === undefined) {
    return;
  }
  if (evolution.resultId === weapon.id || !hasId(bundle.weapon, evolution.resultId)) {
    issues.error('unknown_reference', `${path}.evolution.resultId`, `"${evolution.resultId}" is not another known weapon`);
  }
  const partner: string = evolution.partner;
  if (!isOneOf(ATTRIBUTE_IDS, partner) && !hasDefinition(bundle, partner)) {
    issues.error('unknown_reference', `${path}.evolution.partner`, `"${partner}" is neither an attribute nor a known kind:id`);
  }
}

export function checkAbilityFields(issues: IssueCollector, ability: AbilityDef, ctx: EffectContext): void {
  const path = `ability[${ability.id}]`;
  checkPlayerTags(issues, path, ability.tags);
  checkTags(issues, path, ability.synergyTags, 'synergyTags');
  checkOneOf(issues, `${path}.targeting`, ABILITY_TARGETING_MODES, ability.targeting, 'targeting mode');
  if (ability.bloodThreshold !== undefined) {
    checkNumber(issues, `${path}.bloodThreshold`, ability.bloodThreshold, { greaterThan: 0, max: 1 });
  }
  const excluded: readonly string[] = MANA_COST_RULE.excludedActivations;
  ability.levels.forEach((level, levelIndex) => {
    const levelPath = `${path}.levels[${String(levelIndex)}]`;
    if (level.cost?.resource === 'mana' && excluded.includes(ability.activation)) {
      issues.error('path_rule', `${levelPath}.cost`, `${ability.activation} abilities never cost mana (canon 8.4)`);
    }
    level.effects.forEach((effect, index) => {
      checkEffect(issues, `${levelPath}.effects[${String(index)}]`, effect, ctx);
    });
  });
}

/** `ctx` must be the enemy context with `requireTelegraph`. */
export function checkEnemyFields(issues: IssueCollector, enemy: EnemyDef, ctx: EffectContext): void {
  const path = `enemy[${enemy.id}]`;
  checkKindTags(issues, path, enemy.kindTags);
  const canStagger = enemy.role === 'miniboss' || enemy.role === 'boss';
  const hasStaggerData =
    enemy.staggerable !== undefined || enemy.staggerThreshold !== undefined || enemy.staggerEscalation !== undefined;
  if (hasStaggerData && !canStagger) {
    issues.error('path_rule', path, 'stagger data only for miniboss and boss (canon 8.6)');
  }
  if (enemy.staggerThreshold !== undefined) {
    checkNumber(issues, `${path}.staggerThreshold`, enemy.staggerThreshold, { greaterThan: 0 });
  }
  if (enemy.staggerEscalation !== undefined) {
    checkNumber(issues, `${path}.staggerEscalation`, enemy.staggerEscalation, { min: 1 });
  }
  if (enemy.maxAlive !== undefined) {
    checkNumber(issues, `${path}.maxAlive`, enemy.maxAlive, { min: 1, isInteger: true });
  }
  enemy.attacks.forEach((attack, index) => {
    checkEffect(issues, `${path}.attacks[${String(index)}]`, attack, ctx);
  });
  checkSfxKeys(issues, path, enemy.sfxKeys, ctx.soundIds);
}

export function checkRegionFields(issues: IssueCollector, bundle: ContentBundle, region: RegionDef): void {
  const path = `region[${region.id}]`;
  const canonMechanic = lookupCanon(REGION_MECHANIC, region.id);
  if (canonMechanic !== undefined && region.mechanicId !== canonMechanic) {
    issues.error('canon_mismatch', `${path}.mechanicId`, `canon mechanic is "${canonMechanic}"`);
  }
  const canonEvent = lookupCanon(REGION_EVENT, region.id);
  if (canonEvent !== undefined && region.eventId !== canonEvent) {
    issues.error('canon_mismatch', `${path}.eventId`, `canon event is "${canonEvent}"`);
  }
  if (region.beat !== undefined) {
    checkBeat(issues, `${path}.beat`, region.beat);
  }
  checkRegionMap(issues, `${path}.map`, region.map);
  if (region.musicId !== undefined && !hasId(bundle.music, region.musicId)) {
    issues.error('unknown_reference', `${path}.musicId`, `unknown music piece "${region.musicId}"`);
  }
  if (region.spawnProfile !== undefined) {
    checkSpawnProfile(issues, bundle, `${path}.spawnProfile`, region.spawnProfile);
  }
}

function checkSpawnProfile(issues: IssueCollector, bundle: ContentBundle, path: string, profile: RegionSpawnProfileDef): void {
  checkNumber(issues, `${path}.bossTime`, profile.bossTime, { greaterThan: 0 });
  profile.segments.forEach((segment, index) => {
    const segmentPath = `${path}.segments[${String(index)}]`;
    checkNumber(issues, `${segmentPath}.endTime`, segment.endTime, { greaterThan: segment.startTime });
    checkNumber(issues, `${segmentPath}.aliveMaxStart`, segment.aliveMaxStart, { min: segment.aliveMinStart });
    checkNumber(issues, `${segmentPath}.aliveMaxEnd`, segment.aliveMaxEnd, { min: segment.aliveMinEnd });
    checkNumber(issues, `${segmentPath}.spawnRate`, segment.spawnRate, { greaterThan: 0 });
    segment.composition.forEach((entry, entryIndex) => {
      const entryPath = `${segmentPath}.composition[${String(entryIndex)}]`;
      checkNumber(issues, `${entryPath}.weight`, entry.weight, { greaterThan: 0 });
      if (!hasId(bundle.enemy, entry.enemyId)) {
        issues.error('unknown_reference', `${entryPath}.enemyId`, `unknown enemy "${entry.enemyId}"`);
      }
    });
    for (const role of Object.keys(segment.roleCaps ?? {})) {
      checkOneOf(issues, `${segmentPath}.roleCaps.${role}`, ENEMY_ROLE_IDS, role, 'enemy role');
    }
  });
  profile.events.forEach((event, index) => {
    const eventPath = `${path}.events[${String(index)}]`;
    checkNumber(issues, `${eventPath}.time`, event.time, { min: 0 });
    event.enemyIds.forEach((id, idIndex) => {
      if (!hasId(bundle.enemy, id)) {
        issues.error('unknown_reference', `${eventPath}.enemyIds[${String(idIndex)}]`, `unknown enemy "${id}"`);
      }
    });
  });
}

export function checkClassFields(issues: IssueCollector, bundle: ContentBundle, classDef: ClassDef, ctx: EffectContext): void {
  const path = `class[${classDef.id}]`;
  checkPlayerTags(issues, path, classDef.tags);
  classDef.playerStates.forEach((state, index) => {
    checkOneOf(issues, `${path}.playerStates[${String(index)}]`, PLAYER_STATE_IDS, state, 'player state');
  });
  classDef.specializations.forEach((id, index) => {
    const spec = findById(bundle.specialization, id);
    if (spec?.classId !== classDef.id) {
      issues.error('unknown_reference', `${path}.specializations[${String(index)}]`, `no specialization "${id}" for this class`);
    }
  });
  classDef.traitEffects.forEach((effect, index) => {
    checkEffect(issues, `${path}.traitEffects[${String(index)}]`, effect, ctx);
  });
}
