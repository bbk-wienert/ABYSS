import { DAMAGE_TYPES, ELEMENTAL_DAMAGE_TYPES, STATUS_EFFECT_IDS } from '../canon/combat';
import { MAX_LEVEL_BY_SLOT } from '../canon/progression';
import type { ContentBundle } from './contentBundle';
import type { WeaponDef } from './definitions';
import { STATUS_EFFECT_KINDS, type StatusEffectDef } from './statusDefinitions';
import { checkEffect, type EffectContext } from './validateEffects';
import { checkPositiveFields } from './validateEffectExtras';
import { findById, hasId } from './validationRules';
import { checkNumber, checkOneOf, type IssueCollector } from './validation';
import {
  WEAPON_AMOUNT_MODES,
  WEAPON_DPS_PROFILES,
  WEAPON_TRAIT_KINDS,
  type WeaponTraitEntry,
} from './weaponDefinitions';

/** A5b rules for `WeaponDef.combat` and the status tuning fields (E1 templates). */

export function checkWeaponCombat(issues: IssueCollector, bundle: ContentBundle, weapon: WeaponDef, ctx: EffectContext): void {
  const combat = weapon.combat;
  if (combat === undefined) {
    return;
  }
  const path = `weapon[${weapon.id}].combat`;
  if (combat.levelFactors.length !== weapon.levels.length) {
    issues.error('invalid_value', `${path}.levelFactors`, `needs one factor per level (${String(weapon.levels.length)})`);
  }
  combat.levelFactors.forEach((factor, index) => {
    checkNumber(issues, `${path}.levelFactors[${String(index)}]`, factor, { greaterThan: 0 });
  });
  checkNumber(issues, `${path}.evolutionFactor`, combat.evolutionFactor, { min: 1 });
  checkNumber(issues, `${path}.critChanceBonus`, combat.critChanceBonus, { min: 0, max: 1 });
  checkNumber(issues, `${path}.critDamageBonus`, combat.critDamageBonus, { min: 0 });
  checkOneOf(issues, `${path}.amountMode`, WEAPON_AMOUNT_MODES, combat.amountMode, 'amount mode');
  checkNumber(issues, `${path}.amountEfficiency`, combat.amountEfficiency, { greaterThan: 0, max: 1 });
  checkNumber(issues, `${path}.amountSpread`, combat.amountSpread, { min: 0, max: 360 });
  checkOneOf(issues, `${path}.dpsProfile`, WEAPON_DPS_PROFILES, combat.dpsProfile, 'DPS profile');
  checkNumber(issues, `${path}.referenceStDps`, combat.referenceStDps, { greaterThan: 0 });
  const cycle = combat.elementCycle;
  if (cycle !== undefined) {
    if (cycle.elements.length === 0) {
      issues.error('invalid_value', `${path}.elementCycle.elements`, 'needs at least one element');
    }
    cycle.elements.forEach((element, index) => {
      checkOneOf(issues, `${path}.elementCycle.elements[${String(index)}]`, ELEMENTAL_DAMAGE_TYPES, element, 'element');
    });
    for (const [element, status] of Object.entries(cycle.statusByElement)) {
      checkOneOf(issues, `${path}.elementCycle.statusByElement.${element}`, STATUS_EFFECT_IDS, status, 'status effect');
    }
  }
  // Evolutions have one level that continues the base weapon's last level (WEAPON 4.2).
  const maxTraitLevel = combat.evolvesFrom === undefined ? weapon.levels.length : MAX_LEVEL_BY_SLOT.weapon;
  combat.traits.forEach((entry, index) => {
    checkTrait(issues, `${path}.traits[${String(index)}]`, entry, maxTraitLevel, ctx);
  });
  if (combat.evolvesFrom !== undefined) {
    const base = combat.evolvesFrom === weapon.id ? undefined : findById(bundle.weapon, combat.evolvesFrom);
    if (base === undefined) {
      issues.error('unknown_reference', `${path}.evolvesFrom`, `"${combat.evolvesFrom}" is not another known weapon`);
    } else if (base.evolution?.resultId !== weapon.id) {
      issues.error('invalid_value', `${path}.evolvesFrom`, `"${base.id}" does not evolve into this weapon`);
    }
  }
  if (combat.aliasOf !== undefined && (combat.aliasOf === weapon.id || !hasId(bundle.weapon, combat.aliasOf))) {
    issues.error('unknown_reference', `${path}.aliasOf`, `"${combat.aliasOf}" is not another known weapon`);
  }
  if (combat.startPool && (combat.evolvesFrom !== undefined || combat.aliasOf !== undefined)) {
    issues.error('invalid_value', `${path}.startPool`, 'evolution results and aliases are never offered');
  }
}

