import Phaser from 'phaser';
import { paletteColor } from '@/data/art';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import { loadedGroup, type LoadedFrameGroup } from '../../assets/spriteFrames';
import type { EnemyDeathFeed } from '../../systems/enemies/enemyDeathFeed';
import { ENEMY_STATE, type EnemyPool } from '../../systems/enemies/enemyPool';
import {
  DeathFxRing,
  ENEMY_ANIM,
  ENEMY_IDLE_FPS,
  ENEMY_RUN_FPS,
  deathFps,
  enemyAnimFor,
  enemyAnimationGroups,
  loopFrame,
  oneShotFrame,
  strikeFrame,
  windupFrame,
} from './enemyAnimation';
import { ELITE_CROWN_TEXTURE, enemyPlaceholderKey, ensureEnemyTextures } from './enemyTextures';

/*
 * Draws the logic `EnemyPool` with pooled images (one per slot, created up
 * front; `sync()` only copies state – no allocation per frame). Layer 8
 * (ART 2.8): depth = y. With the enemy atlas the `ENEMY_ANIMATIONS` groups are
 * used: run/idle loop, attack frames 00–02 while telegraphing (last held),
 * 03 while attacking; otherwise the placeholder silhouette scaled to the enemy
 * radius (red-tinted while telegraphing). Deaths play `ENEMY_ANIMATIONS[id].death`
 * on a separate ring of images, so the logic slot can be reused at once.
 * Further cues: appear fade (SPAWNING), hit flash, elite crown rune and health bar.
 */

/** Hit flash duration (game seconds, ART 2.5: ≤ 60 ms … one frame). */
const HIT_FLASH = 0.08;
/** Placeholder death without frames: the silhouette fades out. */
const PLACEHOLDER_DEATH_TIME = 0.25;
/** Concurrent death effects; when all are busy the oldest is replaced. */
const MAX_DEATH_EFFECTS = 96;
const MAX_ELITE_CROWNS = 24;
const ELITE_BAR_WIDTH = 60;
const ELITE_BAR_HEIGHT = 6;
/** Group codes of the shown-frame key (group × 1000 + frame). */
const KEY_RUN = 0;
const KEY_IDLE = 1000;
const KEY_ATTACK = 2000;
const KEY_PLACEHOLDER = -2;

interface TypeVisual {
  readonly placeholder: string;
  readonly placeholderScale: number;
  readonly run: LoadedFrameGroup | undefined;
  readonly attack: LoadedFrameGroup | undefined;
  readonly idle: LoadedFrameGroup | undefined;
  readonly death: LoadedFrameGroup | undefined;
  readonly deathFps: number;
}

export class EnemyRenderer {
  /** All enemy images incl. death effects and crowns (for `PixelSnapper.trackGroup`). */
  readonly group: Phaser.GameObjects.Group;
  private readonly pool: EnemyPool;
  private readonly feed: EnemyDeathFeed | null;
  private feedCursor: number;
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly crowns: Phaser.GameObjects.Image[] = [];
  private readonly deathImages: Phaser.GameObjects.Image[] = [];
  private readonly deaths: DeathFxRing;
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly visuals: readonly TypeVisual[];
  private readonly shownType: Int16Array;
  private readonly shownFrame: Int32Array;
  private readonly shownState: Int8Array;
  private readonly shownGeneration: Uint32Array;
  /** Game time the shown state began (wind-up frame timing). */
  private readonly stateStart: Float64Array;
  /** Generation whose death was already started (DYING seen or kill feed). */
  private readonly deathGeneration: Uint32Array;
  private readonly hitFlashColor = paletteColor('base.bone_050');
  private readonly telegraphTint = paletteColor('danger.rim_inner');
  private readonly barBack = paletteColor('base.black');
  private readonly barFill = paletteColor('base.bone_100');

