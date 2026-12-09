import Phaser from 'phaser';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import { PLACEHOLDER_TEXTURE_KEYS } from '../../assets/placeholderTextures';
import { loadedGroup } from '../../assets/spriteFrames';
import type { ProjectilePool } from '../../systems/combat/projectilePool';

/*
 * Draws a logic `ProjectilePool` (src/game/systems/combat) with pooled Phaser
 * images. All images are created up front (one per pool slot); `sync()` runs
 * every frame and only copies positions and rotations from the SoA arrays –
 * no allocations in the hot path. The texture of a slot is resolved once per
 * spawn (generation change) from the block's `vfxKey` through the art atlases;
 * without loaded art the placeholder texture is used.
 */

interface ResolvedTexture {
  readonly key: string;
  readonly frame: string | undefined;
}

const PLACEHOLDER: ResolvedTexture = { key: PLACEHOLDER_TEXTURE_KEYS.projectile, frame: undefined };

export interface ProjectileRendererOptions {
  /** Visual key of a slot (e.g. `CombatSystem.projectileVfxKey`); undefined = placeholder. */
  readonly vfxKeyOf: (slot: number) => string | undefined;
  /** Render depth offset relative to the y position (y-sorting like enemies). */
  readonly depthOffset?: number;
  /** Tint for the side (enemy projectiles are drawn differently, ART_DIRECTION). */
  readonly tint?: number;
}

export class ProjectileRenderer {
  private readonly scene: Phaser.Scene;
  private readonly pool: ProjectilePool;
  private readonly options: ProjectileRendererOptions;
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly shownGeneration: Uint32Array;
  private readonly textures = new Map<string, ResolvedTexture>();

  constructor(scene: Phaser.Scene, pool: ProjectilePool, options: ProjectileRendererOptions) {
    this.scene = scene;
    this.pool = pool;
    this.options = options;
    this.shownGeneration = new Uint32Array(pool.capacity);
    for (let slot = 0; slot < pool.capacity; slot += 1) {
      const image = scene.add.image(0, 0, PLACEHOLDER.key);
      image.setScale(ART_PIXEL_SIZE);
      image.setVisible(false);
      image.setActive(false);
      if (options.tint !== undefined) {
        image.setTint(options.tint);
      }
      this.images.push(image);
    }
  }

  /** Copies the pool state into the images; call once per rendered frame. */
  sync(): void {
    const pool = this.pool;
    const depthOffset = this.options.depthOffset ?? 0;
    for (let slot = 0; slot < pool.capacity; slot += 1) {
      const image = this.images[slot];
      if (image === undefined) {
        continue;
      }
      if (pool.active[slot] !== 1) {
        if (image.visible) {
          image.setVisible(false);
          image.setActive(false);
        }
        continue;
      }
      const generation = pool.generation[slot] ?? 0;
      if (!image.visible || this.shownGeneration[slot] !== generation) {
        this.shownGeneration[slot] = generation;
        const texture = this.resolve(this.options.vfxKeyOf(slot));
        image.setTexture(texture.key, texture.frame);
        image.setVisible(true);
        image.setActive(true);
      }
      const x = pool.x[slot] ?? 0;
      const y = pool.y[slot] ?? 0;
      image.setPosition(x, y);
      image.setRotation(Math.atan2(pool.dirY[slot] ?? 0, pool.dirX[slot] ?? 1));
      image.setDepth(y + depthOffset);
    }
  }

  private resolve(vfxKey: string | undefined): ResolvedTexture {
    if (vfxKey === undefined) {
      return PLACEHOLDER;
    }
    let texture = this.textures.get(vfxKey);
    if (texture === undefined) {
      const group = loadedGroup(this.scene.textures, vfxKey);
      const frame = group?.frames[0];
      texture = group === undefined || frame === undefined ? PLACEHOLDER : { key: group.atlas, frame };
      this.textures.set(vfxKey, texture);
    }
    return texture;
  }

  destroy(): void {
    for (const image of this.images) {
      image.destroy();
    }
    this.images.length = 0;
  }
}
