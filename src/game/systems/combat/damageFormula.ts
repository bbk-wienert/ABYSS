import { COMBAT_RULES, DAMAGE_TYPE_COUNT, damageTypeIndex, type TargetCategory } from './combatRules';

/*
 * The damage formula of COMBAT_SYSTEM.md 4 as pure, allocation-free functions.
 * Per-type values live in Float64Arrays indexed by `damageTypeIndex`.
 *
 *   B   = W_base × L × Ev × I
 *   O_i = B × (1 + P_i) × (1 + min(C, 1.5)) × (1 + clamp(Vc, −0.5, 1.0))
 *   Ok  = O × K
 *   D_i = Ok_i × s_i × (1 + min(V_i, 0.6)) × (1 − A) × (1 − R_i)
 *   D   = max(1, round_half_up(Σ D_i)) if Σ > 0
 */

const RULES = COMBAT_RULES;

/** Mutable input of one hit; reuse one instance (no allocation per hit). */
export class HitInput {
  /** B = W_base × L × Ev × I. */
  baseDamage = 0;
  /** Share per damage type, base shares plus additional components (4.8). */
  readonly shares = new Float64Array(DAMAGE_TYPE_COUNT);
  /** General power P (attribute `damage`, tag-bound bonuses of the instance). */
  power = 0;
  /** Extra power per damage type (4.3 rule 7). */
  readonly powerByType = new Float64Array(DAMAGE_TYPE_COUNT);
  conditional = 0;
  corruption = 0;
  /** K: 1 without crit, otherwise the capped crit multiplier. */
  critMultiplier = 1;
  /** Vulnerability for every type (curse, stagger) and per type (shock). */
  vulnerability = 0;
  readonly vulnerabilityByType = new Float64Array(DAMAGE_TYPE_COUNT);
  /** Raw armor of the target and armor_break stacks (4.6). */
  armor = 0;
  armorBreakStacks = 0;
  /** Raw resistances; clamped per category in the formula (4.7). */
  readonly resistances = new Float64Array(DAMAGE_TYPE_COUNT);
  category: TargetCategory = 'normal';

  reset(): void {
    this.baseDamage = 0;
    this.shares.fill(0);
    this.power = 0;
    this.powerByType.fill(0);
    this.conditional = 0;
    this.corruption = 0;
    this.critMultiplier = 1;
    this.vulnerability = 0;
    this.vulnerabilityByType.fill(0);
    this.armor = 0;
    this.armorBreakStacks = 0;
    this.resistances.fill(0);
    this.category = 'normal';
  }
}

