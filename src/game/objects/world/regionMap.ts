import type Phaser from 'phaser';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import type { RegionDef } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import { ART_PROP_FOOTPRINTS } from '../../assets/artAtlases';
import { loadedGroup, type LoadedFrameGroup } from '../../assets/spriteFrames';
import { generateGroundTiles, type GroundTiles } from '../../systems/groundLayout';
import type { ObstacleRect } from '../../systems/obstacleLayout';
import { layoutRegionObstacles, resolveObstacleKinds, type PropFootprint } from '../../systems/regionObstacles';
import { createObstacleField, type ObstacleField, type ObstacleVisual } from './obstacles';
import { createWorldBackdrop } from './worldBackdrop';

/**
 * Visual composition of the region ground (placeholder until the map
 * description carries ground and decals). Ground types in order of the noise
 * thresholds.
 */
const GROUND_TYPES = [
  { suffix: 'moss', threshold: 0.5 },
  { suffix: 'leaves', threshold: 0.62 },
  { suffix: 'grave_earth', threshold: 0.72 },
  { suffix: 'stone', threshold: 1 },
] as const;
/** Patch size of the ground noise in tiles. */
const GROUND_CLUSTER_TILES = 7;
/** Ground decals per 1000 × 1000 u. */
const DECALS_PER_MILLION_U2 = 4;
const DECAL_SUFFIXES = ['roots', 'mushroom_ring'] as const;

export interface RegionMap {
  readonly obstacles: ObstacleField;
  /** Obstacle footprints for the logic systems (projectiles, enemy steering, line of sight). */
  readonly rects: readonly ObstacleRect[];
  /** The drawn ground, or null when the placeholder backdrop is used. */
  readonly ground: GroundLayer | null;
}

/**
 * Builds the drawn region at run start: ground, decals and obstacle props.
 * Obstacles follow `region.map.obstacles` (weights from the map, footprints
 * from the art data via `prop_<regionId>_<prop>`); without the region atlas
 * the placeholder grid and stone blocks are used.
 */
export function createRegionMap(
  scene: Phaser.Scene,
  region: RegionDef,
  startX: number,
  startY: number,
  rng: Rng,
): RegionMap {
  const { id: regionId, worldWidth, worldHeight } = region;
  const ground = GroundLayer.create(scene, regionId, worldWidth, worldHeight, rng);
  if (ground === null) {
    createWorldBackdrop(scene, worldWidth, worldHeight);
  }
  const layout = region.map.obstacles;
  const resolved = resolveObstacleKinds(regionId, layout.kinds, (group) => loadedPropFootprint(scene, group));
  const visuals: ObstacleVisual[] = [];
  for (const group of resolved.groups) {
    const loaded = loadedGroup(scene.textures, group);
    const frame = loaded?.frames[0];
    if (loaded !== undefined && frame !== undefined) {
      visuals.push({ atlas: loaded.atlas, frame });
    }
  }
  const rects = layoutRegionObstacles(layout, { worldWidth, worldHeight, startX, startY }, resolved.kinds, rng);
  return { obstacles: createObstacleField(scene, rects, visuals), rects, ground };
}

/** Footprint in u of a prop group whose art frame is loaded, else undefined. */
function loadedPropFootprint(scene: Phaser.Scene, group: string): PropFootprint | undefined {
  const footprint = ART_PROP_FOOTPRINTS.get(group);
  const frame = loadedGroup(scene.textures, group)?.frames[0];
  if (footprint === undefined || frame === undefined) {
    return undefined;
  }
  return { width: footprint.width * ART_PIXEL_SIZE, height: footprint.height * ART_PIXEL_SIZE };
}

interface DecalDraw {
  readonly atlas: string;
  readonly frame: string;
  readonly x: number;
  readonly y: number;
}

/** Everything needed to (re)draw the ground. */
interface GroundPlan {
  readonly textureWidth: number;
  readonly textureHeight: number;
  readonly tileSize: number;
  readonly tileGroups: readonly LoadedFrameGroup[];
  readonly tiles: GroundTiles;
  readonly decals: readonly DecalDraw[];
}

/**
 * The region ground, rendered once into one RenderTexture in art pixels
 * (1 texel = 1 art pixel, shown ×3), so it costs a single sprite per frame.
 * Keeps its tile and decal plan so it can be rebuilt after a WebGL context
 * loss (a restored context has empty framebuffers).
 */
export class GroundLayer {
  private readonly scene: Phaser.Scene;
  private readonly plan: GroundPlan;
  private texture: Phaser.GameObjects.RenderTexture;

