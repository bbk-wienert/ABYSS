import type { AttributeId } from '../canon/attributes';
import type { RolledRarityId } from '../canon/progression';
import type { EnemyRoleId, RegionId } from '../canon/world';

/*
 * Run-wide progression rules (PROGRESSION_SYSTEM.md 2, 11 "Progressionsparameter").
 * Not a content kind: one value in src/data/progression.ts (owner:
 * roguelite-progression-specialist). Slot counts are canon (`SLOT_COUNTS`),
 * fallback ids too (`FALLBACK_REWARD_IDS`); everything here is tuning data.
 */

export const ESSENCE_ORB_SIZES = ['small', 'medium', 'large'] as const;
export type EssenceOrbSize = (typeof ESSENCE_ORB_SIZES)[number];

/** Essence sources besides the canon roles (PROGRESSION 2.3.2). */
export type EssenceSourceId = EnemyRoleId | 'boss_add' | 'abyss_herald';

/** G4 categories (PROGRESSION 2.5.5): weapon / ability / passive / class-specific. */
export type OfferCategory = 'weapon' | 'ability' | 'passive' | 'class';

export interface EssenceRoleDrop {
  /** One orb per entry. */
  readonly orbs: readonly EssenceOrbSize[];
  /** Time and region factor apply (2.3.3). */
  readonly scaled: boolean;
  /** Counts towards the essence budget (2.3.4). */
  readonly inBudget: boolean;
}

export interface TimeMultiplierStep {
  /** Game second from which the factor applies (kill time). */
  readonly fromSecond: number;
  readonly factor: number;
}

export interface EssenceRules {
  /** 2.3.1 – essence per orb size. */
  readonly orbValues: Readonly<Record<EssenceOrbSize, number>>;
  /** 2.3.2 – drop per role. */
  readonly drops: Readonly<Record<EssenceSourceId, EssenceRoleDrop>>;
  /** `revenant`: list of the original enemy, multiplied (2.3.2). */
  readonly revenantMultiplier: number;
  /** 2.3.3 – ascending by `fromSecond`, first entry at 0. */
  readonly timeMultipliers: readonly TimeMultiplierStep[];
  /** 2.3.3 – `1 ÷ density` of the region. */
  readonly regionMultipliers: Readonly<Record<RegionId, number>>;
  /** 2.1 – cap of `xp_gain` (+100 %). */
  readonly xpGainCap: number;
  /** 2.1 – merging above this many orbs in the world. */
  readonly mergeThreshold: number;
  /** 2.1 – merge radius in u. */
  readonly mergeRadius: number;
  /** 2.1 – display size by summed value: `< medium` small, `< large` medium. */
  readonly sizeThresholds: { readonly medium: number; readonly large: number };
  /** Canon 7.2 – auto collection after a victory, in s. */
  readonly victoryHarvestSeconds: number;
}

/** PROGRESSION 2.1 – pickup magnet (canon 8.3 `pickup_radius`: 1.0 = 60 u). */
export interface MagnetRules {
  /** Radius in u at `pickup_radius` = 1. */
  readonly radiusPerPickupRadius: number;
  /** u/s when an orb starts flying. */
  readonly startSpeed: number;
  /** u/s² */
  readonly acceleration: number;
  /** u/s; above the player maximum (200 × 1.6 = 320 u/s). */
  readonly maxSpeed: number;
  /** Distance in u at which an orb counts as collected. */
  readonly collectDistance: number;
}

export interface ChanceDropRule {
  /** Chance per normal kill. */
  readonly chance: number;
  /** Minimum game seconds between two drops (0 = none). */
  readonly minIntervalSeconds: number;
}

/** PROGRESSION 2.1 – pickups besides essence. Chances × (1 + luck / luckDivisor). */
export interface BonusDropRules {
  readonly lightshard: ChanceDropRule;
  readonly healVial: ChanceDropRule & { readonly healShare: number };
  readonly sparkLure: ChanceDropRule;
  readonly luckDivisor: number;
  /** Lightshard pickups per region (× factor, rounded, at least 1). */
  readonly lightshardRegionFactors: Readonly<Record<RegionId, number>>;
  /** Fixed lightshard drops. */
  readonly eliteLightshards: number;
  readonly minibossLightshards: number;
}

