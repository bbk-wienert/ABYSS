import Phaser from 'phaser';
import { paletteColor, paletteOpacity } from '@/data/art';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import { loadedGroup, type LoadedFrameGroup } from '../../assets/spriteFrames';
import { MARKER_SHAPE } from '../../systems/enemies/enemyTypes';
import { MARKER_STATE, type TelegraphPool } from '../../systems/enemies/telegraphPool';
import { rimPulse } from './enemyAnimation';

/*
 * Ground markers (ART_DIRECTION.md 7.5): the fill grows from the origin to the
 * rim (opacity 0.15 → 0.40) and reaches it exactly at the hit; the rim
 * (2 art px `danger.rim` + 1 art px `danger.rim_inner`) appears at once in its
 * final shape and pulses in brightness at 2 Hz (no blinking). The 45° hatching
 * (`fx_telegraph_hatch_00`, opacity 0.30) is one world-anchored TileSprite over
 * the camera view, masked by the shapes of the active markers. Fill and hatch
 * in layer 5 (below figures), rim drawn again in layer 11 so it is never
 * hidden. Aim markers of shooters are thin lines (opacity 0.5). The spawn
 * marker of `grave_burst` shows the cracking ground (`fx_spawn_marker_00–02`,
 * no danger colour – it does no damage). Without the atlas: no hatching and
 * the red spawn circle as placeholder. Graphics are redrawn per frame (≤ 64 markers).
 */

const FILL_START = paletteOpacity('telegraph_fill_start');
const FILL_END = paletteOpacity('telegraph_fill_end');
const HATCH_ALPHA = paletteOpacity('telegraph_hatch');
const RIM = 2 * ART_PIXEL_SIZE;
const INNER_RIM = ART_PIXEL_SIZE;
/** Elite/miniboss rims are wider (3 art px) – chosen by telegraph class ≥ major. */
const RIM_MAJOR = 3 * ART_PIXEL_SIZE;
const AIM_ALPHA = 0.5;
export const TELEGRAPH_FILL_DEPTH = -0.5;
/** Hatching above the fill, same layer 5. */
export const TELEGRAPH_HATCH_DEPTH = -0.49;
export const TELEGRAPH_RIM_DEPTH = 1e6 + 10;
/** Spawn markers lie on the ground below the fill (they are no danger). */
export const SPAWN_MARKER_DEPTH = -0.51;
const MAX_SPAWN_MARKERS = 16;
/** Extra border of the hatch sprite around the camera view (u). */
const HATCH_MARGIN = 96;
const DEG = Math.PI / 180;

export interface TelegraphRendererOptions {
  /** Gap of encircle rings in degrees (data: `patterns.encircle.gapDegrees`). */
  readonly ringGapDegrees: number;
}

export class TelegraphRenderer {
  private readonly pool: TelegraphPool;
  private readonly options: TelegraphRendererOptions;
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly fill: Phaser.GameObjects.Graphics;
  private readonly rim: Phaser.GameObjects.Graphics;
  private readonly hatch: Phaser.GameObjects.TileSprite | null;
  private readonly hatchMask: Phaser.GameObjects.Graphics | null;
  /** World size of one hatch tile; the sprite is placed on multiples of it (world-anchored pattern). */
  private readonly hatchTile: number;
  private readonly spawnArt: LoadedFrameGroup | undefined;
  private readonly spawnImages: Phaser.GameObjects.Image[] = [];
  private readonly spawnFrameWidth: number;
  private readonly rimColor = paletteColor('danger.rim');
  private readonly rimInnerColor = paletteColor('danger.rim_inner');
  private readonly fillColor = paletteColor('danger.fill');
  private fadeDuration = 0.2;

