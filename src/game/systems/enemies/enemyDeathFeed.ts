/*
 * Ring buffer of removed (killed) enemies for renderers (death animation,
 * ART 7.4). `EnemySystem` writes one entry per kill when it frees the slot,
 * so the logic slot can be reused at once while the view still knows where
 * and what died. Readers keep their own cursor (sequence number) and read
 * `[max(cursor, oldest), written)`; entries older than `capacity` are
 * overwritten. Fixed-size typed arrays, no allocation per entry.
 */
export class EnemyDeathFeed {
  readonly capacity: number;
  /** Enemy pool slot and its generation at the kill (dedupe with a renderer that saw DYING). */
  readonly slot: Int32Array;
  readonly generation: Uint32Array;
  /** Index into `EnemyTypeTable.types`. */
  readonly type: Int16Array;
  readonly x: Float64Array;
  readonly y: Float64Array;
  /** +1 right, −1 left. */
  readonly facing: Int8Array;
  /** Game time of the removal. */
  readonly time: Float64Array;
  /** Total number of entries ever written (monotonic sequence number of the next entry). */
  written = 0;

  constructor(capacity: number) {
    this.capacity = Math.max(1, Math.floor(capacity));
    this.slot = new Int32Array(this.capacity);
    this.generation = new Uint32Array(this.capacity);
    this.type = new Int16Array(this.capacity);
    this.x = new Float64Array(this.capacity);
    this.y = new Float64Array(this.capacity);
    this.facing = new Int8Array(this.capacity);
    this.time = new Float64Array(this.capacity);
  }

  /** Oldest sequence number still stored. */
  get oldest(): number {
    return Math.max(0, this.written - this.capacity);
  }

  /** Ring index of sequence number `sequence`. */
  index(sequence: number): number {
    return sequence % this.capacity;
  }

  push(slot: number, generation: number, type: number, x: number, y: number, facing: number, time: number): void {
    const index = this.written % this.capacity;
    this.slot[index] = slot;
    this.generation[index] = generation;
    this.type[index] = type;
    this.x[index] = x;
    this.y[index] = y;
    this.facing[index] = facing < 0 ? -1 : 1;
    this.time[index] = time;
    this.written += 1;
  }
}
