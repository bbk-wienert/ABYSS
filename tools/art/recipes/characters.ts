// Player figures of the three start classes (ART 2.4, 2.5, 6.1–6.3). Frame 32 × 32, facing
// right; left is mirrored at runtime (ART A4). Pivot at the feet. Animations: idle 4, run 6,
// dodge 3. Spark outline (`player.outline`) and spark point (`player.core`) on every frame.

import type { FrameSpec } from '../core/atlas.ts';
import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';

export const CLASS_IDS = ['warrior', 'elementalist', 'magic_swordsman'] as const;
export type ClassId = (typeof CLASS_IDS)[number];
export const CHARACTER_ACTIONS = { idle: 4, run: 6, dodge: 3 } as const;
export type CharacterAction = keyof typeof CHARACTER_ACTIONS;

const SIZE = 32;
const FOOT_Y = 30;
/** Bottom centre of the feet. */
export const CHARACTER_PIVOT = { x: 0.5, y: (FOOT_Y + 1) / SIZE } as const;

interface Leg {
  /** Horizontal foot offset from the hip. */
  readonly dx: number;
  /** Foot lift in pixels. */
  readonly lift: number;
}

interface Pose {
  /** Vertical offset of the upper body (positive = down). */
  readonly bob: number;
  /** Hip drop for crouching. */
  readonly crouch: number;
  /** Horizontal lean of the upper body. */
  readonly lean: number;
  readonly far: Leg;
  readonly near: Leg;
  /** Secondary motion of robes and capes (negative = trailing left). */
  readonly sway: number;
  /** Spark glow phase (changes at ≤ 2 Hz at 8 fps, ART 7.1 rule 5). */
  readonly glow: 0 | 1;
  /** Speed streaks behind the figure (dodge). */
  readonly streak: boolean;
}

const RUN_DX = [3, 1, -1, -3, -1, 1] as const;
const RUN_LIFT = [0, 0, 0, 1, 2, 1] as const;

function runLeg(frame: number): Leg {
  const i = ((frame % 6) + 6) % 6;
  return { dx: RUN_DX[i as 0] ?? 0, lift: RUN_LIFT[i as 0] ?? 0 };
}

const POSES: Readonly<Record<CharacterAction, readonly Pose[]>> = {
  idle: [0, 0, 1, 1].map((bob, i) => ({
    bob,
    crouch: 0,
    lean: 0,
    far: { dx: -1, lift: 0 },
    near: { dx: 1, lift: 0 },
    sway: i < 2 ? 0 : -1,
    glow: (i < 2 ? 0 : 1) as 0 | 1,
    streak: false,
  })),
  run: [0, 1, 2, 3, 4, 5].map((i) => ({
    bob: [0, 1, 0, 0, 1, 0][i] ?? 0,
    crouch: 0,
    lean: 0,
    far: runLeg(i + 3),
    near: runLeg(i),
    sway: [-1, -2, -1, -1, -2, -1][i] ?? 0,
    glow: (i < 3 ? 0 : 1) as 0 | 1,
    streak: false,
  })),
  dodge: [
    { bob: 1, crouch: 2, lean: 0, far: { dx: -3, lift: 0 }, near: { dx: 3, lift: 0 }, sway: -1, glow: 1, streak: false },
    { bob: 2, crouch: 3, lean: 2, far: { dx: -6, lift: 1 }, near: { dx: 3, lift: 0 }, sway: -3, glow: 1, streak: true },
    { bob: 1, crouch: 1, lean: 1, far: { dx: -2, lift: 0 }, near: { dx: 2, lift: 0 }, sway: -2, glow: 0, streak: false },
  ],
};

interface Ctx {
  readonly c: Canvas;
  readonly p: Palette;
  readonly pose: Pose;
  /** Upper body offset (x, y). */
  readonly ux: number;
  readonly uy: number;
}

type Painter = (ctx: Ctx) => void;

const col = (ctx: Ctx, token: string): number => ctx.p.index(token);

// ---------------------------------------------------------------------------------------
// Shared parts
// ---------------------------------------------------------------------------------------

interface LegColors {
  readonly light: string;
  readonly main: string;
  readonly dark: string;
  readonly boot: string;
  readonly bootLight: string;
}

