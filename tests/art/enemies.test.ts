import { beforeAll, describe, expect, it } from 'vitest';
import { abilities, magicEffectBlocks } from '@/data/abilities';
import { ART_FRAMES, ENEMY_ANIMATIONS, ENEMY_ATTACK_WINDUP_FRAMES } from '@/data/art';
import paletteSource from '@/data/art/palette.json';
import { enemies, enemyProfiles, PLACEHOLDER_ENEMY_ID } from '@/data/enemies';
import { weapons } from '@/data/weapons';
import { loadGenerator, luminance, toHex, type ArtGenerator, type AtlasJson, type GeneratedAtlas } from './artTestSupport';

// Enemies, enemy projectiles and spell effects of package D2 (ART_DIRECTION.md 2.4, 2.5, 6.4,
// 6.5, 7.1, 7.5): keys as the renderers resolve them, frame counts, sizes, reserved colours.

let generator: ArtGenerator;
let atlases: GeneratedAtlas[];

beforeAll(async () => {
  generator = await loadGenerator();
  atlases = generator.generateAtlases(paletteSource);
});

const hexOf = (token: string): string => generator.resolveColor(paletteSource, token);

interface Located {
  readonly atlas: GeneratedAtlas;
  readonly frame: AtlasJson['frames'][string];
}

function locate(name: string): Located {
  for (const atlas of atlases) {
    const frame = atlas.json.frames[name];
    if (frame) return { atlas, frame };
  }
  throw new Error(`frame ${name} not generated`);
}

/** Opaque pixels of a frame as `{ x, y, hex }` in frame coordinates. */
function pixels(name: string): { x: number; y: number; hex: string }[] {
  const { atlas, frame } = locate(name);
  const out: { x: number; y: number; hex: string }[] = [];
  for (let y = 0; y < frame.frame.h; y++) {
    for (let x = 0; x < frame.frame.w; x++) {
      const i = ((frame.frame.y + y) * atlas.width + frame.frame.x + x) * 4;
      if ((atlas.rgba[i + 3] ?? 0) === 0) continue;
      out.push({ x, y, hex: toHex(atlas.rgba[i] ?? 0, atlas.rgba[i + 1] ?? 0, atlas.rgba[i + 2] ?? 0) });
    }
  }
  return out;
}

const framesOf = (group: string): readonly string[] => (ART_FRAMES as Record<string, { frames: readonly string[] }>)[group]?.frames ?? [];

/** CIE L* from the WCAG relative luminance (same D65 white). */
const lightness = (hex: string): number => {
  const y = luminance(hex);
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
};

function hue(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return -1;
  let h = max === r ? (g - b) / (max - min) : max === g ? 2 + (b - r) / (max - min) : 4 + (r - g) / (max - min);
  h *= 60;
  return h < 0 ? h + 360 : h;
}

const ENEMY_IDS = Object.keys(ENEMY_ANIMATIONS);
const SWARM = new Set(enemies.filter((e) => e.role === 'swarm' && e.id !== PLACEHOLDER_ENEMY_ID).map((e) => String(e.id)));
const ELITES = new Set(enemies.filter((e) => e.role === 'elite').map((e) => String(e.id)));
const FRAME_SIZE: Readonly<Record<string, number>> = {
  rootling: 16,
  bog_wisp: 16,
  barrow_skeleton: 16,
  hollow_woodsman: 32,
  thorn_spitter: 24,
  antler_hound: 24,
  fog_weaver: 24,
  rotbark_colossus: 48,
  wisp_matron: 32,
};

const enemyFrameNames = (): string[] =>
  Object.entries(ART_FRAMES)
    .filter(([group]) => group.startsWith('enemy_'))
    .flatMap(([, g]) => [...g.frames]);

/** Collects every string value of a `vfxKey` property in nested data. */
function vfxKeys(value: unknown, into: Set<string>, seen = new WeakSet<object>()): Set<string> {
  if (typeof value !== 'object' || value === null || seen.has(value)) return into;
  seen.add(value);
  for (const [key, child] of Object.entries(value)) {
    if (key === 'vfxKey' && typeof child === 'string') into.add(child);
    else vfxKeys(child, into, seen);
  }
  return into;
}

