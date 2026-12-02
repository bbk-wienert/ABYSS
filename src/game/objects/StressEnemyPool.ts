import Phaser from 'phaser';
import type { EnemyDef } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import {
  PLACEHOLDER_ENEMY_TEXTURE_RADIUS,
  PLACEHOLDER_TEXTURE_KEYS,
} from '../assets/placeholderTextures';
import { stepTowards, type MovementBounds, type MutableVector2 } from '../systems/movement';
import { pickRingPosition } from '../systems/spawnRing';

/** Spawn ring around the player: just outside the visible area of 1920 × 1080. */
const SPAWN_MIN_RADIUS = 1000;
const SPAWN_MAX_RADIUS = 1400;

/**
 * Fixed pool of placeholder enemies for the stress test (`?stress=N`).
 * All images are created once when the run starts; enemies that reach the
 * player are recycled to the spawn ring instead of being destroyed.
 * They have no collision or damage – the pool only measures rendering and
 * update cost.
 */
export class StressEnemyPool {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly enemy: EnemyDef;
  private readonly rng: Rng;
  private readonly bounds: MovementBounds;
  // Reused work vectors (no per-frame allocation).
  private readonly position: MutableVector2 = { x: 0, y: 0 };

  constructor(
    scene: Phaser.Scene,
    enemy: EnemyDef,
    count: number,
    rng: Rng,
    bounds: MovementBounds,
    centerX: number,
    centerY: number,
  ) {
    this.enemy = enemy;
    this.rng = rng;
    this.bounds = bounds;
    const scale = enemy.radius / PLACEHOLDER_ENEMY_TEXTURE_RADIUS;
    for (let index = 0; index < count; index += 1) {
      pickRingPosition(rng, centerX, centerY, SPAWN_MIN_RADIUS, SPAWN_MAX_RADIUS, bounds, this.position);
      const image = scene.add.image(this.position.x, this.position.y, PLACEHOLDER_TEXTURE_KEYS.enemy);
      image.setScale(scale);
      this.images.push(image);
    }
  }

  get activeCount(): number {
    return this.images.length;
  }

  /** Moves every enemy towards the target; enemies that arrive are respawned on the ring. */
  update(deltaSeconds: number, targetX: number, targetY: number): void {
    const speed = this.enemy.moveSpeed;
    const arrivalDistance = this.enemy.radius;
    for (let index = 0; index < this.images.length; index += 1) {
      const image = this.images[index];
      if (image === undefined) {
        continue;
      }
      this.position.x = image.x;
      this.position.y = image.y;
      const remaining = stepTowards(this.position, targetX, targetY, speed, deltaSeconds);
      if (remaining <= arrivalDistance) {
        pickRingPosition(
          this.rng,
          targetX,
          targetY,
          SPAWN_MIN_RADIUS,
          SPAWN_MAX_RADIUS,
          this.bounds,
          this.position,
        );
      }
      image.setPosition(this.position.x, this.position.y);
    }
  }

  /** Destroys all images. Called on scene shutdown. */
  destroy(): void {
    for (const image of this.images) {
      image.destroy();
    }
    this.images.length = 0;
  }
}
