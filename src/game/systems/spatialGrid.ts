/*
 * Uniform spatial hash grid for shape queries (circle, rectangle, nearest)
 * over circular entities. Pure logic, no Phaser, no allocations after
 * construction: buckets are linked lists in typed arrays.
 *
 * Usage per frame: `clear()`, `insert()` every entity, then query.
 * Entities are identified by a caller-defined integer id (e.g. a pool index).
 */

export interface SpatialGridOptions {
  /** World rectangle covered by the grid; positions outside are clamped to the border cells. */
  readonly worldWidth: number;
  readonly worldHeight: number;
  /** Cell edge length in u; ideally about the diameter of a typical query. */
  readonly cellSize: number;
  /** Maximum number of entities inserted between two `clear()` calls. */
  readonly capacity: number;
}

const EMPTY = -1;

export class SpatialGrid {
  readonly cellSize: number;
  readonly columns: number;
  readonly rows: number;
  readonly capacity: number;
  private readonly cellHeads: Int32Array;
  private readonly nextInCell: Int32Array;
  private readonly ids: Int32Array;
  private readonly xs: Float64Array;
  private readonly ys: Float64Array;
  private readonly radii: Float64Array;
  private entityCount = 0;
  private maxRadius = 0;

  constructor(options: SpatialGridOptions) {
    const { worldWidth, worldHeight, cellSize, capacity } = options;
    if (!(cellSize > 0) || !(worldWidth > 0) || !(worldHeight > 0)) {
      throw new RangeError('SpatialGrid needs a positive world size and cell size');
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError(`SpatialGrid capacity must be a positive integer, got ${String(capacity)}`);
    }
    this.cellSize = cellSize;
    this.columns = Math.max(1, Math.ceil(worldWidth / cellSize));
    this.rows = Math.max(1, Math.ceil(worldHeight / cellSize));
    this.capacity = capacity;
    this.cellHeads = new Int32Array(this.columns * this.rows).fill(EMPTY);
    this.nextInCell = new Int32Array(capacity);
    this.ids = new Int32Array(capacity);
    this.xs = new Float64Array(capacity);
    this.ys = new Float64Array(capacity);
    this.radii = new Float64Array(capacity);
  }

  get size(): number {
    return this.entityCount;
  }

  clear(): void {
    this.cellHeads.fill(EMPTY);
    this.entityCount = 0;
    this.maxRadius = 0;
  }

  /** Adds an entity (centre and radius in u). Returns false when the capacity is exhausted. */
  insert(id: number, x: number, y: number, radius = 0): boolean {
    const slot = this.entityCount;
    if (slot >= this.capacity) {
      return false;
    }
    const cell = this.cellIndex(this.columnOf(x), this.rowOf(y));
    this.ids[slot] = id;
    this.xs[slot] = x;
    this.ys[slot] = y;
    this.radii[slot] = radius;
    this.nextInCell[slot] = this.cellHeads[cell] ?? EMPTY;
    this.cellHeads[cell] = slot;
    this.entityCount = slot + 1;
    if (radius > this.maxRadius) {
      this.maxRadius = radius;
    }
    return true;
  }

  /**
   * Writes the ids of all entities whose circle intersects the query circle
   * into `out` (from index 0) and returns their count. At most `out.length`
   * ids are written; pass a preallocated array.
   */
  queryCircle(x: number, y: number, radius: number, out: number[] | Int32Array): number {
    const reach = radius + this.maxRadius;
    const minColumn = this.columnOf(x - reach);
    const maxColumn = this.columnOf(x + reach);
    const minRow = this.rowOf(y - reach);
    const maxRow = this.rowOf(y + reach);
    let count = 0;
    for (let row = minRow; row <= maxRow; row += 1) {
      for (let column = minColumn; column <= maxColumn; column += 1) {
        let slot = this.cellHeads[this.cellIndex(column, row)] ?? EMPTY;
        while (slot !== EMPTY) {
          const dx = (this.xs[slot] ?? 0) - x;
          const dy = (this.ys[slot] ?? 0) - y;
          const touch = radius + (this.radii[slot] ?? 0);
          if (dx * dx + dy * dy <= touch * touch) {
            if (count >= out.length) {
              return count;
            }
            out[count] = this.ids[slot] ?? EMPTY;
            count += 1;
          }
          slot = this.nextInCell[slot] ?? EMPTY;
        }
      }
    }
    return count;
  }

