import type { EnemyRoleId } from '@/shared/canon';
import type { EnemyId } from '@/shared/content';

/*
 * Wave plan fields the shared `RegionSpawnProfileDef` does not have yet
 * (ENEMY_BOSS_DESIGN.md 8.2–8.5): spawn patterns per segment, role caps as
 * shares, relief after events, horde composition, the region event and the
 * pattern rules. Kept next to the plan until the software-architect moves
 * them into `src/shared/content/worldDefinitions.ts` (wish from G1).
 * Distances in u, times in game seconds, rates in enemies per second.
 */

/** ENEMY 8.4 – spawn patterns used by the director. */
export const SPAWN_PATTERN_IDS = ['edge_ring', 'cluster', 'flock', 'grave_burst', 'encircle'] as const;
export type SpawnPatternId = (typeof SPAWN_PATTERN_IDS)[number];

export interface SpawnPatternWeight {
  readonly pattern: SpawnPatternId;
  readonly weight: number;
}

/** Per wave segment (`WaveSegmentDef.id`). */
export interface WaveSegmentTuning {
  readonly patterns: readonly SpawnPatternWeight[];
  /** Caps as share of the active normal enemies (e.g. `ranged` ≤ 20 %). Absolute caps live in `roleCaps`. */
  readonly roleCapShares?: Readonly<Partial<Record<EnemyRoleId, number>>>;
}

/** Atempause after an event (ENEMY 8.2 `relief_after`). */
export interface ReliefDef {
  readonly duration: number;
  readonly spawnRateMult: number;
}

export interface HordeEntry {
  readonly enemyId: EnemyId;
  readonly count: number;
}

/** Per spawn event (`SpawnEventDef.id`). */
export interface SpawnEventTuning {
  /** `edge_ring` (default for elites) or `encircle` (horde). */
  readonly pattern?: 'edge_ring' | 'encircle';
  /** Health multiplier of the spawned enemies (elite pair ×0.8). */
  readonly healthMultiplier?: number;
  readonly relief?: ReliefDef;
  /** Horde composition; the sum must equal `SpawnEventDef.count`. */
  readonly horde?: readonly HordeEntry[];
  /** Region guardian: spawn rate back to ×1.0 after this many seconds (ENEMY 8.5 "Wut"). */
  readonly rageAfter?: number;
}

/** ENEMY 5.1 `fog_wall`: ring around the player position at the start, world-fixed. */
export interface FogWallDef {
  readonly telegraph: number;
  readonly startRadius: number;
  readonly endRadius: number;
  /** Shrinking time after the telegraph. */
  readonly shrinkTime: number;
  /** Dissolving time after shrinking (the ring stays at `endRadius`, then vanishes). */
  readonly dissolveTime: number;
  /** Enemies outside the ring are pushed inwards with this speed. */
  readonly pushSpeed: number;
  /** New spawns appear this far inside the ring edge. */
  readonly spawnInset: number;
  /** Slow on the player inside the fog (applied by the host, `EnemySystem.isInFog`). */
  readonly playerSlow: number;
}

/** ENEMY 8.4 – parameters of the spawn patterns. */
export interface SpawnPatternRules {
  readonly edgeRing: {
    /** Band outside the visible rectangle: from its edge + `marginMin` to + `marginMax`. */
    readonly marginMin: number;
    readonly marginMax: number;
    /** Share of spawns in the player's movement direction (± `forwardSpread` degrees). */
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
    /** Simultaneous grave bursts (pending markers). */
    readonly maxConcurrent: number;
  };
  readonly encircle: {
    readonly radius: number;
    readonly gapDegrees: number;
    readonly telegraph: number;
  };
  /** Placement attempts before a spawn position is accepted as is. */
  readonly attempts: number;
}

export interface RegionWaveTuning {
  /** ENEMY 8.3 – director tick. */
  readonly directorInterval: number;
  /** Budget cap = max(1, `budgetCapSeconds` × rate) (ENEMY 8.3: 2 × rate). */
  readonly budgetCapSeconds: number;
  /** Refill rate when below `alive_min` = this × rate, unless the segment sets `refillRateMax`. */
  readonly refillFactor: number;
  /** ENEMY 8.8 "Elite-Unruhe": spawn rate back to ×1.0 when an elite lives longer. */
  readonly eliteUnrestSeconds: number;
  readonly segments: Readonly<Record<string, WaveSegmentTuning>>;
  readonly events: Readonly<Record<string, SpawnEventTuning>>;
  readonly fogWall: FogWallDef;
  readonly patterns: SpawnPatternRules;
}