function drawLeg(ctx: Ctx, hipX: number, leg: Leg, colors: LegColors): void {
  const { c } = ctx;
  const hipY = 24 + ctx.pose.crouch;
  const footY = FOOT_Y - leg.lift;
  const footX = hipX + leg.dx;
  const kneeEnd = footY - 2;
  for (let y = hipY; y <= kneeEnd; y++) {
    const t = kneeEnd === hipY ? 1 : (y - hipY) / (kneeEnd - hipY);
    const x = Math.round(hipX + (footX - hipX) * t);
    c.set(x - 1, y, col(ctx, colors.light));
    c.set(x, y, col(ctx, colors.main));
    c.set(x + 1, y, col(ctx, colors.dark));
  }
  c.rect(footX - 1, footY - 1, 4, 2, col(ctx, colors.boot));
  c.set(footX - 1, footY - 1, col(ctx, colors.bootLight));
  c.set(footX, footY - 1, col(ctx, colors.bootLight));
}

const ARMOR_LEG_FAR: LegColors = {
  light: 'base.anthracite_600',
  main: 'base.anthracite_700',
  dark: 'base.anthracite_800',
  boot: 'base.black',
  bootLight: 'base.anthracite_700',
};
const ARMOR_LEG_NEAR: LegColors = {
  light: 'base.anthracite_500',
  main: 'base.anthracite_600',
  dark: 'base.anthracite_700',
  boot: 'base.anthracite_800',
  bootLight: 'base.anthracite_600',
};

function armoredLegs(ctx: Ctx): void {
  drawLeg(ctx, 14, ctx.pose.far, ARMOR_LEG_FAR);
  drawLeg(ctx, 18, ctx.pose.near, ARMOR_LEG_NEAR);
}

/** Spark point: 1–2 px `player.core` with a small glow (ART 6.1). */
function spark(ctx: Ctx, x: number, y: number, vertical: boolean): void {
  const { c } = ctx;
  const glow = ctx.pose.glow === 1 ? col(ctx, 'player.light') : col(ctx, 'base.spark_300');
  c.set(x, y, col(ctx, 'player.core'));
  if (vertical) {
    c.set(x, y + 1, col(ctx, 'player.core'));
    c.set(x, y - 1, glow);
    c.set(x, y + 2, glow);
  } else {
    c.set(x - 1, y, glow);
    c.set(x + 1, y, glow);
  }
}

/** Speed streaks behind the figure, drawn after the outline (no spark outline on them). */
function streaks(ctx: Ctx): void {
  if (!ctx.pose.streak) return;
  const { c } = ctx;
  const line = col(ctx, 'base.ash_500');
  const faint = col(ctx, 'base.ash_600');
  for (const [y, x0, len] of [
    [17, 2, 5],
    [21, 1, 6],
    [25, 3, 4],
  ] as const) {
    for (let x = x0; x < x0 + len; x++) {
      if (c.get(x, y) === 0) c.set(x, y, x < x0 + 2 ? faint : line);
    }
  }
}

// ---------------------------------------------------------------------------------------
// Warrior (Way of Steel, trapezoid ▽): open helm with neck guard, round shield,
// large sword, faded tabard, spark heart as a slit in the breastplate.
// ---------------------------------------------------------------------------------------

const WARRIOR_HEAD = [
  '...3332..',
  '..333322.',
  '.2332222.',
  '12ggggggG',
  '1122sks..',
  '1122ssss.',
  '11222tt..',
  '11..22...',
];

const STEEL_LEGEND: Readonly<Record<string, string>> = {
  '1': 'base.anthracite_700',
  '2': 'base.anthracite_600',
  '3': 'base.anthracite_500',
  g: 'base.gold_500',
  G: 'base.gold_400',
  d: 'base.gold_700',
  s: 'base.rust_300',
  t: 'base.rust_500',
  k: 'base.black',
};

