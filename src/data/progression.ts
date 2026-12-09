import type { EssenceSourceId, ProgressionRulesDef } from '@/shared/content';

/*
 * Run progression data (owner: roguelite-progression-specialist).
 * Source: docs/PROGRESSION_SYSTEM.md 2 (start values). All tuning values of the
 * run progression live here, never in code; the types are
 * `ProgressionRulesDef` (src/shared/content). Slot counts are canon
 * (`SLOT_COUNTS`). Magnet values: PROGRESSION 2.1 (confirmed). Offers carry at
 * most one evolution (PROGRESSION 2.5.5, game-designer); further ready
 * evolutions stay guaranteed and follow in the next offers.
 */

// --- Simulation types (budget tables, used by tests) -------------------------

/** Simulation event: enemies of a role killed at one moment (elites, region guardian). */
export interface BudgetKillEvent {
  readonly atSecond: number;
  readonly source: EssenceSourceId;
  readonly count: number;
}

/** One row of the essence budget (2.3.4 / 2.3.5) with the wave assumptions. */
export interface EssenceBudgetSegment {
  readonly fromSecond: number;
  readonly toSecond: number;
  /** Target essence of the segment incl. elites (Soll-Essenz). */
  readonly targetEssence: number;
  /** Target kills of normal enemies (R1, Richtwert). */
  readonly normalKills: number;
  /** Ø essence per normal kill (R1, role mix × time factor). */
  readonly essencePerNormalKill: number;
  readonly events: readonly BudgetKillEvent[];
}

export interface LevelTarget {
  readonly atSecond: number;
  readonly minLevel: number;
  readonly maxLevel: number;
}

export interface EssenceBudgetDef {
  readonly segments: readonly EssenceBudgetSegment[];
  /** Tolerance of the essence per segment (±15 %). */
  readonly segmentTolerance: number;
  /** 2.3.6 – acceptance: level 15 at 4:00 ± 0:20. */
  readonly specializationTarget: { readonly level: number; readonly atSecond: number; readonly toleranceSeconds: number };
  readonly levelTargets: readonly LevelTarget[];
}

// --- Values ----------------------------------------------------------------

export const progressionRules: ProgressionRulesDef = {
  xpCurve: { a: 5, b: 5, c: 0.15 },
  essence: {
    orbValues: { small: 1, medium: 2, large: 10 },
    drops: {
      swarm: { orbs: ['small'], scaled: true, inBudget: true },
      ranged: { orbs: ['medium'], scaled: true, inBudget: true },
      charger: { orbs: ['medium'], scaled: true, inBudget: true },
      support: { orbs: ['medium'], scaled: true, inBudget: true },
      brute: { orbs: ['medium', 'medium'], scaled: true, inBudget: true },
      elite: { orbs: ['large', 'large', 'large', 'large'], scaled: false, inBudget: true },
      miniboss: {
        orbs: ['large', 'large', 'large', 'large', 'large', 'large', 'large', 'large', 'large', 'large', 'large', 'large'],
        scaled: false,
        inBudget: true,
      },
      boss: { orbs: [], scaled: false, inBudget: false },
      boss_add: { orbs: ['small'], scaled: true, inBudget: false },
      abyss_herald: { orbs: ['large', 'large', 'large', 'large'], scaled: false, inBudget: false },
    },
    revenantMultiplier: 2,
    timeMultipliers: [
      { fromSecond: 0, factor: 1 },
      { fromSecond: 360, factor: 1.25 },
      { fromSecond: 420, factor: 1.5 },
    ],
    regionMultipliers: {
      lost_forest: 1,
      sunken_kingdom: 0.91,
      bloodlands: 0.83,
      eternal_ash: 0.77,
      damnation: 0.71,
      abyss: 0.67,
    },
    xpGainCap: 1,
    mergeThreshold: 150,
    mergeRadius: 200,
    sizeThresholds: { medium: 2, large: 10 },
    victoryHarvestSeconds: 10,
  },
  magnet: {
    radiusPerPickupRadius: 60,
    startSpeed: 250,
    acceleration: 1500,
    maxSpeed: 900,
    collectDistance: 16,
  },
  bonusDrops: {
    lightshard: { chance: 0.02, minIntervalSeconds: 0 },
    healVial: { chance: 0.004, minIntervalSeconds: 20, healShare: 0.25 },
    sparkLure: { chance: 0.001, minIntervalSeconds: 60 },
    luckDivisor: 200,
    lightshardRegionFactors: {
      lost_forest: 1,
      sunken_kingdom: 1.2,
      bloodlands: 1.4,
      eternal_ash: 1.6,
      damnation: 1.8,
      abyss: 2,
    },
    eliteLightshards: 5,
    minibossLightshards: 15,
  },
  offer: {
    baseOptionCount: 3,
    minOptionCount: 2,
    maxOptionCount: 4,
    maxEvolutionsPerOffer: 1,
    defaultBaseWeight: 100,
  },
  weights: {
    ownedStage: 1.5,
    schoolPrimary: 3,
    schoolSecondary: 2,
    schoolOther: 0.5,
    leadWeapon: 2,
    synergy: 1.25,
    evolutionPartner: 1.5,
    specializationFresh: 1.5,
    repeatBrake: 0.7,
    rerollPrevious: 0.25,
  },
  guarantees: {
    buildUpMaxLevel: 5,
    weaponPityOffers: 6,
    weaponPityBelowLevel: 15,
    maxSameCategory: 2,
  },
  rarity: {
    weights: {
      common: { base: 65, luckScale: 0 },
      rare: { base: 25, luckScale: 1 },
      epic: { base: 8, luckScale: 2 },
      legendary: { base: 2, luckScale: 3 },
    },
    luckDivisor: 100,
    maxEffectiveLuck: 150,
    factors: { common: 1, rare: 1.3, epic: 1.6, legendary: 2 },
    integerAttributes: ['amount', 'revives'],
  },
  specialization: { level: 15, freshLevelUps: 3 },
  classStages: {
    classAbility: [
      { stage: 2, minLevel: 6 },
      { stage: 3, minLevel: 16 },
    ],
    ultimate: [
      { stage: 2, minLevel: 10 },
      { stage: 3, minLevel: 20 },
    ],
  },
  chests: {
    maxChestsPerRun: 6,
    eliteLuckBonus: 25,
    relicLuckBonus: 20,
    relicConversion: { baseChance: 0.15, luckDivisor: 200, maxPerRun: 1 },
    overflowOrb: 'large',
    overflowLightshards: 10,
  },
  fallbacks: {
    healShare: 0.25,
    lightshards: 15,
    relicLightshards: 25,
    relicDeclineLightshards: 25,
    skipLightshards: 10,
  },
};

