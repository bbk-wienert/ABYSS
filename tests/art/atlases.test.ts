import { beforeAll, describe, expect, it } from 'vitest';
import { ART_FRAMES, ATLAS_MANIFEST, CHARACTER_ANIMATIONS } from '@/data/art';
import paletteSource from '@/data/art/palette.json';
import {
  decodePng,
  loadGenerator,
  readRepoBytes,
  readRepoText,
  toHex,
  type ArtGenerator,
  type AtlasJson,
  type GeneratedAtlas,
} from './artTestSupport';

// Generated atlases (ART_DIRECTION.md 9.2/9.6, TA 17.2): regenerating in memory must give
// exactly the checked-in PNG pixels, atlas JSON and src/data/art/atlases.ts.

let generator: ArtGenerator;
let atlases: GeneratedAtlas[];

beforeAll(async () => {
  generator = await loadGenerator();
  atlases = generator.generateAtlases(paletteSource);
});

const paletteHexes = (): Set<string> =>
  new Set(Object.keys(paletteSource.colors).map((key) => generator.resolveColor(paletteSource, key)));

function forEachPixel(
  atlas: GeneratedAtlas,
  frame: AtlasJson['frames'][string],
  visit: (hex: string, alpha: number) => void,
): void {
  for (let y = frame.frame.y; y < frame.frame.y + frame.frame.h; y++) {
    for (let x = frame.frame.x; x < frame.frame.x + frame.frame.w; x++) {
      const i = (y * atlas.width + x) * 4;
      const rgba = atlas.rgba;
      visit(toHex(rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0), rgba[i + 3] ?? 0);
    }
  }
}

// Regenerating all atlases is CPU-heavy; allow headroom under parallel suite load.
describe('art atlases', { timeout: 30_000 }, () => {
  it('generates identical bytes twice (determinism)', () => {
    const again = generator.generateAtlases(paletteSource);
    expect(again.map((a) => generator.sha256Hex(a.rgba))).toEqual(atlases.map((a) => generator.sha256Hex(a.rgba)));
    expect(again.map((a) => JSON.stringify(a.json))).toEqual(atlases.map((a) => JSON.stringify(a.json)));
  });

  it('matches the manifest in src/data/art/atlases.ts', async () => {
    expect(ATLAS_MANIFEST.map((entry) => entry.key)).toEqual(atlases.map((a) => a.key));
    const checkedIn = await readRepoText('src/data/art/atlases.ts');
    expect(checkedIn).toBe(generator.renderManifestModule(atlases));
  });

  it('matches the checked-in atlas JSON and PNG pixels', async () => {
    for (const atlas of atlases) {
      const entry = ATLAS_MANIFEST.find((e) => e.key === atlas.key);
      expect(entry, atlas.key).toBeDefined();
      if (!entry) continue;
      const json = JSON.parse(await readRepoText(`public/${entry.json}`)) as AtlasJson;
      expect(json, atlas.key).toEqual(atlas.json);
      expect(json.meta.rgbaSha256).toBe(generator.sha256Hex(atlas.rgba));

      const png = await decodePng(await readRepoBytes(`public/${entry.png}`));
      expect([png.width, png.height]).toEqual([atlas.width, atlas.height]);
      expect(generator.sha256Hex(png.rgba), `${atlas.key}.png is out of date: run npm run art:build`).toBe(
        json.meta.rgbaSha256,
      );
    }
  });

  it('keeps pages within 2048 × 2048 and frames inside the page', () => {
    for (const atlas of atlases) {
      expect(atlas.width).toBeLessThanOrEqual(2048);
      expect(atlas.height).toBeLessThanOrEqual(2048);
      for (const { frame } of Object.values(atlas.json.frames)) {
        expect(frame.x + frame.w).toBeLessThanOrEqual(atlas.width);
        expect(frame.y + frame.h).toBeLessThanOrEqual(atlas.height);
      }
    }
  });

  it('uses only palette colours and fully opaque or transparent pixels', () => {
    const allowed = paletteHexes();
    for (const atlas of atlases) {
      const foreign = new Set<string>();
      for (let i = 0; i < atlas.rgba.length; i += 4) {
        const alpha = atlas.rgba[i + 3] ?? 0;
        expect([0, 255]).toContain(alpha);
        const hex = toHex(atlas.rgba[i] ?? 0, atlas.rgba[i + 1] ?? 0, atlas.rgba[i + 2] ?? 0);
        if (alpha === 255 && !allowed.has(hex)) foreign.add(hex);
      }
      expect([...foreign], atlas.key).toEqual([]);
    }
  });

  it('reserves the danger colour for enemy projectiles and telegraphs (ART 3.3.1)', () => {
    const signal = generator.resolveColor(paletteSource, 'danger.rim');
    const offenders: string[] = [];
    let enemyUses = 0;
    for (const atlas of atlases) {
      for (const [name, frame] of Object.entries(atlas.json.frames)) {
        let uses = 0;
        forEachPixel(atlas, frame, (hex, alpha) => {
          if (alpha === 255 && hex === signal) uses++;
        });
        const reserved = name.startsWith('proj_enemy') || name.startsWith('fx_telegraph');
        // Glowing eyes during the wind-up (ART 6.4), checked in enemies.test.ts.
        const attackEyes = /^enemy_[a-z0-9_]+_attack_\d{2}$/.test(name);
        if (reserved) enemyUses += uses;
        else if (uses > 0 && !attackEyes) offenders.push(name);
      }
    }
    expect(offenders).toEqual([]);
    expect(enemyUses).toBeGreaterThan(0);
  });

  it('draws every player frame at 32 × 32 with the spark outline and spark core (ART 6.1)', () => {
    const outline = generator.resolveColor(paletteSource, 'player.outline');
    const core = generator.resolveColor(paletteSource, 'player.core');
    for (const atlas of atlases.filter((a) => a.key.startsWith('atlas_class_'))) {
      for (const [name, frame] of Object.entries(atlas.json.frames)) {
        expect([frame.frame.w, frame.frame.h], name).toEqual([32, 32]);
        expect(frame.pivot, name).toEqual({ x: 0.5, y: 31 / 32 });
        const seen = new Set<string>();
        forEachPixel(atlas, frame, (hex, alpha) => {
          if (alpha === 255) seen.add(hex);
        });
        expect(seen.has(outline), name).toBe(true);
        expect(seen.has(core), name).toBe(true);
      }
    }
  });

  it('provides idle 4, run 6 and dodge 3 frames per start class (ART 2.5)', () => {
    for (const groups of Object.values(CHARACTER_ANIMATIONS)) {
      expect(ART_FRAMES[groups.idle].frames).toHaveLength(4);
      expect(ART_FRAMES[groups.run].frames).toHaveLength(6);
      expect(ART_FRAMES[groups.dodge].frames).toHaveLength(3);
    }
  });

  it('names frames after ART 9.1 and stores them in their atlas', () => {
    for (const [group, { atlas, frames }] of Object.entries(ART_FRAMES)) {
      const generated = atlases.find((a) => a.key === atlas);
      for (const frame of frames) {
        expect(frame).toMatch(/^(char|enemy|elite|proj|fx|pickup|tile|prop|decal)_[a-z0-9_]+_\d{2}$/);
        expect(frame.startsWith(group)).toBe(true);
        expect(generated?.json.frames[frame], frame).toBeDefined();
      }
    }
  });
});
