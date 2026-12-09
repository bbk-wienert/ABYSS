// Basic shapes for projectiles, hit effects, a melee arc and shadow blobs (ART 2.4, 7.1,
// 7.2, 7.4). Player projectiles: bright core (L* ≥ 80) and a coloured rim, never signal red.
// Enemy projectiles: dark core, signal red rim and light inner rim (ART 7.1 rule 2).

import type { FrameSpec } from '../core/atlas.ts';
import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';

const CENTER = { x: 0.5, y: 0.5 } as const;
const nn = (i: number): string => String(i).padStart(2, '0');

/** Damage types with basic shapes in M2 (start weapons of the three classes). */
export const EFFECT_DAMAGE_TYPES = ['physical', 'fire', 'frost', 'lightning'] as const;
type DamageType = (typeof EFFECT_DAMAGE_TYPES)[number];

export interface Ramp {
  readonly core: string;
  readonly rim: string;
  readonly shade: string;
}

const RAMPS: Readonly<Record<DamageType, Ramp>> = {
  physical: { core: 'base.bone_050', rim: 'damage.physical', shade: 'base.ash_400' },
  fire: { core: 'base.spark_100', rim: 'damage.fire', shade: 'base.ember_700' },
  frost: { core: 'base.bone_050', rim: 'damage.frost', shade: 'base.blue_500' },
  lightning: { core: 'base.bone_050', rim: 'damage.lightning', shade: 'base.gold_500' },
};

// ---------------------------------------------------------------------------------------
// Player projectiles (atlas_weapons)
// ---------------------------------------------------------------------------------------

export function orb(p: Palette, ramp: Ramp, frame: number): Canvas {
  const c = new Canvas(8, 8);
  c.ellipse(3.5, 3.5, 3, 3, p.index(ramp.shade));
  c.ellipse(3.5, 3.5, 2.4, 2.4, p.index(ramp.rim));
  c.ellipse(3, 3, frame === 0 ? 1.2 : 1, frame === 0 ? 1.2 : 1, p.index(ramp.core));
  return c;
}

/** Elongated bolt flying to the right; rotate at runtime to the flight direction. */
export function bolt(p: Palette, ramp: Ramp, frame: number): Canvas {
  const c = new Canvas(16, 8);
  for (let x = 1; x <= 13; x++) {
    const t = (x - 1) / 12;
    const half = t < 0.75 ? t * 3.2 : (1 - t) * 9.6;
    const r = Math.max(0, Math.min(2.5, half));
    for (let y = 0; y < 8; y++) {
      const d = Math.abs(y - 3.5);
      if (d > r + 0.5) continue;
      let token = ramp.rim;
      if (d > r - 0.5) token = ramp.shade;
      if (d < 1 && t > 0.45) token = ramp.core;
      // Flickering tail: alternate pixels per frame.
      if (t < 0.3 && (x + y + frame) % 2 === 0) continue;
      c.set(x, y, p.index(token));
    }
  }
  return c;
}

/** Melee arc (sword swing), 3 frames: build-up, full arc, fade. Facing right. */
function slash(p: Palette, frame: number): Canvas {
  const c = new Canvas(32, 32);
  const ramp = RAMPS.physical;
  const ARCS: readonly (readonly [number, number])[] = [
    [-1.2, -0.2],
    [-1.4, 1.4],
    [0.2, 1.4],
  ];
  const [from, to] = ARCS[frame] ?? [0, 0];
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = x - 9.5;
      const dy = y - 15.5;
      const r = Math.sqrt(dx * dx + dy * dy);
      const a = Math.atan2(dy, dx);
      if (a < from || a > to) continue;
      const thickness = frame === 1 ? 4 : 3;
      if (r > 18 || r < 18 - thickness) continue;
      let token = ramp.rim;
      if (r > 17) token = ramp.core;
      else if (r < 18 - thickness + 1) token = ramp.shade;
      if (frame === 2 && (x + y) % 2 === 0) continue;
      c.set(x, y, p.index(token));
    }
  }
  return c;
}

