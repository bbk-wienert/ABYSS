import type { EffectOwnerSide } from '@/shared/canon';
import { CANON_FLAG_DEFAULTS } from '@/shared/canon';
import type { SpatialGrid } from '../spatialGrid';

/*
 * Projectile logic (COMBAT_SYSTEM.md 7.7) in a fixed-size structure-of-arrays
 * pool: no allocation after construction, no Phaser. Rendering reads the
 * arrays (src/game/objects/projectiles).
 *
 * - Obstacle rule Q20: player projectiles fly through obstacles, enemy
 *   projectiles end at them (`blockedByObstacles`, canon default per side).
 * - Tunnelling guard: steps longer than the radius are split into sub-steps.
 * - Player pool full → the oldest player projectile is removed early; enemy
 *   projectiles are never dropped silently (`spawn` returns -1 and counts it).
 */

/** Static obstacle test (axis-aligned rectangles etc.). */
export interface ObstacleQuery {
  /** Does a circle at (x, y) with `radius` overlap an obstacle? */
  overlaps(x: number, y: number, radius: number): boolean;
}

export const NO_OBSTACLES: ObstacleQuery = { overlaps: () => false };

export type ProjectileEndReason = 'range' | 'obstacle' | 'consumed' | 'evicted' | 'cleared';

/** Callbacks of the combat system for contacts and the end of a projectile. */
export interface ProjectileHandler {
  /** Player projectile touches enemy `target`; return true when the projectile is used up. */
  onEnemyContact(projectile: number, target: number): boolean;
  /** Enemy projectile touches the player; return true when the projectile is used up. */
  onPlayerContact(projectile: number): boolean;
  /** Called exactly once when a projectile ends (before its slot is reused). */
  onEnd(projectile: number, reason: ProjectileEndReason): void;
  /** Position of a homing target; return false when it is gone. */
  targetPosition(target: number, out: Float64Array): boolean;
}

/** Reusable spawn parameters. */
export class ProjectileSpawn {
  x = 0;
  y = 0;
  dirX = 1;
  dirY = 0;
  speed = 0;
  range = 0;
  radius = 6;
  /** Additional targets after the first; -1 = unlimited (7.4). */
  pierce = 0;
  /** Turn rate in degrees per second; 0 = straight. */
  homingRate = 0;
  targetId = -1;
  /** Undefined = canon default of the side (Q20). */
  blockedByObstacles: boolean | undefined = undefined;
  /** Opaque reference of the owner (attack instance slot). */
  owner = -1;
  /** Hit registry of the projectile. */
  registry = -1;
  /** Index into the renderer's visual table. */
  visual = 0;
}

const CANDIDATES = 64;

export class ProjectilePool {
  readonly capacity: number;
  readonly side: EffectOwnerSide;
  readonly active: Uint8Array;
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly dirX: Float64Array;
  readonly dirY: Float64Array;
  readonly speed: Float64Array;
  readonly radius: Float64Array;
  readonly rangeLeft: Float64Array;
  readonly pierceLeft: Int32Array;
  readonly homingRate: Float64Array;
  readonly targetId: Int32Array;
  readonly blocked: Uint8Array;
  readonly owner: Int32Array;
  readonly registry: Int32Array;
  readonly visual: Int32Array;
  /** Increments on every spawn into a slot, so renderers can detect reuse. */
  readonly generation: Uint32Array;
  private readonly spawnOrder: Float64Array;
  private readonly freeList: Int32Array;
  private freeCount: number;
  private spawnCounter = 0;
  private readonly candidates = new Int32Array(CANDIDATES);
  private readonly targetPos = new Float64Array(2);
  /** Enemy projectiles that could not spawn because the pool was full. */
  rejectedSpawns = 0;

