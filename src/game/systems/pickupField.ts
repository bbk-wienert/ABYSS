import type { EssenceRules, MagnetRules } from '@/shared/content';
import { findMergeTarget } from './progression/essence';
import { attractOrb, stepMagnetOrb, type MagnetOrb } from './progression/magnet';

/*
 * Pickups on the ground (PROGRESSION 2.1): essence orbs with magnet and
 * merging, plus heal vials, spark lures and lightshards from bonus drops.
 * Pure logic with a fixed pool (no allocation per frame); the renderer reads
 * `slots` and `generation`. Essence is never lost: with a full pool a new
 * orb merges into the nearest essence orb.
 */

export type PickupKind = 'essence' | 'heal_vial' | 'spark_lure' | 'lightshard';

export class PickupSlot implements MagnetOrb {
  readonly index: number;
  active = false;
  kind: PickupKind = 'essence';
  /** Essence value or lightshard count; heal/lure: 1. */
  value = 0;
  x = 0;
  y = 0;
  speed = 0;
  attracted = false;
  /** Increments whenever the slot shows a new pickup or its value changes (renderer refresh). */
  generation = 0;
  /** Position in the dense list of its kind group. */
  listIndex = -1;

  constructor(index: number) {
    this.index = index;
  }
}

/** Receives collected pickups (the run core credits them). */
export interface PickupSink {
  collect(kind: PickupKind, value: number, x: number, y: number): void;
}

export class PickupField {
  readonly slots: readonly PickupSlot[];
  /** Dense list of active essence orbs (merge candidates). */
  private readonly essence: PickupSlot[] = [];
  /** Dense list of active other pickups. */
  private readonly others: PickupSlot[] = [];
  private readonly free: PickupSlot[] = [];
  private readonly essenceRules: EssenceRules;
  private readonly magnetRules: MagnetRules;
  private readonly scatter: number;

  constructor(capacity: number, essenceRules: EssenceRules, magnetRules: MagnetRules, scatter = 0) {
    this.slots = Array.from({ length: capacity }, (_, index) => new PickupSlot(index));
    for (let index = capacity - 1; index >= 0; index -= 1) {
      const slot = this.slots[index];
      if (slot !== undefined) {
        this.free.push(slot);
      }
    }
    this.essenceRules = essenceRules;
    this.magnetRules = magnetRules;
    this.scatter = scatter;
  }

  get essenceCount(): number {
    return this.essence.length;
  }

  get activeCount(): number {
    return this.essence.length + this.others.length;
  }

  /** Total essence lying on the ground (tests, victory harvest). */
  get essenceOnGround(): number {
    let sum = 0;
    for (const orb of this.essence) {
      sum += orb.value;
    }
    return sum;
  }

  /**
   * Drops the essence orbs of one kill around (x, y). Above `mergeThreshold`
   * orbs a new orb merges into the nearest one within `mergeRadius`.
   */
  dropEssence(values: readonly number[], x: number, y: number): void {
    const count = values.length;
    for (let index = 0; index < count; index += 1) {
      const value = values[index] ?? 0;
      if (value <= 0) {
        continue;
      }
      const angle = count > 1 ? (index / count) * Math.PI * 2 : 0;
      const radius = count > 1 ? this.scatter : 0;
      this.spawnEssence(value, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
  }

  spawnEssence(value: number, x: number, y: number): void {
    let target = findMergeTarget(this.essence, x, y, this.essenceRules);
    if (target < 0 && this.free.length === 0) {
      target = this.nearestEssence(x, y);
    }
    const merged = target >= 0 ? this.essence[target] : undefined;
    if (merged !== undefined) {
      merged.value += value;
      merged.generation += 1;
      return;
    }
    const slot = this.take();
    if (slot === null) {
      // No essence orb and no free slot: impossible with a non-empty pool, but never lose value.
      return;
    }
    this.place(slot, 'essence', value, x, y);
    slot.listIndex = this.essence.length;
    this.essence.push(slot);
  }

  /** Heal vial, spark lure or lightshard. Dropped when the pool is full. */
  spawnPickup(kind: Exclude<PickupKind, 'essence'>, value: number, x: number, y: number): void {
    const slot = this.take();
    if (slot === null) {
      return;
    }
    this.place(slot, kind, value, x, y);
    slot.listIndex = this.others.length;
    this.others.push(slot);
  }

  /** `spark_lure`, victory harvest: every essence orb flies to the player. */
  attractAllEssence(): void {
    for (const orb of this.essence) {
      attractOrb(orb, this.magnetRules);
    }
  }

  /** Moves attracted pickups and collects the ones that reached the player. */
  step(dt: number, playerX: number, playerY: number, magnetRadius: number, sink: PickupSink): void {
    if (dt <= 0) {
      return;
    }
    this.stepList(this.essence, dt, playerX, playerY, magnetRadius, sink);
    this.stepList(this.others, dt, playerX, playerY, magnetRadius, sink);
  }

  clear(): void {
    for (const slot of this.slots) {
      if (slot.active) {
        slot.active = false;
        slot.generation += 1;
      }
    }
    this.essence.length = 0;
    this.others.length = 0;
    this.free.length = 0;
    for (let index = this.slots.length - 1; index >= 0; index -= 1) {
      const slot = this.slots[index];
      if (slot !== undefined) {
        this.free.push(slot);
      }
    }
  }

  private stepList(list: PickupSlot[], dt: number, px: number, py: number, radius: number, sink: PickupSink): void {
    for (let index = list.length - 1; index >= 0; index -= 1) {
      const slot = list[index];
      if (slot === undefined || !stepMagnetOrb(slot, px, py, radius, dt, this.magnetRules)) {
        continue;
      }
      const { kind, value, x, y } = slot;
      this.remove(list, index);
      sink.collect(kind, value, x, y);
    }
  }

  private remove(list: PickupSlot[], index: number): void {
    const slot = list[index];
    const last = list.pop();
    if (slot === undefined || last === undefined) {
      return;
    }
    if (last !== slot) {
      list[index] = last;
      last.listIndex = index;
    }
    slot.active = false;
    slot.listIndex = -1;
    slot.generation += 1;
    this.free.push(slot);
  }

  private take(): PickupSlot | null {
    return this.free.pop() ?? null;
  }

  private place(slot: PickupSlot, kind: PickupKind, value: number, x: number, y: number): void {
    slot.active = true;
    slot.kind = kind;
    slot.value = value;
    slot.x = x;
    slot.y = y;
    slot.speed = 0;
    slot.attracted = false;
    slot.generation += 1;
  }

  private nearestEssence(x: number, y: number): number {
    let best = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < this.essence.length; index += 1) {
      const orb = this.essence[index];
      if (orb === undefined) {
        continue;
      }
      const distance = (orb.x - x) ** 2 + (orb.y - y) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
    return best;
  }
}