  constructor(scene: Phaser.Scene, pool: TelegraphPool, options: TelegraphRendererOptions) {
    this.pool = pool;
    this.options = options;
    this.camera = scene.cameras.main;
    this.fill = scene.add.graphics().setDepth(TELEGRAPH_FILL_DEPTH);
    this.rim = scene.add.graphics().setDepth(TELEGRAPH_RIM_DEPTH);
    const hatchArt = loadedGroup(scene.textures, 'fx_telegraph_hatch');
    const hatchFrame = hatchArt?.frames[0];
    if (hatchArt === undefined || hatchFrame === undefined) {
      this.hatch = null;
      this.hatchMask = null;
      this.hatchTile = 1;
    } else {
      const frame = scene.textures.getFrame(hatchArt.atlas, hatchFrame);
      this.hatchTile = Math.max(1, frame.width) * ART_PIXEL_SIZE;
      this.hatch = scene.add
        .tileSprite(0, 0, this.hatchTile, this.hatchTile, hatchArt.atlas, hatchFrame)
        .setOrigin(0, 0)
        .setTileScale(ART_PIXEL_SIZE, ART_PIXEL_SIZE)
        .setAlpha(HATCH_ALPHA)
        .setDepth(TELEGRAPH_HATCH_DEPTH)
        .setVisible(false);
      this.hatchMask = scene.make.graphics({}, false);
      this.hatch.setMask(this.hatchMask.createGeometryMask());
    }
    this.spawnArt = loadedGroup(scene.textures, 'fx_spawn_marker');
    const spawnFirst = this.spawnArt?.frames[0];
    this.spawnFrameWidth = this.spawnArt === undefined || spawnFirst === undefined ? 1 : Math.max(1, scene.textures.getFrame(this.spawnArt.atlas, spawnFirst).width);
    if (this.spawnArt !== undefined && spawnFirst !== undefined) {
      for (let index = 0; index < MAX_SPAWN_MARKERS; index += 1) {
        this.spawnImages.push(scene.add.image(0, 0, this.spawnArt.atlas, spawnFirst).setDepth(SPAWN_MARKER_DEPTH).setVisible(false));
      }
    }
  }

  setFadeDuration(seconds: number): void {
    this.fadeDuration = seconds;
  }