  constructor(capacity: number, side: EffectOwnerSide) {
    this.capacity = capacity;
    this.side = side;
    this.active = new Uint8Array(capacity);
    this.x = new Float64Array(capacity);
    this.y = new Float64Array(capacity);
    this.dirX = new Float64Array(capacity);
    this.dirY = new Float64Array(capacity);
    this.speed = new Float64Array(capacity);
    this.radius = new Float64Array(capacity);
    this.rangeLeft = new Float64Array(capacity);
    this.pierceLeft = new Int32Array(capacity);
    this.homingRate = new Float64Array(capacity);
    this.targetId = new Int32Array(capacity);
    this.blocked = new Uint8Array(capacity);
    this.owner = new Int32Array(capacity);
    this.registry = new Int32Array(capacity);
    this.visual = new Int32Array(capacity);
    this.generation = new Uint32Array(capacity);
    this.spawnOrder = new Float64Array(capacity);
    this.freeList = new Int32Array(capacity);
    for (let index = 0; index < capacity; index += 1) {
      this.freeList[index] = capacity - 1 - index;
    }
    this.freeCount = capacity;
  }

  get activeCount(): number {
    return this.capacity - this.freeCount;
  }

  /** Spawns a projectile; returns its slot or -1. `handler` receives `onEnd` of an evicted projectile. */
  spawn(params: ProjectileSpawn, handler: ProjectileHandler): number {
    if (this.freeCount === 0) {
      if (this.side === 'enemy') {
        this.rejectedSpawns += 1;
        return -1;
      }
      this.end(this.oldestActive(), 'evicted', handler);
    }
    this.freeCount -= 1;
    const slot = this.freeList[this.freeCount] ?? -1;
    const length = Math.hypot(params.dirX, params.dirY);
    this.active[slot] = 1;
    this.x[slot] = params.x;
    this.y[slot] = params.y;
    this.dirX[slot] = length > 0 ? params.dirX / length : 1;
    this.dirY[slot] = length > 0 ? params.dirY / length : 0;
    this.speed[slot] = params.speed;
    this.radius[slot] = params.radius;
    this.rangeLeft[slot] = params.range;
    this.pierceLeft[slot] = params.pierce;
    this.homingRate[slot] = params.homingRate;
    this.targetId[slot] = params.targetId;
    this.blocked[slot] = (params.blockedByObstacles ?? CANON_FLAG_DEFAULTS.blockedByObstacles[this.side]) ? 1 : 0;
    this.owner[slot] = params.owner;
    this.registry[slot] = params.registry;
    this.visual[slot] = params.visual;
    this.generation[slot] = ((this.generation[slot] ?? 0) + 1) >>> 0;
    this.spawnCounter += 1;
    this.spawnOrder[slot] = this.spawnCounter;
    return slot;
  }

  private oldestActive(): number {
    let oldest = -1;
    let order = Number.POSITIVE_INFINITY;
    for (let slot = 0; slot < this.capacity; slot += 1) {
      if (this.active[slot] === 1 && (this.spawnOrder[slot] ?? 0) < order) {
        order = this.spawnOrder[slot] ?? 0;
        oldest = slot;
      }
    }
    return oldest;
  }

  /** Ends a projectile (idempotent). */
  end(slot: number, reason: ProjectileEndReason, handler: ProjectileHandler): void {
    if (slot < 0 || slot >= this.capacity || this.active[slot] !== 1) {
      return;
    }
    handler.onEnd(slot, reason);
    this.active[slot] = 0;
    this.freeList[this.freeCount] = slot;
    this.freeCount += 1;
  }

  /** Ends all projectiles (run end). */
  clear(handler: ProjectileHandler): void {
    for (let slot = 0; slot < this.capacity; slot += 1) {
      this.end(slot, 'cleared', handler);
    }
  }

