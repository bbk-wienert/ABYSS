import { ART_ANIMATION_FPS, ENEMY_ANIMATIONS, ENEMY_ATTACK_WINDUP_FRAMES } from '@/data/art';
import { ENEMY_STATE } from '../../systems/enemies/enemyPool';

/*
 * Pure animation rules of the enemy view (no Phaser, unit-tested): which
 * animation group a state shows, frame indices of loops, the attack wind-up
 * (frames 00–02 while telegraphing, hold the last) and strike (03), one-shot
 * deaths, the 2 Hz telegraph rim pulse (ART 7.5) and the fog-wall edge
 * layout. Also the fixed ring of death effects (pooled independently of the
 * logic pool, no allocation per frame).
 */

/** Animation groups of an enemy (frame group names of `ART_FRAMES`). */
export interface EnemyAnimationGroups {
  readonly idle: string;
  readonly run: string;
  readonly attack: string;
  readonly death?: string;
}

/** `ENEMY_ANIMATIONS[id]`, else the `<artKey>_idle|_run|_attack` convention (no death). */
export function enemyAnimationGroups(enemyId: string, artKey: string): EnemyAnimationGroups {
  const known = (ENEMY_ANIMATIONS as Readonly<Record<string, EnemyAnimationGroups | undefined>>)[enemyId];
  return known ?? { idle: `${artKey}_idle`, run: `${artKey}_run`, attack: `${artKey}_attack` };
}

/** Playback rates (ART 2.5): figures 8–12 frames/s, effects 12–20. */
export const ENEMY_RUN_FPS = ART_ANIMATION_FPS.run;
export const ENEMY_IDLE_FPS = ART_ANIMATION_FPS.idle;
/** Wind-up frames 00–02 at the idle rate (0.375 s), then held – shorter than every telegraph (≥ 0.6 s). */
export const ENEMY_WINDUP_FPS = ART_ANIMATION_FPS.idle;
export const ENEMY_DEATH_FPS = ART_ANIMATION_FPS.run;
export const EFFECT_FPS = ART_ANIMATION_FPS.effect;

/** Death playback rate: shared effects (`fx_*`, e.g. the swarm ash) at effect speed, own deaths at figure speed. */
export function deathFps(group: string): number {
  return group.startsWith('fx_') ? EFFECT_FPS : ENEMY_DEATH_FPS;
}

export const ENEMY_ANIM = { run: 0, idle: 1, windup: 2, strike: 3 } as const;
export type EnemyAnim = (typeof ENEMY_ANIM)[keyof typeof ENEMY_ANIM];

/** Animation of a visible (spawning … targetLost) state. */
export function enemyAnimFor(state: number): EnemyAnim {
  switch (state) {
    case ENEMY_STATE.telegraph:
      return ENEMY_ANIM.windup;
    case ENEMY_STATE.attacking:
      return ENEMY_ANIM.strike;
    case ENEMY_STATE.recovering:
    case ENEMY_STATE.disabled:
      return ENEMY_ANIM.idle;
    default:
      return ENEMY_ANIM.run;
  }
}

/** Looping frame; `offset` (e.g. the slot) desynchronises neighbours. */
export function loopFrame(time: number, fps: number, offset: number, count: number): number {
  if (count <= 1) {
    return 0;
  }
  const frame = Math.floor(time * fps + offset) % count;
  return frame < 0 ? frame + count : frame;
}

/** Wind-up while telegraphing: frames 0 … windup−1 from the telegraph start, then the last is held. */
export function windupFrame(elapsed: number, count: number, windup = ENEMY_ATTACK_WINDUP_FRAMES, fps = ENEMY_WINDUP_FPS): number {
  const last = Math.max(0, Math.min(windup, count) - 1);
  return Math.max(0, Math.min(last, Math.floor(Math.max(0, elapsed) * fps)));
}

/** Strike frame while attacking: the first frame after the wind-up (03), clamped to the group. */
export function strikeFrame(count: number, windup = ENEMY_ATTACK_WINDUP_FRAMES): number {
  return Math.max(0, Math.min(windup, count - 1));
}

/** One-shot frame (death); −1 once the animation has finished. */
export function oneShotFrame(elapsed: number, fps: number, count: number): number {
  const frame = Math.floor(Math.max(0, elapsed) * fps);
  return frame >= count ? -1 : frame;
}

/** Telegraph rim pulse (ART 7.5): brightness at most 2 Hz, no blinking; 1 at the marker start. */
export const RIM_PULSE_HZ = 2;
export const RIM_PULSE_MIN = 0.7;

export function rimPulse(elapsed: number): number {
  const wave = 0.5 + 0.5 * Math.cos(elapsed * RIM_PULSE_HZ * Math.PI * 2);
  return RIM_PULSE_MIN + (1 - RIM_PULSE_MIN) * wave;
}

/** Segments of the fog-wall edge around a circle of `radius` (each at most `segmentLength` long). */
export function fogEdgeSegmentCount(radius: number, segmentLength: number): number {
  if (radius <= 0 || segmentLength <= 0) {
    return 0;
  }
  return Math.max(3, Math.ceil((2 * Math.PI * radius) / segmentLength));
}

/**
 * Rotation of an edge segment at angle `angle` (from the centre): the frame's
 * top (fog) points outwards, its bottom (inner edge) towards the centre.
 */
export function fogEdgeRotation(angle: number): number {
  return angle + Math.PI / 2;
}

/**
 * Fixed ring of death effects. `acquire` takes the next entry round-robin –
 * when all are busy, the oldest one is replaced (it is nearly finished).
 */
export class DeathFxRing {
  readonly capacity: number;
  readonly active: Uint8Array;
  /** Visual index (enemy type) and start time (game seconds). */
  readonly visual: Int16Array;
  readonly start: Float64Array;
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly facing: Int8Array;
  /** Last shown frame (−1 = none yet), so the image is only touched on a frame change. */
  readonly shownFrame: Int16Array;
  private next = 0;
  private activeTotal = 0;

  constructor(capacity: number) {
    this.capacity = Math.max(1, Math.floor(capacity));
    this.active = new Uint8Array(this.capacity);
    this.visual = new Int16Array(this.capacity);
    this.start = new Float64Array(this.capacity);
    this.x = new Float64Array(this.capacity);
    this.y = new Float64Array(this.capacity);
    this.facing = new Int8Array(this.capacity);
    this.shownFrame = new Int16Array(this.capacity).fill(-1);
  }

  get activeCount(): number {
    return this.activeTotal;
  }

  acquire(visual: number, x: number, y: number, facing: number, start: number): number {
    const index = this.next;
    this.next = (index + 1) % this.capacity;
    if (this.active[index] !== 1) {
      this.activeTotal += 1;
    }
    this.active[index] = 1;
    this.visual[index] = visual;
    this.x[index] = x;
    this.y[index] = y;
    this.facing[index] = facing < 0 ? -1 : 1;
    this.start[index] = start;
    this.shownFrame[index] = -1;
    return index;
  }

  release(index: number): void {
    if (this.active[index] === 1) {
      this.active[index] = 0;
      this.activeTotal -= 1;
    }
  }

  clear(): void {
    this.active.fill(0);
    this.activeTotal = 0;
  }
}
