/*
 * Art data (owner: art-director, TA 17.2): `palette.json` is the single colour
 * source for tools/art, the game and tokens.css. Typed runtime exports (e.g.
 * palette accessors) are added here once the art pipeline defines them.
 */
export {
  ART_ANIMATION_FPS,
  ART_FRAMES,
  ATLAS_KEYS,
  ATLAS_MANIFEST,
  CHARACTER_ANIMATIONS,
  ENEMY_ANIMATIONS,
  ENEMY_ATTACK_WINDUP_FRAMES,
  PROP_FOOTPRINTS,
  type ArtFrameGroup,
  type AtlasManifestEntry,
} from './atlases';
export { paletteColor, paletteHex, paletteOpacity, type OpacityToken, type PaletteToken } from './palette';