describe('art: enemies of Region 1', { timeout: 30_000 }, () => {
  it('covers all seven enemies and both elites of the region', () => {
    const regionEnemies = enemies.map((e) => String(e.id)).filter((id) => id !== String(PLACEHOLDER_ENEMY_ID));
    expect(new Set(ENEMY_IDS)).toEqual(new Set(regionEnemies));
    expect(ENEMY_IDS).toHaveLength(9);
  });

  it('delivers the groups the EnemyRenderer resolves from `artKey` (`_idle`, `_run`, `_attack`)', () => {
    for (const id of ENEMY_IDS) {
      const artKey = enemyProfiles[id]?.artKey;
      expect(artKey, id).toBe(`enemy_lost_forest_${id}`);
      for (const action of ['idle', 'run', 'attack']) expect(framesOf(`${String(artKey)}_${action}`).length, `${id} ${action}`).toBeGreaterThan(0);
    }
  });

  it('has idle 4, run 6 (swarm 4), attack 4 and death 4 frames; swarm dies as shared ash (ART 2.5)', () => {
    for (const [id, groups] of Object.entries(ENEMY_ANIMATIONS)) {
      expect(framesOf(groups.idle), id).toHaveLength(4);
      expect(framesOf(groups.run), id).toHaveLength(SWARM.has(id) ? 4 : 6);
      expect(framesOf(groups.attack), id).toHaveLength(4);
      expect(framesOf(groups.death), id).toHaveLength(4);
      if (SWARM.has(id)) {
        expect(groups.death).toBe('fx_enemy_ash_death');
        expect(framesOf(`enemy_lost_forest_${id}_death`)).toHaveLength(0);
      } else expect(groups.death).toBe(`enemy_lost_forest_${id}_death`);
    }
    expect(ENEMY_ATTACK_WINDUP_FRAMES).toBe(3);
  });

  it('uses the frame size of the role (ART 2.4) and one pivot per enemy', () => {
    for (const [id, groups] of Object.entries(ENEMY_ANIMATIONS)) {
      const size = FRAME_SIZE[id];
      const names = [groups.idle, groups.run, groups.attack].flatMap(framesOf);
      if (!SWARM.has(id)) names.push(...framesOf(groups.death));
      const pivots = new Set<string>();
      for (const name of names) {
        const { frame } = locate(name);
        expect([frame.frame.w, frame.frame.h], name).toEqual([size, size]);
        pivots.add(JSON.stringify(frame.pivot));
      }
      expect(pivots.size, id).toBe(1);
    }
  });

  it('keeps swarm bodies smaller than the player body (ART 2.4: 8–14 px)', () => {
    for (const id of SWARM) {
      const px = pixels(`enemy_lost_forest_${id}_idle_00`);
      const w = Math.max(...px.map((p) => p.x)) - Math.min(...px.map((p) => p.x)) + 1;
      const h = Math.max(...px.map((p) => p.y)) - Math.min(...px.map((p) => p.y)) + 1;
      expect(Math.max(w, h), id).toBeLessThanOrEqual(16);
      expect(Math.max(w, h), id).toBeGreaterThanOrEqual(8);
    }
  });

  it('draws a black outline on every enemy and the violet elite rim on elites (ART 6.4, 6.5)', () => {
    const black = hexOf('base.black');
    const eliteRim = hexOf('base.violet_300');
    for (const name of enemyFrameNames().filter((n) => !n.includes('_death_'))) {
      const colours = new Set(pixels(name).map((p) => p.hex));
      expect(colours.has(black), name).toBe(true);
      const id = ENEMY_IDS.find((e) => name.startsWith(`enemy_lost_forest_${e}_`)) ?? '';
      expect(colours.has(eliteRim), name).toBe(ELITES.has(id));
    }
  });

  it('lights the eyes in the danger colour only in attack frames, at most 4 pixels (ART 6.4)', () => {
    const signal = hexOf('danger.rim');
    for (const name of enemyFrameNames()) {
      const red = pixels(name).filter((p) => p.hex === signal).length;
      if (/_attack_\d{2}$/.test(name)) {
        expect(red, name).toBeGreaterThan(0);
        expect(red, name).toBeLessThanOrEqual(4);
      } else expect(red, name).toBe(0);
    }
  });

  it('uses no warm light tones and no player colours on enemies (ART 1.3, 6.4)', () => {
    const forbidden = new Set(['player.outline', 'player.core', 'player.light'].map(hexOf));
    for (const name of [...enemyFrameNames(), ...framesOf('fx_enemy_ash_death')]) {
      for (const { hex } of pixels(name)) {
        expect(forbidden.has(hex), `${name} ${hex}`).toBe(false);
        const h = hue(hex);
        const warmLight = h >= 20 && h <= 60 && lightness(hex) > 70;
        expect(warmLight, `${name} ${hex}`).toBe(false);
      }
    }
  });

  it('keeps the enemy silhouettes of the region distinct (ART 9.6: IoU ≤ 0.85)', () => {
    const masks = ENEMY_IDS.map((id) => {
      const name = `enemy_lost_forest_${id}_idle_00`;
      const { frame } = locate(name);
      const ox = Math.round(frame.pivot.x * frame.frame.w);
      const oy = Math.round(frame.pivot.y * frame.frame.h);
      return { id, set: new Set(pixels(name).map((p) => `${p.x - ox},${p.y - oy}`)) };
    });
    for (let i = 0; i < masks.length; i++) {
      for (let j = i + 1; j < masks.length; j++) {
        const a = masks[i];
        const b = masks[j];
        if (!a || !b) continue;
        const inter = [...a.set].filter((k) => b.set.has(k)).length;
        const iou = inter / (a.set.size + b.set.size - inter);
        expect(iou, `${a.id} / ${b.id}`).toBeLessThanOrEqual(0.85);
      }
    }
  });
});

