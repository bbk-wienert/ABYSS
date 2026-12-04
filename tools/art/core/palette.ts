// Palette from src/data/art/palette.json (ART_DIRECTION.md 3, TA 17.2). Pure, no Node APIs.

export interface PaletteSource {
  readonly version: number;
  readonly colors: Readonly<Record<string, string>>;
  readonly opacity?: Readonly<Record<string, number>>;
}

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

const HEX = /^#[0-9A-F]{6}$/;

/** Resolves a token key (`base.black`, `player.outline`) to `#RRGGBB`, following references. */
export function resolveColor(source: PaletteSource, key: string): string {
  const seen = new Set<string>();
  let current = key;
  for (;;) {
    if (seen.has(current)) throw new Error(`palette: reference cycle at "${key}"`);
    seen.add(current);
    const value = source.colors[current];
    if (value === undefined) throw new Error(`palette: unknown token "${current}" (from "${key}")`);
    if (value.startsWith('#')) {
      if (!HEX.test(value)) throw new Error(`palette: "${current}" is not #RRGGBB: ${value}`);
      return value;
    }
    current = value;
  }
}

export function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/**
 * Indexed palette for the generators: index 0 = transparent, then one entry per distinct
 * hex value in token order. Recipes address colours by token key, never by hex.
 */
export class Palette {
  readonly source: PaletteSource;
  readonly hexes: readonly string[];
  private readonly indexByHex = new Map<string, number>();

  constructor(source: PaletteSource) {
    this.source = source;
    const hexes: string[] = [''];
    for (const key of Object.keys(source.colors)) {
      const hex = resolveColor(source, key);
      if (!this.indexByHex.has(hex)) {
        this.indexByHex.set(hex, hexes.length);
        hexes.push(hex);
      }
    }
    if (hexes.length > 256) throw new Error('palette: more than 255 colours');
    this.hexes = hexes;
  }

  /** Palette index of a token. */
  index(token: string): number {
    const index = this.indexByHex.get(resolveColor(this.source, token));
    if (index === undefined) throw new Error(`palette: no index for "${token}"`);
    return index;
  }

  /** Maps legend characters to palette indices (`.` is always transparent). */
  legend(map: Readonly<Record<string, string>>): Map<string, number> {
    const legend = new Map<string, number>([['.', 0]]);
    for (const [char, token] of Object.entries(map)) legend.set(char, this.index(token));
    return legend;
  }
}
