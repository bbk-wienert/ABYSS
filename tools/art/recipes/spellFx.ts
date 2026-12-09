// Player projectiles and spell effects referenced by `vfxKey` in src/data/weapons.ts and
// src/data/abilities.ts (ART 7.1, 7.2). Bright core and coloured rim; shadow keeps a dark body
// with a bright rim (ART 7.1 rule 2 exception). Element reactions show both colours in split
// geometry, never as a mixed colour (ART 7.1 rule 6). Never signal red.

import type { FrameSpec } from '../core/atlas.ts';
import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { Random } from '../core/random.ts';
import { bolt, type Ramp } from './effects.ts';
import { nn, polygon } from './enemyKit.ts';

const CENTER = { x: 0.5, y: 0.5 } as const;

const SHADOW: Ramp = { core: 'base.violet_800', rim: 'damage.shadow', shade: 'base.blue_300' };
const SOUL: Ramp = { core: 'base.bone_050', rim: 'damage.soul', shade: 'base.blue_500' };
const CHAOS: Ramp = { core: 'base.bone_050', rim: 'damage.chaos', shade: 'base.violet_400' };
const FIRE: Ramp = { core: 'base.spark_100', rim: 'damage.fire', shade: 'base.ember_700' };
const FROST: Ramp = { core: 'base.bone_050', rim: 'damage.frost', shade: 'base.blue_500' };
const LIGHTNING: Ramp = { core: 'base.bone_050', rim: 'damage.lightning', shade: 'base.gold_500' };

const layers = (c: Canvas, p: Palette, ramp: Ramp): void =>
  c.layerByDepth([p.index(ramp.shade), p.index(ramp.rim), p.index(ramp.core)]);

/** Chaos bolt: a jagged shard with two loose splinters (fractal, unsteady; ART 7.2). */
function chaosShard(p: Palette, frame: number): Canvas {
  const c = new Canvas(16, 8);
  const j = frame === 0 ? 0 : 1;
  polygon(
    c,
    [
      [3, 3.5],
      [6, 0.5 + j],
      [9, 1.5],
      [15, 3.5 + j * 0.5],
      [10, 6.5],
      [6, 5.5 - j],
    ],
    1,
  );
  layers(c, p, CHAOS);
  c.line(7, 3, 11, 3 + j, p.index(CHAOS.core));
  c.set(1, frame === 0 ? 2 : 5, p.index(CHAOS.rim));
  c.set(0, frame === 0 ? 5 : 3, p.index(CHAOS.shade));
  return c;
}

/** Soul orb with a ghostly, waving tail (ART 7.2 soul: spirals, gliding). */
function soulOrb(p: Palette, frame: number): Canvas {
  const c = new Canvas(14, 8);
  for (let x = 1; x <= 7; x++) {
    const y = Math.round(3.5 + Math.sin((x + frame * 2) * 0.9) * 1.5);
    if (x < 3 && (x + frame) % 2 === 0) continue;
    c.set(x, y, p.index(x > 4 ? SOUL.rim : SOUL.shade));
  }
  c.ellipse(9.5, 3.5, 2.6, 2.6, p.index(SOUL.shade));
  c.ellipse(9.5, 3.5, 1.8, 1.8, p.index(SOUL.rim));
  c.ellipse(10, 3, frame === 0 ? 1 : 0.8, frame === 0 ? 1 : 0.8, p.index(SOUL.core));
  return c;
}

/** Sickle wave of the Magic Swordsman: a fire crescent flying right, bright leading edge. */
function sickle(p: Palette, frame: number): Canvas {
  const c = new Canvas(24, 44);
  for (let y = 0; y < 44; y++) {
    for (let x = 0; x < 24; x++) {
      const outer = Math.hypot(x - 1, y - 21.5);
      const inner = Math.hypot(x + 5, y - 21.5);
      if (outer > 21 || inner < 21.5) continue;
      const fromEdge = 21 - outer;
      let token = FIRE.shade;
      if (fromEdge < 1.2) token = FIRE.core;
      else if (fromEdge < 3) token = FIRE.rim;
      else if ((x + y + frame) % 2 === 0) continue;
      c.set(x, y, p.index(token));
    }
  }
  return c;
}

/** Polyline with random sideways kinks from (x0, y0) to (x1, y1). */
function zigzag(c: Canvas, rng: Random, from: readonly [number, number], to: readonly [number, number], color: number, kinks = 4): void {
  let [px, py] = from;
  const nx = -(to[1] - from[1]);
  const ny = to[0] - from[0];
  const len = Math.max(1, Math.hypot(nx, ny));
  for (let i = 1; i <= kinks; i++) {
    const t = i / kinks;
    const off = i === kinks ? 0 : (rng.next() - 0.5) * 6;
    const qx = Math.round(from[0] + (to[0] - from[0]) * t + (nx / len) * off);
    const qy = Math.round(from[1] + (to[1] - from[1]) * t + (ny / len) * off);
    c.line(Math.round(px), Math.round(py), qx, qy, color);
    px = qx;
    py = qy;
  }
}

