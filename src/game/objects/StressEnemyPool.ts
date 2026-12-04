import Phaser from 'phaser';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import type { EnemyDef } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import { PLACEHOLDER_ENEMY_RADIUS_U, PLACEHOLDER_TEXTURE_KEYS } from '../assets/placeholderTextures';
import type { MovementBounds, MutableVector2 } from '../systems/movement';
import { pickRingPosition } from '../systems/spawnRing';
import { SpatialGrid } from '../systems/spatialGrid';
import { requireDynamicBody, setCircleBody } from './world/physicsBodies';

/** Spawn ring around the player: just outside the visible area of 1920 × 1080 u. */
const SPAWN_MIN_RADIUS = 1000;
const SPAWN_MAX_RADIUS = 1400;
/** Enemies further away than this are recycled to the spawn ring. */
const RECYCLE_DISTANCE = 1800;

/**
 * Stress projectiles (TA 13.2: player projectiles ≤ 250). The pool keeps about
 * `maxProjectiles` alive: fire rate = pool size / lifetime.
 */
const STRESS_PROJECTILES = 200;
const PROJECTILE_SPEED = 900;
const PROJECTILE_LIFETIME = 1.2;
const PROJECTILE_RADIUS = 9;
/** Auto-aim radius for the nearest-enemy query (spatial grid). */
const TARGET_RADIUS = 1100;
const GRID_CELL_SIZE = 192;
/**
 * Every n-th hit kills (respawns) the enemy. Most enemies therefore reach the
 * player and form the dense crowd whose separation is the expensive case.
 */
const HITS_PER_KILL = 10;

export interface StressTestOptions {
  readonly enemy: EnemyDef;
  readonly enemyCount: number;
  readonly rng: Rng;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly spawnBounds: MovementBounds;
  readonly target: Phaser.Physics.Arcade.Sprite;
  readonly obstacles: Phaser.Physics.Arcade.StaticGroup;
  /** True while the target ignores enemy contact (dash). */
  readonly isTargetIntangible: () => boolean;
  /** Art frame for projectiles; the placeholder texture is used when absent. */
  readonly projectileFrame: { readonly atlas: string; readonly frame: string } | undefined;
}

/**
 * Realistic stress test (`?stress=N`, PERF P-M1): the enemy path as it will
 * look in M2 – pooled Arcade images with circle bodies, separation between
 * enemies (`collider(enemies, enemies)`), collision with obstacles, contact
 * overlap with the player, y depth sorting – plus a projectile pool that
 * auto-aims via the spatial grid and overlaps enemies and obstacles.
 * Everything is created at run start; nothing is allocated per frame by this class.
 * All movement uses GameClock time (`update(dt)`).
 */
export class StressEnemyPool {
  readonly enemies: Phaser.Physics.Arcade.Group;
  readonly projectiles: Phaser.Physics.Arcade.Group;
  private readonly options: StressTestOptions;
  private readonly grid: SpatialGrid;
  private readonly enemyList: Phaser.Physics.Arcade.Image[] = [];
  private readonly projectileList: Phaser.Physics.Arcade.Image[] = [];
  private readonly projectileAge: Float64Array;
  private readonly colliders: Phaser.Physics.Arcade.Collider[] = [];
  private readonly position: MutableVector2 = { x: 0, y: 0 };
  private fireAccumulator = 0;
  private nextProjectile = 0;
  private activeProjectileCount = 0;
  private contactCount = 0;
  private killCount = 0;
  private hitCount = 0;

  constructor(scene: Phaser.Scene, options: StressTestOptions) {
    this.options = options;
    const { enemy, enemyCount, rng, spawnBounds, target } = options;
    this.grid = new SpatialGrid({
      worldWidth: options.worldWidth,
      worldHeight: options.worldHeight,
      cellSize: GRID_CELL_SIZE,
      capacity: Math.max(1, enemyCount),
    });
    this.enemies = scene.physics.add.group();
    this.projectiles = scene.physics.add.group();
    const enemyScale = (ART_PIXEL_SIZE * enemy.radius) / PLACEHOLDER_ENEMY_RADIUS_U;
    for (let index = 0; index < enemyCount; index += 1) {
      pickRingPosition(rng, target.x, target.y, SPAWN_MIN_RADIUS, SPAWN_MAX_RADIUS, spawnBounds, this.position);
      const image = scene.physics.add.image(this.position.x, this.position.y, PLACEHOLDER_TEXTURE_KEYS.enemy);
      this.enemies.add(image);
      image.setScale(enemyScale);
      setCircleBody(image, enemy.radius);
      this.enemyList.push(image);
    }
    this.projectileAge = new Float64Array(STRESS_PROJECTILES);
    for (let index = 0; index < STRESS_PROJECTILES; index += 1) {
      const art = options.projectileFrame;
      const projectile =
        art === undefined
          ? scene.physics.add.image(0, 0, PLACEHOLDER_TEXTURE_KEYS.projectile)
          : scene.physics.add.image(0, 0, art.atlas, art.frame);
      this.projectiles.add(projectile);
      projectile.setScale(ART_PIXEL_SIZE);
      setCircleBody(projectile, PROJECTILE_RADIUS);
      this.deactivateProjectile(projectile);
      this.projectileList.push(projectile);
    }
    const physics = scene.physics;
    this.colliders.push(
      physics.add.collider(this.enemies, this.enemies),
      physics.add.collider(this.enemies, options.obstacles),
      physics.add.overlap(target, this.enemies, this.handleContact, this.canTouchTarget, this),
      physics.add.overlap(this.projectiles, this.enemies, this.handleProjectileHit, undefined, this),
      physics.add.overlap(this.projectiles, options.obstacles, this.handleProjectileBlocked, undefined, this),
    );
  }