export interface OfferRules {
  /** 2.5.1 */
  readonly baseOptionCount: number;
  readonly minOptionCount: number;
  readonly maxOptionCount: number;
  /** 2.5.5 rule 1 (game-designer: 1; further ready evolutions follow in later offers). */
  readonly maxEvolutionsPerOffer: number;
  /** `base_weight` for content without its own value (abilities, class stages). */
  readonly defaultBaseWeight: number;
}

/** 2.5.4 – weight factors. `luck` never enters a weight (DECISIONS 4). */
export interface OfferWeightRules {
  readonly ownedStage: number;
  readonly schoolPrimary: number;
  readonly schoolSecondary: number;
  readonly schoolOther: number;
  readonly leadWeapon: number;
  readonly synergy: number;
  readonly evolutionPartner: number;
  readonly specializationFresh: number;
  readonly repeatBrake: number;
  /** 2.6 – options of the replaced offer during a reroll. */
  readonly rerollPrevious: number;
}

export interface GuaranteeRules {
  /** G1: up to and including this level a new weapon or ability. */
  readonly buildUpMaxLevel: number;
  /** G3: offers in a row without a new weapon. */
  readonly weaponPityOffers: number;
  /** G3 applies while level < this value. */
  readonly weaponPityBelowLevel: number;
  /** G4 */
  readonly maxSameCategory: number;
}

export interface RarityWeightRule {
  readonly base: number;
  /** Weight × (1 + luckScale · L / luckDivisor). */
  readonly luckScale: number;
}

/** 2.5.7 / 2.5.8 */
export interface RarityRules {
  readonly weights: Readonly<Record<RolledRarityId, RarityWeightRule>>;
  readonly luckDivisor: number;
  /** `L = min(maxEffectiveLuck, luck + source bonus)`. */
  readonly maxEffectiveLuck: number;
  /** Multiplier of the stage value per rarity. */
  readonly factors: Readonly<Record<RolledRarityId, number>>;
  /** Integer attributes: summed as decimals, effective value rounded down (canon 8.9). */
  readonly integerAttributes: readonly AttributeId[];
}

export interface ClassStageRule {
  /** Stage reached by this upgrade. */
  readonly stage: number;
  readonly minLevel: number;
}

export interface ChestRules {
  /** 2.8 – elite and relic chests per run. */
  readonly maxChestsPerRun: number;
  readonly eliteLuckBonus: number;
  readonly relicLuckBonus: number;
  /** Elite → relic chest: `baseChance × (1 + luck / luckDivisor)`. */
  readonly relicConversion: {
    readonly baseChance: number;
    readonly luckDivisor: number;
    readonly maxPerRun: number;
  };
  /** Elite above the cap: large orb and lightshards instead of a chest. */
  readonly overflowOrb: EssenceOrbSize;
  readonly overflowLightshards: number;
}

export interface FallbackRules {
  readonly healShare: number;
  readonly lightshards: number;
  /** Relic chest without any available relic (2.8). */
  readonly relicLightshards: number;
  /** Declining a relic with full slots (2.8). */
  readonly relicDeclineLightshards: number;
  /** `skip` (2.6) – only counted in M2 (12). */
  readonly skipLightshards: number;
}

/** PROGRESSION 2 – all run progression parameters (one value per game). */
export interface ProgressionRulesDef {
  /** 2.2 – `xp_to_next(L) = round(a + b·(L − 1) + c·(L − 1)²)` */
  readonly xpCurve: { readonly a: number; readonly b: number; readonly c: number };
  readonly essence: EssenceRules;
  readonly magnet: MagnetRules;
  readonly bonusDrops: BonusDropRules;
  readonly offer: OfferRules;
  readonly weights: OfferWeightRules;
  readonly guarantees: GuaranteeRules;
  readonly rarity: RarityRules;
  /** 2.7 – mandatory specialization choice, before the level-up choice of this level. */
  readonly specialization: { readonly level: number; readonly freshLevelUps: number };
  /** 2.5.2 – stages of class ability and ultimate (stage 1 is owned from the start). */
  readonly classStages: {
    readonly classAbility: readonly ClassStageRule[];
    readonly ultimate: readonly ClassStageRule[];
  };
  readonly chests: ChestRules;
  readonly fallbacks: FallbackRules;
}