const warrior: Painter = (ctx) => {
  const { c, ux, uy } = ctx;
  const legend = ctx.p.legend(STEEL_LEGEND);

  // Sword behind the body (≥ 60 % of the body height, ART 6.2), held in the back hand.
  const bx = 9 + ux;
  const by = uy;
  c.rect(bx, 3 + by, 1, 14, col(ctx, 'base.bone_100'));
  c.rect(bx + 1, 3 + by, 1, 14, col(ctx, 'base.ash_500'));
  c.set(bx + 1, 2 + by, col(ctx, 'base.ash_500'));
  c.rect(bx - 2, 17 + by, 6, 1, col(ctx, 'base.gold_500'));
  c.set(bx - 2, 17 + by, col(ctx, 'base.gold_400'));
  c.rect(bx, 18 + by, 2, 3, col(ctx, 'base.rust_700'));
  c.rect(bx, 21 + by, 2, 1, col(ctx, 'base.gold_600'));

  armoredLegs(ctx);

  // Torso: broad pauldrons, breastplate, tabard.
  const y0 = 15 + uy;
  c.rect(12 + ux, y0, 9, 6, col(ctx, 'base.anthracite_600'));
  c.rect(12 + ux, y0, 1, 6, col(ctx, 'base.anthracite_500'));
  c.rect(20 + ux, y0, 1, 6, col(ctx, 'base.anthracite_700'));
  c.ellipse(11.5 + ux, y0 + 1, 2.2, 1.6, col(ctx, 'base.anthracite_500'));
  c.rect(10 + ux, y0 + 2, 4, 1, col(ctx, 'base.gold_500'));
  c.ellipse(20.5 + ux, y0 + 1, 2.2, 1.6, col(ctx, 'base.anthracite_600'));
  c.rect(19 + ux, y0 + 2, 4, 1, col(ctx, 'base.gold_600'));
  c.rect(10 + ux, y0 + 3, 2, 2, col(ctx, 'base.anthracite_700'));
  c.rect(10 + ux, y0 + 3, 1, 2, col(ctx, 'base.anthracite_600'));
  // Tabard and belt.
  c.rect(13 + ux, y0 + 5, 7, 1, col(ctx, 'base.gold_500'));
  c.rect(13 + ux, y0 + 6, 7, 3, col(ctx, 'base.blood_700'));
  c.rect(13 + ux, y0 + 6, 1, 3, col(ctx, 'base.blood_600'));
  c.rect(18 + ux, y0 + 6, 2, 3, col(ctx, 'base.blood_800'));
  c.set(16 + ux, y0 + 7, col(ctx, 'base.gold_700'));
  // Back gauntlet on the sword grip.
  c.rect(bx - 1, 18 + by, 3, 2, col(ctx, 'base.anthracite_500'));

  c.grid(12 + ux, 7 + uy, WARRIOR_HEAD, legend);
  spark(ctx, 16 + ux, y0 + 2, true);

  // Round shield in front (blood field, gold rim and boss).
  const sx = 22.5 + ux;
  const sy = 19 + uy;
  c.ellipse(sx, sy, 3.2, 3.6, col(ctx, 'base.gold_600'));
  c.ellipse(sx, sy, 2.3, 2.7, col(ctx, 'base.blood_700'));
  c.ellipse(sx - 0.8, sy - 1, 1.2, 1.2, col(ctx, 'base.blood_600'));
  c.set(Math.round(sx), sy, col(ctx, 'base.gold_400'));
  c.set(Math.round(sx) - 3, sy - 2, col(ctx, 'base.gold_400'));
};

// ---------------------------------------------------------------------------------------
// Elementalist (Arcane Power, triangle △): pointed hood with high collar, wide robe with
// secondary motion, staff with three floating element stones; spark in the staff focus.
// ---------------------------------------------------------------------------------------

const ELEMENTALIST_HEAD = [
  '....2....',
  '...22....',
  '..2322...',
  '.233221..',
  '.2322211.',
  '12221ss..',
  '1221sks..',
  '1221sss..',
  '11221t...',
];

const ARCANE_LEGEND: Readonly<Record<string, string>> = {
  '1': 'base.blue_900',
  '2': 'base.blue_800',
  '3': 'base.blue_700',
  s: 'base.rust_300',
  t: 'base.rust_500',
  k: 'base.black',
};

