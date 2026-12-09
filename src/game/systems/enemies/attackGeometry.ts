import { circleIntersectsShape, ShapeQuery } from '../combat/shapes';
import { MARKER_SHAPE } from './enemyTypes';
import type { TelegraphPool } from './telegraphPool';

/*
 * Hit tests of telegraphed enemy attacks (ENEMY_BOSS_DESIGN.md 1.3.3): the
 * marker shows the exact shape, the real hit zone is `mercy` (90 %) of it.
 * Shapes are the combat shape queries; nothing is allocated.
 */

/**
 * Writes the mercy-scaled hit zone of a marker shape into `shape`. `length` is
 * the circle radius, cone range or line length; `width` the cone angle in
 * degrees or the line width. Returns false for shapes without a hit zone.
 */
export function fillHitShape(
  shape: ShapeQuery,
  markerShape: number,
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  length: number,
  width: number,
  mercy: number,
): boolean {
  shape.originX = originX;
  shape.originY = originY;
  shape.dirX = dirX;
  shape.dirY = dirY;
  shape.innerRadius = 0;
  shape.angle = 360;
  shape.width = 0;
  switch (markerShape) {
    case MARKER_SHAPE.circle:
      shape.kind = 'circle';
      shape.radius = length * mercy;
      return true;
    case MARKER_SHAPE.cone:
      shape.kind = 'cone';
      shape.radius = length * mercy;
      shape.angle = width * mercy;
      return true;
    case MARKER_SHAPE.line:
      shape.kind = 'line';
      shape.radius = length * mercy;
      shape.width = width * mercy;
      return true;
    default:
      return false;
  }
}

/** Writes the mercy-scaled hit zone of marker `slot` into `shape`. Returns false for markers without a hit zone. */
export function markerHitShape(pool: TelegraphPool, slot: number, mercy: number, shape: ShapeQuery): boolean {
  return fillHitShape(
    shape,
    pool.shape[slot] ?? -1,
    pool.x[slot] ?? 0,
    pool.y[slot] ?? 0,
    pool.dirX[slot] ?? 1,
    pool.dirY[slot] ?? 0,
    pool.length[slot] ?? 0,
    pool.width[slot] ?? 0,
    mercy,
  );
}

/** Does a circle at (x, y) with radius `r` stand in the hit zone of marker `slot`? */
export function isInMarkerHitZone(pool: TelegraphPool, slot: number, mercy: number, x: number, y: number, r: number, shape: ShapeQuery): boolean {
  return markerHitShape(pool, slot, mercy, shape) && circleIntersectsShape(shape, x, y, r);
}

/** Rotates a unit vector by `degrees`; writes into `out` [x, y]. */
export function rotateInto(x: number, y: number, degrees: number, out: Float64Array): void {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  out[0] = x * cos - y * sin;
  out[1] = x * sin + y * cos;
}

export { circleIntersectsShape, ShapeQuery };
