/*
 * Hit registry (COMBAT_SYSTEM.md 7.3): an attack instance hits a target exactly
 * once unless its block allows re-hits after `rehitInterval` seconds.
 *
 * Dense matrix registries × targets with generation stamps: acquiring and
 * releasing a registry is O(1) and nothing is allocated after construction.
 * Several instances may share one registry (`shared_registry_id`, splinters of
 * one explosion, equal zones of one owner) through reference counting.
 */

const NEVER_AGAIN = Number.POSITIVE_INFINITY;

export class HitRegistry {
  readonly maxRegistries: number;
  readonly maxTargets: number;
  private readonly generation: Uint32Array;
  private readonly refCount: Int32Array;
  private readonly stamps: Uint32Array;
  private readonly nextAllowed: Float64Array;
  private readonly freeList: Int32Array;
  private freeCount: number;

  constructor(maxRegistries: number, maxTargets: number) {
    if (!Number.isInteger(maxRegistries) || maxRegistries < 1 || !Number.isInteger(maxTargets) || maxTargets < 1) {
      throw new RangeError('HitRegistry needs positive integer capacities');
    }
    this.maxRegistries = maxRegistries;
    this.maxTargets = maxTargets;
    this.generation = new Uint32Array(maxRegistries).fill(1);
    this.refCount = new Int32Array(maxRegistries);
    this.stamps = new Uint32Array(maxRegistries * maxTargets);
    this.nextAllowed = new Float64Array(maxRegistries * maxTargets);
    this.freeList = new Int32Array(maxRegistries);
    for (let index = 0; index < maxRegistries; index += 1) {
      this.freeList[index] = maxRegistries - 1 - index;
    }
    this.freeCount = maxRegistries;
  }

  get activeCount(): number {
    return this.maxRegistries - this.freeCount;
  }

  /** New empty registry with one reference, or -1 when all are in use. */
  acquire(): number {
    if (this.freeCount === 0) {
      return -1;
    }
    this.freeCount -= 1;
    const id = this.freeList[this.freeCount] ?? -1;
    this.refCount[id] = 1;
    return id;
  }

  /** Another instance shares this registry. */
  retain(id: number): void {
    if (this.isActive(id)) {
      this.refCount[id] = (this.refCount[id] ?? 0) + 1;
    }
  }

  /** Drops one reference; the last one clears the registry in O(1). */
  release(id: number): void {
    if (!this.isActive(id)) {
      return;
    }
    const count = (this.refCount[id] ?? 1) - 1;
    this.refCount[id] = count;
    if (count > 0) {
      return;
    }
    this.generation[id] = ((this.generation[id] ?? 1) + 1) >>> 0 || 1;
    this.freeList[this.freeCount] = id;
    this.freeCount += 1;
  }

  isActive(id: number): boolean {
    return id >= 0 && id < this.maxRegistries && (this.refCount[id] ?? 0) > 0;
  }

  /** May registry `id` hit `target` at game time `now`? */
  canHit(id: number, target: number, now: number): boolean {
    if (!this.isActive(id) || target < 0 || target >= this.maxTargets) {
      return false;
    }
    const cell = id * this.maxTargets + target;
    if (this.stamps[cell] !== this.generation[id]) {
      return true;
    }
    // Tolerance against accumulated float error of tick timers (zones, orbits).
    return now + 1e-6 >= (this.nextAllowed[cell] ?? NEVER_AGAIN);
  }

  /** Records a hit. `rehitInterval` null = never again for this registry. */
  record(id: number, target: number, now: number, rehitInterval: number | null): void {
    if (!this.isActive(id) || target < 0 || target >= this.maxTargets) {
      return;
    }
    const cell = id * this.maxTargets + target;
    this.stamps[cell] = this.generation[id] ?? 1;
    this.nextAllowed[cell] = rehitInterval === null ? NEVER_AGAIN : now + rehitInterval;
  }

  /** `canHit` + `record` in one step; returns whether the hit is allowed. */
  tryHit(id: number, target: number, now: number, rehitInterval: number | null): boolean {
    if (!this.canHit(id, target, now)) {
      return false;
    }
    this.record(id, target, now, rehitInterval);
    return true;
  }
}
