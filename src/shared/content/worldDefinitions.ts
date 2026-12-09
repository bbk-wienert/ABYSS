import type { EnemyKindTag, Tag } from '../canon/tags';
import type { BossId, EnemyRoleId } from '../canon/world';
import type { EffectDef } from './effects';
import type { EnemyId, SoundRef, TextKey } from './ids';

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
}

/** ENEMY 8.2 `RegionSpawnProfile` (data in src/data/waves). */
export interface RegionSpawnProfileDef {
  readonly segments: readonly WaveSegmentDef[];
  readonly events: readonly SpawnEventDef[];
  readonly bossTime: number;
  readonly midnightTime?: number;
}