  sync(): void {
    const pool = this.pool;
    const fill = this.fill;
    const rim = this.rim;
    const mask = this.hatchMask;
    fill.clear();
    rim.clear();
    mask?.clear();
    let hatched = 0;
    let spawnIndex = 0;
    for (let slot = 0; slot < pool.capacity; slot += 1) {
      const state = pool.state[slot];
      if (state === MARKER_STATE.free) {
        continue;
      }
      const active = state === MARKER_STATE.active;
      const fade = state === MARKER_STATE.fading ? Math.max(0, (pool.fadeLeft[slot] ?? 0) / Math.max(1e-6, this.fadeDuration)) : 1;
      const progress = active ? pool.progress(slot) : 0;
      const x = pool.x[slot] ?? 0;
      const y = pool.y[slot] ?? 0;
      const dirX = pool.dirX[slot] ?? 1;
      const dirY = pool.dirY[slot] ?? 0;
      const length = pool.length[slot] ?? 0;
      const width = pool.width[slot] ?? 0;
      const rimWidth = (pool.telegraphClass[slot] ?? 0) >= 1 ? RIM_MAJOR : RIM;
      // ART 7.5: the rim pulses in brightness (≤ 2 Hz), starting at full strength.
      const rimAlpha = fade * (active ? rimPulse(pool.elapsed[slot] ?? 0) : 1);
      const fillAlpha = (FILL_START + (FILL_END - FILL_START) * progress) * fade;
      fill.fillStyle(this.fillColor, fillAlpha);
      // Hatching only for running markers (one shared mask, no per-marker fade).
      const hatch = active && mask !== null ? mask : null;
      switch (pool.shape[slot]) {
        case MARKER_SHAPE.spawn:
          if (spawnIndex < this.spawnImages.length) {
            this.showSpawnMarker(spawnIndex, x, y, length, progress, fade);
            spawnIndex += 1;
            break;
          }
          fill.fillCircle(x, y, length * progress);
          this.strokeCircle(x, y, length, rimWidth, rimAlpha);
          break;
        case MARKER_SHAPE.circle:
          fill.fillCircle(x, y, length * progress);
          this.strokeCircle(x, y, length, rimWidth, rimAlpha);
          if (hatch !== null) {
            hatch.fillCircle(x, y, length);
            hatched += 1;
          }
          break;
        case MARKER_SHAPE.cone: {
          const angle = Math.atan2(dirY, dirX);
          const half = (width * DEG) / 2;
          fill.slice(x, y, length * progress, angle - half, angle + half, false).fillPath();
          this.strokeCone(x, y, length, angle, half, rimWidth, rimAlpha);
          if (hatch !== null) {
            hatch.slice(x, y, length, angle - half, angle + half, false).fillPath();
            hatched += 1;
          }
          break;
        }
        case MARKER_SHAPE.line:
          this.fillLine(fill, x, y, dirX, dirY, length * progress, width);
          this.strokeLine(x, y, dirX, dirY, length, width, rimWidth, rimAlpha);
          if (hatch !== null) {
            this.fillLine(hatch, x, y, dirX, dirY, length, width);
            hatched += 1;
          }
          break;
        case MARKER_SHAPE.aim: {
          // Aim line(s) of shooters; `width` = fan angle in degrees.
          rim.lineStyle(INNER_RIM, this.rimColor, AIM_ALPHA * fade);
          const angle = Math.atan2(dirY, dirX);
          const lines = width > 0 ? 3 : 1;
          for (let index = 0; index < lines; index += 1) {
            const offset = lines === 1 ? 0 : (index - 1) * (width / 2) * DEG;
            rim.lineBetween(x, y, x + Math.cos(angle + offset) * length, y + Math.sin(angle + offset) * length);
          }
          break;
        }
        case MARKER_SHAPE.ring: {
          const gap = this.options.ringGapDegrees * DEG;
          const gapAngle = Math.atan2(dirY, dirX);
          const start = gapAngle + gap / 2;
          const end = gapAngle + Math.PI * 2 - gap / 2;
          fill.lineStyle(Math.max(RIM, width) * Math.max(0.1, progress), this.fillColor, fillAlpha);
          fill.beginPath().arc(x, y, length, start, end, false).strokePath();
          rim.lineStyle(rimWidth, this.rimColor, rimAlpha);
          rim.beginPath().arc(x, y, length + width / 2, start, end, false).strokePath();
          rim.beginPath().arc(x, y, Math.max(0, length - width / 2), start, end, false).strokePath();
          if (hatch !== null) {
            // Band as a filled outline (outer arc forward, inner arc back) – masks use fills.
            hatch.beginPath();
            hatch.arc(x, y, length + width / 2, start, end, false);
            hatch.arc(x, y, Math.max(0, length - width / 2), end, start, true);
            hatch.closePath();
            hatch.fillPath();
            hatched += 1;
          }
          break;
        }
        default:
          break;
      }
    }
    for (let index = spawnIndex; index < this.spawnImages.length; index += 1) {
      const image = this.spawnImages[index];
      if (image?.visible === true) {
        image.setVisible(false);
      }
    }
    this.syncHatch(hatched > 0);
  }

  /** Spawn marker frame 00–02 over the announcement; integer art-pixel scale covering the burst area. */
  private showSpawnMarker(index: number, x: number, y: number, radius: number, progress: number, fade: number): void {
    const art = this.spawnArt;
    const image = this.spawnImages[index];
    if (art === undefined || image === undefined) {
      return;
    }
    const count = art.frames.length;
    const frame = Math.min(count - 1, Math.floor(progress * count));
    const steps = Math.max(1, Math.round((2 * radius) / (this.spawnFrameWidth * ART_PIXEL_SIZE)));
    image.setFrame(art.frames[frame] ?? 0);
    image.setScale(steps * ART_PIXEL_SIZE);
    image.setPosition(x, y).setAlpha(fade);
    if (!image.visible) {
      image.setVisible(true);
    }
  }

