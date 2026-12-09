// Enemy-side effects (ART 6.5, 7.4, 7.5): enemy projectiles, the shared swarm ash death, the
// elite crown rune, the telegraph hatch tile, the spawn marker of `grave_burst` and the fog wall
// edge of the Lost Forest. Signal red only where ART 7.5 demands it: enemy projectiles and the
// telegraph hatch. The spawn marker and the fog wall edge do no damage themselves and therefore
// stay neutral (ART 5.1, 5.2).

import type { FrameSpec } from '../core/atlas.ts';
import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { Random } from '../core/random.ts';
import { nn, polygon } from './enemyKit.ts';

const CENTER = { x: 0.5, y: 0.5 } as const;

/** Edge signal red, 1 px light inner rim, dark core (ART 7.1 rule 2, 7.5). */
function dangerLayers(c: Canvas, p: Palette): void {
  c.layerByDepth([p.index('danger.rim'), p.index('danger.rim_inner'), p.index('danger.core')]);
}

/** Thorn shot of `thorn_spitter`: a spike flying right, 13 × 8 px, short red trail. */
function thorn(p: Palette, frame: number): Canvas {
  const c = new Canvas(16, 10);
  polygon(
    c,
    [
      [2, 3],
      [7, 0.5],
      [15, 4.5],
      [7, 8.5],
      [2, 6],
    ],
    1,
  );
  dangerLayers(c, p);
  // Type tint in the core (physical: cold grey splinter), never instead of the rim.
  c.set(6, 4, p.index('base.anthracite_600'));
  c.set(0, frame === 0 ? 4 : 5, p.index('danger.rim'));
  c.set(1, frame === 0 ? 5 : 4, p.index('danger.rim'));
  return c;
}

/** Cold lantern orb of `wisp_matron`: round, 10 px, wisp tail; soul tint in the core. */
function wispOrb(p: Palette, frame: number): Canvas {
  const c = new Canvas(14, 12);
  c.ellipse(8.5, 5.5, 4.6, 4.6, 1);
  c.set(3, 5 + frame, 1);
  c.set(3, 6 - frame, 1);
  c.set(2, 5 + frame, 1);
  dangerLayers(c, p);
  c.set(9, 4, p.index('base.blue_700'));
  if (frame === 1) c.set(8, 6, p.index('base.blue_700'));
  return c;
}

/** Shared ash decay of swarm enemies (ART 2.5, 7.4): 4 frames, region particle colour. */
function ashDeath(p: Palette, frame: number, rng: Random): Canvas {
  const c = new Canvas(16, 16);
  const dust = p.index('region.lost_forest.particle');
  const dark = p.index('base.anthracite_800');
  const grey = p.index('base.ash_600');
  const pile: readonly [number, number, number][] = [
    [9, 4, 3],
    [11, 4.5, 2],
    [12.5, 4, 1],
    [13.5, 3, 0.6],
  ];
  const [cy, rx, ry] = pile[frame] ?? [13, 3, 0.5];
  c.ellipse(7.5, cy, rx, ry, dark);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (c.get(x, y) !== 0 && rng.chance(0.45)) c.set(x, y, rng.chance(0.5) ? dust : grey);
    }
  }
  const flakes = [3, 6, 5, 3][frame] ?? 2;
  for (let i = 0; i < flakes; i++) {
    const x = rng.int(3, 12);
    const y = Math.round(cy - rx - 1 - rng.int(0, 2 + frame * 2)) + frame;
    c.set(x, Math.max(0, y), rng.chance(0.6) ? dust : grey);
  }
  return c;
}

/** Thorn crown glyph floating above elites, 9 × 7 with black outline (ART 6.5). */
function crownRune(p: Palette): Canvas {
  const c = new Canvas(9, 7);
  const legend = p.legend({ v: 'base.violet_300', w: 'base.violet_400', d: 'base.violet_700' });
  c.grid(1, 1, ['v..v..v', 'vv.v.vv', 'vvvvvvv', 'wdwdwdw', 'wwwwwww'], legend);
  c.outline(p.index('base.black'));
  return c;
}

/** Telegraph hatch tile (ART 7.5): 45°, 1 px lines every 4 px, `danger.hatch`; tiles seamlessly. */
function hatch(p: Palette): Canvas {
  const c = new Canvas(8, 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 4 === 0) c.set(x, y, p.index('danger.hatch'));
  return c;
}

