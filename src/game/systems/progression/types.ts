import type {
  AttributeId,
  ClassId,
  FallbackRewardId,
  PathId,
  RolledRarityId,
  SchoolId,
  Tag,
  WeaponFamilyId,
} from '@/shared/canon';
import type {
  AbilityDef,
  AbilityId,
  ContentRef,
  OfferCategory,
  PassiveDef,
  ProgressionRulesDef,
  RelicDef,
  RelicId,
  SpecializationId,
  WeaponDef,
  WeaponId,
} from '@/shared/content';
import type { LevelUpOfferSource } from '@/shared/events';

/*
 * Types of the run progression (PROGRESSION_SYSTEM.md 2). Pure data; the
 * mutable run state lives in ProgressionSystem.
 */

/** Everything the offer logic reads from the content (injected, testable with fixtures). */
export interface ProgressionContent {
  readonly weapons: readonly WeaponDef[];
  readonly abilities: readonly AbilityDef[];
  readonly passives: readonly PassiveDef[];
  readonly relics: readonly RelicDef[];
}

/** CLASS 1.1 – class weight rule (PROGRESSION 2.5.4), e.g. Weaponmaster. */
export interface ClassWeightRule {
  /** Standard rule this rule replaces. */
  readonly replaces?: 'lead_weapon';
  readonly condition: 'weapon_family_not_equipped';
  /** 0.5–3 */
  readonly factor: number;
}

/** What the offer logic needs to know about the class of the run. */
export interface ClassOfferProfile {
  readonly classId: ClassId;
  readonly path: PathId;
  readonly startWeaponId: WeaponId;
  readonly classAbilityId?: AbilityId;
  readonly ultimateId?: AbilityId;
  readonly primarySchool?: SchoolId;
  readonly secondarySchool?: SchoolId;
  readonly leadWeaponFamilies: readonly WeaponFamilyId[];
  readonly classWeightRules?: readonly ClassWeightRule[];
  /** Weaponmaster, Broken Oath (canon 8.8). */
  readonly extraWeaponSlots?: number;
  /** Unlocked specializations offered at the specialization level (2.7). */
  readonly specializations: readonly SpecializationId[];
}

export type ItemSlot = 'weapon' | 'ability' | 'passive';
export type OwnedSlot = ItemSlot | 'class_ability' | 'ultimate';

/** Weapon, ability or passive that can be offered (normalised from the content). */
export interface PoolEntry {
  readonly ref: ContentRef;
  readonly slot: ItemSlot;
  readonly category: OfferCategory;
  readonly baseWeight: number;
  readonly minLevel: number;
  readonly maxLevel: number;
  /** Explicit `paths` (passives); undefined = only the canon path rule (family, school, tags). */
  readonly paths?: readonly PathId[];
  readonly tags: readonly Tag[];
  readonly synergyTags: readonly Tag[];
  readonly school?: SchoolId;
  readonly family?: WeaponFamilyId;
  readonly abilityCategory?: AbilityDef['category'];
  readonly costsMana: boolean;
  readonly classOnly?: ClassId;
  readonly specializationOnly?: SpecializationId;
  readonly requires: readonly ContentRef[];
  readonly excludes: readonly ContentRef[];
  /** Weapons only: evolution partner (attribute or kind:id) and result. */
  readonly evolution?: { readonly partner: string; readonly resultRef: ContentRef; readonly resultLevel: number };
  /** Passives only: attributes changed by the passive (evolution partner by attribute). */
  readonly modifiedAttributes: readonly AttributeId[];
}

export interface OwnedItem {
  /** Current ref; an evolved weapon carries the result ref. */
  ref: ContentRef;
  readonly slot: OwnedSlot;
  level: number;
  maxLevel: number;
  /** Order of acquisition (oldest first, WEAPON 4.2). */
  readonly order: number;
  /** Original ref before an evolution. */
  evolvedFrom?: ContentRef;
  /** Passives: rarity per taken stage (2.5.7). */
  readonly stageRarities: RolledRarityId[];
}

export type OfferSource = LevelUpOfferSource;

export type OfferOption =
  | {
      readonly type: 'content';
      readonly ref: ContentRef;
      readonly kind: 'new' | 'upgrade' | 'evolution';
      /** Level the item has after picking this option. */
      readonly level: number;
      readonly category: OfferCategory;
      /** Owned item this option upgrades or evolves. */
      readonly targetRef?: ContentRef;
      readonly rarity?: RolledRarityId;
    }
  | { readonly type: 'relic'; readonly ref: ContentRef; readonly relicId: RelicId; readonly rarity: RolledRarityId }
  | { readonly type: 'fallback'; readonly fallbackId: FallbackRewardId };

export interface Offer {
  readonly offerId: number;
  readonly source: OfferSource;
  /** Player level the offer belongs to (level-up) or the current level (chests). */
  readonly level: number;
  readonly options: readonly OfferOption[];
}

/** Charges of the selection aids (2.6); only from the spark tree (M3). */
export interface SelectionAidCharges {
  readonly reroll: number;
  readonly banish: number;
  readonly skip: number;
}

export interface ProgressionConfig {
  /** Run seed; the offer stream (`offer_rng`) and drop stream are derived from it. */
  readonly seed: number;
  readonly rules: ProgressionRulesDef;
  readonly content: ProgressionContent;
  readonly profile: ClassOfferProfile;
  /** Final player attribute (incl. caps), e.g. from the stats system. Default 0. */
  readonly attribute?: (id: AttributeId) => number;
  /** Relics in the pool (default: `RelicDef.inStartPool`). */
  readonly unlockedRelics?: readonly RelicId[];
  readonly selectionAids?: SelectionAidCharges;
  /** Hollow Crown +1, Abyssal Compass −1 (2.5.1). */
  readonly optionCountModifier?: number;
  /** Abyssal Compass locks `reroll` (2.6). */
  readonly rerollLocked?: boolean;
}

export type { FallbackRewardId, OfferCategory, RolledRarityId };
