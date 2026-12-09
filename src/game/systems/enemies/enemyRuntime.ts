import type { EnemyRules } from '@/data/enemies';
import type { Rng } from '@/shared/utils';
import { SpatialGrid } from '../spatialGrid';
import type { EnemyObstacleField } from './enemyObstacles';
import { ENEMY_STATE, type EnemyPool } from './enemyPool';
import { EnemyPlayerState, NO_COMBAT, type EnemyAllyPort, type EnemyCombatPort } from './enemyPorts';
import { FogWall } from './fogWall';
import type { FogWallDef } from '@/data/waves/types';
import { TelegraphPool } from './telegraphPool';

/*
 * Shared state of one enemy run: pools, grid, obstacles, ports and the
 * per-frame player snapshot. Movement, AI, targeting and the director read
 * and write it; only `EnemySystem` creates it.
 */

/** Neighbour buffer size of grid queries. */
export const QUERY_CAPACITY = 64;

export interface EnemyRuntimeOptions {
  readonly pool: EnemyPool;
  readonly rules: EnemyRules;
  readonly rng: Rng;
  readonly obstacles: EnemyObstacleField;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly fogWall: FogWallDef;
  readonly combat?: EnemyCombatPort;
  readonly allies?: EnemyAllyPort | null;
}

export class EnemyRuntime {
  readonly pool: EnemyPool;
  readonly rules: EnemyRules;
  readonly rng: Rng;
  readonly obstacles: EnemyObstacleField;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly telegraphs: TelegraphPool;
  readonly grid: SpatialGrid;
  readonly fog: FogWall;
  combat: EnemyCombatPort;
  allies: EnemyAllyPort | null;
  /** Snapshot of the player for this frame (copied by `EnemySystem.update`). */
  readonly player = new EnemyPlayerState();
  /** Game time in seconds and frame counter (staggering). */
  now = 0;
  frame = 0;
  /** Largest enemy radius (grid queries around the player). */
  readonly maxRadius: number;
  readonly neighbours = new Int32Array(QUERY_CAPACITY);
  readonly scratch = new Float64Array(2);
  /** Output of `EnemyTargeting.resolve`. */
  targetX = 0;
  targetY = 0;

  constructor(options: EnemyRuntimeOptions) {
    this.pool = options.pool;
    this.rules = options.rules;
    this.rng = options.rng;
    this.obstacles = options.obstacles;
    this.worldWidth = options.worldWidth;
    this.worldHeight = options.worldHeight;
    this.combat = options.combat ?? NO_COMBAT;
    this.allies = options.allies ?? null;
    this.telegraphs = new TelegraphPool(options.rules.limits.telegraphMarkers);
    this.telegraphs.setFadeDuration(options.rules.timing.markerFade);
    this.grid = new SpatialGrid({
      worldWidth: options.worldWidth,
      worldHeight: options.worldHeight,
      cellSize: options.rules.ai.gridCellSize,
      capacity: options.pool.capacity,
    });
    this.fog = new FogWall(options.fogWall);
    this.maxRadius = options.pool.types.types.reduce((max, type) => Math.max(max, type.def.radius), 0);
  }

  /** Is (x, y) inside the visible area shrunk by `margin` (negative = grown)? */
  isOnScreen(x: number, y: number, margin: number): boolean {
    const player = this.player;
    return Math.abs(x - player.x) <= player.viewWidth / 2 - margin && Math.abs(y - player.y) <= player.viewHeight / 2 - margin;
  }

  /** Rebuilds the enemy grid from all alive enemies (once per frame). */
  rebuildGrid(): void {
    const pool = this.pool;
    const grid = this.grid;
    grid.clear();
    for (let index = 0; index < pool.usedCount; index += 1) {
      const id = pool.list[index] ?? -1;
      if (pool.isAlive(id)) {
        grid.insert(id, pool.posX[id] ?? 0, pool.posY[id] ?? 0, pool.radius(id));
      }
    }
  }

  /** Keeps a circle inside the world. */
  clampX(x: number, radius: number): number {
    return Math.min(this.worldWidth - radius, Math.max(radius, x));
  }

  clampY(y: number, radius: number): number {
    return Math.min(this.worldHeight - radius, Math.max(radius, y));
  }

  /** Enemies that walk and decide (alive, not pending, not dying). */
  static isActiveState(state: number): boolean {
    return state >= ENEMY_STATE.spawning && state <= ENEMY_STATE.targetLost;
  }
}
