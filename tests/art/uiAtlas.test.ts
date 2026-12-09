import { beforeAll, describe, expect, it } from 'vitest';
import { UI_ATLAS, iconFrame, integerScale, portraitFrame, uiAtlasUrl, uiFrame, uiSpriteStyle } from '@/data/art/uiIcons';
import { UI_FRAMES } from '@/data/art/uiAtlas';
import paletteSource from '@/data/art/palette.json';
import { abilities, abilityEvolutions } from '@/data/abilities';
import { classes } from '@/data/classes';
import { magicPassives } from '@/data/magicPassives';
import { passives } from '@/data/passives';
import { relics } from '@/data/relics';
import { weapons } from '@/data/weapons';
import {
  contrastRatio,
  decodePng,
  loadGenerator,
  readRepoBytes,
  readRepoText,
  toHex,
  type ArtGenerator,
  type AtlasJson,
  type GeneratedAtlas,
} from './artTestSupport';

// UI atlas (D3, ART_DIRECTION.md 8.3): hero portraits and icons for React. Reproducible
// (pixels, JSON and the generated src/data/art/uiAtlas.ts) and complete for all content ids.

let generator: ArtGenerator;
let atlas: GeneratedAtlas;

beforeAll(async () => {
  generator = await loadGenerator();
  atlas = generator.generateUiAtlas(paletteSource);
});

const starterClasses = classes.filter((c) => c.isStarter);

const contentIds = {
  weapon: weapons.map((w) => w.id as string),
  ability: abilities.map((a) => a.id as string),
  passive: passives.map((p) => p.id as string),
  magicPassive: magicPassives.map((p) => p.id as string),
  relic: relics.map((r) => r.id as string),
};

function framePixels(name: string): { hex: string; alpha: number }[] {
  const frame = atlas.json.frames[name]?.frame;
  if (!frame) return [];
  const pixels: { hex: string; alpha: number }[] = [];
  for (let y = frame.y; y < frame.y + frame.h; y++) {
    for (let x = frame.x; x < frame.x + frame.w; x++) {
      const i = (y * atlas.width + x) * 4;
      const rgba = atlas.rgba;
      pixels.push({ hex: toHex(rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0), alpha: rgba[i + 3] ?? 0 });
    }
  }
  return pixels;
}

const fingerprint = (name: string): string =>
  framePixels(name)
    .map((p) => (p.alpha === 0 ? '-' : p.hex))
    .join('');

describe('UI atlas: reproducible', { timeout: 30_000 }, () => {
  it('generates identical bytes twice', () => {
    const again = generator.generateUiAtlas(paletteSource);
    expect(generator.sha256Hex(again.rgba)).toBe(generator.sha256Hex(atlas.rgba));
    expect(JSON.stringify(again.json)).toBe(JSON.stringify(atlas.json));
  });

  it('matches the checked-in PNG, atlas JSON and src/data/art/uiAtlas.ts', async () => {
    expect(atlas.key).toBe(generator.UI_ATLAS_KEY);
    const json = JSON.parse(await readRepoText(`public/${UI_ATLAS.png.replace(/\.png$/, '.json')}`)) as AtlasJson;
    expect(json).toEqual(atlas.json);
    const png = await decodePng(await readRepoBytes(`public/${UI_ATLAS.png}`));
    expect([png.width, png.height]).toEqual([UI_ATLAS.width, UI_ATLAS.height]);
    expect(generator.sha256Hex(png.rgba), 'atlas_ui.png is out of date: run npm run art:build').toBe(
      atlas.json.meta.rgbaSha256,
    );
    expect(UI_ATLAS.version).toBe(atlas.json.meta.rgbaSha256.slice(0, 12));
    expect(await readRepoText('src/data/art/uiAtlas.ts')).toBe(generator.renderUiAtlasModule(atlas));
  });

  it('stays a small single page (≤ 1024 × 1024)', () => {
    expect(atlas.width).toBeLessThanOrEqual(1024);
    expect(atlas.height).toBeLessThanOrEqual(1024);
  });
});

describe('UI atlas: coverage', () => {
  it.each(Object.entries(contentIds))('has an icon for every %s id', (_kind, ids) => {
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id) => iconFrame(id) === undefined)).toEqual([]);
  });

  it('has a portrait for every start class', () => {
    expect(starterClasses).toHaveLength(3);
    for (const c of starterClasses) expect(portraitFrame(c.id), c.id).toBeDefined();
  });

  it('has no icons for unknown content (only data ids and planned ability evolutions)', () => {
    const known = new Set([...Object.values(contentIds).flat(), ...abilityEvolutions.map((e) => e.resultId)]);
    expect(generator.uiIconIds().filter((id) => !known.has(id))).toEqual([]);
    const names = Object.keys(UI_FRAMES);
    expect(names.every((n) => /^(icon|portrait)_[a-z0-9_]+$/.test(n))).toBe(true);
  });

  it('marks exactly the class ultimates as ultimate', () => {
    const ultimates = starterClasses.map((c) => c.ultimateId as string).sort();
    expect([...generator.ULTIMATE_ICON_IDS].sort()).toEqual(ultimates);
  });

  it('bakes the data rarity of each relic into its pips', () => {
    for (const relic of relics) expect(generator.relicIconRarity(relic.id), relic.id).toBe(relic.rarity);
  });
});

