import type { BuffModifierId, PlayerStateId, StackRule } from '../canon/combat';
import type { CostResourceId } from '../canon/resources';
import type { DamageShare, EffectDef } from './effects';
import type { AttributeModifier } from './modifiers';

/*
 * Kind-specific fields of the effect building blocks (COMBAT_SYSTEM.md 12.2,
 * 12.4). Only the fields M2 needs are typed; new fields are added here by the
 * software architect after COMBAT 12 names them. Nested blocks (`attack`,
 * `detonate`, `block`, `counter`, `onBreak`) count towards the child depth.
 */

export const AMOUNT_MODES = ['flat', 'max_health_share'] as const;
export type AmountMode = (typeof AMOUNT_MODES)[number];

export const ZONE_BLOCK_CATEGORIES = ['normal', 'elite'] as const;
export type ZoneBlockCategory = (typeof ZONE_BLOCK_CATEGORIES)[number];

export const IMBUE_TARGETS = ['physical_weapon', 'hybrid_weapon'] as const;
export type ImbueTarget = (typeof IMBUE_TARGETS)[number];

/** COMBAT 12.4 – buff modifiers besides attributes, discriminated by `id`. */
export type BuffModifierDef =
  | { readonly id: 'negate_charges'; readonly charges: number }
  | {
      readonly id: 'block_cone';
      readonly angle: number;
      readonly direction: 'facing' | 'movement';
      readonly damageReduction: number;
      readonly negatesProjectiles: boolean;
    }
  | {
      readonly id: 'parry_window';
      readonly window: number;
      readonly counter: EffectDef;
      readonly charges?: number;
      readonly internalCooldown?: number;
    }
  | { readonly id: 'life_floor'; readonly minHealth?: number }
  | { readonly id: 'untargetable' }
  /** Corruption drawbacks only (canon 8.6); duration and telegraph capped by canon. */
  | { readonly id: 'dash_lock'; readonly duration: number; readonly telegraph: number };

// Compile-time guard: BuffModifierDef covers exactly the canon modifier ids.
type Expect<T extends true> = T;
export type BuffModifiersMatchCanon = Expect<
  [BuffModifierDef['id']] extends [BuffModifierId]
    ? [BuffModifierId] extends [BuffModifierDef['id']]
      ? true
      : false
    : false
>;

export interface EffectKindFields {
  melee: {
    readonly shape: 'arc' | 'thrust' | 'spin' | 'circle';
    readonly range: number;
    readonly angle?: number;
    readonly impactDelay?: number;
    readonly activeTime?: number;
    readonly alternateSides?: boolean;
    /** A5b: width of `thrust` in u. */
    readonly width?: number;
  };
  projectile: {
    readonly speed: number;
    readonly range: number;
    readonly radius: number;
    readonly count?: number;
    readonly spreadAngle?: number;
    readonly homing?: boolean;
    readonly pierce?: number;
    readonly explodeOnHit?: boolean;
    /** Default from `CANON_FLAG_DEFAULTS.blockedByObstacles` by owner side. */
    readonly blockedByObstacles?: boolean;
    readonly destructible?: boolean;
    /** A5b: homing turn rate in °/s (COMBAT 7.7); only with `homing`. */
    readonly homingRate?: number;
    /** A5b: `count` > 1 – every projectile flies at a different target (WEAPON 6.2). */
    readonly distinctTargets?: boolean;
  };
  aoe: {
    readonly shape: 'circle' | 'ring';
    readonly radius: number;
    readonly innerRadius?: number;
    readonly offset?: number;
    readonly delay?: number;
  };
  zone: {
    readonly radius?: number;
    readonly length?: number;
    /** A5b: width of line zones (`length` set) in u. */
    readonly width?: number;
    readonly lifetime: number;
    readonly tickInterval: number;
    readonly stacksWithSelf?: boolean;
    /** Wall (COMBAT 12.4); never blocks miniboss or boss. */
    readonly blocksEnemies?: {
      readonly categories: readonly ZoneBlockCategory[];
      readonly blocksEnemyProjectiles?: boolean;
    };
  };
  aura: { readonly radius: number; readonly tickInterval: number };
  chain: {
    readonly jumps: number;
    readonly jumpRange: number;
    readonly falloff: number;
    readonly duration?: number;
    readonly tickInterval?: number;
    readonly breakRange?: number;
  };
  cone: { readonly range: number; readonly angle: number; readonly duration?: number };
  beam: {
    readonly length: number;
    readonly width: number;
    readonly duration: number;
    readonly tickInterval: number;
    readonly followsAim?: boolean;
  };
  orbit: {
    readonly count: number;
    readonly orbitRadius: number;
    readonly period: number;
    readonly objectRadius: number;
    readonly rehitInterval?: number;
  };
  ally: {
    readonly allyType: 'summon' | 'companion';
    readonly lifetime?: number;
    readonly maxActive: number;
    readonly moveSpeed: number;
    readonly attack: EffectDef;
    readonly attackInterval: number;
    readonly targetable: boolean;
    readonly health?: number;
  };
  trap: {
    readonly armTime: number;
    readonly triggerRadius: number;
    readonly lifetime: number;
    readonly maxActive: number;
    readonly detonate: EffectDef;
    readonly detonateOnTimeout?: boolean;
  };
  dash_effect: { readonly at: 'start' | 'path' | 'end'; readonly block: EffectDef };
  buff: {
    readonly target: 'self' | 'allies_in_radius';
    readonly modifiers: readonly AttributeModifier[];
    readonly buffModifiers?: readonly BuffModifierDef[];
    readonly duration: number;
    readonly stackRule: StackRule;
    readonly maxStacks?: number;
    /** Player state shown while the buff is active (canon 8.7). */
    readonly playerState?: PlayerStateId;
    /** COMBAT 12.4 `causes_target_lost`: duration in s. */
    readonly causesTargetLost?: number;
  };
  barrier: {
    readonly amount: number;
    readonly amountMode: AmountMode;
    readonly duration: number;
    readonly stackRule: 'refresh' | 'add';
    readonly maxAmount?: number;
    readonly onBreak?: EffectDef;
  };
  imbue: {
    readonly affects: readonly ImbueTarget[];
    readonly charges: number;
    readonly duration: number;
    readonly addComponent: DamageShare;
    readonly replace: true;
  };
  heal: { readonly amount: number; readonly amountMode: AmountMode; readonly perSecondCap?: number };
  apply_status: Record<never, never>;
  resource: { readonly resource: CostResourceId; readonly amount: number };
}
