import type { EnemyKindTag, Tag } from '../canon/tags';
import type { BossId, EnemyRoleId } from '../canon/world';
import type { EffectDef } from './effects';
import type { EnemyId, SoundRef, TextKey } from './ids';
import type {
  FogWallDef,
  HordeEntry,
  ReliefDef,
  SpawnDirectorDef,
  SpawnEventPatternId,
  SpawnPatternRules,
  SpawnPatternWeight,
} from './waveDefinitions';

/*
 * Bosses, beat and spawn plans (ENEMY_BOSS_DESIGN.md 5, 8; TA 17.5, 17.6).
 */

/** TA 17.5 – beat events run at ≤ 2 Hz. */
export const MAX_BEAT_BPM = 120;

/**
 * `RegionDef.beat`: the game logic owns the beat; music follows. The game's
 * BeatClock sends `regionBeat` with this tempo (`bpm × timeScale`), a music
 * piece with `tempo: { source: 'region_beat' }` follows it (TA 17.5).
 */
export interface BeatDef {
  readonly bpm: number;
  readonly beatsPerBar: number;
}

/**
 * One obstacle type of a region map. The art frame group
 * `prop_<regionId>_<prop>` supplies sprite and collision footprint (art data);
 * the map only decides which props appear and how often.
 */
export interface RegionObstacleKindDef {
  /** snake_case prop name, unique per map. */
  readonly prop: string;
  /** Relative frequency (> 0). */
  readonly weight: number;
}

/**
 * Obstacle layout of a region (data for `generateObstacleLayout`). Sizes in u.
 * Field names match the layout parameters of the game system.
 */
export interface RegionObstacleLayoutDef {
  /**
   * Fixed layout seed (same map every run, e.g. hand-tuned or test maps).
   * Missing = the layout comes from the run seed (new map per run).
   */
  readonly seed?: number;
  /** Obstacles per 1000 × 1000 u of world area. */
  readonly densityPerMillionU2: number;
  /** Placeholder block size range when no region atlas is loaded. */
  readonly minSize: number;
  readonly maxSize: number;
  /** No obstacle within this distance of the player start. */
  readonly startClearRadius: number;
  /** Minimum gap between obstacles and to the world border (keeps paths walkable). */
  readonly minGap: number;
  /** Placement attempts per obstacle before it is skipped. */
  readonly maxAttempts: number;
  /** Rounding step of positions and placeholder sizes (whole art pixels: multiple of 3 u). */
  readonly positionStep: number;
  /** Empty = placeholder blocks only. Atlas props not listed here are not placed. */
  readonly kinds: readonly RegionObstacleKindDef[];
}

/** Data-driven map description of a region (TA 17.6). Ground and decals may follow. */
export interface RegionMapDef {
  readonly obstacles: RegionObstacleLayoutDef;
}

export interface StaggerDef {
  readonly threshold: number;
  /** Threshold multiplier after each stagger (≥ 1). */
  readonly escalation: number;
}

export interface BossPhaseDef {
  /** Phase starts at this health share; phase 0 starts at 1, strictly descending. */
  readonly healthThreshold: number;
  /** Phase name on the boss bar (`BossBarSnapshot.phaseNameKey`, K1); missing = no name. */
  readonly nameKey?: TextKey;
  readonly bpm?: number;
  readonly attacks: readonly EffectDef[];
}

export interface BossDef {
  readonly id: BossId;
  readonly nameKey: TextKey;
  readonly subtitleKey?: TextKey;
  readonly baseHealth: number;
  /** px per second */
  readonly moveSpeed: number;
  readonly radius: number;
  readonly beatsPerBar?: number;
  readonly phases: readonly BossPhaseDef[];
  readonly stagger: StaggerDef;
  readonly kindTags: readonly EnemyKindTag[];
  readonly tags: readonly Tag[];
  readonly sfxKeys?: Readonly<Record<string, SoundRef>>;
}

export interface SpawnWeight {
  readonly enemyId: EnemyId;
  readonly weight: number;
}

/** ENEMY 8.2 `WaveSegment`. Times are active game time in s. */
export interface WaveSegmentDef {
  readonly id: string;
  readonly startTime: number;
  readonly endTime: number;
  readonly aliveMinStart: number;
  readonly aliveMinEnd: number;
  readonly aliveMaxStart: number;
  readonly aliveMaxEnd: number;
  /** Enemies per second. */
  readonly spawnRate: number;
  readonly refillRateMax?: number;
  readonly composition: readonly SpawnWeight[];
  readonly roleCaps?: Readonly<Partial<Record<EnemyRoleId, number>>>;
  /** A5b: spawn patterns of this segment (ENEMY 8.4); missing = `edge_ring`. */
  readonly patterns?: readonly SpawnPatternWeight[];
  /** A5b: caps as share (0–1) of the active normal enemies, e.g. `ranged` ≤ 0.2. */
  readonly roleCapShares?: Readonly<Partial<Record<EnemyRoleId, number>>>;
}

export const SPAWN_EVENT_TYPES = [
  'elite',
  'elite_pair',
  'horde',
  'miniboss',
  'region_event',
  'harbinger',
  'boss',
  'relief',
] as const;
export type SpawnEventType = (typeof SPAWN_EVENT_TYPES)[number];

/** ENEMY 8.2 `SpawnEvent`. */
export interface SpawnEventDef {
  readonly id: string;
  readonly time: number;
  readonly type: SpawnEventType;
  readonly enemyIds: readonly EnemyId[];
  readonly count?: number;
  readonly spawnRateMult?: number;
  readonly duration?: number;
  /** A5b: default `edge_ring` (elites); hordes use `encircle`. */
  readonly pattern?: SpawnEventPatternId;
  /** A5b: health multiplier of the spawned enemies (e.g. elite pair ×0.8). */
  readonly healthMultiplier?: number;
  /** A5b: breather after the event (ENEMY 8.2 `relief_after`). */
  readonly relief?: ReliefDef;
  /** A5b: horde composition; the counts sum to `count`. */
  readonly horde?: readonly HordeEntry[];
  /** A5b, region guardian: spawn rate back to ×1.0 after this many seconds (ENEMY 8.5). */
  readonly rageAfter?: number;
}

/** ENEMY 8.2 `RegionSpawnProfile` (data in src/data/waves). */
export interface RegionSpawnProfileDef {
  readonly segments: readonly WaveSegmentDef[];
  readonly events: readonly SpawnEventDef[];
  readonly bossTime: number;
  readonly midnightTime?: number;
  /** A5b: director tick and budget (ENEMY 8.3). */
  readonly director?: SpawnDirectorDef;
  /** A5b: pattern parameters (ENEMY 8.4). */
  readonly patternRules?: SpawnPatternRules;
  /** A5b: only regions with `eventId: 'fog_wall'` (ENEMY 5.1). */
  readonly fogWall?: FogWallDef;
}