/** Result of one hit; reuse one instance. */
export class DamageResult {
  /** Rounded damage that is applied. */
  total = 0;
  /** Sum before rounding. */
  raw = 0;
  readonly byType = new Float64Array(DAMAGE_TYPE_COUNT);
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** 4.9 – rounds .5 up (also for negative values, which never occur for damage). */
export function roundHalfUp(value: number): number {
  return Math.floor(value + 0.5);
}

/** 4.6 – damage reduction from armor and armor_break stacks (cap 75 %, no negative armor). */
export function armorReduction(armor: number, armorBreakStacks = 0): number {
  const stacks = clamp(Math.floor(armorBreakStacks), 0, RULES.armorBreakMaxStacks);
  const effective = Math.max(0, armor) * (1 - RULES.armorBreakPerStack * stacks);
  if (effective <= 0) {
    return 0;
  }
  return Math.min(RULES.armorReductionCap, effective / (effective + RULES.armorConstant));
}

/** 4.7 – resistance limited by target category; `radiant` at most +0.25. */
export function clampResistance(value: number, typeIndex: number, category: TargetCategory): number {
  const range = RULES.resistanceRange[category];
  let max: number = range.max;
  if (typeIndex === RADIANT_INDEX && max > RULES.radiantResistanceCap) {
    max = RULES.radiantResistanceCap;
  }
  return clamp(value, range.min, max);
}

const RADIANT_INDEX = damageTypeIndex('radiant');

/** 4.4 – crit chance with source and target bonus; overflow above 100 % is lost. */
export function critChance(attackerChance: number, sourceBonus: number, targetBonus: number): number {
  return clamp(attackerChance + sourceBonus + targetBonus, 0, RULES.critChanceCap);
}

/** 4.4 – crit multiplier K, capped at 4.0. */
export function critMultiplier(attackerCritDamage: number, sourceBonus: number): number {
  return Math.min(RULES.critDamageCap, attackerCritDamage + sourceBonus);
}

/** One crit roll per hit (13: crit comes first in the roll order). */
export function rollCrit(chance: number, roll: number): boolean {
  return chance >= 1 || (chance > 0 && roll < chance);
}

function groupFactor(input: HitInput): number {
  const conditional = clamp(input.conditional, RULES.conditionalFloor, RULES.conditionalCap);
  const corruption = clamp(input.corruption, RULES.corruptionFloor, RULES.corruptionCap);
  return (1 + conditional) * (1 + corruption);
}

/** Computes a hit against an enemy (4.1). Writes `out` and returns `out.total`. */
export function computeHitDamage(input: HitInput, out: DamageResult): number {
  const groups = groupFactor(input);
  const armorFactor = 1 - armorReduction(input.armor, input.armorBreakStacks);
  let sum = 0;
  for (let index = 0; index < DAMAGE_TYPE_COUNT; index += 1) {
    const share = input.shares[index] ?? 0;
    if (share <= 0) {
      out.byType[index] = 0;
      continue;
    }
    const power = Math.max(RULES.powerFloor, input.power + (input.powerByType[index] ?? 0));
    const offense = input.baseDamage * (1 + power) * groups * input.critMultiplier;
    const vulnerability = Math.min(RULES.vulnerabilityCap, input.vulnerability + (input.vulnerabilityByType[index] ?? 0));
    const resistance = clampResistance(input.resistances[index] ?? 0, index, input.category);
    const value = offense * share * (1 + vulnerability) * armorFactor * (1 - resistance);
    out.byType[index] = value;
    sum += value;
  }
  out.raw = sum;
  out.total = sum > 0 ? Math.max(1, roundHalfUp(sum)) : 0;
  return out.total;
}

/**
 * 6.1 – potency of one DoT stack: dot_ratio × B × (1 + P) × (1 + C) × (1 + Vc),
 * without crit; snapshotted when the status is applied.
 */
export function dotPotency(dotRatio: number, baseDamage: number, power: number, conditional: number, corruption: number): number {
  const p = Math.max(RULES.powerFloor, power);
  const c = clamp(conditional, RULES.conditionalFloor, RULES.conditionalCap);
  const vc = clamp(corruption, RULES.corruptionFloor, RULES.corruptionCap);
  return dotRatio * baseDamage * (1 + p) * (1 + c) * (1 + vc);
}

/** 6.1 – one DoT tick of one damage type: no armor, no crit, vulnerability and resistance apply. */
export function dotTickValue(
  potencySum: number,
  vulnerability: number,
  resistance: number,
  typeIndex: number,
  category: TargetCategory,
): number {
  const v = Math.min(RULES.vulnerabilityCap, vulnerability);
  return potencySum * (1 + v) * (1 - clampResistance(resistance, typeIndex, category));
}

/**
 * 4.9 – DoT carry: adds the fraction of the last tick and returns the whole
 * part to apply. `carry[index]` keeps the remainder.
 */
export function applyCarry(value: number, carry: Float64Array, index: number): number {
  const total = value + (carry[index] ?? 0);
  const whole = Math.floor(total);
  carry[index] = total - whole;
  return whole;
}

/** Input of an enemy hit on the player (4.11). */
export interface PlayerHitInput {
  /** E_base incl. region and time scaling. */
  readonly baseDamage: number;
  /** EP: additive enemy bonuses. */
  readonly enemyPower: number;
  readonly enemyWeakened: boolean;
  /** Vp, capped at +0.30. */
  readonly playerVulnerability: number;
  readonly playerArmor: number;
  /** DR_p, capped by canon (40 %). */
  readonly damageReduction: number;
}

/** 4.11 – unrounded damage against the player. */
export function playerHitRaw(input: PlayerHitInput, damageReductionCap: number): number {
  const weaken = input.enemyWeakened ? RULES.player.weakenReduction : 0;
  const enemy = input.baseDamage * (1 + input.enemyPower) * (1 - weaken);
  const vulnerability = clamp(input.playerVulnerability, 0, RULES.player.vulnerabilityCap);
  const reduction = clamp(input.damageReduction, 0, damageReductionCap);
  return enemy * (1 + vulnerability) * (1 - armorReduction(input.playerArmor)) * (1 - reduction);
}

/** 4.11 – rounded damage against the player (minimum 1). */
export function computePlayerHitDamage(input: PlayerHitInput, damageReductionCap: number): number {
  const raw = playerHitRaw(input, damageReductionCap);
  return raw > 0 ? Math.max(1, roundHalfUp(raw)) : 0;
}

/** 5 – effective weapon cooldown with attack speed (cap +1.50, minimum 0.15 s). */
export function effectiveCooldown(cooldown: number, attackSpeed: number): number {
  const speed = clamp(attackSpeed, -0.9, RULES.attack.attackSpeedCap);
  return Math.max(RULES.attack.minCooldown, cooldown / (1 + speed));
}

/** 5 – linear size factor of `area` (√(1 + area)); projectile hitboxes at most ×1.5. */
export function areaSizeFactor(area: number, isProjectile = false): number {
  const factor = Math.sqrt(Math.max(0, 1 + area));
  return isProjectile ? Math.min(RULES.attack.projectileAreaRadiusCap, factor) : factor;
}
