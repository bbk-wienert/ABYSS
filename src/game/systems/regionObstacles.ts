import type { RegionObstacleKindDef, RegionObstacleLayoutDef } from '@/shared/content';
import { createRng, type Rng } from '@/shared/utils';
import { generateObstacleLayout, type ObstacleKind, type ObstacleRect } from './obstacleLayout';

/** Collision footprint of a prop in u. */
export interface PropFootprint {
  readonly width: number;
  readonly height: number;
}

/** Looks up the footprint (u) of an art frame group, or undefined when the prop is not available. */
export type PropFootprintLookup = (group: string) => PropFootprint | undefined;

/** Obstacle kinds of a region map that are available as art props, with their frame groups. */
export interface ResolvedObstacleKinds {
  readonly kinds: readonly ObstacleKind[];
  /** Frame group per kind (`prop_<regionId>_<prop>`), same order as `kinds`. */
  readonly groups: readonly string[];
}

/** Art frame group of a region prop (TA 17.6: `prop_<regionId>_<prop>`). */
export function propGroupName(regionId: string, prop: string): string {
  return `prop_${regionId}_${prop}`;
}

/**
 * Turns the map's `kinds` into layout kinds: weight from the map, footprint
 * from the art data. Props without a footprint (atlas not built or not
 * loaded) are left out; with none left the layout uses placeholder blocks.
 */
export function resolveObstacleKinds(
  regionId: string,
  kinds: readonly RegionObstacleKindDef[],
  footprintOf: PropFootprintLookup,
): ResolvedObstacleKinds {
  const resolved: ObstacleKind[] = [];
  const groups: string[] = [];
  for (const kind of kinds) {
    const group = propGroupName(regionId, kind.prop);
    const footprint = footprintOf(group);
    if (footprint === undefined) {
      continue;
    }
    resolved.push({ width: footprint.width, height: footprint.height, weight: kind.weight });
    groups.push(group);
  }
  return { kinds: resolved, groups };
}

export interface RegionObstacleArea {
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly startX: number;
  readonly startY: number;
}

/**
 * Obstacle rectangles of a region map (run start only). A map with `seed`
 * gets its own random stream (same map every run, run seed untouched);
 * without it the layout draws from the run's `runRng`.
 */
export function layoutRegionObstacles(
  layout: RegionObstacleLayoutDef,
  area: RegionObstacleArea,
  kinds: readonly ObstacleKind[],
  runRng: Rng,
): ObstacleRect[] {
  const rng = layout.seed === undefined ? runRng : createRng(layout.seed);
  return generateObstacleLayout(
    rng,
    area.worldWidth,
    area.worldHeight,
    area.startX,
    area.startY,
    layout,
    layout.positionStep,
    kinds,
  );
}
