import Phaser from 'phaser';
import { paletteColor } from '@/data/art';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import { loadedGroup, type LoadedFrameGroup } from '../../assets/spriteFrames';
import type { PixelSnapper } from '../../core/pixelSnapper';
import type { EnemySystem } from '../../systems/enemies/enemySystem';
import { fogEdgeRotation, fogEdgeSegmentCount, rimPulse } from './enemyAnimation';
import { EnemyRenderer } from './EnemyRenderer';
import { ENEMY_PROJECTILE_TEXTURE } from './enemyTextures';
import { TelegraphRenderer } from './TelegraphRenderer';

/*
 * Phaser side of the enemy runtime: enemies (layer 8) incl. death effects,
 * markers (fill layer 5, rim layer 11), enemy projectiles (layer 10) and the
 * fog wall. Reads the logic pools only; `sync()` once per rendered frame after
 * `EnemySystem.update`. The fog wall does no damage and therefore uses no
 * danger colour (ART 5.2): dense fog outside, a dashed `bone_100` inner edge
 * (`fx_fog_wall_edge_00` segments along the visible part of the ring; without
 * the atlas a plain `bone_100` line).
 */

/** Layer 10 (ART 2.8): enemy projectiles above all figures and player effects. */
const ENEMY_PROJECTILE_DEPTH = 1e6;
/** Fog wall above the figures, below enemy projectiles and telegraph rims. */
const FOG_DEPTH = 1e6 - 5;
const FOG_ALPHA = 0.55;
const FOG_THICKNESS = 2400;
/** Edge segments drawn at most (visible part of the ring; ≈ 1.5 × the view perimeter in segments). */
const MAX_FOG_EDGE_SEGMENTS = 192;

export interface EnemyViewOptions {
  readonly ringGapDegrees: number;
  readonly markerFade: number;
}

export class EnemyView {
  private readonly system: EnemySystem;
  readonly enemies: EnemyRenderer;
  readonly telegraphs: TelegraphRenderer;
  /** Enemy projectile images (for `PixelSnapper.trackGroup`). */
  readonly projectileGroup: Phaser.GameObjects.Group;
  private readonly projectileImages: Phaser.GameObjects.Image[] = [];
  private readonly projectileGeneration: Uint32Array;
  private readonly projectileTextures: readonly { readonly key: string; readonly frame: string | undefined }[];
  private readonly fog: Phaser.GameObjects.Graphics;
  private readonly fogColor = paletteColor('region.lost_forest.particle');
  private readonly fogEdgeColor = paletteColor('base.bone_100');
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly fogEdgeArt: LoadedFrameGroup | undefined;
  private readonly fogEdgeImages: Phaser.GameObjects.Image[] = [];
  /** World length of one edge segment (frame width in u). */
  private readonly fogEdgeLength: number;
  private fogEdgeShown = 0;

  constructor(scene: Phaser.Scene, system: EnemySystem, options: EnemyViewOptions) {
    this.system = system;
    this.camera = scene.cameras.main;
    this.enemies = new EnemyRenderer(scene, system.pool, system.deaths);
    this.telegraphs = new TelegraphRenderer(scene, system.telegraphs, { ringGapDegrees: options.ringGapDegrees });
    this.telegraphs.setFadeDuration(options.markerFade);
    this.projectileTextures = system.projectileVisuals.map((vfxKey) => {
      const group = loadedGroup(scene.textures, vfxKey);
      const frame = group?.frames[0];
      return group === undefined || frame === undefined ? { key: ENEMY_PROJECTILE_TEXTURE, frame: undefined } : { key: group.atlas, frame };
    });
    const projectiles = system.projectiles;
    this.projectileGeneration = new Uint32Array(projectiles.capacity);
    this.projectileGroup = scene.add.group();
    for (let slot = 0; slot < projectiles.capacity; slot += 1) {
      const image = scene.add.image(0, 0, ENEMY_PROJECTILE_TEXTURE).setScale(ART_PIXEL_SIZE).setVisible(false);
      this.projectileImages.push(image);
      this.projectileGroup.add(image);
    }
    this.fog = scene.add.graphics().setDepth(FOG_DEPTH);
    this.fogEdgeArt = loadedGroup(scene.textures, 'fx_fog_wall_edge');
    const edgeFrame = this.fogEdgeArt?.frames[0];
    if (this.fogEdgeArt === undefined || edgeFrame === undefined) {
      this.fogEdgeLength = 0;
    } else {
      this.fogEdgeLength = Math.max(1, scene.textures.getFrame(this.fogEdgeArt.atlas, edgeFrame).width) * ART_PIXEL_SIZE;
      for (let index = 0; index < MAX_FOG_EDGE_SEGMENTS; index += 1) {
        const image = scene.add.image(0, 0, this.fogEdgeArt.atlas, edgeFrame).setScale(ART_PIXEL_SIZE).setDepth(FOG_DEPTH + 1).setVisible(false);
        this.fogEdgeImages.push(image);
      }
    }
  }

