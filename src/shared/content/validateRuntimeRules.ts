import { ENEMY_ROLE_IDS } from '../canon/world';
import type { CombatRulesDef } from './combatRules';
import type { EnemyRuntimeRulesDef } from './enemyRuntimeRules';
import { checkPositiveFields } from './validateEffectExtras';
import { checkSoundRef } from './validationRules';
import { checkNumber, checkOneOf, createIssueCollector, type IssueCollector, type ValidationReport } from './validation';

/*
 * A5b: checks of the run-wide rule objects `combatRules` (src/data/combat.ts)
 * and `enemyRules` (src/data/enemies.ts). Not content kinds, so not part of
 * validateContent; data tests (and later the startup) call these directly.
 * Only invariants the code relies on – tuning values stay free.
 */

const SHARE = { min: 0, max: 1 } as const;

function checkShares(issues: IssueCollector, path: string, owner: object, fields: readonly string[]): void {
  const values = owner as Readonly<Record<string, unknown>>;
  for (const field of fields) {
    const value = values[field];
    checkNumber(issues, `${path}.${field}`, typeof value === 'number' ? value : Number.NaN, SHARE);
  }
}

export function validateCombatRules(rules: CombatRulesDef): ValidationReport {
  const issues = createIssueCollector();
  const path = 'combatRules';
  checkNumber(issues, `${path}.armorConstant`, rules.armorConstant, { greaterThan: 0 });
  checkShares(issues, path, rules, ['armorReductionCap', 'armorBreakPerStack', 'critChanceCap', 'markCritBonus']);
  checkNumber(issues, `${path}.armorBreakMaxStacks`, rules.armorBreakMaxStacks, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.armorBreakPerStack × armorBreakMaxStacks`, rules.armorBreakPerStack * rules.armorBreakMaxStacks, { max: 1 });
  checkNumber(issues, `${path}.critDamageCap`, rules.critDamageCap, { min: 1 });
  for (const category of ['normal', 'elite', 'boss'] as const) {
    const range = rules.resistanceRange[category];
    checkNumber(issues, `${path}.resistanceRange.${category}.max`, range.max, { min: range.min, max: 0.99 });
  }
  checkNumber(issues, `${path}.radiantResistanceCap`, rules.radiantResistanceCap, { max: 0.99 });
  checkShares(issues, `${path}.player`, rules.player, [
    'vulnerabilityCap',
    'reviveHealthShare',
    'barrierCapShareOfMaxHealth',
    'majorAttackHealthShare',
    'majorReductionDefault',
    'healMultiplierFloor',
    'weakenReduction',
    'chillPerStack',
    'chillMax',
    'slow',
    'curseVulnerability',
    'rotHealReduction',
  ]);
  checkPositiveFields(issues, `${path}.attack`, rules.attack, ['minCooldown', 'attackSpeedCap']);
  checkNumber(issues, `${path}.attack.defaultMaxTargets`, rules.attack.defaultMaxTargets, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.attack.amountTechnicalCap`, rules.attack.amountTechnicalCap, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.triggers.maxDepth`, rules.triggers.maxDepth, { min: 0, isInteger: true });
  checkNumber(issues, `${path}.triggers.maxPerFrame`, rules.triggers.maxPerFrame, { min: 1, isInteger: true });
  rules.feedback.hitStopRoles.forEach((role, index) => {
    checkOneOf(issues, `${path}.feedback.hitStopRoles[${String(index)}]`, ENEMY_ROLE_IDS, role, 'enemy role');
  });
  checkNumber(issues, `${path}.projectiles.playerCapacity`, rules.projectiles.playerCapacity, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.projectiles.enemyCapacity`, rules.projectiles.enemyCapacity, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.zones.defaultTickInterval`, rules.zones.defaultTickInterval, { greaterThan: 0 });
  return issues.report();
}

function checkCurve(issues: IssueCollector, path: string, curve: readonly number[]): void {
  if (curve.length === 0) {
    issues.error('invalid_value', path, 'needs at least one value');
  }
  curve.forEach((value, index) => {
    checkNumber(issues, `${path}[${String(index)}]`, value, { greaterThan: 0, min: curve[index - 1] ?? 0 });
  });
}

/** `soundIds`: known sound ids (`contentBundle.sound`); omitted = sound references are not checked. */
export function validateEnemyRuntimeRules(rules: EnemyRuntimeRulesDef, soundIds?: ReadonlySet<string>): ValidationReport {
  const issues = createIssueCollector();
  const path = 'enemyRules';
  const limits = rules.limits;
  for (const field of ['total', 'telegraphMarkers', 'enemyProjectiles', 'chargersTelegraphing'] as const) {
    checkNumber(issues, `${path}.limits.${field}`, limits[field], { min: 1, isInteger: true });
  }
  checkNumber(issues, `${path}.limits.normal`, limits.normal, { min: 1, max: limits.total, isInteger: true });
  checkNumber(issues, `${path}.limits.enemyProjectilesSoft`, limits.enemyProjectilesSoft, { min: 0, max: limits.enemyProjectiles });
  checkShares(issues, `${path}.limits`, limits, ['rangedShare']);
  checkCurve(issues, `${path}.scaling.healthCurve`, rules.scaling.healthCurve);
  checkCurve(issues, `${path}.scaling.swarmHealthCurve`, rules.scaling.swarmHealthCurve);
  const caps = rules.scaling.fairnessCaps;
  for (const field of ['contact', 'minor', 'major', 'critical'] as const) {
    checkNumber(issues, `${path}.scaling.fairnessCaps.${field}`, caps[field], { greaterThan: 0, max: 1 });
  }
  checkNumber(issues, `${path}.fairness.mercy`, rules.fairness.mercy, { greaterThan: 0, max: 1 });
  checkPositiveFields(issues, `${path}.fairness`, rules.fairness, ['escapeSpeed', 'playerHurtRadius']);
  checkPositiveFields(issues, `${path}.ai`, rules.ai, ['gridCellSize', 'lineOfSightStep']);
  checkShares(issues, `${path}.ai`, rules.ai, ['strafeShare']);
  checkPositiveFields(issues, `${path}.targeting`, rules.targeting, ['interval', 'radius']);
  if (soundIds !== undefined) {
    const sounds = rules.sounds;
    for (const field of ['telegraphTick', 'playerHurtSmall', 'playerHurtLarge'] as const) {
      checkSoundRef(issues, `${path}.sounds.${field}`, sounds[field], soundIds);
    }
  }
  return issues.report();
}