describe('UI atlas: readability', () => {
  const allowed = (): Set<string> =>
    new Set(Object.keys(paletteSource.colors).map((key) => generator.resolveColor(paletteSource, key)));

  it('draws icons at 24 × 24 and portraits at 64 × 64', () => {
    for (const [name, { frame }] of Object.entries(atlas.json.frames)) {
      const size = name.startsWith('portrait_') ? UI_ATLAS.portraitSize : UI_ATLAS.iconSize;
      expect([frame.w, frame.h], name).toEqual([size, size]);
    }
  });

  it('uses only palette colours, opaque or transparent, and never the danger colour', () => {
    const palette = allowed();
    const signal = generator.resolveColor(paletteSource, 'danger.rim');
    const foreign = new Set<string>();
    for (let i = 0; i < atlas.rgba.length; i += 4) {
      const alpha = atlas.rgba[i + 3] ?? 0;
      expect([0, 255]).toContain(alpha);
      const hex = toHex(atlas.rgba[i] ?? 0, atlas.rgba[i + 1] ?? 0, atlas.rgba[i + 2] ?? 0);
      if (alpha === 255 && (!palette.has(hex) || hex === signal)) foreign.add(hex);
    }
    expect([...foreign]).toEqual([]);
  });

  it('gives every frame a black outline and enough bright pixels for dark cards (≥ 3:1)', () => {
    const black = generator.resolveColor(paletteSource, 'base.black');
    const card = generator.resolveColor(paletteSource, 'ui.surface');
    for (const name of Object.keys(atlas.json.frames)) {
      const opaque = framePixels(name).filter((p) => p.alpha === 255);
      expect(opaque.some((p) => p.hex === black), name).toBe(true);
      // Absolute count: the stone plate of passives is background, only the symbol counts.
      const bright = opaque.filter((p) => contrastRatio(p.hex, card) >= 3).length;
      expect(bright, name).toBeGreaterThanOrEqual(name.startsWith('portrait_') ? 300 : 30);
    }
  });

  it('keeps every icon distinct; legacy aliases reuse the icon of their weapon', () => {
    const aliases = generator.WEAPON_ICON_ALIASES;
    const seen = new Map<string, string>();
    for (const name of Object.keys(atlas.json.frames)) {
      const id = name.replace(/^icon_/, '');
      if (id in aliases) {
        expect(fingerprint(name), name).toBe(fingerprint(`icon_${aliases[id] ?? ''}`));
        continue;
      }
      const print = fingerprint(name);
      expect(seen.get(print), `${name} looks like ${seen.get(print) ?? ''}`).toBeUndefined();
      seen.set(print, name);
    }
  });
});

describe('UI icon helpers', () => {
  it('returns frames by convention and undefined for missing names', () => {
    expect(iconFrame('ember_volley')).toMatchObject({ name: 'icon_ember_volley', w: 24, h: 24 });
    expect(portraitFrame('warrior')).toMatchObject({ name: 'portrait_warrior', w: 64, h: 64 });
    expect(iconFrame('no_such_weapon')).toBeUndefined();
    expect(portraitFrame('knight')).toBeUndefined();
    expect(uiFrame('constructor')).toBeUndefined();
    expect(uiFrame('toString')).toBeUndefined();
  });

  it('builds a pixelated CSS sprite at integer scale', () => {
    const frame = iconFrame('ashen_longsword');
    expect(frame).toBeDefined();
    if (!frame) return;
    const style = uiSpriteStyle(frame, 3.7, './');
    expect(style.width).toBe('72px');
    expect(style.height).toBe('72px');
    expect(style.backgroundPosition).toBe(`${-frame.x * 3}px ${-frame.y * 3}px`);
    expect(style.backgroundSize).toBe(`${UI_ATLAS.width * 3}px ${UI_ATLAS.height * 3}px`);
    expect(style.backgroundImage).toBe(`url("./assets/atlases/atlas_ui.png?v=${UI_ATLAS.version}")`);
    expect(style.imageRendering).toBe('pixelated');
    expect(uiSpriteStyle(frame, 0).width).toBe('24px');
    expect(uiAtlasUrl('/game/')).toBe(`/game/assets/atlases/atlas_ui.png?v=${UI_ATLAS.version}`);
    expect(integerScale(80, 24)).toBe(3);
    expect(integerScale(10, 24)).toBe(1);
  });
});