const elementalist: Painter = (ctx) => {
  const { c, ux, uy, pose } = ctx;
  const legend = ctx.p.legend(ARCANE_LEGEND);

  // Feet peeking out under the robe.
  for (const [hip, leg, boot] of [
    [14, pose.far, 'base.black'],
    [18, pose.near, 'base.anthracite_800'],
  ] as const) {
    const fx = hip + Math.round(leg.dx * 0.7);
    c.rect(fx - 1, FOOT_Y - leg.lift - 1, 3, 2, col(ctx, boot));
  }

  // Robe: trapezoid from the shoulders to the hem, hem trails with `sway`.
  const top = 14 + uy;
  const hem = FOOT_Y - 1;
  for (let y = top; y <= hem; y++) {
    const t = (y - top) / (hem - top);
    const shift = Math.round(pose.sway * t * t) + Math.round(ux * (1 - t));
    const half = 3 + t * 5.2;
    const left = Math.round(16 - half) + shift;
    const right = Math.round(16 + half) + shift;
    for (let x = left; x <= right; x++) {
      let token = 'base.blue_800';
      if (x <= left + 1) token = 'base.blue_700';
      else if (x >= right - 1) token = 'base.blue_900';
      else if (x === 16 + shift + 1) token = 'base.blue_900';
      c.set(x, y, col(ctx, token));
    }
    if (y === hem || y === hem - 1) {
      for (let x = left; x <= right; x++) c.set(x, y, col(ctx, y === hem ? 'base.gold_700' : 'base.gold_600'));
    }
  }
  // Sash and collar.
  c.rect(13 + ux, 19 + uy, 7, 1, col(ctx, 'base.gold_600'));
  c.rect(12 + ux, 14 + uy, 2, 3, col(ctx, 'base.anthracite_600'));
  c.rect(12 + ux, 12 + uy, 1, 2, col(ctx, 'base.anthracite_600'));

  c.grid(11 + ux, 6 + uy, ELEMENTALIST_HEAD, legend);

  // Staff in the front hand.
  const sx = 23 + ux;
  const sy = uy;
  c.rect(sx, 6 + sy, 1, 24 - sy, col(ctx, 'base.rust_500'));
  c.rect(sx + 1, 6 + sy, 1, 24 - sy, col(ctx, 'base.rust_700'));
  c.rect(sx - 1, 4 + sy, 4, 2, col(ctx, 'base.gold_600'));
  c.set(sx - 1, 3 + sy, col(ctx, 'base.gold_500'));
  c.set(sx + 2, 3 + sy, col(ctx, 'base.gold_700'));
  // Hand.
  c.rect(sx - 1, 18 + sy, 3, 2, col(ctx, 'base.rust_300'));
  c.set(sx + 1, 19 + sy, col(ctx, 'base.rust_500'));
  // Sleeve from the shoulder to the hand.
  c.line(19 + ux, 15 + uy, sx - 1, 17 + uy, col(ctx, 'base.blue_700'), 2);

  spark(ctx, sx, 3 + sy, false);

  // Three floating element stones (fire, frost, lightning) – drawn after the outline.
};

function elementStones(ctx: Ctx): void {
  const { c, ux, uy, pose } = ctx;
  const sx = 23 + ux;
  const lift = pose.glow;
  const stones: readonly [number, number, string, string][] = [
    [sx - 4, 2 + uy - lift, 'damage.fire', 'base.ember_700'],
    [sx + 3, 3 + uy + lift - 1, 'damage.frost', 'base.blue_500'],
    [sx, uy - 1 + lift, 'damage.lightning', 'base.gold_500'],
  ];
  const outline = col(ctx, 'player.outline');
  for (const [x, y, light, dark] of stones) {
    const top = Math.max(y, 0);
    for (const [ox, oy] of [
      [-1, 0],
      [2, 0],
      [-1, 1],
      [2, 1],
      [0, -1],
      [1, -1],
      [0, 2],
      [1, 2],
    ] as const) {
      if (c.get(x + ox, top + oy) === 0) c.set(x + ox, top + oy, outline);
    }
    c.set(x, top, col(ctx, light));
    c.set(x + 1, top, col(ctx, light));
    c.set(x, top + 1, col(ctx, light));
    c.set(x + 1, top + 1, col(ctx, dark));
  }
}

// ---------------------------------------------------------------------------------------
// Magic Swordsman (Union, diamond ◇): back side half plate with a large pauldron, front
// side robe; blade with an element groove; spark in the pommel.
// ---------------------------------------------------------------------------------------

const SWORDSMAN_HEAD = [
  '..kkkk..',
  '.kkkkkk.',
  'kkkkssk.',
  'kkkssks.',
  '.kksssss',
  '.k2ssss.',
  '..22tt..',
];

const UNION_LEGEND: Readonly<Record<string, string>> = {
  k: 'base.anthracite_800',
  '2': 'base.anthracite_600',
  s: 'base.rust_300',
  t: 'base.rust_500',
};