  /** Registers the moving images with the pixel snapper (ART 2.3). */
  trackWith(snapper: PixelSnapper): void {
    snapper.trackGroup(this.enemies.group);
    snapper.trackGroup(this.projectileGroup);
  }

  sync(): void {
    this.enemies.sync();
    this.telegraphs.sync();
    this.syncProjectiles();
    this.syncFog();
  }

  private syncProjectiles(): void {
    const pool = this.system.projectiles;
    for (let slot = 0; slot < pool.capacity; slot += 1) {
      const image = this.projectileImages[slot];
      if (image === undefined) {
        continue;
      }
      if (pool.active[slot] !== 1) {
        if (image.visible) {
          image.setVisible(false);
        }
        continue;
      }
      const generation = pool.generation[slot] ?? 0;
      if (!image.visible || this.projectileGeneration[slot] !== generation) {
        this.projectileGeneration[slot] = generation;
        const texture = this.projectileTextures[pool.visual[slot] ?? 0] ?? { key: ENEMY_PROJECTILE_TEXTURE, frame: undefined };
        image.setTexture(texture.key, texture.frame);
        image.setVisible(true);
      }
      image.setPosition(pool.x[slot] ?? 0, pool.y[slot] ?? 0);
      image.setRotation(Math.atan2(pool.dirY[slot] ?? 0, pool.dirX[slot] ?? 1));
      image.setDepth(ENEMY_PROJECTILE_DEPTH);
    }
  }

  private syncFog(): void {
    const fog = this.system.fog;
    const now = this.system.now;
    const graphics = this.fog;
    graphics.clear();
    if (!fog.isActive(now)) {
      this.hideFogEdge(0);
      return;
    }
    const radius = fog.radius(now);
    const alpha = fog.opacity(now);
    const effective = fog.isEffective(now);
    // Announcement: only the coming inner edge, pulsing (no fog yet, no danger colour).
    const edgeAlpha = effective ? alpha : 0.5 + 0.5 * rimPulse(now);
    if (effective) {
      graphics.lineStyle(FOG_THICKNESS, this.fogColor, FOG_ALPHA * alpha);
      graphics.strokeCircle(fog.centerX, fog.centerY, radius + FOG_THICKNESS / 2);
    }
    if (this.fogEdgeImages.length === 0) {
      graphics.lineStyle(ART_PIXEL_SIZE, this.fogEdgeColor, edgeAlpha);
      graphics.strokeCircle(fog.centerX, fog.centerY, radius);
      return;
    }
    this.layoutFogEdge(fog.centerX, fog.centerY, radius, edgeAlpha);
  }

  /** Places edge segments along the ring where it crosses the camera view (no allocation). */
  private layoutFogEdge(centerX: number, centerY: number, radius: number, alpha: number): void {
    const count = fogEdgeSegmentCount(radius, this.fogEdgeLength);
    const view = this.camera.worldView;
    const margin = this.fogEdgeLength;
    const left = view.x - margin;
    const right = view.right + margin;
    const top = view.y - margin;
    const bottom = view.bottom + margin;
    const step = (Math.PI * 2) / Math.max(1, count);
    // Stretch slightly so the segments close the ring (count = ceil → scale ≤ the art scale).
    const scaleX = count > 0 ? ((2 * Math.PI * radius) / count / this.fogEdgeLength) * ART_PIXEL_SIZE : ART_PIXEL_SIZE;
    let used = 0;
    for (let index = 0; index < count && used < this.fogEdgeImages.length; index += 1) {
      const angle = index * step;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      if (x < left || x > right || y < top || y > bottom) {
        continue;
      }
      const image = this.fogEdgeImages[used];
      used += 1;
      if (image === undefined) {
        continue;
      }
      image.setPosition(x, y).setRotation(fogEdgeRotation(angle)).setAlpha(alpha);
      image.scaleX = scaleX;
      if (!image.visible) {
        image.setVisible(true);
      }
    }
    this.hideFogEdge(used);
  }

  private hideFogEdge(from: number): void {
    for (let index = from; index < this.fogEdgeShown; index += 1) {
      this.fogEdgeImages[index]?.setVisible(false);
    }
    this.fogEdgeShown = from;
  }

  destroy(): void {
    this.enemies.destroy();
    this.telegraphs.destroy();
    this.projectileGroup.destroy(true);
    this.projectileImages.length = 0;
    this.fog.destroy();
    for (const image of this.fogEdgeImages) {
      image.destroy();
    }
    this.fogEdgeImages.length = 0;
  }
}