function checkTrait(issues: IssueCollector, path: string, entry: WeaponTraitEntry, levelCount: number, ctx: EffectContext): void {
  checkNumber(issues, `${path}.fromLevel`, entry.fromLevel, { min: 1, max: levelCount, isInteger: true });
  const trait = entry.trait;
  const tPath = `${path}.trait`;
  if (!checkOneOf(issues, `${tPath}.kind`, WEAPON_TRAIT_KINDS, trait.kind, 'weapon trait')) {
    return;
  }
  const checkStatus = (status: unknown): void => {
    checkOneOf(issues, `${tPath}.statusId`, STATUS_EFFECT_IDS, status, 'status effect');
  };
  switch (trait.kind) {
    case 'every_nth':
      checkNumber(issues, `${tPath}.n`, trait.n, { min: 2, isInteger: true });
      checkPositiveFields(issues, tPath, trait, ['instanceFactorMul', 'knockbackMul', 'extraProjectiles']);
      if (trait.extraBlock !== undefined) {
        checkEffect(issues, `${tPath}.extraBlock`, trait.extraBlock, ctx, 1);
      }
      break;
    case 'rupture':
      checkStatus(trait.statusId);
      checkNumber(issues, `${tPath}.minStacks`, trait.minStacks, { min: 1, isInteger: true });
      checkNumber(issues, `${tPath}.payoutFactor`, trait.payoutFactor, { greaterThan: 0 });
      checkNumber(issues, `${tPath}.perTargetCooldown`, trait.perTargetCooldown, { min: 0 });
      break;
    case 'conditional_vs_status':
      checkStatus(trait.statusId);
      checkNumber(issues, `${tPath}.bonus`, trait.bonus, { greaterThan: 0 });
      break;
    case 'orbit_discharge':
      checkNumber(issues, `${tPath}.interval`, trait.interval, { greaterThan: 0 });
      checkEffect(issues, `${tPath}.block`, trait.block, ctx, 1);
      break;
    case 'status_spread_on_death':
      checkStatus(trait.statusId);
      checkNumber(issues, `${tPath}.range`, trait.range, { greaterThan: 0 });
      break;
    case 'parallel_copies':
      if (trait.offsets.length === 0) {
        issues.error('invalid_value', `${tPath}.offsets`, 'needs at least one offset');
      }
      checkNumber(issues, `${tPath}.sideInstanceFactor`, trait.sideInstanceFactor, { greaterThan: 0 });
      break;
  }
}

export function checkStatusTuning(issues: IssueCollector, status: StatusEffectDef): void {
  const path = `status_effect[${status.id}]`;
  const kind = status.kind;
  if (kind !== undefined) {
    checkOneOf(issues, `${path}.kind`, STATUS_EFFECT_KINDS, kind, 'status kind');
  }
  const onlyFor = (field: string, value: unknown, allowed: string): void => {
    if (value !== undefined && kind !== undefined && kind !== allowed) {
      issues.error('invalid_value', `${path}.${field}`, `only for kind "${allowed}"`);
    }
  };
  if (kind === 'dot' && status.dotRatio === undefined) {
    issues.error('missing_definition', `${path}.dotRatio`, 'kind "dot" needs dotRatio');
  }
  onlyFor('dotRatio', status.dotRatio, 'dot');
  onlyFor('vulnerabilityType', status.vulnerabilityType, 'vulnerability');
  onlyFor('immunityAfter', status.immunityAfter, 'control');
  onlyFor('stopsContactDamage', status.stopsContactDamage, 'control');
  checkPositiveFields(issues, path, status, ['dotRatio']);
  if (status.magnitude !== undefined) {
    checkNumber(issues, `${path}.magnitude`, status.magnitude, { greaterThan: 0, max: 1 });
  }
  if (status.vulnerabilityType !== undefined) {
    checkOneOf(issues, `${path}.vulnerabilityType`, DAMAGE_TYPES, status.vulnerabilityType, 'damage type');
  }
  if (status.immunityAfter !== undefined) {
    checkNumber(issues, `${path}.immunityAfter`, status.immunityAfter, { min: 0 });
  }
  const conversion = status.convertsAt;
  if (conversion !== undefined) {
    checkNumber(issues, `${path}.convertsAt.stacks`, conversion.stacks, { min: 2, max: status.maxStacks, isInteger: true });
    if (conversion.into === status.id) {
      issues.error('invalid_value', `${path}.convertsAt.into`, 'a status cannot convert into itself');
    } else {
      checkOneOf(issues, `${path}.convertsAt.into`, STATUS_EFFECT_IDS, conversion.into, 'status effect');
    }
  }
  const substitute = status.bossSubstituteSlow;
  if (substitute !== undefined) {
    checkNumber(issues, `${path}.bossSubstituteSlow.magnitude`, substitute.magnitude, { greaterThan: 0, max: 1 });
    checkNumber(issues, `${path}.bossSubstituteSlow.duration`, substitute.duration, { greaterThan: 0 });
  }
  const jump = status.deathJump;
  if (jump !== undefined) {
    checkNumber(issues, `${path}.deathJump.range`, jump.range, { greaterThan: 0 });
    checkNumber(issues, `${path}.deathJump.minDuration`, jump.minDuration, { min: 0 });
  }
}
