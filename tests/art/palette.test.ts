import { beforeAll, describe, expect, it } from 'vitest';
import { ART_FRAMES } from '@/data/art';
import { paletteColor, paletteHex } from '@/data/art/palette';
import paletteSource from '@/data/art/palette.json';
import {
  contrastRatio,
  loadGenerator,
  readRepoText,
  toHex,
  type ArtGenerator,
  type GeneratedAtlas,
} from './artTestSupport';

// Palette (ART_DIRECTION.md 3, 3.4, 9.6): only master-palette colours, signal red reserved
// for dangers, and the danger colour stays readable on the Lost Forest floor.

const SIGNAL_RED = '#FF2B2B';
const tokens = Object.keys(paletteSource.colors);

let generator: ArtGenerator;
let atlases: GeneratedAtlas[];

beforeAll(async () => {
  generator = await loadGenerator();
  atlases = generator.generateAtlases(paletteSource);
});

/** Distinct opaque colours of all Lost Forest floor tiles. */
function floorTileColours(): Set<string> {
  const atlas = atlases.find((a) => a.key === 'atlas_region_lost_forest');
  const colours = new Set<string>();
  if (!atlas) return colours;
  for (const [group, { frames }] of Object.entries(ART_FRAMES)) {
    if (!group.startsWith('tile_lost_forest_')) continue;
    for (const name of frames) {
      const f = atlas.json.frames[name]?.frame;
      if (!f) continue;
      for (let y = f.y; y < f.y + f.h; y++) {
        for (let x = f.x; x < f.x + f.w; x++) {
          const i = (y * atlas.width + x) * 4;
          if ((atlas.rgba[i + 3] ?? 0) === 255) {
            colours.add(toHex(atlas.rgba[i] ?? 0, atlas.rgba[i + 1] ?? 0, atlas.rgba[i + 2] ?? 0));
          }
        }
      }
    }
  }
  return colours;
}

describe('art palette', () => {
  it('resolves every token to #RRGGBB', () => {
    for (const token of tokens) expect(generator.resolveColor(paletteSource, token), token).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('contains only colours defined in ART_DIRECTION.md', async () => {
    const doc = (await readRepoText('docs/ART_DIRECTION.md')).toUpperCase();
    const hexes = Object.values(paletteSource.colors).filter((value) => value.startsWith('#'));
    expect(hexes.length).toBeGreaterThan(80);
    expect(hexes.filter((hex) => !doc.includes(hex.toUpperCase()))).toEqual([]);
  });

  it('defines the danger colour as #FF2B2B and uses it only for danger tokens (ART 3.3.1)', () => {
    expect(paletteHex('base.signal_red')).toBe(SIGNAL_RED);
    expect(paletteHex('danger.rim')).toBe(SIGNAL_RED);
    const users = tokens.filter((t) => generator.resolveColor(paletteSource, t) === SIGNAL_RED);
    expect(users.filter((t) => t !== 'base.signal_red' && !t.startsWith('danger.'))).toEqual([]);
  });

  it('exposes colours as numbers for Phaser', () => {
    expect(paletteColor('player.outline')).toBe(0xffd98a);
    expect(paletteColor('region.lost_forest.floor')).toBe(0x1c2118);
  });

  it('keeps #FF2B2B readable on the Lost Forest floor tokens (graphics ≥ 3:1, ART 3.4)', () => {
    expect(contrastRatio(SIGNAL_RED, paletteHex('region.lost_forest.floor'))).toBeGreaterThanOrEqual(4.3);
    expect(contrastRatio(SIGNAL_RED, paletteHex('region.lost_forest.floor_alt'))).toBeGreaterThanOrEqual(3.9);
    expect(contrastRatio(paletteHex('danger.rim_inner'), paletteHex('region.lost_forest.floor'))).toBeGreaterThanOrEqual(11);
  });

  it('keeps #FF2B2B at ≥ 3:1 against every colour of the Lost Forest floor tiles', () => {
    const colours = floorTileColours();
    expect(colours.size).toBeGreaterThan(5);
    const weak = [...colours].filter((hex) => contrastRatio(SIGNAL_RED, hex) < 3);
    expect(weak).toEqual([]);
  });
});
