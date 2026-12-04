import { describe, expect, it } from 'vitest';
import { SpatialGrid } from '@/game/systems/spatialGrid';
import { createRng } from '@/shared/utils';

function bruteCircle(points: readonly (readonly [number, number, number])[], x: number, y: number, r: number): number[] {
  return points
    .map(([px, py, pr], id) => ({ id, hit: (px - x) ** 2 + (py - y) ** 2 <= (r + pr) ** 2 }))
    .filter((entry) => entry.hit)
    .map((entry) => entry.id);
}

describe('SpatialGrid', () => {
  const options = { worldWidth: 2000, worldHeight: 1000, cellSize: 100, capacity: 400 };

  it('finds entities whose circles touch the query circle', () => {
    const grid = new SpatialGrid(options);
    grid.insert(1, 150, 150, 10);
    grid.insert(2, 400, 150, 10);
    grid.insert(3, 215, 150, 20); // touches a 50 u query at 150 through its own radius
    const out = new Int32Array(8);
    const count = grid.queryCircle(150, 150, 50, out);
    expect([...out.slice(0, count)].sort()).toEqual([1, 3]);
  });

  it('matches a brute-force search for random data', () => {
    const rng = createRng(7);
    const grid = new SpatialGrid(options);
    const points: [number, number, number][] = [];
    for (let id = 0; id < 300; id += 1) {
      const point: [number, number, number] = [rng.next() * 2000, rng.next() * 1000, 5 + rng.next() * 30];
      points.push(point);
      grid.insert(id, point[0], point[1], point[2]);
    }
    const out: number[] = new Array<number>(400).fill(0);
    for (let query = 0; query < 50; query += 1) {
      const x = rng.next() * 2000;
      const y = rng.next() * 1000;
      const r = rng.next() * 250;
      const count = grid.queryCircle(x, y, r, out);
      expect(out.slice(0, count).sort((a, b) => a - b)).toEqual(bruteCircle(points, x, y, r));
    }
  });

  it('answers rectangle queries', () => {
    const grid = new SpatialGrid(options);
    grid.insert(1, 50, 50, 0);
    grid.insert(2, 305, 50, 10); // circle reaches into the rect edge at 300
    grid.insert(3, 600, 600, 0);
    const out = new Int32Array(8);
    const count = grid.queryRect(0, 0, 300, 100, out);
    expect([...out.slice(0, count)].sort()).toEqual([1, 2]);
  });

  it('finds the nearest entity within a maximum distance', () => {
    const rng = createRng(11);
    const grid = new SpatialGrid(options);
    const points: [number, number][] = [];
    for (let id = 0; id < 200; id += 1) {
      const point: [number, number] = [rng.next() * 2000, rng.next() * 1000];
      points.push(point);
      grid.insert(id, point[0], point[1]);
    }
    for (let query = 0; query < 50; query += 1) {
      const x = rng.next() * 2000;
      const y = rng.next() * 1000;
      let best = -1;
      let bestDistance = 400;
      points.forEach(([px, py], id) => {
        const distance = Math.hypot(px - x, py - y);
        if (distance <= bestDistance) {
          bestDistance = distance;
          best = id;
        }
      });
      const found = grid.findNearest(x, y, 400);
      if (best === -1) {
        expect(found).toBe(-1);
      } else {
        const [fx, fy] = points[found] ?? [Number.NaN, Number.NaN];
        expect(Math.hypot(fx - x, fy - y)).toBeCloseTo(bestDistance, 9);
      }
    }
    expect(new SpatialGrid(options).findNearest(10, 10, 1000)).toBe(-1);
  });

  it('clamps out-of-world positions, respects capacity and the output length, and clears', () => {
    const grid = new SpatialGrid({ ...options, capacity: 3 });
    expect(grid.insert(1, -50, -50, 0)).toBe(true);
    expect(grid.insert(2, 2100, 1100, 0)).toBe(true);
    expect(grid.insert(3, 10, 10, 0)).toBe(true);
    expect(grid.insert(4, 10, 10, 0)).toBe(false);
    const small = [0];
    expect(grid.queryCircle(0, 0, 100, small)).toBe(1);
    const out = new Int32Array(4);
    expect(grid.queryCircle(2100, 1100, 1, out)).toBe(1);
    grid.clear();
    expect(grid.size).toBe(0);
    expect(grid.queryCircle(0, 0, 5000, out)).toBe(0);
  });

  it('rejects invalid options', () => {
    expect(() => new SpatialGrid({ ...options, cellSize: 0 })).toThrow(RangeError);
    expect(() => new SpatialGrid({ ...options, capacity: 0 })).toThrow(RangeError);
  });
});
