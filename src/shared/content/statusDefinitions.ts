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
