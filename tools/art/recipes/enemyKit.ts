// Shared enemy pipeline (ART 6.4, 6.5, 2.5, 7.4): painters draw the body of one pose; the kit
// adds the regional rim light (top left), the black outline, the elite rim (`violet_300`) and
// the eyes last, so they stay on top. Eyes are cold (`rim_light`) at rest and glow in
// `danger.rim` in attack frames (ART 6.4: red eyes are the enemies' exclusive attack signal).
// Death frames crumble the idle pose into ash (ART 7.4: enemies decay, nothing stays behind).

import type { FrameSpec, Pivot } from '../core/atlas.ts';
import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { Random } from '../core/random.ts';

export type EnemyAction = 'idle' | 'run' | 'attack' | 'death';
export type EnemyRole = 'swarm' | 'brute' | 'ranged' | 'charger' | 'support';

/** Frame counts (task D2, ART 2.5): idle 4, run 6 (swarm 4), attack 4 (wind-up 3 + strike 1), death 4. */
export const ENEMY_FRAME_COUNTS = { idle: 4, run: 6, swarmRun: 4, attack: 4, death: 4 } as const;
/** Attack frames 00–02 are the wind-up pose, 03 is the strike. */
export const ATTACK_WINDUP_FRAMES = 3;

export interface PaintCtx {
  readonly c: Canvas;
  readonly p: Palette;
  readonly action: Exclude<EnemyAction, 'death'>;
  readonly frame: number;
  readonly count: number;
  /** Attack: 1, 2, 3 during the wind-up, 0 on the strike frame; otherwise 0. */
  readonly windup: number;
  /** Attack strike frame. */
  readonly strike: boolean;
}

export type Eye = readonly [number, number];

/** Draws the body of one pose and returns the eye pixels (≤ 4, ART 6.4). */
export type Painter = (ctx: PaintCtx) => readonly Eye[];

export interface EnemyRecipe {
  readonly id: string;
  readonly role: EnemyRole;
  readonly elite: boolean;
  /** Square frame size in art pixels (ART 2.4). */
  readonly size: number;
  /** Body tokens that receive the rim light where their top or left neighbour is empty. */
  readonly rimFrom: readonly string[];
  readonly paint: Painter;
  readonly seed: number;
}

export const nn = (i: number): string => String(i).padStart(2, '0');

const RIM = 'region.lost_forest.rim_light';
const ASH = ['region.lost_forest.particle', 'base.ash_600', 'base.anthracite_800'] as const;

/**
 * Regional rim light from the top left (ART 5.1, 6.4), only on edges with body behind them:
 * 1-px limbs, tails and antlers keep their colour instead of turning into bright lines.
 */
function rimLight(c: Canvas, from: ReadonlySet<number>, color: number): void {
  const hits: number[] = [];
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (!from.has(c.get(x, y))) continue;
      const top = c.get(x, y - 1) === 0 && c.get(x, y + 1) !== 0 && c.get(x, y + 2) !== 0;
      const left = c.get(x - 1, y) === 0 && c.get(x + 1, y) !== 0 && c.get(x + 2, y) !== 0;
      if (top || left) hits.push(y * c.width + x);
    }
  }
  for (const i of hits) c.data[i] = color;
}

function pose(recipe: EnemyRecipe, p: Palette, action: PaintCtx['action'], frame: number, count: number, eyesLit: boolean): Canvas {
  const c = new Canvas(recipe.size, recipe.size);
  const windup = action === 'attack' && frame < ATTACK_WINDUP_FRAMES ? frame + 1 : 0;
  const strike = action === 'attack' && frame >= ATTACK_WINDUP_FRAMES;
  const eyes = recipe.paint({ c, p, action, frame, count, windup, strike });
  rimLight(c, new Set(recipe.rimFrom.map((t) => p.index(t))), p.index(RIM));
  c.outline(p.index('base.black'));
  if (recipe.elite) c.outline(p.index('base.violet_300'));
  if (eyesLit) {
    const eye = p.index(action === 'attack' ? 'danger.rim' : RIM);
    for (const [x, y] of eyes.slice(0, 4)) c.set(x, y, eye);
  }
  return c;
}