/** Spawn marker of `grave_burst` (0.6 s): the ground cracks open, 3 frames. No danger colour. */
function spawnMarker(p: Palette, frame: number): Canvas {
  const c = new Canvas(24, 16);
  const rng = new Random(6301);
  const crack = p.index('base.void');
  const clod = p.index('base.rot_900');
  const lit = p.index('region.lost_forest.rim_light');
  if (frame >= 1) c.ellipse(11.5, 8, 3 + frame * 2, 1.5 + frame, p.index('base.anthracite_900'));
  if (frame === 2) c.ellipse(11.5, 8, 4, 2, crack);
  const reach = [4, 7, 10][frame] ?? 10;
  for (const deg of [0, 50, 130, 180, 230, 310]) {
    const a = (deg * Math.PI) / 180;
    const len = reach - rng.int(0, 2);
    c.line(12, 8, Math.round(12 + Math.cos(a) * len), Math.round(8 + Math.sin(a) * len * 0.55), crack);
  }
  // Lit lip above every crack (light from the top left) so the marker reads on the dark floor.
  const lip = p.index('base.ash_600');
  const lips: number[] = [];
  for (let y = 1; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (c.get(x, y) === crack && c.get(x, y - 1) !== crack) lips.push((y - 1) * c.width + x);
    }
  }
  for (const i of lips) c.data[i] = lip;
  for (let i = 0; i < 4 + frame * 2; i++) {
    const a = rng.next() * Math.PI * 2;
    const r = reach * (0.6 + rng.next() * 0.5);
    const x = Math.round(12 + Math.cos(a) * r);
    const y = Math.round(8 + Math.sin(a) * r * 0.55);
    c.set(x, y, clod);
    c.set(x, y - 1, lit);
  }
  return c;
}

/**
 * Fog wall edge of the Lost Forest (ART 5.2): fog towards the top (outside), a dashed `bone_100`
 * inner edge at the bottom; tiles horizontally (16 px, dashes every 4 px).
 */
function fogWallEdge(p: Palette): Canvas {
  const c = new Canvas(16, 12);
  const rng = new Random(6401);
  const fog = [p.index('region.lost_forest.particle'), p.index('base.ash_500'), p.index('base.ash_600')];
  for (let y = 0; y < 10; y++) {
    const density = 0.95 - y * 0.08;
    for (let x = 0; x < 16; x++) {
      if (rng.chance(density)) c.set(x, y, fog[y < 4 ? rng.int(0, 1) : rng.int(0, 2)] ?? 0);
    }
  }
  for (let x = 0; x < 16; x++) if (x % 4 !== 3) c.set(x, 11, p.index('base.bone_100'));
  return c;
}

/** Enemy effects for `atlas_core`. */
export function enemyCoreFrames(p: Palette): FrameSpec[] {
  const frames: FrameSpec[] = [];
  for (let i = 0; i < 2; i++) {
    frames.push({ name: `proj_enemy_thorn_${nn(i)}`, canvas: thorn(p, i), pivot: { x: 8.5 / 16, y: 0.5 } });
    frames.push({ name: `proj_enemy_wisp_orb_${nn(i)}`, canvas: wispOrb(p, i), pivot: { x: 9 / 14, y: 0.5 } });
  }
  const rng = new Random(6201);
  for (let i = 0; i < 4; i++) frames.push({ name: `fx_enemy_ash_death_${nn(i)}`, canvas: ashDeath(p, i, rng), pivot: CENTER });
  frames.push({ name: 'elite_crown_rune_00', canvas: crownRune(p), pivot: CENTER });
  frames.push({ name: 'fx_telegraph_hatch_00', canvas: hatch(p), pivot: CENTER });
  for (let i = 0; i < 3; i++) frames.push({ name: `fx_spawn_marker_${nn(i)}`, canvas: spawnMarker(p, i), pivot: CENTER });
  return frames;
}

/** Region-bound enemy effects for `atlas_region_lost_forest`. */
export function lostForestEnemyFxFrames(p: Palette): FrameSpec[] {
  return [{ name: 'fx_fog_wall_edge_00', canvas: fogWallEdge(p), pivot: { x: 0.5, y: 11.5 / 12 } }];
}
