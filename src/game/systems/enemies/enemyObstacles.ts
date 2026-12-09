import type { ObstacleRect } from '../obstacleLayout';
import type { ObstacleQuery } from '../combat/projectilePool';

/*
 * Static obstacles as seen by enemies: circle push-out (enemies walk around
 * obstacles instead of through them), sliding with a stable side preference,
 * and a line-of-sight test for ranged enemies (enemy projectiles are blocked
 * by obstacles, Q20 a). Built once at run start; queries allocate nothing.
 */

const CELL_SIZE = 128;

export class EnemyObstacleField implements ObstacleQuery {
  private readonly columns: number;
  private readonly rows: number;
  private readonly cellStart: Int32Array;
  private readonly cellItems: Int32Array;
  private readonly left: Float64Array;
  private readonly top: Float64Array;
  private readonly right: Float64Array;
  private readonly bottom: Float64Array;
  /** Push-out of the last `resolve` call (unit normal of the touched face). */
  normalX = 0;
  normalY = 0;

  constructor(rects: readonly ObstacleRect[], worldWidth: number, worldHeight: number) {
    this.columns = Math.max(1, Math.ceil(worldWidth / CELL_SIZE));
    this.rows = Math.max(1, Math.ceil(worldHeight / CELL_SIZE));
    const count = rects.length;
    this.left = new Float64Array(count);
    this.top = new Float64Array(count);
    this.right = new Float64Array(count);
    this.bottom = new Float64Array(count);
    const buckets: number[][] = Array.from({ length: this.columns * this.rows }, () => []);
    rects.forEach((rect, index) => {
      this.left[index] = rect.x;
      this.top[index] = rect.y;
      this.right[index] = rect.x + rect.width;
      this.bottom[index] = rect.y + rect.height;
      for (let row = this.rowOf(rect.y); row <= this.rowOf(rect.y + rect.height); row += 1) {
        for (let column = this.columnOf(rect.x); column <= this.columnOf(rect.x + rect.width); column += 1) {
          buckets[row * this.columns + column]?.push(index);
        }
      }
    });
    // Flatten into CSR arrays (start offsets + items) for allocation-free queries.
    this.cellStart = new Int32Array(buckets.length + 1);
    let total = 0;
    buckets.forEach((bucket, cell) => {
      this.cellStart[cell] = total;
      total += bucket.length;
    });
    this.cellStart[buckets.length] = total;
    this.cellItems = new Int32Array(total);
    let offset = 0;
    for (const bucket of buckets) {
      for (const item of bucket) {
        this.cellItems[offset] = item;
        offset += 1;
      }
    }
  }

  get isEmpty(): boolean {
    return this.left.length === 0;
  }

  overlaps(x: number, y: number, radius: number): boolean {
    for (let row = this.rowOf(y - radius); row <= this.rowOf(y + radius); row += 1) {
      for (let column = this.columnOf(x - radius); column <= this.columnOf(x + radius); column += 1) {
        const cell = row * this.columns + column;
        for (let item = this.cellStart[cell] ?? 0; item < (this.cellStart[cell + 1] ?? 0); item += 1) {
          const index = this.cellItems[item] ?? 0;
          if (this.distanceSq(index, x, y) <= radius * radius) {
            return true;
          }
        }
      }
    }
    return false;
  }

  /**
   * Pushes a circle out of all obstacles it overlaps. Writes the corrected
   * position into `out` (x, y) and the summed face normal into `normalX/Y`.
   * Returns true when the circle touched an obstacle.
   */
  resolve(x: number, y: number, radius: number, out: Float64Array): boolean {
    let px = x;
    let py = y;
    let touched = false;
    this.normalX = 0;
    this.normalY = 0;
    for (let row = this.rowOf(py - radius); row <= this.rowOf(py + radius); row += 1) {
      for (let column = this.columnOf(px - radius); column <= this.columnOf(px + radius); column += 1) {
        const cell = row * this.columns + column;
        for (let item = this.cellStart[cell] ?? 0; item < (this.cellStart[cell + 1] ?? 0); item += 1) {
          const index = this.cellItems[item] ?? 0;
          const nearestX = clamp(px, this.left[index] ?? 0, this.right[index] ?? 0);
          const nearestY = clamp(py, this.top[index] ?? 0, this.bottom[index] ?? 0);
          let dx = px - nearestX;
          let dy = py - nearestY;
          const distanceSq = dx * dx + dy * dy;
          if (distanceSq > radius * radius) {
            continue;
          }
          touched = true;
          const distance = Math.sqrt(distanceSq);
          let push: number;
          if (distance < 1e-6) {
            // Centre inside the rectangle: leave through the nearest face.
            push = radius + this.insideExit(index, px, py);
            dx = this.exitX;
            dy = this.exitY;
          } else {
            push = radius - distance;
            dx /= distance;
            dy /= distance;
          }
          px += dx * push;
          py += dy * push;
          this.normalX += dx;
          this.normalY += dy;
        }
      }
    }
    out[0] = px;
    out[1] = py;
    return touched;
  }

  /** True when the segment from (x1, y1) to (x2, y2), swept with `radius`, is free. */
  hasLineOfSight(x1: number, y1: number, x2: number, y2: number, radius: number, step: number): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.max(1, Math.ceil(length / Math.max(1, step)));
    for (let index = 1; index < steps; index += 1) {
      const t = index / steps;
      if (this.overlaps(x1 + dx * t, y1 + dy * t, radius)) {
        return false;
      }
    }
    return true;
  }

  private exitX = 0;
  private exitY = 0;

  /** Depth of a point inside rectangle `index`; writes the exit normal into `exitX/Y`. */
  private insideExit(index: number, x: number, y: number): number {
    const toLeft = x - (this.left[index] ?? 0);
    const toRight = (this.right[index] ?? 0) - x;
    const toTop = y - (this.top[index] ?? 0);
    const toBottom = (this.bottom[index] ?? 0) - y;
    const min = Math.min(toLeft, toRight, toTop, toBottom);
    this.exitX = min === toLeft ? -1 : min === toRight ? 1 : 0;
    this.exitY = this.exitX !== 0 ? 0 : min === toTop ? -1 : 1;
    return min;
  }

  private distanceSq(index: number, x: number, y: number): number {
    const dx = x - clamp(x, this.left[index] ?? 0, this.right[index] ?? 0);
    const dy = y - clamp(y, this.top[index] ?? 0, this.bottom[index] ?? 0);
    return dx * dx + dy * dy;
  }

  private columnOf(x: number): number {
    return Math.min(this.columns - 1, Math.max(0, Math.floor(x / CELL_SIZE)));
  }

  private rowOf(y: number): number {
    return Math.min(this.rows - 1, Math.max(0, Math.floor(y / CELL_SIZE)));
  }
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}