  /**
   * Moves all projectiles by `dt` game seconds. Player projectiles query the
   * enemy `grid`; enemy projectiles test the player circle.
   */
  step(
    dt: number,
    grid: SpatialGrid | null,
    obstacles: ObstacleQuery,
    handler: ProjectileHandler,
    playerX: number,
    playerY: number,
    playerRadius: number,
  ): void {
    if (dt <= 0) {
      return;
    }
    for (let slot = 0; slot < this.capacity; slot += 1) {
      if (this.active[slot] !== 1) {
        continue;
      }
      if ((this.homingRate[slot] ?? 0) > 0) {
        this.steer(slot, dt, grid, handler);
      }
      const radius = this.radius[slot] ?? 1;
      const travel = Math.min((this.speed[slot] ?? 0) * dt, this.rangeLeft[slot] ?? 0);
      const subSteps = Math.max(1, Math.ceil(travel / Math.max(1, radius)));
      const stepLength = travel / subSteps;
      for (let sub = 0; sub < subSteps && this.active[slot] === 1; sub += 1) {
        this.x[slot] = (this.x[slot] ?? 0) + (this.dirX[slot] ?? 0) * stepLength;
        this.y[slot] = (this.y[slot] ?? 0) + (this.dirY[slot] ?? 0) * stepLength;
        this.rangeLeft[slot] = (this.rangeLeft[slot] ?? 0) - stepLength;
        if (this.blocked[slot] === 1 && obstacles.overlaps(this.x[slot] ?? 0, this.y[slot] ?? 0, radius)) {
          this.end(slot, 'obstacle', handler);
          break;
        }
        if (this.side === 'player') {
          this.contactEnemies(slot, grid, handler);
        } else if (this.touchesPlayer(slot, playerX, playerY, playerRadius) && handler.onPlayerContact(slot)) {
          this.end(slot, 'consumed', handler);
        }
      }
      if (this.active[slot] === 1 && (this.rangeLeft[slot] ?? 0) <= 1e-9) {
        this.end(slot, 'range', handler);
      }
    }
  }

  private touchesPlayer(slot: number, px: number, py: number, pr: number): boolean {
    const dx = (this.x[slot] ?? 0) - px;
    const dy = (this.y[slot] ?? 0) - py;
    const reach = (this.radius[slot] ?? 0) + pr;
    return dx * dx + dy * dy <= reach * reach;
  }

  private contactEnemies(slot: number, grid: SpatialGrid | null, handler: ProjectileHandler): void {
    if (grid === null) {
      return;
    }
    const count = grid.queryCircle(this.x[slot] ?? 0, this.y[slot] ?? 0, this.radius[slot] ?? 0, this.candidates);
    for (let index = 0; index < count && this.active[slot] === 1; index += 1) {
      if (handler.onEnemyContact(slot, this.candidates[index] ?? -1)) {
        this.end(slot, 'consumed', handler);
      }
    }
  }

  private steer(slot: number, dt: number, grid: SpatialGrid | null, handler: ProjectileHandler): void {
    let target = this.targetId[slot] ?? -1;
    if (target < 0 || !handler.targetPosition(target, this.targetPos)) {
      target = grid?.findNearest(this.x[slot] ?? 0, this.y[slot] ?? 0, this.rangeLeft[slot] ?? 0) ?? -1;
      this.targetId[slot] = target;
      if (target < 0 || !handler.targetPosition(target, this.targetPos)) {
        return;
      }
    }
    const desired = Math.atan2((this.targetPos[1] ?? 0) - (this.y[slot] ?? 0), (this.targetPos[0] ?? 0) - (this.x[slot] ?? 0));
    const current = Math.atan2(this.dirY[slot] ?? 0, this.dirX[slot] ?? 0);
    let delta = desired - current;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta < -Math.PI) delta += 2 * Math.PI;
    const maxTurn = (((this.homingRate[slot] ?? 0) * Math.PI) / 180) * dt;
    const turn = Math.max(-maxTurn, Math.min(maxTurn, delta));
    const angle = current + turn;
    this.dirX[slot] = Math.cos(angle);
    this.dirY[slot] = Math.sin(angle);
  }
}