/** Pivot at the centre of the idle body: the renderer centres enemies on their collision circle. */
export function bodyPivot(c: Canvas): Pivot {
  let minX = c.width;
  let minY = c.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (c.get(x, y) === 0) continue;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  const half = (a: number, b: number): number => (a + b + 1) / 2;
  return { x: half(minX, maxX) / c.width, y: half(minY, maxY) / c.height };
}

/** Crumbles a finished pose into ash: the top goes first, the rest sinks and greys (ART 7.4). */
function crumble(source: Canvas, p: Palette, frame: number, rng: Random): Canvas {
  const c = new Canvas(source.width, source.height);
  const ash = ASH.map((t) => p.index(t));
  const progress = (frame + 1) / 4;
  let top = source.height;
  let bottom = 0;
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      if (source.get(x, y) !== 0) {
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  }
  const span = Math.max(1, bottom - top);
  const sink = frame * Math.max(1, Math.round(span / 10));
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      const color = source.get(x, y);
      const roll = rng.next();
      if (color === 0) continue;
      const height = (bottom - y) / span; // 0 = feet, 1 = head
      const gone = roll < progress * (0.55 + 0.6 * height) - 0.15;
      if (gone) {
        // Some lost pixels fall as ash flakes.
        if (roll > progress * 0.75 && frame < 3) c.set(x + rng.int(-1, 1), Math.min(bottom, y + sink + 1 + frame * 2), rng.pick(ash));
        continue;
      }
      const grey = frame >= 1 && rng.chance(0.35 + progress * 0.5);
      c.set(x, Math.min(bottom, y + sink), grey ? rng.pick(ash) : color);
    }
  }
  return c;
}

/**
 * All frames of one enemy: `enemy_<region>_<id>_{idle,run,attack}_NN` and, except for swarm
 * enemies (shared `fx_enemy_ash_death`, ART 2.5), `_death_NN`. One pivot per enemy so the
 * animations do not jitter.
 */
export function enemyFrames(recipe: EnemyRecipe, p: Palette, region: string): FrameSpec[] {
  const prefix = `enemy_${region}_${recipe.id}`;
  const swarm = recipe.role === 'swarm';
  const idle0 = pose(recipe, p, 'idle', 0, ENEMY_FRAME_COUNTS.idle, true);
  const pivot = bodyPivot(idle0);
  const frames: FrameSpec[] = [];
  const actions: readonly [PaintCtx['action'], number][] = [
    ['idle', ENEMY_FRAME_COUNTS.idle],
    ['run', swarm ? ENEMY_FRAME_COUNTS.swarmRun : ENEMY_FRAME_COUNTS.run],
    ['attack', ENEMY_FRAME_COUNTS.attack],
  ];
  for (const [action, count] of actions) {
    for (let i = 0; i < count; i++) {
      frames.push({ name: `${prefix}_${action}_${nn(i)}`, canvas: pose(recipe, p, action, i, count, true), pivot });
    }
  }
  if (!swarm) {
    const dead = pose(recipe, p, 'idle', 0, ENEMY_FRAME_COUNTS.idle, false);
    const rng = new Random(recipe.seed);
    for (let i = 0; i < ENEMY_FRAME_COUNTS.death; i++) {
      frames.push({ name: `${prefix}_death_${nn(i)}`, canvas: crumble(dead, p, i, rng), pivot });
    }
  }
  return frames;
}

// ---------------------------------------------------------------------------------------
// Small drawing helpers shared by the painters
// ---------------------------------------------------------------------------------------

/** Pixel offset per frame from a table (wraps). */
export const at = (table: readonly number[], frame: number): number => table[frame % table.length] ?? 0;

/** Filled polygon (pixel centres inside the outline, even-odd rule). */
export function polygon(c: Canvas, points: readonly Eye[], color: number): void {
  const ys = points.map(([, y]) => y);
  const xs = points.map(([x]) => x);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i] ?? [0, 0];
        const [xj, yj] = points[j] ?? [0, 0];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) c.set(x, y, color);
    }
  }
}

/** Leg from hip to foot, `width` pixels, light left edge and dark right edge. */
export function leg(c: Canvas, p: Palette, hip: Eye, foot: Eye, tokens: readonly [string, string], width = 1): void {
  c.line(hip[0], hip[1], foot[0], foot[1], p.index(tokens[0]), width);
  if (width > 1) c.line(hip[0] + width - 1, hip[1], foot[0] + width - 1, foot[1], p.index(tokens[1]));
}