describe('art: enemy projectiles and effects', { timeout: 30_000 }, () => {
  it('draws enemy projectiles with a dark core, signal red rim and light inner rim, ≥ 6 px (ART 7.5)', () => {
    const needed = ['danger.rim', 'danger.rim_inner', 'danger.core'].map(hexOf);
    for (const group of ['proj_enemy_thorn', 'proj_enemy_wisp_orb']) {
      expect(framesOf(group), group).toHaveLength(2);
      for (const name of framesOf(group)) {
        const px = pixels(name);
        const colours = new Set(px.map((p) => p.hex));
        for (const hex of needed) expect(colours.has(hex), `${name} ${hex}`).toBe(true);
        const h = Math.max(...px.map((p) => p.y)) - Math.min(...px.map((p) => p.y)) + 1;
        expect(h, name).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('resolves every vfxKey of weapons, abilities, reactions and enemy attacks to a frame group', () => {
    const keys = vfxKeys([weapons, abilities, magicEffectBlocks, enemies], new Set<string>());
    expect(keys.size).toBeGreaterThan(5);
    const missing = [...keys].filter((key) => framesOf(key).length === 0);
    expect(missing).toEqual([]);
  });

  it('keeps player effects free of the danger colour (ART 7.1 rule 1)', () => {
    const signal = hexOf('danger.rim');
    const playerFx = Object.keys(ART_FRAMES).filter((g) => g.startsWith('proj_player_') || g.startsWith('fx_player_') || g.startsWith('fx_reaction_'));
    expect(playerFx.length).toBeGreaterThan(10);
    for (const group of playerFx) {
      for (const name of framesOf(group)) expect(pixels(name).some((p) => p.hex === signal), name).toBe(false);
    }
  });

  it('provides the elite crown rune (9 × 7), the telegraph hatch tile and the neutral fog wall edge', () => {
    const crown = locate('elite_crown_rune_00').frame.frame;
    expect([crown.w, crown.h]).toEqual([9, 7]);
    const hatch = pixels('fx_telegraph_hatch_00');
    expect(hatch.every((p) => (p.x + p.y) % 4 === 0 && p.hex === hexOf('danger.hatch'))).toBe(true);
    expect(framesOf('fx_spawn_marker')).toHaveLength(3);
    const signal = hexOf('danger.rim');
    for (const name of ['fx_fog_wall_edge_00', ...framesOf('fx_spawn_marker')]) {
      expect(pixels(name).some((p) => p.hex === signal), name).toBe(false);
    }
  });
});
