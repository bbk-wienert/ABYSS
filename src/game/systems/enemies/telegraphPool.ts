import type { MarkerShape } from './enemyTypes';

/*
 * Ground markers of enemy attacks and in-sight spawns (ENEMY_BOSS_DESIGN.md
 * 1.3, ART_DIRECTION.md 7.5) in a fixed structure-of-arrays pool. The logic
 * owns duration and progress (the fill reaches 100 % exactly at the hit);
 * renderers only read. At most `capacity` markers (64): a normal enemy whose
 * marker does not fit postpones its attack, it never attacks without one.
 */

export const MARKER_STATE = { free: 0, active: 1, fading: 2 } as const;

export class TelegraphPool {
  readonly capacity: number;
  readonly state: Uint8Array;
  readonly shape: Uint8Array;
  /** `TELEGRAPH_CLASS_INDEX` (minor 0, major 1, critical 2). */
  readonly telegraphClass: Uint8Array;
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly dirX: Float64Array;
  readonly dirY: Float64Array;
  /** Circle radius, cone range, line length. */
  readonly length: Float64Array;
  /** Cone angle in degrees, line width. */
  readonly width: Float64Array;
  readonly duration: Float64Array;
  readonly elapsed: Float64Array;
  readonly fadeLeft: Float64Array;
  /** Enemy pool slot that owns the marker. */
  readonly owner: Int32Array;
  /** A sound was played for this marker (tick cue and voice count). */
  readonly sounding: Uint8Array;
  /** The tick cue was already sent. */
  readonly ticked: Uint8Array;
  /** Increments on every acquire, so renderers can detect reuse. */
  readonly generation: Uint32Array;
  private readonly freeList: Int32Array;
  private freeCount: number;
  private fadeDuration = 0.2;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.state = new Uint8Array(capacity);
    this.shape = new Uint8Array(capacity);
    this.telegraphClass = new Uint8Array(capacity);
    this.x = new Float64Array(capacity);
    this.y = new Float64Array(capacity);
    this.dirX = new Float64Array(capacity);
    this.dirY = new Float64Array(capacity);
    this.length = new Float64Array(capacity);
    this.width = new Float64Array(capacity);
    this.duration = new Float64Array(capacity);
    this.elapsed = new Float64Array(capacity);
    this.fadeLeft = new Float64Array(capacity);
    this.owner = new Int32Array(capacity).fill(-1);
    this.sounding = new Uint8Array(capacity);
    this.ticked = new Uint8Array(capacity);
    this.generation = new Uint32Array(capacity);
    this.freeList = new Int32Array(capacity);
    for (let index = 0; index < capacity; index += 1) {
      this.freeList[index] = capacity - 1 - index;
    }
    this.freeCount = capacity;
  }

  /** Markers in use (active and fading). */
  get usedCount(): number {
    return this.capacity - this.freeCount;
  }

  get freeSlots(): number {
    return this.freeCount;
  }

  setFadeDuration(seconds: number): void {
    this.fadeDuration = seconds;
  }

  /** Starts a marker; returns its slot or -1 when the budget is used up. */
  acquire(
    owner: number,
    shape: MarkerShape,
    telegraphClass: number,
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    length: number,
    width: number,
    duration: number,
  ): number {
    if (this.freeCount === 0) {
      return -1;
    }
    this.freeCount -= 1;
    const slot = this.freeList[this.freeCount] ?? -1;
    this.state[slot] = MARKER_STATE.active;
    this.shape[slot] = shape;
    this.telegraphClass[slot] = telegraphClass;
    this.x[slot] = x;
    this.y[slot] = y;
    this.dirX[slot] = dirX;
    this.dirY[slot] = dirY;
    this.length[slot] = length;
    this.width[slot] = width;
    this.duration[slot] = duration;
    this.elapsed[slot] = 0;
    this.fadeLeft[slot] = 0;
    this.owner[slot] = owner;
    this.sounding[slot] = 0;
    this.ticked[slot] = 0;
    this.generation[slot] = ((this.generation[slot] ?? 0) + 1) >>> 0;
    return slot;
  }

  /** Fill 0 … 1 (1 = the attack releases now). */
  progress(slot: number): number {
    const duration = this.duration[slot] ?? 0;
    return duration > 0 ? Math.min(1, (this.elapsed[slot] ?? 0) / duration) : 1;
  }

  remaining(slot: number): number {
    return Math.max(0, (this.duration[slot] ?? 0) - (this.elapsed[slot] ?? 0));
  }

  /** Cancelled telegraph (stun, death): the marker fades out visibly (ENEMY 1.3.5). */
  cancel(slot: number): void {
    if (slot < 0 || slot >= this.capacity || this.state[slot] !== MARKER_STATE.active) {
      return;
    }
    this.state[slot] = MARKER_STATE.fading;
    this.fadeLeft[slot] = this.fadeDuration;
    this.owner[slot] = -1;
  }

  /** The attack released: the marker is freed (the renderer shows the flash from its own state). */
  release(slot: number): void {
    if (slot < 0 || slot >= this.capacity || this.state[slot] === MARKER_STATE.free) {
      return;
    }
    this.state[slot] = MARKER_STATE.free;
    this.owner[slot] = -1;
    this.freeList[this.freeCount] = slot;
    this.freeCount += 1;
  }

  /** Advances active fills and fades (game time). */
  update(dt: number): void {
    for (let slot = 0; slot < this.capacity; slot += 1) {
      const state = this.state[slot];
      if (state === MARKER_STATE.active) {
        this.elapsed[slot] = (this.elapsed[slot] ?? 0) + dt;
      } else if (state === MARKER_STATE.fading) {
        const left = (this.fadeLeft[slot] ?? 0) - dt;
        this.fadeLeft[slot] = left;
        if (left <= 0) {
          this.release(slot);
        }
      }
    }
  }

  clear(): void {
    for (let slot = 0; slot < this.capacity; slot += 1) {
      this.release(slot);
    }
  }
}