  private constructor(scene: Phaser.Scene, plan: GroundPlan) {
    this.scene = scene;
    this.plan = plan;
    this.texture = this.draw();
  }

  /** Plans and draws the ground; null when the region tiles are not loaded or the texture would be too large. */
  static create(
    scene: Phaser.Scene,
    regionId: string,
    worldWidth: number,
    worldHeight: number,
    rng: Rng,
  ): GroundLayer | null {
    const tileGroups: LoadedFrameGroup[] = [];
    for (const type of GROUND_TYPES) {
      const group = loadedGroup(scene.textures, `tile_${regionId}_${type.suffix}`);
      if (group === undefined) {
        return null;
      }
      tileGroups.push(group);
    }
    const first = tileGroups[0];
    const firstFrame = first?.frames[0];
    if (first === undefined || firstFrame === undefined) {
      return null;
    }
    const tileSize = scene.textures.getFrame(first.atlas, firstFrame).width;
    const textureWidth = Math.ceil(worldWidth / ART_PIXEL_SIZE);
    const textureHeight = Math.ceil(worldHeight / ART_PIXEL_SIZE);
    const renderer = scene.game.renderer as Partial<Phaser.Renderer.WebGL.WebGLRenderer>;
    const maxTexture = renderer.getMaxTextureSize?.() ?? 4096;
    if (tileSize <= 0 || textureWidth > maxTexture || textureHeight > maxTexture) {
      return null;
    }
    const tiles = generateGroundTiles(
      rng,
      Math.ceil(textureWidth / tileSize),
      Math.ceil(textureHeight / tileSize),
      GROUND_TYPES.map((type) => type.threshold),
      Math.min(...tileGroups.map((group) => group.frames.length)),
      GROUND_CLUSTER_TILES,
    );
    const decals = planDecals(scene, regionId, worldWidth, worldHeight, textureWidth, textureHeight, rng);
    return new GroundLayer(scene, { textureWidth, textureHeight, tileSize, tileGroups, tiles, decals });
  }

  /** Destroys the old RenderTexture and draws a new one (after `RESTORE_WEBGL`). */
  rebuild(): void {
    this.texture.destroy();
    this.texture = this.draw();
  }

  destroy(): void {
    this.texture.destroy();
  }

  private draw(): Phaser.GameObjects.RenderTexture {
    const { tiles, tileGroups, tileSize, decals } = this.plan;
    const texture = this.scene.add.renderTexture(0, 0, this.plan.textureWidth, this.plan.textureHeight);
    texture.setOrigin(0, 0).setScale(ART_PIXEL_SIZE).setDepth(-2);
    texture.beginDraw();
    for (let row = 0; row < tiles.rows; row += 1) {
      for (let column = 0; column < tiles.columns; column += 1) {
        const cell = row * tiles.columns + column;
        const group = tileGroups[tiles.types[cell] ?? 0];
        const frame = group?.frames[(tiles.variants[cell] ?? 0) % group.frames.length];
        if (group !== undefined && frame !== undefined) {
          texture.batchDrawFrame(group.atlas, frame, column * tileSize, row * tileSize);
        }
      }
    }
    for (const decal of decals) {
      texture.batchDrawFrame(decal.atlas, decal.frame, decal.x, decal.y);
    }
    texture.endDraw();
    return texture;
  }
}

function planDecals(
  scene: Phaser.Scene,
  regionId: string,
  worldWidth: number,
  worldHeight: number,
  textureWidth: number,
  textureHeight: number,
  rng: Rng,
): DecalDraw[] {
  const decalGroups: LoadedFrameGroup[] = [];
  for (const suffix of DECAL_SUFFIXES) {
    const group = loadedGroup(scene.textures, `decal_${regionId}_${suffix}`);
    if (group !== undefined) {
      decalGroups.push(group);
    }
  }
  const decalCount =
    decalGroups.length === 0 ? 0 : Math.floor(((worldWidth * worldHeight) / 1_000_000) * DECALS_PER_MILLION_U2);
  const decals: DecalDraw[] = [];
  for (let index = 0; index < decalCount; index += 1) {
    const group = decalGroups[Math.floor(rng.next() * decalGroups.length)];
    const frame = group?.frames[Math.floor(rng.next() * group.frames.length)];
    const x = Math.floor(rng.next() * textureWidth);
    const y = Math.floor(rng.next() * textureHeight);
    if (group !== undefined && frame !== undefined) {
      decals.push({ atlas: group.atlas, frame, x, y });
    }
  }
  return decals;
}
