import type Phaser from 'phaser';
import { obstacleLayoutConstants } from '@/data/player';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import type { Rng } from '@/shared/utils';
import { ART_PROP_FOOTPRINTS } from '../../assets/artAtlases';
import { loadedGroup, type LoadedFrameGroup } from '../../assets/spriteFrames';
import { generateGroundTiles } from '../../systems/groundLayout';
import { generateObstacleLayout, type ObstacleKind } from '../../systems/obstacleLayout';
import { createObstacleField, type ObstacleField, type ObstacleVisual } from './obstacles';
import { createWorldBackdrop } from './worldBackdrop';

/**
 * Visual composition of the region ground (placeholder until regions carry a
 * map description). Ground types in order of the noise thresholds.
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
/** Relative prop frequency (unknown props: 1). */
const PROP_WEIGHTS: Readonly<Record<string, number>> = {
  twisted_tree: 4,
  dead_trunk: 3,
  root_grave: 2,
  hunting_shrine: 1,
  palisade: 1,
  hunting_lantern: 1,
};

export interface RegionMap {
  readonly obstacles: ObstacleField;
}

/**
 * Builds the drawn region at run start: ground, decals and obstacle props from
 * the region atlas (`atlas_region_<regionId>` frame groups), or the placeholder
 * grid and stone blocks when the atlas is missing. The ground is rendered once
 * into one RenderTexture in art pixels (1 texel = 1 art pixel, shown ×3), so it
 * costs a single sprite per frame.
 */
export function createRegionMap(
  scene: Phaser.Scene,
  regionId: string,
  worldWidth: number,
  worldHeight: number,
  startX: number,
  startY: number,
  rng: Rng,
): RegionMap {
  if (!drawGround(scene, regionId, worldWidth, worldHeight, rng)) {
    createWorldBackdrop(scene, worldWidth, worldHeight);
  }
  const kinds: ObstacleKind[] = [];
  const visuals: ObstacleVisual[] = [];
  for (const [group, footprint] of ART_PROP_FOOTPRINTS) {
    const prefix = `prop_${regionId}_`;
    const loaded = group.startsWith(prefix) ? loadedGroup(scene.textures, group) : undefined;
    const frame = loaded?.frames[0];
    if (loaded === undefined || frame === undefined) {
      continue;
    }
    kinds.push({
      width: footprint.width * ART_PIXEL_SIZE,
      height: footprint.height * ART_PIXEL_SIZE,
      weight: PROP_WEIGHTS[group.slice(prefix.length)] ?? 1,
    });
    visuals.push({ atlas: loaded.atlas, frame });
  }
  const rects = generateObstacleLayout(
    rng,
    worldWidth,
    worldHeight,
    startX,
    startY,
    obstacleLayoutConstants,
    2 * ART_PIXEL_SIZE,
    kinds,
  );
  return { obstacles: createObstacleField(scene, rects, visuals) };
}

function drawGround(scene: Phaser.Scene, regionId: string, worldWidth: number, worldHeight: number, rng: Rng): boolean {
  const tileGroups: LoadedFrameGroup[] = [];
  for (const type of GROUND_TYPES) {
    const group = loadedGroup(scene.textures, `tile_${regionId}_${type.suffix}`);
    if (group === undefined) {
      return false;
    }
    tileGroups.push(group);
  }
  const first = tileGroups[0];
  const firstFrame = first?.frames[0];
  if (first === undefined || firstFrame === undefined) {
    return false;
  }
  const tileSize = scene.textures.getFrame(first.atlas, firstFrame).width;
  const textureWidth = Math.ceil(worldWidth / ART_PIXEL_SIZE);
  const textureHeight = Math.ceil(worldHeight / ART_PIXEL_SIZE);
  const renderer = scene.game.renderer as Partial<Phaser.Renderer.WebGL.WebGLRenderer>;
  const maxTexture = renderer.getMaxTextureSize?.() ?? 4096;
  if (tileSize <= 0 || textureWidth > maxTexture || textureHeight > maxTexture) {
    return false;
  }
  const columns = Math.ceil(textureWidth / tileSize);
  const rows = Math.ceil(textureHeight / tileSize);
  const ground = generateGroundTiles(
    rng,
    columns,
    rows,
    GROUND_TYPES.map((type) => type.threshold),
    Math.min(...tileGroups.map((group) => group.frames.length)),
    GROUND_CLUSTER_TILES,
  );
  const texture = scene.add.renderTexture(0, 0, textureWidth, textureHeight);
  texture.setOrigin(0, 0).setScale(ART_PIXEL_SIZE).setDepth(-2);
  texture.beginDraw();
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const cell = row * columns + column;
      const group = tileGroups[ground.types[cell] ?? 0];
      const frame = group?.frames[(ground.variants[cell] ?? 0) % group.frames.length];
      if (group !== undefined && frame !== undefined) {
        texture.batchDrawFrame(group.atlas, frame, column * tileSize, row * tileSize);
      }
    }
  }
  const decalGroups: LoadedFrameGroup[] = [];
  for (const suffix of DECAL_SUFFIXES) {
    const group = loadedGroup(scene.textures, `decal_${regionId}_${suffix}`);
    if (group !== undefined) {
      decalGroups.push(group);
    }
  }
  const decalCount =
    decalGroups.length === 0 ? 0 : Math.floor(((worldWidth * worldHeight) / 1_000_000) * DECALS_PER_MILLION_U2);
  for (let index = 0; index < decalCount; index += 1) {
    const group = decalGroups[Math.floor(rng.next() * decalGroups.length)];
    const frame = group?.frames[Math.floor(rng.next() * group.frames.length)];
    const x = Math.floor(rng.next() * textureWidth);
    const y = Math.floor(rng.next() * textureHeight);
    if (group !== undefined && frame !== undefined) {
      texture.batchDrawFrame(group.atlas, frame, x, y);
    }
  }
  texture.endDraw();
  return true;
}