function weaponFrames(p: Palette): FrameSpec[] {
  const frames: FrameSpec[] = [];
  for (const type of EFFECT_DAMAGE_TYPES) {
    const ramp = RAMPS[type];
    for (let i = 0; i < 2; i++) {
      frames.push({ name: `proj_player_orb_${type}_${nn(i)}`, canvas: orb(p, ramp, i), pivot: CENTER });
      frames.push({ name: `proj_player_bolt_${type}_${nn(i)}`, canvas: bolt(p, ramp, i), pivot: CENTER });
    }
  }
  for (let i = 0; i < 3; i++) {
    frames.push({ name: `fx_slash_physical_${nn(i)}`, canvas: slash(p, i), pivot: { x: 9.5 / 32, y: 0.5 } });
  }
  return frames;
}

// ---------------------------------------------------------------------------------------
// Core: hit sparks, enemy projectile, shadow blobs (atlas_core)
// ---------------------------------------------------------------------------------------

/** Hit spark in the colour of the damage type, 3 frames: flash, burst, embers (≤ 3 particles). */
function hit(p: Palette, ramp: Ramp, frame: number): Canvas {
  const c = new Canvas(12, 12);
  const core = p.index(ramp.core);
  const rim = p.index(ramp.rim);
  const shade = p.index(ramp.shade);
  if (frame === 0) {
    c.rect(5, 3, 2, 6, rim);
    c.rect(3, 5, 6, 2, rim);
    c.rect(5, 5, 2, 2, core);
    c.set(5, 4, core);
    c.set(4, 5, core);
  } else if (frame === 1) {
    for (const [dx, dy] of [
      [0, -4],
      [0, 4],
      [-4, 0],
      [4, 0],
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ] as const) {
      const diagonal = dx !== 0 && dy !== 0;
      c.set(5 + dx + (dx > 0 ? 1 : 0), 5 + dy + (dy > 0 ? 1 : 0), diagonal ? rim : core);
      c.set(5 + Math.sign(dx) * (Math.abs(dx) - 1) + (dx > 0 ? 1 : 0), 5 + Math.sign(dy) * (Math.abs(dy) - 1) + (dy > 0 ? 1 : 0), diagonal ? shade : rim);
    }
    c.rect(5, 5, 2, 2, rim);
  } else {
    c.set(1, 2, shade);
    c.set(10, 3, rim);
    c.set(3, 10, shade);
  }
  return c;
}

/** Enemy projectile: dark core, inner rim `danger.rim_inner`, outer rim `danger.rim` (ART 7.1). */
function enemyOrb(p: Palette, frame: number): Canvas {
  const c = new Canvas(12, 12);
  c.ellipse(5.5, 5.5, 4.6, 4.6, p.index('danger.rim'));
  c.ellipse(5.5, 5.5, 3.4, 3.4, p.index('danger.rim_inner'));
  c.ellipse(5.5, 5.5, 2.5, 2.5, p.index('danger.core'));
  if (frame === 1) c.set(4, 4, p.index('base.anthracite_600'));
  return c;
}

/** Shadow blob, one sprite per size class, drawn in `void` (opacity token at runtime, ART 2.4). */
function shadow(p: Palette, w: number, h: number): Canvas {
  const c = new Canvas(w, h);
  c.ellipse((w - 1) / 2, (h - 1) / 2, (w - 1) / 2, (h - 1) / 2, p.index('base.void'));
  return c;
}

function coreEffectFrames(p: Palette): FrameSpec[] {
  const frames: FrameSpec[] = [];
  for (const type of EFFECT_DAMAGE_TYPES) {
    for (let i = 0; i < 3; i++) frames.push({ name: `fx_hit_${type}_${nn(i)}`, canvas: hit(p, RAMPS[type], i), pivot: CENTER });
  }
  for (let i = 0; i < 2; i++) frames.push({ name: `proj_enemy_orb_${nn(i)}`, canvas: enemyOrb(p, i), pivot: CENTER });
  for (const [size, w, h] of [
    ['small', 12, 4],
    ['medium', 20, 6],
    ['large', 32, 10],
  ] as const) {
    frames.push({ name: `fx_shadow_${size}_00`, canvas: shadow(p, w, h), pivot: CENTER });
  }
  return frames;
}

export { coreEffectFrames, weaponFrames };