/** Lightning strike of `arc_lightning`: branching zigzags from the centre, 2 frames (ART 7.2). */
function lightningArc(p: Palette, frame: number): Canvas {
  const c = new Canvas(24, 24);
  const rng = new Random(7101 + frame);
  const rim = p.index(LIGHTNING.rim);
  const core = p.index(LIGHTNING.core);
  const rays = frame === 0 ? [20, 110, 200, 290] : [65, 155, 245, 335];
  for (const deg of rays) {
    const a = (deg * Math.PI) / 180;
    const to = [Math.round(12 + Math.cos(a) * 10), Math.round(12 + Math.sin(a) * 10)] as const;
    const seed = rng.int(1, 1000);
    zigzag(c, new Random(seed), [12, 12], [to[0] + 1, to[1]], rim);
    zigzag(c, new Random(seed), [12, 12], to, core);
  }
  c.ellipse(11.5, 11.5, 1.5, 1.5, core);
  if (frame === 1) c.set(12, 12, p.index(LIGHTNING.shade));
  return c;
}

/** Flame tongues in the left half of a burst (fire side of a split reaction). */
function flameHalf(c: Canvas, p: Palette, rng: Random, radius: number, fade: boolean): void {
  for (let deg = 100; deg <= 260; deg += 20) {
    const a = (deg * Math.PI) / 180;
    const len = radius * (0.7 + rng.next() * 0.3);
    for (let r = 2; r <= len; r++) {
      if (fade && rng.chance(0.45)) continue;
      const x = Math.round(23.5 + Math.cos(a) * r);
      const y = Math.round(23.5 + Math.sin(a) * r - (r / len) * 3);
      const token = r < len * 0.35 ? FIRE.core : r < len * 0.75 ? FIRE.rim : FIRE.shade;
      c.set(x, y, p.index(token));
      if (r < len * 0.75) c.set(x, y - 1, p.index(FIRE.rim));
    }
  }
}

/** Ice splinters in the left half of a burst (frost side of a split reaction). */
function frostHalf(c: Canvas, p: Palette, rng: Random, radius: number, fade: boolean): void {
  for (let deg = 105; deg <= 255; deg += 30) {
    const a = (deg * Math.PI) / 180;
    const r = radius * (0.55 + rng.next() * 0.35);
    const cx = 23.5 + Math.cos(a) * r;
    const cy = 23.5 + Math.sin(a) * r;
    const shard = new Canvas(48, 48);
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    polygon(
      shard,
      [
        [cx - ux * 4, cy - uy * 4],
        [cx - uy * 2, cy + ux * 2],
        [cx + ux * 4, cy + uy * 4],
        [cx + uy * 2, cy - ux * 2],
      ],
      1,
    );
    layers(shard, p, FROST);
    if (fade) for (let i = 0; i < shard.data.length; i++) if ((i + Math.floor(i / 48)) % 2 === 0) shard.data[i] = 0;
    c.blit(shard, 0, 0);
  }
}

/** Lightning zigzags in the right half of a burst. */
function lightningHalf(c: Canvas, p: Palette, rng: Random, radius: number): void {
  for (const deg of [-70, -25, 20, 65]) {
    const a = (deg * Math.PI) / 180;
    const to = [Math.round(23.5 + Math.cos(a) * radius), Math.round(23.5 + Math.sin(a) * radius)] as const;
    const seed = rng.int(1, 1000);
    zigzag(c, new Random(seed), [24, 24], [to[0], to[1] + 1], p.index(LIGHTNING.rim));
    zigzag(c, new Random(seed), [24, 24], to, p.index(LIGHTNING.core));
  }
}

const BURST_RADIUS = [10, 17, 22] as const;

/** Overload (fire + lightning): flames left, lightning right, 3 frames 48 × 48. */
function overload(p: Palette, frame: number): Canvas {
  const c = new Canvas(48, 48);
  const rng = new Random(7201 + frame);
  const radius = BURST_RADIUS[frame] ?? 22;
  flameHalf(c, p, rng, radius, frame === 2);
  if (frame < 2) lightningHalf(c, p, rng, radius);
  if (frame === 0) c.ellipse(23.5, 23.5, 2.5, 2.5, p.index('base.bone_050'));
  return c;
}

/** Shatter (frost + lightning): ice splinters left, lightning right, 3 frames 48 × 48. */
function shatter(p: Palette, frame: number): Canvas {
  const c = new Canvas(48, 48);
  const rng = new Random(7301 + frame);
  const radius = BURST_RADIUS[frame] ?? 22;
  frostHalf(c, p, rng, radius, frame === 2);
  if (frame < 2) lightningHalf(c, p, rng, radius);
  if (frame === 0) c.ellipse(23.5, 23.5, 2.5, 2.5, p.index(FROST.rim));
  return c;
}

/** Player projectiles and spell effects for `atlas_weapons`. */
export function spellFrames(p: Palette): FrameSpec[] {
  const frames: FrameSpec[] = [];
  for (let i = 0; i < 2; i++) {
    frames.push({ name: `proj_player_bolt_shadow_${nn(i)}`, canvas: bolt(p, SHADOW, i), pivot: CENTER });
    frames.push({ name: `proj_player_bolt_chaos_${nn(i)}`, canvas: chaosShard(p, i), pivot: CENTER });
    frames.push({ name: `proj_player_orb_soul_${nn(i)}`, canvas: soulOrb(p, i), pivot: { x: 10 / 14, y: 0.5 } });
    frames.push({ name: `proj_player_sickle_fire_${nn(i)}`, canvas: sickle(p, i), pivot: CENTER });
    frames.push({ name: `fx_player_lightning_arc_${nn(i)}`, canvas: lightningArc(p, i), pivot: CENTER });
  }
  for (let i = 0; i < 3; i++) {
    frames.push({ name: `fx_reaction_overload_${nn(i)}`, canvas: overload(p, i), pivot: CENTER });
    frames.push({ name: `fx_reaction_shatter_${nn(i)}`, canvas: shatter(p, i), pivot: CENTER });
  }
  return frames;
}
