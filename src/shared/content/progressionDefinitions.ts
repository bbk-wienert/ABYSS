import type { ClassId } from '../canon/classes';
import type { RarityId } from '../canon/progression';
import type { Tag } from '../canon/tags';
import type { ContentRef } from './contentBundle';
import type { EffectDef } from './effects';
import type { PassiveId, RelicId, SpecializationId, TextKey } from './ids';
import type { AttributeModifier } from './modifiers';

/*
 * Progression content (PROGRESSION_SYSTEM.md, CLASS_SYSTEM.md; TA 17.6).
 * `rarity` exists only on passives and relics (canon 8.9); `corrupted` is
 * reserved for corruption boons (M3).
 */

export interface PassiveLevelDef {
  readonly modifiers: readonly AttributeModifier[];
}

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
}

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

/** PROGRESSION 2 – run-wide progression constants (not a content kind). */
export interface ProgressionRulesDef {
  /** `xp_to_next(L) = round(a + b·(L − 1) + c·(L − 1)²)` */
  readonly xpCurve: { readonly a: number; readonly b: number; readonly c: number };
}
