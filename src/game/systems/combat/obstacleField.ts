import type { ObstacleRect } from '../obstacleLayout';
import type { ObstacleQuery } from './projectilePool';

/**
 * Circle-vs-rectangle test over the static obstacles of a run, bucketed in a
 * coarse grid. Built once at run start (allocations allowed there); queries
 * allocate nothing. Only enemy projectiles use it (Q20 a).
 */
export class RectObstacleField implements ObstacleQuery {
  private readonly cellSize: number;
  private readonly columns: number;
  private readonly rows: number;
  private readonly cells: readonly (readonly number[])[];
  private readonly rects: readonly ObstacleRect[];

  constructor(rects: readonly ObstacleRect[], worldWidth: number, worldHeight: number, cellSize = 128) {
    this.rects = rects;
    this.cellSize = cellSize;
    this.columns = Math.max(1, Math.ceil(worldWidth / cellSize));
    this.rows = Math.max(1, Math.ceil(worldHeight / cellSize));
    const cells: number[][] = Array.from({ length: this.columns * this.rows }, () => []);
    rects.forEach((rect, index) => {
      for (let row = this.rowOf(rect.y); row <= this.rowOf(rect.y + rect.height); row += 1) {
        for (let column = this.columnOf(rect.x); column <= this.columnOf(rect.x + rect.width); column += 1) {
          cells[row * this.columns + column]?.push(index);
        }
      }
    });
    this.cells = cells;
  }

  overlaps(x: number, y: number, radius: number): boolean {
    for (let row = this.rowOf(y - radius); row <= this.rowOf(y + radius); row += 1) {
      for (let column = this.columnOf(x - radius); column <= this.columnOf(x + radius); column += 1) {
        const bucket = this.cells[row * this.columns + column];
        if (bucket === undefined) {
          continue;
        }
        for (const index of bucket) {
          const rect = this.rects[index];
          if (rect !== undefined && circleOverlapsRect(x, y, radius, rect)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private columnOf(x: number): number {
    return Math.min(this.columns - 1, Math.max(0, Math.floor(x / this.cellSize)));
  }

  private rowOf(y: number): number {
    return Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cellSize)));
  }
}

export function circleOverlapsRect(x: number, y: number, radius: number, rect: ObstacleRect): boolean {
  const nearestX = Math.max(rect.x, Math.min(x, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(y, rect.y + rect.height));
  const dx = x - nearestX;
  const dy = y - nearestY;
  return dx * dx + dy * dy <= radius * radius;
}
