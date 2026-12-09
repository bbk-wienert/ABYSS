import { ATTRIBUTE_IDS } from '../canon/attributes';
import { CLASS_IDS } from '../canon/classes';
import { CAST_ORIGINS, type AbilityCastDef } from './abilityDefinitions';
import type { ContentBundle } from './contentBundle';
import type { AbilityDef } from './definitions';
import { checkEffect, type EffectContext } from './validateEffects';
import { findById, hasDefinition, hasId } from './validationRules';
import { checkNumber, checkOneOf, isOneOf, type IssueCollector, type NumberRule } from './validation';

/** A5b rules for `AbilityDef.cast`, `evolution`, `classOnly` and `specializationOnly` (H1 wishes). */

export function checkAbilityA5bFields(issues: IssueCollector, bundle: ContentBundle, ability: AbilityDef, ctx: EffectContext): void {
  const path = `ability[${ability.id}]`;
  if (ability.cast !== undefined) {
    checkCast(issues, bundle, `${path}.cast`, ability, ability.cast, ctx);
  }
  const evolution = ability.evolution;
  if (evolution !== undefined) {
    if (evolution.resultId === ability.id || !hasId(bundle.ability, evolution.resultId)) {
      issues.error('unknown_reference', `${path}.evolution.resultId`, `"${evolution.resultId}" is not another known ability`);
    }
    const partner: string = evolution.partner;
    if (!isOneOf(ATTRIBUTE_IDS, partner) && !hasDefinition(bundle, partner)) {
      issues.error('unknown_reference', `${path}.evolution.partner`, `"${partner}" is neither an attribute nor a known kind:id`);
    }
  }
  if (ability.classOnly !== undefined) {
    checkOneOf(issues, `${path}.classOnly`, CLASS_IDS, ability.classOnly, 'class');
  }
  if (ability.specializationOnly !== undefined) {
    const spec = findById(bundle.specialization, ability.specializationOnly);
    if (spec === undefined) {
      issues.error('unknown_reference', `${path}.specializationOnly`, `unknown specialization "${ability.specializationOnly}"`);
    } else if (ability.classOnly !== undefined && spec.classId !== ability.classOnly) {
      issues.error('invalid_value', `${path}.specializationOnly`, `"${spec.id}" does not belong to class "${ability.classOnly}"`);
    }
  }
}

/** Per-level list: 1 … `levels.length` entries (shorter lists repeat their last entry). */
function checkLevelList(issues: IssueCollector, path: string, values: readonly number[], levelCount: number, rule: NumberRule): void {
  checkNumber(issues, `${path}.length`, values.length, { min: 1, max: levelCount });
  values.forEach((value, index) => {
    checkNumber(issues, `${path}[${String(index)}]`, value, rule);
  });
}

function checkCast(
  issues: IssueCollector,
  bundle: ContentBundle,
  path: string,
  ability: AbilityDef,
  cast: AbilityCastDef,
  ctx: EffectContext,
): void {
  const levels = ability.levels.length;
  const levelRule: NumberRule = { min: 1, max: levels, isInteger: true };
  checkOneOf(issues, `${path}.origin`, CAST_ORIGINS, cast.origin, 'cast origin');
  checkNumber(issues, `${path}.acquireRange`, cast.acquireRange, { greaterThan: 0 });
  if (cast.castCountByLevel !== undefined) {
    checkLevelList(issues, `${path}.castCountByLevel`, cast.castCountByLevel, levels, { min: 1, isInteger: true });
  }
  if (cast.densest !== undefined) {
    checkNumber(issues, `${path}.densest.samples`, cast.densest.samples, { min: 1, isInteger: true });
    checkNumber(issues, `${path}.densest.radius`, cast.densest.radius, { greaterThan: 0 });
  }
  if (cast.cursorMaxRange !== undefined) {
    checkNumber(issues, `${path}.cursorMaxRange`, cast.cursorMaxRange, { greaterThan: 0 });
  }
  if (cast.perPlayerLevel !== undefined) {
    checkNumber(issues, `${path}.perPlayerLevel`, cast.perPlayerLevel, {});
  }
  if (cast.imbue !== undefined) {
    checkEffect(issues, `${path}.imbue`, cast.imbue, ctx, 1);
  }
  const chaos = cast.chaos;
  if (chaos !== undefined) {
    checkNumber(issues, `${path}.chaos.jumpsByLevel.length`, chaos.jumpsByLevel.length, { min: 1, max: levels });
    chaos.jumpsByLevel.forEach(([min, max], index) => {
      const jumpPath = `${path}.chaos.jumpsByLevel[${String(index)}]`;
      checkNumber(issues, `${jumpPath}[0]`, min, { min: 0, isInteger: true });
      checkNumber(issues, `${jumpPath}[1]`, max, { min, isInteger: true });
    });
    checkNumber(issues, `${path}.chaos.jumpRange`, chaos.jumpRange, { greaterThan: 0 });
    checkLevelList(issues, `${path}.chaos.splitChanceByLevel`, chaos.splitChanceByLevel, levels, { min: 0, max: 1 });
    checkNumber(issues, `${path}.chaos.statusChance`, chaos.statusChance, { min: 0, max: 1 });
  }
  const orbit = cast.orbit;
  if (orbit !== undefined) {
    checkLevelList(issues, `${path}.orbit.durationByLevel`, orbit.durationByLevel, levels, { greaterThan: 0 });
    if (orbit.discharge !== undefined) {
      const discharge = orbit.discharge;
      checkNumber(issues, `${path}.orbit.discharge.fromLevel`, discharge.fromLevel, levelRule);
      checkNumber(issues, `${path}.orbit.discharge.interval`, discharge.interval, { greaterThan: 0 });
      checkNumber(issues, `${path}.orbit.discharge.range`, discharge.range, { greaterThan: 0 });
      checkEffect(issues, `${path}.orbit.discharge.block`, discharge.block, ctx, 1);
    }
  }
  cast.shadow?.concealedEffectsByLevel.forEach((blocks, levelIndex) => {
    blocks?.forEach((block, index) => {
      checkEffect(issues, `${path}.shadow.concealedEffectsByLevel[${String(levelIndex)}][${String(index)}]`, block, ctx);
    });
  });
  if (cast.secondFieldFromLevel !== undefined) {
    checkNumber(issues, `${path}.secondFieldFromLevel`, cast.secondFieldFromLevel, levelRule);
  }
  if (cast.returnFromLevel !== undefined) {
    checkNumber(issues, `${path}.returnFromLevel`, cast.returnFromLevel, levelRule);
  }
  if (cast.attunementByLevel !== undefined) {
    checkLevelList(issues, `${path}.attunementByLevel`, cast.attunementByLevel, levels, { greaterThan: 0 });
  }
  const echo = cast.weaponHitEcho;
  if (echo !== undefined) {
    if (echo.abilityId === ability.id || !hasId(bundle.ability, echo.abilityId)) {
      issues.error('unknown_reference', `${path}.weaponHitEcho.abilityId`, `"${echo.abilityId}" is not another known ability`);
    }
    checkLevelList(issues, `${path}.weaponHitEcho.factorByLevel`, echo.factorByLevel, levels, { greaterThan: 0 });
    checkNumber(issues, `${path}.weaponHitEcho.maxPerSecond`, echo.maxPerSecond, { greaterThan: 0 });
  }
}