  /** `deaths`: kill feed of `EnemySystem` – deaths are shown even when the slot is freed before the next render. */
  constructor(scene: Phaser.Scene, pool: EnemyPool, deaths?: EnemyDeathFeed) {
    this.pool = pool;
    this.feed = deaths ?? null;
    this.feedCursor = deaths?.written ?? 0;
    const types = pool.types.types;
    ensureEnemyTextures(scene, types);
    this.visuals = types.map((type) => {
      const placeholder = enemyPlaceholderKey(type.def.id);
      const frame = scene.textures.getFrame(placeholder);
      const width = frame?.width ?? 1;
      const groups = enemyAnimationGroups(type.def.id, type.profile.artKey);
      return {
        placeholder,
        // The silhouette spans the radius plus outline; scale so the body matches `radius`.
        placeholderScale: ((type.def.radius + 2 * ART_PIXEL_SIZE) * 2) / Math.max(1, width),
        run: loadedGroup(scene.textures, groups.run),
        attack: loadedGroup(scene.textures, groups.attack),
        idle: loadedGroup(scene.textures, groups.idle),
        death: groups.death === undefined ? undefined : loadedGroup(scene.textures, groups.death),
        deathFps: groups.death === undefined ? 1 : deathFps(groups.death),
      };
    });
    this.group = scene.add.group();
    const capacity = pool.capacity;
    this.shownType = new Int16Array(capacity).fill(-1);
    this.shownFrame = new Int32Array(capacity).fill(-1);
    this.shownState = new Int8Array(capacity).fill(-1);
    this.shownGeneration = new Uint32Array(capacity);
    this.stateStart = new Float64Array(capacity);
    this.deathGeneration = new Uint32Array(capacity);
    const firstPlaceholder = this.visuals[0]?.placeholder ?? '__DEFAULT';
    for (let slot = 0; slot < capacity; slot += 1) {
      const image = scene.add.image(0, 0, firstPlaceholder);
      image.setVisible(false).setActive(false);
      this.images.push(image);
      this.group.add(image);
    }
    this.deaths = new DeathFxRing(Math.min(capacity, MAX_DEATH_EFFECTS));
    for (let index = 0; index < this.deaths.capacity; index += 1) {
      const image = scene.add.image(0, 0, firstPlaceholder).setVisible(false).setActive(false);
      this.deathImages.push(image);
      this.group.add(image);
    }
    const crownArt = loadedGroup(scene.textures, 'elite_crown_rune');
    const crownFrame = crownArt?.frames[0];
    for (let index = 0; index < MAX_ELITE_CROWNS; index += 1) {
      const crown =
        crownArt === undefined || crownFrame === undefined
          ? scene.add.image(0, 0, ELITE_CROWN_TEXTURE)
          : scene.add.image(0, 0, crownArt.atlas, crownFrame);
      crown.setScale(ART_PIXEL_SIZE).setVisible(false);
      this.crowns.push(crown);
      this.group.add(crown);
    }
    this.bars = scene.add.graphics();
  }

  /** Death effects currently playing (debug, tests). */
  get activeDeathEffects(): number {
    return this.deaths.activeCount;
  }