  /** Places the hatch sprite over the camera view on tile multiples, so the pattern stays world-fixed. */
  private syncHatch(visible: boolean): void {
    const hatch = this.hatch;
    if (hatch === null) {
      return;
    }
    if (!visible) {
      if (hatch.visible) {
        hatch.setVisible(false);
      }
      return;
    }
    const view = this.camera.worldView;
    const tile = this.hatchTile;
    const left = Math.floor((view.x - HATCH_MARGIN) / tile) * tile;
    const top = Math.floor((view.y - HATCH_MARGIN) / tile) * tile;
    const width = Math.ceil((view.right + HATCH_MARGIN - left) / tile) * tile;
    const height = Math.ceil((view.bottom + HATCH_MARGIN - top) / tile) * tile;
    hatch.setPosition(left, top);
    if (hatch.width < width || hatch.height < height) {
      // Grows only (zoom out); no resize per frame.
      hatch.setSize(Math.max(hatch.width, width), Math.max(hatch.height, height));
    }
    if (!hatch.visible) {
      hatch.setVisible(true);
    }
  }

  private strokeCircle(x: number, y: number, radius: number, rimWidth: number, alpha: number): void {
    this.rim.lineStyle(rimWidth, this.rimColor, alpha).strokeCircle(x, y, radius);
    this.rim.lineStyle(INNER_RIM, this.rimInnerColor, alpha).strokeCircle(x, y, Math.max(0, radius - rimWidth));
  }

  private strokeCone(x: number, y: number, length: number, angle: number, half: number, rimWidth: number, alpha: number): void {
    const rim = this.rim;
    rim.lineStyle(rimWidth, this.rimColor, alpha);
    rim.beginPath();
    rim.moveTo(x, y);
    rim.arc(x, y, length, angle - half, angle + half, false);
    rim.closePath();
    rim.strokePath();
    rim.lineStyle(INNER_RIM, this.rimInnerColor, alpha);
    rim.beginPath().arc(x, y, Math.max(0, length - rimWidth), angle - half, angle + half, false).strokePath();
  }

  private fillLine(target: Phaser.GameObjects.Graphics, x: number, y: number, dirX: number, dirY: number, length: number, width: number): void {
    const nx = -dirY * (width / 2);
    const ny = dirX * (width / 2);
    const ex = x + dirX * length;
    const ey = y + dirY * length;
    target.fillTriangle(x + nx, y + ny, ex + nx, ey + ny, ex - nx, ey - ny);
    target.fillTriangle(x + nx, y + ny, ex - nx, ey - ny, x - nx, y - ny);
  }

  private strokeLine(x: number, y: number, dirX: number, dirY: number, length: number, width: number, rimWidth: number, alpha: number): void {
    const nx = -dirY * (width / 2);
    const ny = dirX * (width / 2);
    const ex = x + dirX * length;
    const ey = y + dirY * length;
    const rim = this.rim;
    rim.lineStyle(rimWidth, this.rimColor, alpha);
    rim.beginPath();
    rim.moveTo(x + nx, y + ny);
    rim.lineTo(ex + nx, ey + ny);
    rim.lineTo(ex - nx, ey - ny);
    rim.lineTo(x - nx, y - ny);
    rim.closePath();
    rim.strokePath();
  }

  destroy(): void {
    this.fill.destroy();
    this.rim.destroy();
    if (this.hatch !== null) {
      this.hatch.clearMask(true);
      this.hatch.destroy();
    }
    this.hatchMask?.destroy();
    for (const image of this.spawnImages) {
      image.destroy();
    }
    this.spawnImages.length = 0;
  }
}
