import type { ClassId } from '../canon/classes';
import type { DamageType } from '../canon/combat';
import type { PathId } from '../canon/paths';
import type { PickupId, RarityId, RelicSourceId } from '../canon/progression';
import type { ResourceId } from '../canon/resources';
import type { Tag } from '../canon/tags';
import type { ContentRef } from './contentBundle';
import type { EffectDef } from './effects';
import type { EffectId, PassiveId, RelicId, SpecializationId, TextKey } from './ids';
import type { AttributeModifier } from './modifiers';

/*
 * Progression content (PROGRESSION_SYSTEM.md, CLASS_SYSTEM.md; TA 17.6).
 * `rarity` exists only on passives and relics (canon 8.9); `corrupted` is
 * reserved for corruption boons (M3). Run-wide rules: progressionRules.ts.
 */

export interface PassiveLevelDef {
  readonly modifiers: readonly AttributeModifier[];
}

/** PROGRESSION 11 – where a passive comes from (general, magic school, class). */
export const PASSIVE_SOURCES = ['general', 'magic', 'class'] as const;
export type PassiveSource = (typeof PASSIVE_SOURCES)[number];

export interface PassiveDef {
  readonly id: PassiveId;
  readonly nameKey: TextKey;
  readonly descriptionKey: TextKey;
  readonly flavorKey?: TextKey;
  readonly rarity: RarityId;
  /** Index 0 = level 1 (≤ MAX_LEVEL_BY_SLOT.passive). */
  readonly levels: readonly PassiveLevelDef[];
  readonly tags: readonly Tag[];
  readonly synergyTags: readonly Tag[];
  /** Weapons this passive unlocks the evolution of. */
  readonly evolutionPartnerFor?: readonly ContentRef[];
  readonly classOnly?: ClassId;
  readonly specializationOnly?: SpecializationId;
  /** PROGRESSION 2.5.4 `base_weight` (> 0; free value, not `WEAPON_BASE_WEIGHTS`). */
  readonly baseWeight: number;
  /** PROGRESSION 2.5.3 `min_level`: offered from this player level on (≥ 1). */
  readonly minLevel: number;
  /** PROGRESSION 2.5.3: paths the passive is offered to (non-empty, on top of the canon path rule). */
  readonly paths: readonly PathId[];
  readonly source: PassiveSource;
  /** Offered only while all of these are owned (`kind:id`). */
  readonly requires?: readonly ContentRef[];
  /** Never offered while one of these is owned (`kind:id`). */
  readonly excludes?: readonly ContentRef[];
}

/**
 * Relic rules the effect blocks cannot express yet (PROGRESSION 4.2/4.3):
 * periodic triggers, kill counters, conditions, start resources. Executed by
 * the combat/gameplay systems; values are data.
 */
export type RelicTriggerDef =
  /** Heal vials heal this share of max health more. */
  | { readonly kind: 'heal_vial_bonus'; readonly maxHealthShare: number }
  /** +`value` damage for this damage type. */
  | { readonly kind: 'damage_type_bonus'; readonly damageType: DamageType; readonly value: number }
  /** Every `intervalSeconds` a pickup appears `distance` u from the player. */
  | {
      readonly kind: 'periodic_pickup';
      readonly pickup: Extract<PickupId, 'lightshard' | 'heal_vial' | 'spark_lure'>;
      readonly intervalSeconds: number;
      readonly distance: number;
    }
  /** Run start with this much of a resource. */
  | { readonly kind: 'start_resource'; readonly resource: ResourceId; readonly amount: number }
  /** Every `killsPerStep` kills +`damagePerStep` damage, up to `maxDamage`. */
  | {
      readonly kind: 'kill_milestone_damage';
      readonly killsPerStep: number;
      readonly damagePerStep: number;
      readonly maxDamage: number;
    }
  /** After `delaySeconds` without a hit, regenerate this max health share per second. */
  | {
      readonly kind: 'regen_without_hit';
      readonly delaySeconds: number;
      readonly maxHealthSharePerSecond: number;
    }
  /** Every `intervalSeconds` fires one of the relic's own `effects` (by `effectId`). */
  | {
      readonly kind: 'periodic_hit_discharge';
      readonly intervalSeconds: number;
      readonly effectId: EffectId;
      /** Added to the effect's base damage per player level. */
      readonly damagePerLevel: number;
    };

export type RelicTriggerKind = RelicTriggerDef['kind'];

export interface RelicDef {
  readonly id: RelicId;
  readonly nameKey: TextKey;
  readonly descriptionKey: TextKey;
  readonly flavorKey?: TextKey;
  readonly rarity: RarityId;
  readonly effects: readonly EffectDef[];
  readonly modifiers?: readonly AttributeModifier[];
  readonly tags: readonly Tag[];
  readonly synergyTags: readonly Tag[];
  /** At most once per run. */
  readonly unique: boolean;
  /** PROGRESSION 4: paths the relic is offered to (non-empty). */
  readonly paths: readonly PathId[];
  /** May be chosen as start relic (PROGRESSION 5.7, M3). */
  readonly startable: boolean;
  /** Chests it can drop from; empty only for start-only relics (`startable`). */
  readonly sources: readonly RelicSourceId[];
  /**
   * In the pool without a meta unlock (start pool, PROGRESSION 5.7; MVP incl.
   * `vigil_lamp`). M3 adds the unlock condition (`UnlockDef`).
   */
  readonly inStartPool: boolean;
  /** Rules beyond `effects`/`modifiers` (see `RelicTriggerDef`). */
  readonly triggers?: readonly RelicTriggerDef[];
}

/** CLASS_SYSTEM.md – specialization chosen in the run; traits are effects. */
export interface SpecializationDef {
  readonly id: SpecializationId;
  readonly classId: ClassId;
  readonly nameKey: TextKey;
  readonly descriptionKey: TextKey;
  readonly traitEffects: readonly EffectDef[];
  readonly attributeModifiers: readonly AttributeModifier[];
  readonly tags: readonly Tag[];
  readonly synergyTags: readonly Tag[];
}