  /** Like `queryCircle` for an axis-aligned rectangle (entity circles that overlap it). */
  queryRect(left: number, top: number, width: number, height: number, out: number[] | Int32Array): number {
    const right = left + width;
    const bottom = top + height;
    const reach = this.maxRadius;
    const minColumn = this.columnOf(left - reach);
    const maxColumn = this.columnOf(right + reach);
    const minRow = this.rowOf(top - reach);
    const maxRow = this.rowOf(bottom + reach);
    let count = 0;
    for (let row = minRow; row <= maxRow; row += 1) {
      for (let column = minColumn; column <= maxColumn; column += 1) {
        let slot = this.cellHeads[this.cellIndex(column, row)] ?? EMPTY;
        while (slot !== EMPTY) {
          const px = this.xs[slot] ?? 0;
          const py = this.ys[slot] ?? 0;
          const r = this.radii[slot] ?? 0;
          const nearestX = px < left ? left : px > right ? right : px;
          const nearestY = py < top ? top : py > bottom ? bottom : py;
          const dx = px - nearestX;
          const dy = py - nearestY;
          if (dx * dx + dy * dy <= r * r) {
            if (count >= out.length) {
              return count;
            }
            out[count] = this.ids[slot] ?? EMPTY;
            count += 1;
          }
          slot = this.nextInCell[slot] ?? EMPTY;
        }
      }
    }
    return count;
  }

  /**
   * Id of the entity whose centre is nearest to (x, y) within `maxDistance`
   * (centre distance), or -1. Searches ring by ring outwards.
   */
  findNearest(x: number, y: number, maxDistance: number): number {
    const centerColumn = this.columnOf(x);
    const centerRow = this.rowOf(y);
    const maxRing = Math.ceil(maxDistance / this.cellSize) + 1;
    let bestId = EMPTY;
    let bestDistanceSq = maxDistance * maxDistance;
    for (let ring = 0; ring <= maxRing; ring += 1) {
      // Every entity outside this ring is at least (ring - 1) cells away.
      const ringMin = (ring - 1) * this.cellSize;
      if (bestId !== EMPTY && ringMin > 0 && ringMin * ringMin > bestDistanceSq) {
        break;
      }
      const minRow = centerRow - ring;
      const maxRow = centerRow + ring;
      for (let row = minRow; row <= maxRow; row += 1) {
        if (row < 0 || row >= this.rows) {
          continue;
        }
        const isEdgeRow = row === minRow || row === maxRow;
        const step = isEdgeRow ? 1 : 2 * ring;
        for (let column = centerColumn - ring; column <= centerColumn + ring; column += step === 0 ? 1 : step) {
          if (column < 0 || column >= this.columns) {
            continue;
          }
          let slot = this.cellHeads[this.cellIndex(column, row)] ?? EMPTY;
          while (slot !== EMPTY) {
            const dx = (this.xs[slot] ?? 0) - x;
            const dy = (this.ys[slot] ?? 0) - y;
            const distanceSq = dx * dx + dy * dy;
            if (distanceSq <= bestDistanceSq) {
              bestDistanceSq = distanceSq;
              bestId = this.ids[slot] ?? EMPTY;
            }
            slot = this.nextInCell[slot] ?? EMPTY;
          }
        }
      }
    }
    return bestId;
  }

  private columnOf(x: number): number {
    const column = Math.floor(x / this.cellSize);
    return column < 0 ? 0 : column >= this.columns ? this.columns - 1 : column;
  }

  private rowOf(y: number): number {
    const row = Math.floor(y / this.cellSize);
    return row < 0 ? 0 : row >= this.rows ? this.rows - 1 : row;
  }

  private cellIndex(column: number, row: number): number {
    return row * this.columns + column;
  }
}
