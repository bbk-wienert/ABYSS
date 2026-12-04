import { describe, expect, it } from 'vitest';
import { obstacleLayoutConstants } from '@/data/player';
import { distanceToRect, generateObstacleLayout } from '@/game/systems/obstacleLayout';
import { createRng } from '@/shared/utils';

describe('generateObstacleLayout', () => {
  const params = obstacleLayoutConstants;
  const build = (seed: number) => generateObstacleLayout(createRng(seed), 6000, 6000, 3000, 3000, params, 6);

  it('is deterministic per seed', () => {
    expect(build(42)).toEqual(build(42));
    expect(build(42)).not.toEqual(build(43));
  });

  it('keeps the start clear, gaps between obstacles and sizes on the 6 u grid', () => {
    const rects = build(5);
    expect(rects.length).toBeGreaterThan(10);
    for (const [index, rect] of rects.entries()) {
      expect(distanceToRect(3000, 3000, rect)).toBeGreaterThanOrEqual(params.startClearRadius);
      for (const value of [rect.x, rect.y, rect.width, rect.height]) {
        expect(value % 6).toBe(0);
      }
      for (const other of rects.slice(index + 1)) {
        const apartX = rect.x >= other.x + other.width + params.minGap || other.x >= rect.x + rect.width + params.minGap;
        const apartY = rect.y >= other.y + other.height + params.minGap || other.y >= rect.y + rect.height + params.minGap;
        expect(apartX || apartY).toBe(true);
      }
    }
  });

  it('uses the fixed footprints of weighted kinds', () => {
    const kinds = [
      { width: 42, height: 18, weight: 3 },
      { width: 84, height: 15, weight: 1 },
      { width: 30, height: 30, weight: 0 },
    ];
    const rects = generateObstacleLayout(createRng(9), 6000, 6000, 3000, 3000, params, 6, kinds);
    expect(rects.length).toBeGreaterThan(50);
    for (const rect of rects) {
      const kind = kinds[rect.kind];
      expect(kind).toBeDefined();
      expect([rect.width, rect.height]).toEqual([kind?.width, kind?.height]);
    }
    expect(rects.some((rect) => rect.kind === 2)).toBe(false);
    const first = rects.filter((rect) => rect.kind === 0).length;
    expect(first).toBeGreaterThan(rects.length / 2);
  });
});