  /** Copies the pool into the images; call once per rendered frame. */
  sync(): void {
    const pool = this.pool;
    const now = pool.now;
    let crownIndex = 0;
    this.bars.clear();
    this.drainKillFeed();
    for (let slot = 0; slot < pool.capacity; slot += 1) {
      const image = this.images[slot];
      if (image === undefined) {
        continue;
      }
      const state = pool.state[slot] ?? ENEMY_STATE.free;
      if (state === ENEMY_STATE.dying) {
        const generation = pool.generation[slot] ?? 0;
        if (this.deathGeneration[slot] !== generation) {
          this.deathGeneration[slot] = generation;
          this.startDeath(pool.type[slot] ?? 0, pool.posX[slot] ?? 0, pool.posY[slot] ?? 0, pool.facing[slot] ?? 1);
        }
      }
      if (state < ENEMY_STATE.spawning || state === ENEMY_STATE.dying) {
        if (image.visible) {
          image.setVisible(false).setActive(false);
          this.shownType[slot] = -1;
          this.shownState[slot] = -1;
        }
        continue;
      }
      const typeIndex = pool.type[slot] ?? 0;
      const type = pool.types.at(typeIndex);
      const visual = this.visuals[typeIndex];
      if (visual === undefined) {
        continue;
      }
      const generation = pool.generation[slot] ?? 0;
      if (this.shownGeneration[slot] !== generation || this.shownState[slot] !== state) {
        this.shownGeneration[slot] = generation;
        this.shownState[slot] = state;
        this.stateStart[slot] = now;
      }
      const placeholder = this.showFrame(image, slot, typeIndex, visual, state, now);
      if (!image.visible) {
        image.setVisible(true).setActive(true);
      }
      const x = pool.posX[slot] ?? 0;
      const y = pool.posY[slot] ?? 0;
      image.setPosition(x, y);
      image.setDepth(y);
      image.setFlipX((pool.facing[slot] ?? 1) < 0);
      image.setAlpha(state === ENEMY_STATE.spawning ? Math.max(0.2, 1 - (pool.timer[slot] ?? 0) / 0.4) : 1);
      if (now - (pool.lastHitTime[slot] ?? Number.NEGATIVE_INFINITY) < HIT_FLASH) {
        image.setTintFill(this.hitFlashColor);
      } else if (placeholder && state === ENEMY_STATE.telegraph) {
        // Art frames carry the wind-up pose with glowing eyes (ART 6.4); the silhouette is tinted instead.
        image.setTint(this.telegraphTint);
      } else {
        image.clearTint();
      }
      if (type.isElite) {
        this.drawElite(slot, x, y, type.def.radius, crownIndex);
        crownIndex += 1;
      }
    }
    for (let index = crownIndex; index < this.crowns.length; index += 1) {
      const crown = this.crowns[index];
      if (crown?.visible === true) {
        crown.setVisible(false);
      }
    }
    this.updateDeaths(now);
  }

  /** Sets texture/frame of a living enemy (only on change). Returns true for the placeholder. */
  private showFrame(image: Phaser.GameObjects.Image, slot: number, typeIndex: number, visual: TypeVisual, state: number, now: number): boolean {
    const anim = enemyAnimFor(state);
    let group: LoadedFrameGroup | undefined;
    let frame = 0;
    let key = KEY_PLACEHOLDER;
    if ((anim === ENEMY_ANIM.windup || anim === ENEMY_ANIM.strike) && visual.attack !== undefined) {
      group = visual.attack;
      const count = group.frames.length;
      frame = anim === ENEMY_ANIM.windup ? windupFrame(now - (this.stateStart[slot] ?? now), count) : strikeFrame(count);
      key = KEY_ATTACK + frame;
    } else if (anim !== ENEMY_ANIM.run && visual.idle !== undefined) {
      // Idle states, and the wind-up of an enemy without attack frames (it stands still).
      group = visual.idle;
      frame = loopFrame(now, ENEMY_IDLE_FPS, slot, group.frames.length);
      key = KEY_IDLE + frame;
    } else if (visual.run !== undefined) {
      group = visual.run;
      frame = loopFrame(now, ENEMY_RUN_FPS, slot, group.frames.length);
      key = KEY_RUN + frame;
    }
    if (this.shownType[slot] !== typeIndex || this.shownFrame[slot] !== key) {
      if (group === undefined) {
        image.setTexture(visual.placeholder);
        image.setScale(visual.placeholderScale);
      } else {
        image.setTexture(group.atlas, group.frames[frame]);
        image.setScale(ART_PIXEL_SIZE);
      }
      this.shownType[slot] = typeIndex;
      this.shownFrame[slot] = key;
    }
    return group === undefined;
  }

