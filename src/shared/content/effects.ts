import type { AttributeId } from '../canon/attributes';
import type {
  DamageType,
  EffectKind,
  HitClass,
  StatusEffectId,
  TelegraphClass,
} from '../canon/combat';
import type { SchoolId } from '../canon/magic';
import type { Tag } from '../canon/tags';
import type { AbilityTargetingMode } from '../canon/weapons';
import type { EffectKindFields } from './effectKinds';
import type { EffectId, SoundRef } from './ids';

/*
 * Shared effect building blocks (COMBAT_SYSTEM.md 12, TA 17.6). Weapons,
 * abilities, class traits, relics, enemy attacks and (M3) corruption effects
 * are all built from `EffectDef`. Fields are camelCase; COMBAT uses snake_case.
 * Times in seconds, distances in u, speeds in u/s, chances and shares 0–1.
 */

/** Share of a hit's damage of one type; all shares of one damage block sum to 1. */
export interface DamageShare {
  readonly type: DamageType;
  readonly share: number;
}

export interface EffectDamage {
  readonly base: number;
  readonly components: readonly DamageShare[];
}

export interface EffectStatusApplication {
  readonly id: StatusEffectId;
  readonly chance: number;
}

export const PULL_TARGETS = ['center', 'source'] as const;
export type PullTarget = (typeof PULL_TARGETS)[number];

/** Pull towards a point. Against the player: telegraphed and capped (canon 8.6). */
export interface EffectPull {
  readonly strength: number;
  readonly to: PullTarget;
  readonly duration: number;
}

export const TARGET_PRIORITY_RULES = [
  'none',
  'marked',
  'class_target',
  'highest_health',
  'lowest_health_ratio',
  'elite_first',
  'status',
] as const;
export type TargetPriorityRule = (typeof TARGET_PRIORITY_RULES)[number];

/** COMBAT 12.5 – `statusId` is required for the rule `status`. */
export interface TargetPriority {
  readonly rule: TargetPriorityRule;
  readonly statusId?: StatusEffectId;
}

export const EFFECT_CHILD_TRIGGERS = ['on_hit', 'on_kill', 'on_expire', 'on_crit', 'delay'] as const;
export type EffectChildTrigger = (typeof EFFECT_CHILD_TRIGGERS)[number];

/** Nested block (COMBAT 12.1); inherits tags, school, bonuses and trigger depth. */
export interface EffectChild {
  readonly trigger: EffectChildTrigger;
  /** Required for `delay`. */
  readonly delay?: number;
  readonly block: EffectDef;
}

/** Enemy attacks only (ENEMY_BOSS_DESIGN 1.3). Exactly one of `duration` and `beats`. */
export interface EffectTelegraph {
  readonly class: TelegraphClass;
  readonly duration?: number;
  /** Beat-bound attacks (TA 17.5): length in whole beats. */
  readonly beats?: number;
  readonly markerKey?: string;
  readonly sfxKey?: SoundRef;
}

/** Which hits fire `on_hit` children (runes fire only for the first target). */
export const ON_HIT_CHILDREN_MODES = ['every_hit', 'first_target'] as const;
export type OnHitChildrenMode = (typeof ON_HIT_CHILDREN_MODES)[number];

/** Random status from a weighted list (chaos, MAGIC 9.2); rolled with `chance`. */
export interface EffectRandomStatus {
  readonly chance: number;
  readonly list: readonly { readonly id: StatusEffectId; readonly weight: number }[];
}

export const SHAKE_CLASSES = ['none', 'light', 'medium', 'heavy'] as const;
export type ShakeClass = (typeof SHAKE_CLASSES)[number];

/** COMBAT 12.1 defaults for optional numeric fields. */
export const EFFECT_FIELD_DEFAULTS = {
  instanceFactor: 1,
  staggerPower: 120,
  shakeClass: 'none',
} as const satisfies { instanceFactor: number; staggerPower: number; shakeClass: ShakeClass };

/** Fields shared by every effect kind (COMBAT 12.1). */
export interface EffectBase {
  readonly effectId: EffectId;
  readonly tags: readonly Tag[];
  readonly synergyTags: readonly Tag[];
  /** Set → active magic (canon 8.2.1). */
  readonly school?: SchoolId;
  readonly hitClass: HitClass;
  readonly damage?: EffectDamage;
  /** Default `EFFECT_FIELD_DEFAULTS.instanceFactor`. */
  readonly instanceFactor?: number;
  readonly statuses: readonly EffectStatusApplication[];
  /** Force in u, against enemies only. */
  readonly knockback?: number;
  readonly pull?: EffectPull;
  /** Default `EFFECT_FIELD_DEFAULTS.staggerPower`; only with a `stun` status. */
  readonly staggerPower?: number;
  /** Weapons use the `TargetingMode` subset; `densest`/`most_status`/`self` are abilities only. */
  readonly targeting: AbilityTargetingMode;
  readonly targetPriority?: TargetPriority;
  readonly acquireRange?: number;
  /** Attributes that scale this block (`area`, `duration`, `amount` …). */
  readonly scaling: readonly AttributeId[];
  readonly children: readonly EffectChild[];
  /** Enemy effects only. */
  readonly telegraph?: EffectTelegraph;
  /** Enemy effects only; default `CANON_FLAG_DEFAULTS.hitsEnemies`. */
  readonly hitsEnemies?: boolean;
  readonly vfxKey?: string;
  readonly sfxKey?: SoundRef;
  /** Default `EFFECT_FIELD_DEFAULTS.shakeClass`. */
  readonly shakeClass?: ShakeClass;
  // A5b (template: `WeaponBlockExtras` of E1).
  /** Targets one instance can hit (integer ≥ 1); default `COMBAT_RULES.attack.defaultMaxTargets`. */
  readonly maxTargets?: number;
  /** Child instances join the hit registry of their parent (splinters never re-hit the exploded target). */
  readonly joinParentRegistry?: boolean;
  /** Default `every_hit`. */
  readonly onHitChildren?: OnHitChildrenMode;
  readonly randomStatus?: EffectRandomStatus;
}

/** One effect block of kind `K`. */
export type EffectDefOf<K extends EffectKind> = EffectBase & { readonly kind: K } & EffectKindFields[K];

/** Discriminated union over `kind` (EFFECT_KINDS, COMBAT 12.2). */
export type EffectDef = { [K in EffectKind]: EffectDefOf<K> }[EffectKind];
