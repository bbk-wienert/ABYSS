import type { EffectDef } from '@/shared/content';

/*
 * Casts that happen later or outside the combat hit loop: returning sickle
 * waves, `accord` echoes from weapon hits, reaction explosions and bonus hits
 * (queued from `onHit`, which runs inside the combat pipeline). Fixed pool;
 * when it is full the oldest entry is replaced (never grows during a run).
 */

export class PendingCast {
  active = false;
  /** Game seconds until the cast. */
  delay = 0;
  block: EffectDef | null = null;
  originX = 0;
  originY = 0;
  dirX = 1;
  dirY = 0;
  targetId = -1;
  damageFactor = 1;
  order = 0;
}

export interface PendingCastHandler {
  firePending(cast: PendingCast): void;
}

export class PendingCastQueue {
  private readonly items: PendingCast[];
  private counter = 0;
  private readonly scratch = new PendingCast();

  constructor(capacity = 64) {
    this.items = Array.from({ length: capacity }, () => new PendingCast());
  }

  get size(): number {
    let count = 0;
    for (const item of this.items) {
      if (item.active) {
        count += 1;
      }
    }
    return count;
  }

  push(block: EffectDef, delay: number, originX: number, originY: number, dirX: number, dirY: number, targetId: number, damageFactor: number): void {
    let slot: PendingCast | undefined;
    let oldest: PendingCast | undefined;
    for (const item of this.items) {
      if (!item.active) {
        slot = item;
        break;
      }
      if (oldest === undefined || item.order < oldest.order) {
        oldest = item;
      }
    }
    const cast = slot ?? oldest;
    if (cast === undefined) {
      return;
    }
    this.counter += 1;
    cast.active = true;
    cast.delay = delay;
    cast.block = block;
    cast.originX = originX;
    cast.originY = originY;
    cast.dirX = dirX;
    cast.dirY = dirY;
    cast.targetId = targetId;
    cast.damageFactor = damageFactor;
    cast.order = this.counter;
  }

  /** Fires every due cast in queue order. */
  update(dt: number, handler: PendingCastHandler): void {
    for (const item of this.items) {
      if (item.active) {
        item.delay -= dt;
      }
    }
    for (;;) {
      let next: PendingCast | undefined;
      for (const item of this.items) {
        if (item.active && item.delay <= 1e-9 && (next === undefined || item.order < next.order)) {
          next = item;
        }
      }
      if (next === undefined) {
        return;
      }
      // Copy first: the handler may queue new casts into the freed entry.
      const scratch = this.scratch;
      scratch.block = next.block;
      scratch.originX = next.originX;
      scratch.originY = next.originY;
      scratch.dirX = next.dirX;
      scratch.dirY = next.dirY;
      scratch.targetId = next.targetId;
      scratch.damageFactor = next.damageFactor;
      next.active = false;
      next.block = null;
      handler.firePending(scratch);
      scratch.block = null;
    }
  }

  clear(): void {
    for (const item of this.items) {
      item.active = false;
      item.block = null;
    }
  }
}
