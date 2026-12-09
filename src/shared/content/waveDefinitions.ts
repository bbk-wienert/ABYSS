import type { EnemyId } from './ids';

/*
 * Spawn director fields of the wave plan (ENEMY_BOSS_DESIGN.md 8.2–8.5; A5b).
 * Template: `RegionWaveTuning` of G1 (src/data/waves/types.ts). The per-id
 * tables of the template become fields of the segment, event and profile
 * (worldDefinitions.ts); all of them are optional until the wave data
 * migrate. Distances in u, times in game seconds, rates in enemies per second.
 */

/** ENEMY 8.4 – spawn patterns used by the director. */
export const SPAWN_PATTERN_IDS = ['edge_ring', 'cluster', 'flock', 'grave_burst', 'encircle'] as const;
export type SpawnPatternId = (typeof SPAWN_PATTERN_IDS)[number];

/** Patterns a spawn event may use (`edge_ring` default for elites, `encircle` for hordes). */
export const SPAWN_EVENT_PATTERN_IDS = ['edge_ring', 'encircle'] as const satisfies readonly SpawnPatternId[];
export type SpawnEventPatternId = (typeof SPAWN_EVENT_PATTERN_IDS)[number];

export interface SpawnPatternWeight {
  readonly pattern: SpawnPatternId;
  readonly weight: number;
}

/** Breather after an event (ENEMY 8.2 `relief_after`). */
export interface ReliefDef {
  readonly duration: number;
  /** Spawn rate multiplier during the breather (0–1). */
  readonly spawnRateMult: number;
}

export interface HordeEntry {
  readonly enemyId: EnemyId;
  readonly count: number;
}

/** ENEMY 8.3 – spawn director tick and budget (`RegionSpawnProfileDef.director`). */
export interface SpawnDirectorDef {
  readonly directorInterval: number;
  /** Budget cap = max(1, `budgetCapSeconds` × rate). */
  readonly budgetCapSeconds: number;
  /** Refill rate below `alive_min` = this × rate, unless the segment sets `refillRateMax`. */
  readonly refillFactor: number;
  /** ENEMY 8.8 – spawn rate back to ×1.0 when an elite lives longer than this. */
  readonly eliteUnrestSeconds: number;
}

/** ENEMY 5.1 `fog_wall`: ring around the player position at the start, world-fixed. */
export interface FogWallDef {
  readonly telegraph: number;
  readonly startRadius: number;
  readonly endRadius: number;
  /** Shrinking time after the telegraph. */
  readonly shrinkTime: number;
  /** Dissolving time after shrinking. */
  readonly dissolveTime: number;
  /** Enemies outside the ring are pushed inwards with this speed. */
  readonly pushSpeed: number;
  /** New spawns appear this far inside the ring edge. */
  readonly spawnInset: number;
  /** Slow on the player inside the fog (0–1). */
  readonly playerSlow: number;
}

/** ENEMY 8.4 – parameters of the spawn patterns. */
export interface SpawnPatternRules {
  readonly edgeRing: {
    /** Band outside the visible rectangle: from its edge + `marginMin` to + `marginMax`. */
    readonly marginMin: number;
    readonly marginMax: number;
    /** Share of spawns in the movement direction (± `forwardSpread` degrees). */
    readonly forwardShare: number;
    readonly forwardSpread: number;
  };
  readonly cluster: { readonly min: number; readonly max: number; readonly spread: number };
  readonly graveBurst: {
    readonly min: number;
    readonly max: number;
    readonly telegraph: number;
    readonly minDistance: number;
    readonly maxDistance: number;
    readonly spread: number;
    readonly maxConcurrent: number;
  };
  readonly encircle: { readonly radius: number; readonly gapDegrees: number; readonly telegraph: number };
  /** Placement attempts before a spawn position is accepted as is. */
  readonly attempts: number;
}
