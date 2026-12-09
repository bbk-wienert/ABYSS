import type { EnemyRoleId } from '../canon/world';

/*
 * Run-wide combat rules (COMBAT_SYSTEM.md 2–11; A5b). Data module:
 * `src/data/combat.ts` (`combatRules`), filled by the combat-weapon-specialist
 * from today's `COMBAT_RULES` (src/game/systems/combat/combatRules.ts), whose
 * shape this type mirrors. Canon hard limits stay in `COMBAT_CANON_LIMITS`.
 * Shares 0–1, times in game seconds, distances in u.
 */

export interface ResistanceRangeDef {
  readonly min: number;
  readonly max: number;
}

export interface CombatRulesDef {
  /** 4.6 – A = min(cap, armor / (armor + constant)). */
  readonly armorConstant: number;
  readonly armorReductionCap: number;
  readonly armorBreakPerStack: number;
  readonly armorBreakMaxStacks: number;
  /** 4.3 – bonus groups. */
  readonly powerFloor: number;
  readonly conditionalCap: number;
  readonly conditionalFloor: number;
  readonly corruptionCap: number;
  readonly corruptionFloor: number;
  /** 4.5 */
  readonly vulnerabilityCap: number;
  /** 4.4 */
  readonly critChanceCap: number;
  readonly critDamageCap: number;
  /** `mark` target bonus (canon 8.6). */
  readonly markCritBonus: number;
  /** 4.7 – resistance range per target category; `radiant` capped separately. */
  readonly resistanceRange: {
    readonly normal: ResistanceRangeDef;
    readonly elite: ResistanceRangeDef;
    readonly boss: ResistanceRangeDef;
  };
  readonly radiantResistanceCap: number;
  /** 4.11 / 8 – player defense; 6.5 player-only status rules. */
  readonly player: {
    readonly vulnerabilityCap: number;
    readonly hitInvulnerability: number;
    readonly reviveInvulnerability: number;
    readonly reviveHealthShare: number;
    readonly barrierCapShareOfMaxHealth: number;
    readonly majorAttackHealthShare: number;
    readonly majorReductionDefault: number;
    readonly healMultiplierFloor: number;
    readonly lifeStealWindow: number;
    readonly weakenReduction: number;
    readonly chillPerStack: number;
    readonly chillMax: number;
    readonly slow: number;
    readonly curseVulnerability: number;
    readonly rotHealReduction: number;
  };
  /** 7.5 */
  readonly knockback: { readonly impulseDuration: number; readonly budgetInterval: number };
  /** 7.6 – thresholds, escalation and duration come from the boss data. */
  readonly stagger: {
    readonly decayDelay: number;
    readonly decayShareOfThresholdPerSecond: number;
    readonly vulnerability: number;
    readonly defaultDuration: number;
    readonly defaultEscalation: number;
  };
  /** 2.1 / 7.2 / 7.4 */
  readonly attack: {
    readonly defaultImpactDelay: number;
    readonly defaultMaxTargets: number;
    readonly minCooldown: number;
    readonly attackSpeedCap: number;
    readonly projectileAreaRadiusCap: number;
    readonly amountTechnicalCap: number;
  };
  /** 9 – trigger depth and proc budget. */
  readonly triggers: { readonly maxDepth: number; readonly maxPerFrame: number };
  /** 3 step 2 – kills by `hits_enemies` effects count for the player within this window (canon 8.7). */
  readonly hitsEnemiesKillCreditWindow: number;
  /** 11 – feedback. */
  readonly feedback: {
    readonly hitStopSeconds: number;
    readonly hitStopMinGap: number;
    readonly hitStopRoles: readonly EnemyRoleId[];
    readonly damageNumberPool: number;
    readonly damageNumberMergeWindow: number;
    readonly damageNumberLifetime: number;
  };
  /** 7.7 – pool limits. */
  readonly projectiles: { readonly playerCapacity: number; readonly enemyCapacity: number };
  /** 6.4 / 6.1 */
  readonly zones: { readonly defaultTickInterval: number };
}
