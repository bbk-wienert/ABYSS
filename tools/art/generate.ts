// Pure entry of the art generator: palette source → atlases (indexed, RGBA, Phaser JSON)
// and the text of src/data/art/atlases.ts. No Node APIs, so tests/art can regenerate
// everything in memory and compare it with the checked-in files (TA 17.2 point 4).

import { buildAtlas, type AtlasSpec, type GeneratedAtlas } from './core/atlas.ts';
import { Palette, type PaletteSource } from './core/palette.ts';
import { CLASS_IDS, characterFrames } from './recipes/characters.ts';
import { coreEffectFrames, weaponFrames } from './recipes/effects.ts';
import { lostForestFrames } from './recipes/lostForest.ts';
import { pickupFrames } from './recipes/pickups.ts';

export { sha256Hex } from './core/sha256.ts';
export { GENERATOR_VERSION } from './core/atlas.ts';
export type { AtlasJson, GeneratedAtlas } from './core/atlas.ts';
export { Palette, hexToRgb, resolveColor } from './core/palette.ts';
export { renderManifestModule } from './manifest.ts';

const RECIPES = 'tools/art/recipes';

/** Atlas layout (ART 9.2). */
export function atlasSpecs(palette: Palette): AtlasSpec[] {
  return [
    {
      key: 'atlas_core',
      recipes: [`${RECIPES}/pickups.ts`, `${RECIPES}/effects.ts`],
      frames: [...pickupFrames(palette), ...coreEffectFrames(palette)],
    },
    { key: 'atlas_weapons', recipes: [`${RECIPES}/effects.ts`], frames: weaponFrames(palette) },
    ...CLASS_IDS.map((classId) => ({
      key: `atlas_class_${classId}`,
      recipes: [`${RECIPES}/characters.ts`],
      frames: characterFrames(palette, classId),
    })),
    { key: 'atlas_region_lost_forest', recipes: [`${RECIPES}/lostForest.ts`], frames: lostForestFrames(palette) },
  ];
}

export function generateAtlases(source: PaletteSource): GeneratedAtlas[] {
  const palette = new Palette(source);
  return atlasSpecs(palette).map((spec) => buildAtlas(spec, palette));
}
