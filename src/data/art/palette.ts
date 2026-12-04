/*
 * Typed access to palette.json (single colour source, ART_DIRECTION.md 3.1, TA 17.2) for the
 * game, e.g. backdrop colour or mask tints: `paletteColor('region.lost_forest.floor')`.
 */
import paletteSource from './palette.json';

export type PaletteToken = keyof typeof paletteSource.colors;
export type OpacityToken = keyof typeof paletteSource.opacity;

const colors: Readonly<Record<string, string>> = paletteSource.colors;

/** `#RRGGBB` of a token, following references (`player.outline` → `base.spark_300`). */
export function paletteHex(token: PaletteToken): string {
  let value: string | undefined = colors[token];
  for (let depth = 0; value !== undefined && !value.startsWith('#'); depth++) {
    if (depth > 8) throw new Error(`palette: reference chain too long at "${token}"`);
    value = colors[value];
  }
  if (value === undefined) throw new Error(`palette: unresolved token "${token}"`);
  return value;
}

/** Colour as a number for Phaser (`0xRRGGBB`). */
export function paletteColor(token: PaletteToken): number {
  return Number.parseInt(paletteHex(token).slice(1), 16);
}

export function paletteOpacity(token: OpacityToken): number {
  return paletteSource.opacity[token];
}