const magicSwordsman: Painter = (ctx) => {
  const { c, ux, uy, pose } = ctx;
  const legend = ctx.p.legend(UNION_LEGEND);

  drawLeg(ctx, 14, pose.far, ARMOR_LEG_FAR);
  drawLeg(ctx, 18, pose.near, {
    light: 'base.violet_600',
    main: 'base.violet_700',
    dark: 'base.violet_800',
    boot: 'base.anthracite_800',
    bootLight: 'base.anthracite_600',
  });

  // Cloth skirt to the knees (diamond: widest at the hips).
  const y0 = 15 + uy;
  for (let y = y0 + 5; y <= 26 + uy; y++) {
    const t = (y - (y0 + 5)) / (26 + uy - (y0 + 5));
    const shift = Math.round(pose.sway * t);
    const left = 12 + ux + shift - Math.round(t * 1);
    const right = 21 + ux + shift - Math.round(t * 2);
    for (let x = left; x <= right; x++) {
      const token = x < 16 + ux + shift ? 'base.anthracite_700' : x >= right - 1 ? 'base.violet_800' : 'base.violet_700';
      c.set(x, y, col(ctx, token));
    }
  }

  // Torso: back half plate, front half robe.
  c.rect(12 + ux, y0, 4, 6, col(ctx, 'base.anthracite_600'));
  c.rect(12 + ux, y0, 1, 6, col(ctx, 'base.anthracite_500'));
  c.rect(16 + ux, y0, 5, 6, col(ctx, 'base.violet_700'));
  c.rect(20 + ux, y0, 1, 6, col(ctx, 'base.violet_800'));
  c.line(16 + ux, y0, 19 + ux, y0 + 5, col(ctx, 'base.gold_600'));
  c.rect(12 + ux, y0 + 5, 9, 1, col(ctx, 'base.rust_700'));
  // Large pauldron on the back shoulder.
  c.ellipse(11.5 + ux, y0 + 1, 3, 2.2, col(ctx, 'base.anthracite_600'));
  c.ellipse(11 + ux, y0, 1.6, 1.1, col(ctx, 'base.anthracite_500'));
  c.rect(9 + ux, y0 + 3, 6, 1, col(ctx, 'base.gold_500'));
  // Front arm (cloth sleeve) reaching to the sword hand.
  c.rect(20 + ux, y0 + 1, 2, 3, col(ctx, 'base.violet_600'));

  c.grid(12 + ux, 8 + uy, SWORDSMAN_HEAD, legend);

  // Blade pointing forward and down from the front hand.
  const hx = 22 + ux;
  const hy = 19 + uy;
  c.rect(hx - 1, hy - 2, 1, 4, col(ctx, 'base.gold_500'));
  c.line(hx, hy, hx + 7, hy + 7, col(ctx, 'base.bone_100'));
  c.line(hx + 1, hy, hx + 7, hy + 6, col(ctx, 'base.ash_500'));
  const groove = ['damage.fire', 'damage.frost', 'damage.lightning'] as const;
  for (let i = 0; i < 3; i++) c.set(hx + 2 + i * 2, hy + 2 + i * 2, col(ctx, groove[i] ?? 'damage.frost'));
  c.rect(hx - 1, hy - 1, 2, 2, col(ctx, 'base.rust_300'));
  spark(ctx, hx - 2, hy - 2, false);
};

// ---------------------------------------------------------------------------------------

const PAINTERS: Readonly<Record<ClassId, { body: Painter; after?: Painter }>> = {
  warrior: { body: warrior },
  elementalist: { body: elementalist, after: elementStones },
  magic_swordsman: { body: magicSwordsman },
};

export function characterFrameName(classId: ClassId, action: CharacterAction, frame: number): string {
  return `char_${classId}_${action}_${String(frame).padStart(2, '0')}`;
}

export function characterFrames(palette: Palette, classId: ClassId): FrameSpec[] {
  const painter = PAINTERS[classId];
  const frames: FrameSpec[] = [];
  for (const action of Object.keys(CHARACTER_ACTIONS) as CharacterAction[]) {
    POSES[action].forEach((pose, i) => {
      const c = new Canvas(SIZE, SIZE);
      const ctx: Ctx = { c, p: palette, pose, ux: pose.lean, uy: pose.bob + pose.crouch };
      painter.body(ctx);
      c.outline(palette.index('player.outline'));
      painter.after?.(ctx);
      streaks(ctx);
      frames.push({ name: characterFrameName(classId, action, i), canvas: c, pivot: CHARACTER_PIVOT });
    });
  }
  return frames;
}
