import { describe, expect, it } from 'vitest';
import { regions } from '@/data/regions';
import { generateObstacleLayout } from '@/game/systems/obstacleLayout';
import {
  layoutRegionObstacles,
  propGroupName,
  resolveObstacleKinds,
  type PropFootprint,
} from '@/game/systems/regionObstacles';
import type { RegionObstacleLayoutDef } from '@/shared/content';
import { createRng } from '@/shared/utils';

const region = regions[0];
const layout: RegionObstacleLayoutDef = region.map.obstacles;
const area = { worldWidth: region.worldWidth, worldHeight: region.worldHeight, startX: 3000, startY: 3000 };

/** Footprints in u for every prop of the map (as if the region atlas were loaded). */
const footprints = new Map<string, PropFootprint>(
  layout.kinds.map((kind, index) => [propGroupName(region.id, kind.prop), { width: 30 + 6 * index, height: 24 }]),
);

describe('resolveObstacleKinds', () => {
  it('takes weights from the map and footprints from the art lookup, in map order', () => {
    const resolved = resolveObstacleKinds(region.id, layout.kinds, (group) => footprints.get(group));
    expect(resolved.groups).toEqual(layout.kinds.map((kind) => `prop_lost_forest_${kind.prop}`));
    expect(resolved.kinds.map((kind) => kind.weight)).toEqual(layout.kinds.map((kind) => kind.weight));
    expect(resolved.kinds[1]).toEqual({ width: 36, height: 24, weight: layout.kinds[1]?.weight });
  });

  it('leaves out props without a footprint (atlas missing → placeholder blocks)', () => {
    const only = propGroupName(region.id, 'dead_trunk');
    const resolved = resolveObstacleKinds(region.id, layout.kinds, (group) => (group === only ? footprints.get(group) : undefined));
    expect(resolved.groups).toEqual([only]);
    expect(resolveObstacleKinds(region.id, layout.kinds, () => undefined).kinds).toEqual([]);
  });
});

describe('layoutRegionObstacles', () => {
  const kinds = resolveObstacleKinds(region.id, layout.kinds, (group) => footprints.get(group)).kinds;

  it('uses the run rng without a map seed and matches the plain layout with the map values', () => {
    expect(layout.seed).toBeUndefined();
    const fromMap = layoutRegionObstacles(layout, area, kinds, createRng(7));
    const direct = generateObstacleLayout(createRng(7), 6000, 6000, 3000, 3000, layout, layout.positionStep, kinds);
    expect(fromMap).toEqual(direct);
    expect(fromMap).not.toEqual(layoutRegionObstacles(layout, area, kinds, createRng(8)));
    for (const rect of fromMap) {
      expect(rect.x % layout.positionStep).toBe(0);
      expect(rect.y % layout.positionStep).toBe(0);
    }
  });

  it('uses its own stream with a map seed: same map for every run seed, run rng untouched', () => {
    const seeded: RegionObstacleLayoutDef = { ...layout, seed: 1234 };
    const runA = createRng(1);
    const runB = createRng(999);
    const mapA = layoutRegionObstacles(seeded, area, kinds, runA);
    const mapB = layoutRegionObstacles(seeded, area, kinds, runB);
    expect(mapA.length).toBeGreaterThan(10);
    expect(mapA).toEqual(mapB);
    expect(runA.next()).toBe(createRng(1).next());
  });

  it('places placeholder blocks within the map size range when no prop is available', () => {
    const rects = layoutRegionObstacles(layout, area, [], createRng(3));
    expect(rects.length).toBeGreaterThan(10);
    for (const rect of rects) {
      expect(rect.kind).toBe(-1);
      expect(rect.width).toBeGreaterThanOrEqual(layout.minSize - layout.positionStep);
      expect(rect.width).toBeLessThanOrEqual(layout.maxSize + layout.positionStep);
    }
  });
});
