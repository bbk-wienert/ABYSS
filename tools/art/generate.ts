// Pure entry of the art generator: palette source → atlases (indexed, RGBA, Phaser JSON)
// and the text of src/data/art/atlases.ts. No Node APIs, so tests/art can regenerate
// everything in memory and compare it with the checked-in files (TA 17.2 point 4).

import { buildAtlas, type AtlasSpec, type GeneratedAtlas } from './core/atlas.ts';
import { Palette, type PaletteSource } from './core/palette.ts';
import { CLASS_IDS, characterFrames } from './recipes/characters.ts';
import { coreEffectFrames, weaponFrames } from './recipes/effects.ts';
import { lostForestEnemyFrames } from './recipes/enemiesLostForest.ts';
import { enemyCoreFrames, lostForestEnemyFxFrames } from './recipes/enemyFx.ts';
import { lostForestFrames } from './recipes/lostForest.ts';
import { pickupFrames } from './recipes/pickups.ts';
import { spellFrames } from './recipes/spellFx.ts';

export { sha256Hex } from './core/sha256.ts';
export { GENERATOR_VERSION } from './core/atlas.ts';
export type { AtlasJson, GeneratedAtlas } from './core/atlas.ts';
export { Palette, hexToRgb, resolveColor } from './core/palette.ts';
export { renderManifestModule } from './manifest.ts';
export { UI_ATLAS_KEY, generateUiAtlas, renderUiAtlasModule, uiIconIds } from './uiAtlas.ts';
export { WEAPON_ICON_ALIASES } from './recipes/uiIconsWeapons.ts';
export { ULTIMATE_ICON_IDS } from './recipes/uiIconsMagic.ts';
export { relicIconRarity } from './recipes/uiIconsItems.ts';

const RECIPES = 'tools/art/recipes';

/** Atlas layout (ART 9.2). */
export function atlasSpecs(palette: Palette): AtlasSpec[] {
  return [
    {
      key: 'atlas_core',
      recipes: [`${RECIPES}/pickups.ts`, `${RECIPES}/effects.ts`, `${RECIPES}/enemyFx.ts`],
      frames: [...pickupFrames(palette), ...coreEffectFrames(palette), ...enemyCoreFrames(palette)],
    },
    {
      key: 'atlas_weapons',
      recipes: [`${RECIPES}/effects.ts`, `${RECIPES}/spellFx.ts`],
      frames: [...weaponFrames(palette), ...spellFrames(palette)],
    },
    ...CLASS_IDS.map((classId) => ({
      key: `atlas_class_${classId}`,
      recipes: [`${RECIPES}/characters.ts`],
      frames: characterFrames(palette, classId),
    })),
    {
      key: 'atlas_region_lost_forest',
      recipes: [`${RECIPES}/lostForest.ts`, `${RECIPES}/enemyFx.ts`],
      frames: [...lostForestFrames(palette), ...lostForestEnemyFxFrames(palette)],
    },
    {
      key: 'atlas_enemies_lost_forest',
      recipes: [`${RECIPES}/enemiesLostForest.ts`, `${RECIPES}/enemyKit.ts`],
      frames: lostForestEnemyFrames(palette),
    },
  ];
}

export function generateAtlases(source: PaletteSource): GeneratedAtlas[] {
  const palette = new Palette(source);
  return atlasSpecs(palette).map((spec) => buildAtlas(spec, palette));
}
