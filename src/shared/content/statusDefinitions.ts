import type { DamageType, PlayerStateId, StackRule, StatusEffectId } from '../canon/combat';
import type { MadnessEpisodeVariant } from '../canon/corruption';
import type { Tag } from '../canon/tags';
import type { EnemyRoleId } from '../canon/world';
import type { TextKey } from './ids';

/** How a control status works against one enemy role (COMBAT 7.6, canon 8.6). */
export const STATUS_CONTROL_MODES = ['full', 'reduced', 'immune', 'stagger'] as const;
export type StatusControlMode = (typeof STATUS_CONTROL_MODES)[number];

export interface StatusControlRule {
  readonly mode: StatusControlMode;
  /** Duration factor for `reduced` (0–1). */
  readonly factor?: number;
}

/** What a status does against an enemy (COMBAT 6.2 column "Wirkung gegen Gegner"). */
export const STATUS_EFFECT_KINDS = [
  'dot',
  'slow',
  'control',
  'vulnerability',
  'weaken',
  'armor_break',
  'crit_mark',
  'marker',
] as const;
export type StatusEffectKind = (typeof STATUS_EFFECT_KINDS)[number];

/** `chill`: this many stacks turn into `into` (all stacks are removed). */
export interface StatusConversionDef {
  readonly stacks: number;
  readonly into: StatusEffectId;
}

/** Replacement on targets immune to the status (`freeze` on bosses → −30 % speed for 1.5 s). */
export interface StatusSubstituteSlowDef {
  readonly magnitude: number;
  readonly duration: number;
}

/** COMBAT 6.4 – spreads on death to the nearest enemy within `range`. */
export interface StatusDeathJumpDef {
  readonly range: number;
  /** True: all stacks move with full duration; false: the remaining duration, at least `minDuration`. */
  readonly keepStacks: boolean;
  readonly minDuration: number;
}

/** Canon 8.6 – one definition per canon status effect id. */
export interface StatusEffectDef {
  readonly id: StatusEffectId;
  readonly nameKey: TextKey;
  readonly descriptionKey: TextKey;
  readonly iconKey?: string;
  readonly stackRule: StackRule;
  readonly maxStacks: number;
  readonly duration: number;
  /** Damage over time only. */
  readonly tickInterval?: number;
  readonly damageType?: DamageType;
  /** Control rules per enemy role; missing roles = `full`. */
  readonly controlByRole?: Readonly<Partial<Record<EnemyRoleId, StatusControlRule>>>;
  /** Never for `stun`/`freeze`/`fear` (ATTRIBUTE_CANON_RULES.statusDurationExcluded). */
  readonly affectedByDuration: boolean;
  readonly tags: readonly Tag[];
  // A5b (template: `statusEffectTuning` of E1); optional until the data migrate.
  readonly kind?: StatusEffectKind;
  /** `dot` only: share of the triggering hit per stack and tick (> 0). */
  readonly dotRatio?: number;
  /** Strength (0–1]: slow share (per stack for `chill`), vulnerability, crit bonus, damage or armor reduction. */
  readonly magnitude?: number;
  /** `vulnerability` only for this damage type (`shock` → `lightning`). */
  readonly vulnerabilityType?: DamageType;
  /** `control` only: immunity against the same status after expiry (s). */
  readonly immunityAfter?: number;
  readonly convertsAt?: StatusConversionDef;
  readonly bossSubstituteSlow?: StatusSubstituteSlowDef;
  readonly deathJump?: StatusDeathJumpDef;
  /** `control` only: stops contact damage and the target's attacks (COMBAT 6.3). */
  readonly stopsContactDamage?: boolean;
}

interface PlayerStateBase {
  readonly id: PlayerStateId;
  readonly nameKey: TextKey;
  readonly iconKey: string;
}

/** Canon 8.7 – shown on the HUD, never a status effect. */
export type PlayerStateDef =
  | (PlayerStateBase & {
      readonly kind: 'buff';
      /** `madness_episode` only (M3). */
      readonly variant?: MadnessEpisodeVariant;
    })
  | (PlayerStateBase & { readonly kind: 'counter'; readonly maxStacks: number })
  /** Fixed value list, exactly one value active, no duration and no stacks. */
  | (PlayerStateBase & { readonly kind: 'mode'; readonly values: readonly string[] });