  /** Reads new kills of the feed; deaths already started from the DYING state are skipped. */
  private drainKillFeed(): void {
    const feed = this.feed;
    if (feed === null) {
      return;
    }
    const capacity = this.pool.capacity;
    for (let sequence = Math.max(this.feedCursor, feed.oldest); sequence < feed.written; sequence += 1) {
      const index = feed.index(sequence);
      const slot = feed.slot[index] ?? -1;
      const generation = feed.generation[index] ?? 0;
      if (slot >= 0 && slot < capacity) {
        if (this.deathGeneration[slot] === generation) {
          continue;
        }
        this.deathGeneration[slot] = generation;
      }
      this.startDeath(feed.type[index] ?? 0, feed.x[index] ?? 0, feed.y[index] ?? 0, feed.facing[index] ?? 1);
    }
    this.feedCursor = feed.written;
  }

  private startDeath(typeIndex: number, x: number, y: number, facing: number): void {
    const visual = this.visuals[typeIndex];
    if (visual === undefined) {
      return;
    }
    const index = this.deaths.acquire(typeIndex, x, y, facing, this.pool.now);
    const image = this.deathImages[index];
    if (image === undefined) {
      return;
    }
    const death = visual.death;
    const first = death?.frames[0];
    if (death === undefined || first === undefined) {
      image.setTexture(visual.placeholder).setScale(visual.placeholderScale);
    } else {
      image.setTexture(death.atlas, first).setScale(ART_PIXEL_SIZE);
      this.deaths.shownFrame[index] = 0;
    }
    image.setPosition(x, y).setDepth(y).setFlipX(facing < 0).setAlpha(1).clearTint();
    image.setVisible(true).setActive(true);
  }

  private updateDeaths(now: number): void {
    const deaths = this.deaths;
    if (deaths.activeCount === 0) {
      return;
    }
    for (let index = 0; index < deaths.capacity; index += 1) {
      if (deaths.active[index] !== 1) {
        continue;
      }
      const image = this.deathImages[index];
      const visual = this.visuals[deaths.visual[index] ?? 0];
      const elapsed = now - (deaths.start[index] ?? now);
      if (image === undefined || visual === undefined || elapsed < 0) {
        this.endDeath(index);
        continue;
      }
      const death = visual.death;
      if (death === undefined) {
        const share = elapsed / PLACEHOLDER_DEATH_TIME;
        if (share >= 1) {
          this.endDeath(index);
        } else {
          image.setAlpha(1 - share);
        }
        continue;
      }
      const frame = oneShotFrame(elapsed, visual.deathFps, death.frames.length);
      if (frame < 0) {
        this.endDeath(index);
      } else if (frame !== deaths.shownFrame[index]) {
        deaths.shownFrame[index] = frame;
        image.setFrame(death.frames[frame] ?? 0);
      }
    }
  }

  private endDeath(index: number): void {
    this.deaths.release(index);
    const image = this.deathImages[index];
    if (image !== undefined) {
      image.setVisible(false).setActive(false);
    }
  }

  private drawElite(slot: number, x: number, y: number, radius: number, crownIndex: number): void {
    const pool = this.pool;
    const crown = this.crowns[crownIndex];
    if (crown !== undefined) {
      crown.setPosition(x, y - radius - 10).setDepth(y + 0.5).setVisible(true);
    }
    const share = Math.max(0, Math.min(1, (pool.hp[slot] ?? 0) / Math.max(1, pool.maxHp[slot] ?? 1)));
    const left = x - ELITE_BAR_WIDTH / 2;
    const top = y + radius + 8;
    this.bars.setDepth(1e6 - 2);
    this.bars.fillStyle(this.barBack, 0.8).fillRect(left - 1, top - 1, ELITE_BAR_WIDTH + 2, ELITE_BAR_HEIGHT + 2);
    this.bars.fillStyle(this.barFill, 1).fillRect(left, top, ELITE_BAR_WIDTH * share, ELITE_BAR_HEIGHT);
  }

  destroy(): void {
    this.group.destroy(true);
    this.bars.destroy();
    this.images.length = 0;
    this.crowns.length = 0;
    this.deathImages.length = 0;
    this.deaths.clear();
  }
}
