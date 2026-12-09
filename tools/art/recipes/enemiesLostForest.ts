// Enemies of Region 1, Lost Forest (ENEMY_BOSS_DESIGN.md 3, ART 6.4/6.5): seven enemies and two
// elites, own designs from the region's lore. Form language per role: swarm small and round,
// brute a block, ranged a tall rectangle with a visible emitter, charger a forward wedge, support
// a hovering circle with an attachment. Cold, desaturated bodies (L* 20–55), black outline,
// rim light from the top left; no warm light tones and no signal red outside the eyes in attack
// frames (enemyKit.ts). Frames face right; the pivot is the body centre (enemyKit.bodyPivot).

import type { FrameSpec } from '../core/atlas.ts';
import type { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { at, enemyFrames, leg, polygon, type Eye, type EnemyRecipe, type Painter } from './enemyKit.ts';

export const ENEMY_REGION = 'lost_forest';

const IDLE_BOB = [0, 0, 1, 1] as const;
const RUN_BOB = [0, 1, 1, 0, 1, 1] as const;
const SWARM_RUN_BOB = [0, 1, 0, 1] as const;

const bobOf = (action: string, frame: number, swarm = false): number => {
  if (action === 'idle') return at(IDLE_BOB, frame);
  if (action === 'run') return at(swarm ? SWARM_RUN_BOB : RUN_BOB, frame);
  return 0;
};

/** Shift for wind-up (lean back) and strike (lunge forward). */
const lunge = (windup: number, strike: boolean, back = 1, forward = 2): number => (windup > 0 ? -back : strike ? forward : 0);

// ---------------------------------------------------------------------------------------
// Swarm (16 × 16)
// ---------------------------------------------------------------------------------------

/** Knee-high tangle of roots with a moss-grown animal skull as its head. */
const rootling: Painter = ({ c, p, action, frame, windup, strike }) => {
  const dx = lunge(windup, strike);
  const dy = bobOf(action, frame, true) + (windup > 0 ? 1 : 0);
  const step = action === 'run' ? at([2, 0, -2, 0], frame) : 0;
  const ground = 14;
  for (const [hip, foot] of [
    [5, 3 - step],
    [7, 7 + step],
    [9, 10 - step],
  ] as const) {
    leg(c, p, [hip + dx, 10 + dy], [foot + dx, ground], ['base.rot_600', 'base.rot_600']);
  }
  c.ellipse(7 + dx, 9 + dy, 3.5, 2.5, p.index('base.rot_700'));
  c.ellipse(8 + dx, 10 + dy, 2.5, 1.2, p.index('base.anthracite_800'));
  c.line(4 + dx, 8 + dy, 9 + dx, 11 + dy, p.index('base.rot_600'));
  c.line(5 + dx, 11 + dy, 9 + dx, 7 + dy, p.index('base.anthracite_700'));
  const hx = 10 + dx + (strike ? 1 : 0);
  const hy = 6 + dy;
  c.ellipse(hx, hy, 2, 1.5, p.index('base.ash_600'));
  c.rect(hx + 1, hy + 1, 3, 1, p.index('base.ash_600'));
  if (action === 'attack') c.rect(hx + 1, hy + 3, 3, 1, p.index('base.ash_600'));
  c.set(hx - 1, hy - 2, p.index('base.rot_500'));
  c.set(hx, hy - 2, p.index('base.rot_500'));
  return [
    [hx - 1, hy],
    [hx + 1, hy],
  ];
};

/** Pale will-o'-the-wisp with a flickering face inside; dances in flocks. */
const bogWisp: Painter = ({ c, p, action, frame, windup, strike }) => {
  const cx = 8 + lunge(windup, strike);
  const cy = 9 + (action === 'attack' ? -Math.min(1, windup) : -bobOf(action, frame, true));
  const r = 3.5 + windup * 0.35;
  for (let i = 0; i < 4; i++) c.set(cx - 4 - i, cy + 1 + ((i + frame) % 2), p.index(i < 2 ? 'base.blue_600' : 'base.blue_700'));
  c.ellipse(cx, cy, r, r, p.index('base.blue_700'));
  c.ellipse(cx - 0.5, cy - 0.5, r - 1, r - 1, p.index('base.blue_600'));
  c.ellipse(cx, cy, Math.max(0.6, r - 2.2), Math.max(0.6, r - 2.2), p.index('base.blue_500'));
  const tip = at([0, 1, 0, -1], frame);
  const top = Math.round(cy - r);
  c.line(cx - 1, top, cx - 2 + tip, top - 3, p.index('base.blue_600'));
  c.set(cx - 1, top - 1, p.index('base.blue_500'));
  c.set(cx - 1, cy - 1, p.index('base.ash_500'));
  c.rect(cx, cy + 1, 2, action === 'attack' ? (strike ? 2 : 1) : 1, p.index('base.void'));
  return [
    [cx, cy - 1],
    [cx + 2, cy - 1],
  ];
};

/** Root-wrapped skeleton of a Veyrwald hunter that breaks out of the barrow. */
const barrowSkeleton: Painter = ({ c, p, action, frame, windup, strike }) => {
  const x = 7 + lunge(windup, strike, 1, 1);
  const b = bobOf(action, frame, true);
  const step = action === 'run' ? at([2, 1, -2, -1], frame) : 0;
  const bone = p.index('base.ash_500');
  const boneDark = p.index('base.ash_600');
  c.rect(x - 3, 2 + b, 2, 5, p.index('base.anthracite_700'));
  c.line(x, 10 + b, x - 1 + step, 14, boneDark);
  c.line(x + 1, 10 + b, x + 2 - step, 14, bone);
  c.rect(x - 1, 10 + b, 3, 1, boneDark);
  c.line(x, 6 + b, x, 10 + b, boneDark);
  c.rect(x - 1, 7 + b, 4, 1, bone);
  c.rect(x - 1, 9 + b, 3, 1, bone);
  c.line(x - 2, 8 + b, x + 1, 11 + b, p.index('base.rot_600'));
  c.set(x + 2, 13, p.index('base.rot_600'));
  c.line(x - 1, 7 + b, x - 2, 10 + b, boneDark);
  let hand: Eye = [x + 4, 9 + b];
  if (windup > 0) hand = [x + 2, 6 - windup + b];
  else if (strike) hand = [x + 5, 8 + b];
  c.line(x + 1, 7 + b, hand[0], hand[1], bone);
  c.ellipse(x + 0.5, 3.5 + b, 2.2, 1.8, bone);
  c.rect(x + 1, 5 + b, 2, 1, boneDark);
  return [
    [x, 3 + b],
    [x + 2, 3 + b],
  ];
};

// ---------------------------------------------------------------------------------------
// Standard enemies (24 × 24) and the brute (32 × 32)
// ---------------------------------------------------------------------------------------

/** Blade of an axe at the end of a haft, pointing away from `from` (dark iron, cold edge). */
function axeHead(c: Canvas, p: Palette, from: Eye, to: Eye): void {
  const lx = to[0] - from[0];
  const ly = to[1] - from[1];
  const len = Math.max(1, Math.hypot(lx, ly));
  const dx = lx / len;
  const dy = ly / len;
  // Blade on the perpendicular side that faces forward (right) and up.
  const [nx, ny] = -dy - dx > dy + dx ? [-dy, dx] : [dy, -dx];
  const near: Eye = [to[0] - dx * 3, to[1] - dy * 3];
  const far: Eye = [to[0] + dx * 0.5, to[1] + dy * 0.5];
  const edgeA: Eye = [far[0] + nx * 4 + dx, far[1] + ny * 4 + dy];
  const edgeB: Eye = [near[0] + nx * 4 - dx, near[1] + ny * 4 - dy];
  polygon(c, [near, far, edgeA, edgeB], p.index('base.ash_600'));
  c.line(Math.round(edgeA[0]), Math.round(edgeA[1]), Math.round(edgeB[0]), Math.round(edgeB[1]), p.index('base.ash_500'));
}

/** Giant woodcutter whose skin turned to bark, an axe grown into his hand. */
const hollowWoodsman: Painter = ({ c, p, action, frame, windup, strike }) => {
  const dx = lunge(windup, strike, 1, 1);
  const b = bobOf(action, frame);
  const step = action === 'run' ? at([3, 1, -1, -3, -1, 1], frame) : 0;
  const ground = 30;
  for (const [hip, foot] of [
    [12, 12 - step],
    [18, 18 + step],
  ] as const) {
    leg(c, p, [hip + dx, 22 + b], [foot + dx, ground - 1], ['base.anthracite_600', 'base.anthracite_700'], 4);
    c.rect(foot + dx - 2, ground - 1, 6, 1, p.index('base.anthracite_800'));
  }
  c.line(7 + dx, 10 + b, 6 + dx, 21 + b, p.index('base.anthracite_600'), 2);
  c.rect(8 + dx, 9 + b, 15, 14, p.index('base.anthracite_600'));
  c.rect(9 + dx, 7 + b, 13, 2, p.index('base.anthracite_600'));
  c.rect(8 + dx, 9 + b, 2, 14, p.index('base.anthracite_500'));
  c.rect(21 + dx, 9 + b, 2, 14, p.index('base.anthracite_700'));
  for (const [x0, y0, x1, y1] of [
    [11, 11, 12, 20],
    [15, 13, 15, 21],
    [19, 10, 18, 18],
  ] as const) {
    c.line(x0 + dx, y0 + b, x1 + dx, y1 + b, p.index('base.anthracite_800'));
  }
  c.rect(10 + dx, 7 + b, 3, 1, p.index('base.rot_600'));
  c.rect(17 + dx, 8 + b, 2, 1, p.index('base.rot_800'));
  c.set(9 + dx, 15 + b, p.index('base.rot_600'));
  c.rect(14 + dx, 3 + b, 6, 5, p.index('base.anthracite_500'));
  c.rect(15 + dx, 5 + b, 4, 2, p.index('base.void'));
  // Axe arm: hangs (idle/run), raised behind the head (wind-up), chops forward (strike).
  const shoulder: Eye = [21 + dx, 10 + b];
  let hand: Eye = [24 + dx, 19 + b];
  let end: Eye = [26 + dx, 26 + b];
  if (windup > 0) {
    hand = ([[23, 8], [21, 5], [19, 4]] as const)[windup - 1] ?? [19, 4];
    end = ([[19, 4], [17, 2], [13, 2]] as const)[windup - 1] ?? [13, 2];
  } else if (strike) {
    hand = [25 + dx, 16];
    end = [29 + dx, 23];
  }
  c.line(shoulder[0], shoulder[1], hand[0], hand[1], p.index('base.anthracite_600'), 3);
  c.line(hand[0], hand[1], end[0], end[1], p.index('base.rust_700'));
  axeHead(c, p, hand, end);
  return [
    [16 + dx, 5 + b],
    [18 + dx, 5 + b],
  ];
};

/** Bloated thorn bulb stalking on root legs; the maw on top swells before it spits. */
const thornSpitter: Painter = ({ c, p, action, frame, windup, strike }) => {
  const b = bobOf(action, frame);
  const step = action === 'run' ? at([2, 1, 0, -2, -1, 0], frame) : 0;
  const cx = 11 + (strike ? 1 : 0);
  const cy = 10 + b;
  const swell = windup > 0 ? windup * 0.5 : strike ? -0.5 : action === 'idle' ? at([0, 0, 0.4, 0.4], frame) : 0;
  const rx = 5 + swell;
  const ry = 6 + swell;
  for (const [hip, knee, foot] of [
    [-3, -5, -6 + step],
    [0, 1, -1 - step],
    [3, 5, 5 + step],
  ] as const) {
    c.line(cx + hip, cy + 4, cx + knee, cy + 8, p.index('base.anthracite_700'));
    c.line(cx + knee, cy + 8, cx + foot, 22, p.index('base.rot_800'));
  }
  c.ellipse(cx, cy, rx, ry, p.index('base.rot_700'));
  c.ellipse(cx - 0.5, cy - 0.5, rx - 1, ry - 1, p.index('base.rot_600'));
  c.ellipse(cx - 2, cy - 3, 1.2, 1.5, p.index('base.rot_500'));
  c.line(cx - 3, cy + 3, cx + 1, cy - 3, p.index('base.rot_800'));
  for (const deg of [-150, -115, -70, -25, 20, 70, 115, 160]) {
    const a = (deg * Math.PI) / 180;
    const sx = Math.round(cx + Math.cos(a) * (rx + 0.5));
    const sy = Math.round(cy + Math.sin(a) * (ry + 0.5));
    c.line(sx, sy, Math.round(sx + Math.cos(a) * 2), Math.round(sy + Math.sin(a) * 2), p.index('base.ash_600'));
  }
  const mx = cx + 2;
  const my = Math.round(cy - ry);
  c.rect(mx - 1, my - 1, 4, 2, p.index('base.rot_800'));
  const open = action === 'attack' ? (strike ? 3 : 1 + Math.min(1, windup - 1)) : 1;
  c.rect(mx, my - 1, 2, open, p.index('base.void'));
  return [
    [cx + 3, cy - 1],
    [cx + 3, cy],
  ];
};

/** Emaciated hunting hound with a stag's antlers growing out of its back. */
const antlerHound: Painter = ({ c, p, action, frame, windup, strike }) => {
  const bx = 10 + lunge(windup, strike, 1, 2);
  const by = 13 + bobOf(action, frame) + (windup > 0 ? 1 : 0);
  const ground = 21;
  const back = action === 'run' ? at([-3, -1, 1, 2, 0, -2], frame) : strike ? -4 : 0;
  const front = action === 'run' ? at([3, 1, -1, -2, 0, 2], frame) : strike ? 3 : 0;
  const scrape = windup === 2 ? -1 : 0;
  const far = p.index('base.anthracite_800');
  const near = p.index('base.ash_600');
  c.line(bx - 4, by + 1, bx - 4 + back, ground, far);
  c.line(bx + 4, by + 1, bx + 4 - front, ground, far);
  c.line(bx - 3, by + 1, bx - 3 - back, ground, near);
  c.line(bx + 5, by + 1, bx + 5 + front + scrape, ground - (scrape ? 1 : 0), near);
  c.line(bx - 6, by - 1, bx - 9, by - 3 + (frame % 2), p.index('base.anthracite_700'));
  c.ellipse(bx, by, 6, 2.5, p.index('base.anthracite_600'));
  c.rect(bx - 2, by + 2, 4, 1, 0);
  for (const x of [-1, 1, 3]) c.line(bx + x, by, bx + x, by + 1, p.index('base.anthracite_800'));
  const hx = bx + 8 + (strike ? 1 : 0);
  const hy = windup > 0 ? by + 1 : strike ? by : by - 2;
  c.line(bx + 4, by - 1, hx - 1, hy, p.index('base.anthracite_600'), 2);
  c.ellipse(hx, hy, 2, 1.5, p.index('base.anthracite_600'));
  c.rect(hx + 1, hy, 3, 2, p.index('base.ash_600'));
  if (strike) c.set(hx + 3, hy + 1, 0);
  c.set(hx - 1, hy - 2, p.index('base.anthracite_700'));
  // Antlers from the shoulders, pointing forward: the far one darker.
  const sx = bx + 2;
  const sy = by - 2 + (windup > 0 ? 1 : 0);
  c.line(sx - 1, sy, sx + 1, sy - 5, p.index('base.ash_600'));
  c.line(sx + 1, sy - 5, sx + 4, sy - 7, p.index('base.ash_600'));
  const antler = p.index('base.ash_500');
  c.line(sx, sy, sx + 3, sy - 5, antler);
  c.line(sx + 3, sy - 5, sx + 7, sy - 6, antler);
  c.line(sx + 2, sy - 3, sx + 1, sy - 7, antler);
  c.line(sx + 5, sy - 6, sx + 5, sy - 8, antler);
  return [[hx, hy - 1]];
};

/** Veiled, moth-winged figure that spins threads of fog between the trees. */
const fogWeaver: Painter = ({ c, p, action, frame, windup, strike }) => {
  const cx = 12;
  const cy = 12 - (action === 'idle' ? at([0, 1, 1, 0], frame) : action === 'run' ? at([0, 1, 1, 0, -1, -1], frame) : 1);
  const flap = action === 'attack' ? (strike ? -1 : windup - 1) : at([0, 1, 2, 1], frame);
  const wingRy = 4.5 - flap * 0.7;
  c.ellipse(cx + 4, cy - 3, 3, wingRy, p.index('base.violet_800'));
  c.ellipse(cx - 5, cy - 2, 3.5, wingRy, p.index('base.violet_700'));
  c.set(cx - 5, cy - 2, p.index('base.ash_600'));
  c.set(cx - 5, cy - 1, p.index('base.anthracite_900'));
  c.set(cx + 4, cy - 3, p.index('base.anthracite_900'));
  const thread = p.index('region.lost_forest.particle');
  const reach = action === 'attack' ? 2 + (strike ? 3 : windup) : 0;
  c.line(cx + 2, cy + 1, cx + 6 + reach, cy + 5 - (reach >> 1) + (frame % 2), thread);
  c.line(cx - 2, cy + 1, cx - 6 - reach, cy + 6 - (reach >> 1), thread);
  c.ellipse(cx, cy + 1, 2.5, 5, p.index('base.ash_600'));
  c.ellipse(cx + 1, cy + 2, 1.5, 3.5, p.index('base.anthracite_600'));
  for (let x = cx - 2; x <= cx + 2; x++) if ((x + frame) % 2 === 0) c.set(x, cy + 7, p.index('base.ash_600'));
  c.ellipse(cx + 0.5, cy - 4, 2.5, 2.2, p.index('base.anthracite_700'));
  c.rect(cx + 1, cy - 4, 3, 2, p.index('base.void'));
  return [
    [cx + 1, cy - 4],
    [cx + 3, cy - 4],
  ];
};

// ---------------------------------------------------------------------------------------
// Elites: rotbark_colossus (48 × 48) and wisp_matron (32 × 32), with the violet elite rim
// ---------------------------------------------------------------------------------------

const STUMP_TOP = [6, 3, 1, 4, 2, 0, 3, 5, 4, 2, 1, 3, 6, 4, 2, 0, 1, 3, 5, 2, 4, 6, 3, 7] as const;

/** Walking hollow tree stump; inside it a barrow full of bones glimmers. */
const rotbarkColossus: Painter = ({ c, p, action, frame, windup, strike }) => {
  const dx = strike ? 1 : 0;
  const dy = bobOf(action, frame) - (windup > 0 ? windup : 0) + (strike ? 2 : 0);
  const step = action === 'run' ? at([3, 1, -1, -3, -1, 1], frame) : 0;
  const ground = 46;
  for (const [hip, foot] of [
    [15, 11 - step],
    [20, 19 + step],
    [27, 28 - step],
    [32, 36 + step],
  ] as const) {
    leg(c, p, [hip + dx, 39 + dy], [foot + dx, ground - 1], ['base.anthracite_700', 'base.rot_800'], 3);
  }
  for (let x = 12; x <= 35; x++) {
    const top = 6 + (STUMP_TOP[x - 12] ?? 3) + dy;
    let token = 'base.anthracite_600';
    if (x <= 14) token = 'base.anthracite_500';
    else if (x >= 32) token = 'base.anthracite_700';
    for (let y = top; y <= 40 + dy; y++) c.set(x + dx, y, p.index(token));
    if ((x * 7) % 5 === 0) c.line(x + dx, top + 4, x + dx, 36 + dy, p.index('base.anthracite_800'));
    if ((x * 3) % 4 === 1) c.set(x + dx, top, p.index('base.rot_600'));
  }
  for (let y = 18; y < 38; y += 3) c.set(12 + dx, y + dy, p.index('base.rot_600'));
  // Hollow with the glimmering barrow.
  c.ellipse(24 + dx, 25 + dy, 5, 8, p.index('base.void'));
  c.ellipse(24 + dx, 31 + dy, 4, 2.5, p.index('base.rot_900'));
  c.rect(23 + dx, 27 + dy, 2, 2, p.index('base.ash_500'));
  for (const [x, y] of [
    [21, 30],
    [22, 31],
    [26, 30],
    [27, 31],
  ] as const) {
    c.set(x + dx, y + dy, p.index('base.ash_600'));
  }
  const glow = frame % 2 === 0 ? [[21, 24], [27, 23], [24, 21]] : [[22, 22], [26, 25], [25, 20]];
  for (const [x, y] of glow as [number, number][]) c.set(x + dx, y + dy, p.index('base.rot_300'));
  c.set(24 + dx, 29 + dy, p.index('base.rot_400'));
  // Root arms: hanging, raised (wind-up) or slammed into the ground (strike).
  let left: Eye = [8, 34 + dy];
  let right: Eye = [40, 34 + dy];
  if (windup > 0) {
    left = [7, 15 - windup * 3];
    right = [41, 15 - windup * 3];
  } else if (strike) {
    left = [5, ground - 1];
    right = [43, ground - 1];
  }
  c.line(13 + dx, 17 + dy, left[0], left[1], p.index('base.anthracite_600'), 3);
  c.line(34 + dx, 17 + dy, right[0], right[1], p.index('base.anthracite_700'), 3);
  for (const [hx, hy, dir] of [
    [left[0], left[1], -1],
    [right[0], right[1], 1],
  ] as const) {
    const down = windup > 0 ? -1 : 1;
    c.line(hx, hy, hx + dir * 2, hy + down * 3, p.index('base.rot_800'));
    c.line(hx, hy, hx - dir, hy + down * 3, p.index('base.rot_800'));
  }
  for (const ex of [18, 28]) {
    c.ellipse(ex + 0.5 + dx, 15 + dy, 1.5, 1, p.index('base.void'));
  }
  return [
    [18 + dx, 15 + dy],
    [19 + dx, 15 + dy],
    [28 + dx, 15 + dy],
    [29 + dx, 15 + dy],
  ];
};

/** Gaunt lantern bearer; her lantern is a cage full of will-o'-the-wisps. */
const wispMatron: Painter = ({ c, p, action, frame, windup, strike }) => {
  const x0 = 13;
  const b = bobOf(action, frame);
  const ground = 30;
  for (let y = 9 + b; y < ground; y++) {
    const half = Math.round(2 + (y - 9 - b) * 0.27);
    c.rect(x0 - half, y, half * 2 + 1, 1, p.index('base.violet_600'));
    c.set(x0 + half, y, p.index('base.violet_700'));
    c.set(x0 + half - 1, y, p.index('base.violet_700'));
  }
  for (let x = x0 - 7; x <= x0 + 7; x++) {
    if ((x + frame) % 3 === 0) c.set(x, ground, p.index('base.violet_700'));
    if ((x + frame) % 4 === 0) c.set(x, ground - 1, 0);
  }
  c.rect(x0 - 2, 16 + b, 5, 1, p.index('base.ash_600'));
  c.line(x0 - 2, 10 + b, x0 - 3, 17 + b, p.index('base.ash_600'));
  c.ellipse(x0 + 0.5, 6 + b, 3, 3.5, p.index('base.anthracite_700'));
  c.set(x0 - 3, 3 + b, p.index('base.anthracite_700'));
  c.rect(x0 + 1, 6 + b, 3, 2, p.index('base.void'));
  let hand: Eye = [x0 + 6, 13 + b];
  if (windup > 0) hand = [x0 + 6, 12 - windup * 2];
  else if (strike) hand = [x0 + 8, 10];
  c.line(x0 + 2, 10 + b, hand[0], hand[1], p.index('base.ash_600'));
  const tip: Eye = [hand[0] + 2, hand[1] - 4];
  c.line(hand[0], hand[1], tip[0], tip[1], p.index('base.anthracite_800'));
  const lx = tip[0];
  const ly = tip[1] + 1;
  c.rect(lx - 2, ly + 1, 5, 5, p.index('base.blue_800'));
  for (const bx of [-2, 0, 2]) c.line(lx + bx, ly + 1, lx + bx, ly + 5, p.index('base.anthracite_600'));
  c.rect(lx - 1, ly, 3, 1, p.index('base.anthracite_600'));
  c.rect(lx - 2, ly + 6, 5, 1, p.index('base.anthracite_600'));
  const wisps = frame % 2 === 0 ? [[-1, 2], [1, 4]] : [[1, 2], [-1, 4]];
  for (const [wx, wy] of wisps as [number, number][]) c.set(lx + wx, ly + wy, p.index('base.blue_400'));
  if (action === 'attack') {
    c.set(lx - 1, ly + 3, p.index('base.blue_300'));
    c.set(lx + 1, ly + 3, p.index('base.blue_300'));
  }
  return [
    [x0 + 1, 6 + b],
    [x0 + 3, 6 + b],
  ];
};

// ---------------------------------------------------------------------------------------

const STONE = ['base.anthracite_500', 'base.anthracite_600', 'base.anthracite_700', 'base.anthracite_800'] as const;

export const LOST_FOREST_ENEMIES: readonly EnemyRecipe[] = [
  { id: 'rootling', role: 'swarm', elite: false, size: 16, seed: 5001, paint: rootling, rimFrom: ['base.rot_700', 'base.rot_600', 'base.ash_600', 'base.anthracite_700'] },
  { id: 'bog_wisp', role: 'swarm', elite: false, size: 16, seed: 5101, paint: bogWisp, rimFrom: ['base.blue_700', 'base.blue_600'] },
  { id: 'barrow_skeleton', role: 'swarm', elite: false, size: 16, seed: 5201, paint: barrowSkeleton, rimFrom: ['base.ash_600', 'base.anthracite_700'] },
  { id: 'hollow_woodsman', role: 'brute', elite: false, size: 32, seed: 5301, paint: hollowWoodsman, rimFrom: [...STONE, 'base.rot_600'] },
  { id: 'thorn_spitter', role: 'ranged', elite: false, size: 24, seed: 5401, paint: thornSpitter, rimFrom: ['base.rot_700', 'base.rot_600', 'base.ash_600'] },
  { id: 'antler_hound', role: 'charger', elite: false, size: 24, seed: 5501, paint: antlerHound, rimFrom: [...STONE, 'base.ash_600'] },
  { id: 'fog_weaver', role: 'support', elite: false, size: 24, seed: 5601, paint: fogWeaver, rimFrom: ['base.violet_700', 'base.violet_800', 'base.anthracite_700', 'base.ash_600'] },
  { id: 'rotbark_colossus', role: 'brute', elite: true, size: 48, seed: 5701, paint: rotbarkColossus, rimFrom: [...STONE, 'base.rot_600'] },
  { id: 'wisp_matron', role: 'ranged', elite: true, size: 32, seed: 5801, paint: wispMatron, rimFrom: ['base.violet_600', 'base.violet_700', 'base.anthracite_700'] },
];

export function lostForestEnemyFrames(palette: Palette): FrameSpec[] {
  return LOST_FOREST_ENEMIES.flatMap((recipe) => enemyFrames(recipe, palette, ENEMY_REGION));
}
