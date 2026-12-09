import { DAMAGE_TYPES, type DamageType } from '@/shared/canon';
import type { EnemyRoleId } from '@/shared/canon';

/*
 * Start values and rules of the combat core (COMBAT_SYSTEM.md 4–11). Canon
 * hard limits come from `COMBAT_CANON_LIMITS` (src/shared/canon); weapon and
 * status values live in src/data/weapons.ts and src/data/statusEffects.ts.
 *
 * These numbers belong to COMBAT_SYSTEM.md and are kept in one object so they
 * can move into a data module (`src/data/combat.ts`) once the shared contract
 * has a type for them (wish to the software-architect).
 */
export const COMBAT_RULES = {
  /** 4.6 – A = min(cap, armor / (armor + constant)). */
  armorConstant: 100,
  armorReductionCap: 0.75,
  armorBreakPerStack: 0.1,
  armorBreakMaxStacks: 5,
  /** 4.3 – bonus groups. */
  powerFloor: -0.9,
  conditionalCap: 1.5,
  conditionalFloor: -0.9,
  corruptionCap: 1,
  corruptionFloor: -0.5,
  /** 4.5 */
  vulnerabilityCap: 0.6,
  /** 4.4 */
  critChanceCap: 1,
  critDamageCap: 4,
  /** `mark` target bonus (canon 8.6). */
  markCritBonus: 0.15,
  /** 4.7 – resistance range per target category; `radiant` capped separately. */
  resistanceRange: {
    normal: { min: -0.5, max: 0.75 },
    elite: { min: -0.5, max: 0.6 },
    boss: { min: -0.5, max: 0.5 },
  },
  radiantResistanceCap: 0.25,
  /** 4.11 / 8 – player defense. */
  player: {
    vulnerabilityCap: 0.3,
    hitInvulnerability: 0.5,
    reviveInvulnerability: 2,
    reviveHealthShare: 0.5,
    barrierCapShareOfMaxHealth: 0.5,
    majorAttackHealthShare: 0.25,
    majorReductionDefault: 0.5,
    healMultiplierFloor: 0.25,
    lifeStealWindow: 1,
    weakenReduction: 0.25,
    /** 6.5 – player-only status rules. */
    chillPerStack: 0.1,
    chillMax: 0.4,
    slow: 0.3,
    curseVulnerability: 0.1,
    rotHealReduction: 0.5,
  },
  /** 7.5 */
  knockback: { impulseDuration: 0.12, budgetInterval: 0.25 },
  /** 7.6 – thresholds, escalation and duration come from the boss data. */
  stagger: {
    decayDelay: 4,
    decayShareOfThresholdPerSecond: 0.05,
    vulnerability: 0.15,
    defaultDuration: 2,
    defaultEscalation: 1.5,
  },
  /** 2.1 / 7.2 / 7.4 */
  attack: {
    defaultImpactDelay: 0.06,
    defaultMaxTargets: 40,
    minCooldown: 0.15,
    attackSpeedCap: 1.5,
    projectileAreaRadiusCap: 1.5,
    amountTechnicalCap: 8,
  },
  /** 9 – trigger depth and proc budget. */
  triggers: { maxDepth: 2, maxPerFrame: 64 },
  /** 3 step 2 – kills by `hits_enemies` effects count for the player within this window (canon 8.7). */
  hitsEnemiesKillCreditWindow: 2,
  /** 11 – feedback. */
  feedback: {
    hitStopSeconds: 0.04,
    hitStopMinGap: 0.5,
    hitStopRoles: ['elite', 'miniboss', 'boss'] as readonly EnemyRoleId[],
    damageNumberPool: 80,
    damageNumberMergeWindow: 0.15,
    damageNumberLifetime: 0.7,
  },
  /** 7.7 – pool limits. */
  projectiles: { playerCapacity: 400, enemyCapacity: 250 },
  /** 6.4 / 6.1 */
  zones: { defaultTickInterval: 0.5 },
} as const;

/** Combat category of a target (COMBAT 2 `cc_category`). */
export type TargetCategory = 'normal' | 'elite' | 'boss';

export function categoryOfRole(role: EnemyRoleId): TargetCategory {
  if (role === 'boss' || role === 'miniboss') {
    return 'boss';
  }
  return role === 'elite' ? 'elite' : 'normal';
}

/** Dense index of each damage type, for allocation-free per-type arrays. */
export const DAMAGE_TYPE_COUNT = DAMAGE_TYPES.length;

const TYPE_INDEX = new Map<DamageType, number>(DAMAGE_TYPES.map((type, index) => [type, index]));

export function damageTypeIndex(type: DamageType): number {
  return TYPE_INDEX.get(type) ?? 0;
}

export function damageTypeAt(index: number): DamageType {
  return DAMAGE_TYPES[index] ?? 'physical';
}