/**
 * PROGRESSION 2.3.4 / 2.3.5 – essence budget of the reference build with the
 * wave assumptions (target kills × Ø essence per kill, elites and region
 * guardian). Used by simulations until the real wave plan (G1) exists.
 */
export const referenceEssenceBudget: EssenceBudgetDef = {
  segments: [
    { fromSecond: 0, toSecond: 60, targetEssence: 52, normalKills: 50, essencePerNormalKill: 1, events: [] },
    { fromSecond: 60, toSecond: 120, targetEssence: 135, normalKills: 120, essencePerNormalKill: 1.13, events: [] },
    {
      fromSecond: 120,
      toSecond: 180,
      targetEssence: 198,
      normalKills: 125,
      essencePerNormalKill: 1.25,
      events: [{ atSecond: 150, source: 'elite', count: 1 }],
    },
    { fromSecond: 180, toSecond: 240, targetEssence: 261, normalKills: 180, essencePerNormalKill: 1.61, events: [] },
    {
      fromSecond: 240,
      toSecond: 300,
      targetEssence: 353,
      normalKills: 140,
      essencePerNormalKill: 1.68,
      events: [{ atSecond: 270, source: 'miniboss', count: 1 }],
    },
    {
      fromSecond: 300,
      toSecond: 360,
      targetEssence: 412,
      normalKills: 215,
      essencePerNormalKill: 1.73,
      events: [{ atSecond: 330, source: 'elite', count: 1 }],
    },
    { fromSecond: 360, toSecond: 420, targetEssence: 588, normalKills: 270, essencePerNormalKill: 2.16, events: [] },
    {
      fromSecond: 420,
      toSecond: 480,
      targetEssence: 857,
      normalKills: 285,
      essencePerNormalKill: 2.72,
      events: [{ atSecond: 450, source: 'elite', count: 2 }],
    },
    { fromSecond: 480, toSecond: 510, targetEssence: 473, normalKills: 175, essencePerNormalKill: 2.72, events: [] },
  ],
  segmentTolerance: 0.15,
  specializationTarget: { level: 15, atSecond: 240, toleranceSeconds: 20 },
  levelTargets: [{ atSecond: 510, minLevel: 28, maxLevel: 32 }],
};

/**
 * PROGRESSION 2.3.5 – abyss (R6): budget 0:00–8:00 as above (scaled by region
 * and density, net equal), then 8:00–9:00. Target: level 30–34 at 9:00.
 */
export const abyssEssenceBudget: EssenceBudgetDef = {
  segments: [
    ...referenceEssenceBudget.segments.filter((segment) => segment.toSecond <= 480),
    { fromSecond: 480, toSecond: 540, targetEssence: 1040, normalKills: 575, essencePerNormalKill: 1.81, events: [] },
  ],
  segmentTolerance: 0.15,
  specializationTarget: referenceEssenceBudget.specializationTarget,
  levelTargets: [{ atSecond: 540, minLevel: 30, maxLevel: 34 }],
};
