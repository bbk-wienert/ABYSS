import type { DamageType } from '../canon/combat';
import type { EnemyRoleId } from '../canon/world';
import type { EnemyId } from './ids';
import type { EssenceSourceId } from './progressionRules';
import type { SpawnPatternId } from './waveDefinitions';

/*
 * Behaviour of normal enemies and elites (ENEMY_BOSS_DESIGN.md 1.3–3.3, 9;
 * A5b). Template: `enemyProfiles` of G1. Grouped in `EnemyDef.behavior`, so
 * required fields stay required; optional until the enemy data migrate.
 * Distances in u, speeds in u/s, times in game seconds.
 */

/** ENEMY 9.1 – movement building blocks. */
export type EnemyMovementDef =
  | { readonly kind: 'seek' }
  | { readonly kind: 'weave'; readonly amplitude: number; readonly frequency: number }
  | {
      readonly kind: 'flock';
      readonly groupMin: number;
      readonly groupMax: number;
      /** Distance between followers and their leader. */
      readonly spacing: number;
      readonly weaveAmplitude: number;
      readonly weaveFrequency: number;
    }
  | { readonly kind: 'keep_range'; readonly min: number; readonly max: number }
  | { readonly kind: 'follow_allies'; readonly minPlayerDistance: number; readonly searchRadius: number };

export const ENEMY_MOVEMENT_KINDS = ['seek', 'weave', 'flock', 'keep_range', 'follow_allies'] as const;

/**
 * How an attack block is executed. Geometry comes from the `EffectDef`; the
 * pattern adds what the block kinds lack.
 */
export type EnemyAttackPattern =
  /** `cone` or `aoe` circle around the attacker, checked once at the release. */
  | { readonly kind: 'strike' }
  /** `beam` lines in a fan towards the target (count, total spread ±`spreadAngle`). */
  | { readonly kind: 'lines'; readonly count: number; readonly spreadAngle: number }
  /** Melee `thrust`: the attacker charges along the telegraphed line and hits on contact. */
  | { readonly kind: 'charge'; readonly speed: number; readonly width: number }
  /** `projectile`: fired along the locked aim line at the release. */
  | { readonly kind: 'projectile' };

export const ENEMY_ATTACK_PATTERN_KINDS = ['strike', 'lines', 'charge', 'projectile'] as const;

/** ENEMY 3.2 `duration_by_distance`: telegraph ≥ escape distance ÷ speed + extra. */
export interface TelegraphByDistance {
  readonly speed: number;
  readonly extra: number;
}

/** ENEMY 3.2 – timing and conditions of one attack (a block in `EnemyDef.attacks`). */
export interface EnemyAttackTimingDef {
  /** `effectId` of the attack block in `EnemyDef.attacks`. */
  readonly effectId: string;
  readonly pattern: EnemyAttackPattern;
  /** Starts when the target is at most this far away (centre to centre). */
  readonly triggerRange: number;
  readonly activeTime: number;
  readonly recovery: number;
  readonly cooldown: number;
  /** Cooldown after spawning. */
  readonly initialCooldown: number;
  /** ENEMY 1.4.6 – only while the attacker is inside the visible area. */
  readonly requiresOnScreen: boolean;
  /** ENEMY 1.4.6a – projectiles need a free line (obstacles block them). */
  readonly requiresLineOfSight: boolean;
  /** Duration of the block's `statuses` on the player. */
  readonly statusDuration?: number;
  readonly durationByDistance?: TelegraphByDistance;
  /** ENEMY 8.9 – own projectiles alive at once. */
  readonly maxOwnProjectiles?: number;
  /** Selection weight of elites (ENEMY 9.3). */
  readonly weight?: number;
}

/** Elite summon; spawns in sight get a ground marker (ENEMY 1.4.5). */
export interface EnemySummonDef {
  readonly enemyId: EnemyId;
  readonly count: number;
  readonly interval: number;
  readonly initialDelay: number;
  readonly maxOwned: number;
  readonly telegraph: number;
  readonly radiusMin: number;
  readonly radiusMax: number;
}

export const ENEMY_AURA_BUFFS = ['fog_veil'] as const;
export type EnemyAuraBuffId = (typeof ENEMY_AURA_BUFFS)[number];

/** ENEMY 3.3 – enemy buff around a supporter. */
export interface EnemyAuraDef {
  readonly buff: EnemyAuraBuffId;
  readonly radius: number;
  /** Share of damage taken that the buff removes (0–1). */
  readonly damageTakenReduction: number;
  /** The buff ends this long after the source died or left. */
  readonly linger: number;
}

export const ENEMY_HEALTH_CURVES = ['standard', 'swarm'] as const;
export type EnemyHealthCurveId = (typeof ENEMY_HEALTH_CURVES)[number];

/** `EnemyDef.behavior`. */
export interface EnemyBehaviorDef {
  /** Elite: base role; swarm: `fast` variant (ENEMY 3.1 `sub_role`). */
  readonly subRole?: EnemyRoleId | 'fast';
  readonly armor: number;
  /** COMBAT 7.5 `knockback_resist`: 0 = full knockback, 1 = immune. */
  readonly knockbackResist: number;
  /** ENEMY 2 – damage growth per minute. */
  readonly damagePerMinute: number;
  readonly healthCurve: EnemyHealthCurveId;
  readonly contactDamageType: DamageType;
  readonly movement: EnemyMovementDef;
  /** One entry per block of `EnemyDef.attacks` (same `effectId`). */
  readonly attacks: readonly EnemyAttackTimingDef[];
  readonly summon?: EnemySummonDef;
  readonly aura?: EnemyAuraDef;
  /** ENEMY 9.5 – may choose allies of the player as target. */
  readonly targetableAllies: boolean;
  /** ENEMY 9.5 – elites ignore `target_lost`. */
  readonly targetLostImmune: boolean;
  /** PROGRESSION 2.3.2 – drop list. */
  readonly essenceSource: EssenceSourceId;
  readonly spawnPatternHint?: SpawnPatternId;
  /** Art frame group prefix (ART 9.1): `<artKey>_run`, `<artKey>_attack` … */
  readonly artKey: string;
}