  get activeCount(): number {
    return this.enemyList.length;
  }

  get activeProjectiles(): number {
    return this.activeProjectileCount;
  }

  /** Enemy contacts with the player (overlap callbacks) since the run started. */
  get contacts(): number {
    return this.contactCount;
  }

  get kills(): number {
    return this.killCount;
  }

  /** Steers enemies, fires and ages projectiles. Call before the physics step with game time `dt`. */
  update(dt: number): void {
    if (!(dt > 0)) {
      this.halt();
      return;
    }
    const target = this.options.target;
    const targetX = target.x;
    const targetY = target.y;
    const speed = this.options.enemy.moveSpeed;
    this.grid.clear();
    for (let index = 0; index < this.enemyList.length; index += 1) {
      const image = this.enemyList[index];
      if (image === undefined) {
        continue;
      }
      const dx = targetX - image.x;
      const dy = targetY - image.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > RECYCLE_DISTANCE) {
        this.respawn(image);
        continue;
      }
      const factor = distance > 0 ? speed / distance : 0;
      requireDynamicBody(image).velocity.set(dx * factor, dy * factor);
      image.setDepth(image.y);
      this.grid.insert(index, image.x, image.y, this.options.enemy.radius);
    }
    this.updateProjectiles(dt, targetX, targetY);
  }

  /** Zero velocities so a later physics step without game time moves nothing. */
  halt(): void {
    for (const image of this.enemyList) {
      requireDynamicBody(image).velocity.set(0, 0);
    }
  }

  /**
   * Destroys all objects. Called on scene shutdown; the Arcade world already
   * removed the colliders on shutdown, so they are only dropped here.
   */
  destroy(): void {
    this.colliders.length = 0;
    this.enemies.destroy(true);
    this.projectiles.destroy(true);
    this.enemyList.length = 0;
    this.projectileList.length = 0;
  }

  private updateProjectiles(dt: number, originX: number, originY: number): void {
    for (let index = 0; index < this.projectileList.length; index += 1) {
      const projectile = this.projectileList[index];
      if (projectile === undefined || !projectile.active) {
        continue;
      }
      const age = (this.projectileAge[index] ?? 0) + dt;
      this.projectileAge[index] = age;
      if (age >= PROJECTILE_LIFETIME) {
        this.deactivateProjectile(projectile);
      }
    }
    this.fireAccumulator += dt * (STRESS_PROJECTILES / PROJECTILE_LIFETIME);
    while (this.fireAccumulator >= 1) {
      this.fireAccumulator -= 1;
      this.fire(originX, originY);
    }
  }

  private fire(originX: number, originY: number): void {
    const index = this.nextProjectile;
    const projectile = this.projectileList[index];
    if (projectile === undefined) {
      return;
    }
    this.nextProjectile = (index + 1) % this.projectileList.length;
    if (projectile.active) {
      // Oldest projectile is reused when the pool is exhausted.
      this.deactivateProjectile(projectile);
    }
    const targetIndex = this.grid.findNearest(originX, originY, TARGET_RADIUS);
    const enemy = targetIndex >= 0 ? this.enemyList[targetIndex] : undefined;
    let dx: number;
    let dy: number;
    if (enemy === undefined) {
      const angle = this.options.rng.next() * Math.PI * 2;
      dx = Math.cos(angle);
      dy = Math.sin(angle);
    } else {
      dx = enemy.x - originX;
      dy = enemy.y - originY;
    }
    const length = Math.sqrt(dx * dx + dy * dy) || 1;
    projectile.enableBody(true, originX, originY, true, true);
    requireDynamicBody(projectile).velocity.set((dx / length) * PROJECTILE_SPEED, (dy / length) * PROJECTILE_SPEED);
    projectile.setDepth(originY);
    this.projectileAge[index] = 0;
    this.activeProjectileCount += 1;
  }

  private deactivateProjectile(projectile: Phaser.Physics.Arcade.Image): void {
    if (projectile.active) {
      this.activeProjectileCount = Math.max(0, this.activeProjectileCount - 1);
    }
    projectile.disableBody(true, true);
  }

  private respawn(image: Phaser.Physics.Arcade.Image): void {
    const target = this.options.target;
    pickRingPosition(
      this.options.rng,
      target.x,
      target.y,
      SPAWN_MIN_RADIUS,
      SPAWN_MAX_RADIUS,
      this.options.spawnBounds,
      this.position,
    );
    requireDynamicBody(image).reset(this.position.x, this.position.y);
  }

  private canTouchTarget(): boolean {
    return !this.options.isTargetIntangible();
  }

  private handleContact(): void {
    this.contactCount += 1;
  }

  private handleProjectileHit(projectileObject: unknown, enemyObject: unknown): void {
    const projectile = projectileObject as Phaser.Physics.Arcade.Image;
    if (!projectile.active) {
      return;
    }
    this.deactivateProjectile(projectile);
    this.hitCount += 1;
    if (this.hitCount % HITS_PER_KILL === 0) {
      this.killCount += 1;
      this.respawn(enemyObject as Phaser.Physics.Arcade.Image);
    }
  }

  private handleProjectileBlocked(projectileObject: unknown): void {
    const projectile = projectileObject as Phaser.Physics.Arcade.Image;
    if (projectile.active) {
      this.deactivateProjectile(projectile);
    }
  }
}
