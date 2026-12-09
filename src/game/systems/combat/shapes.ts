/*
 * Attack shapes as geometric queries (COMBAT_SYSTEM.md 7.2). A target counts
 * as hit when its circle intersects the shape, not only its centre. Pure
 * functions without allocation; directions are unit vectors.
 */

export const SHAPE_KINDS = ['arc', 'thrust', 'spin', 'circle', 'ring', 'cone', 'line'] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];

/** Mutable shape description, reused per attack instance. */
export class ShapeQuery {
  kind: ShapeKind = 'circle';
  originX = 0;
  originY = 0;
  dirX = 1;
  dirY = 0;
  /** arc/cone/spin/circle radius, thrust/line length, ring outer radius. */
  radius = 0;
  /** Inner radius of `ring` and optional inner radius of `arc`. */
  innerRadius = 0;
  /** Full opening angle of `arc`/`cone` in degrees. */
  angle = 360;
  /** Width of `thrust`/`line`. */
  width = 0;

  /** Radius of a circle around the origin that contains the whole shape (broad phase). */
  boundingRadius(): number {
    if (this.kind === 'thrust' || this.kind === 'line') {
      return Math.hypot(this.radius, this.width / 2);
    }
    return this.radius;
  }
}

/** Does the circle (x, y, r) intersect the shape? */
export function circleIntersectsShape(shape: ShapeQuery, x: number, y: number, r: number): boolean {
  const dx = x - shape.originX;
  const dy = y - shape.originY;
  switch (shape.kind) {
    case 'spin':
    case 'circle': {
      const reach = shape.radius + r;
      return dx * dx + dy * dy <= reach * reach;
    }
    case 'ring': {
      const distance = Math.hypot(dx, dy);
      return distance <= shape.radius + r && distance >= shape.innerRadius - r;
    }
    case 'arc':
    case 'cone':
      return circleIntersectsSector(shape, dx, dy, r);
    case 'thrust':
    case 'line':
      return circleIntersectsCapsule(shape, dx, dy, r);
  }
}

function circleIntersectsSector(shape: ShapeQuery, dx: number, dy: number, r: number): boolean {
  const distance = Math.hypot(dx, dy);
  if (distance > shape.radius + r) {
    return false;
  }
  if (shape.innerRadius > 0 && distance < shape.innerRadius - r) {
    return false;
  }
  if (shape.angle >= 360 || distance <= r) {
    return true;
  }
  const halfAngle = (shape.angle * Math.PI) / 360;
  const cos = (dx * shape.dirX + dy * shape.dirY) / distance;
  const angleToTarget = Math.acos(Math.max(-1, Math.min(1, cos)));
  if (angleToTarget <= halfAngle) {
    return true;
  }
  // Outside the opening angle: test the distance to both edge rays.
  return (
    distanceToRay(dx, dy, rotateX(shape.dirX, shape.dirY, halfAngle), rotateY(shape.dirX, shape.dirY, halfAngle), shape.radius) <= r ||
    distanceToRay(dx, dy, rotateX(shape.dirX, shape.dirY, -halfAngle), rotateY(shape.dirX, shape.dirY, -halfAngle), shape.radius) <= r
  );
}

function rotateX(x: number, y: number, angle: number): number {
  return x * Math.cos(angle) - y * Math.sin(angle);
}

function rotateY(x: number, y: number, angle: number): number {
  return x * Math.sin(angle) + y * Math.cos(angle);
}

function distanceToRay(px: number, py: number, dirX: number, dirY: number, length: number): number {
  const t = Math.max(0, Math.min(length, px * dirX + py * dirY));
  return Math.hypot(px - dirX * t, py - dirY * t);
}

function circleIntersectsCapsule(shape: ShapeQuery, dx: number, dy: number, r: number): boolean {
  const along = dx * shape.dirX + dy * shape.dirY;
  if (along < -r || along > shape.radius + r) {
    return false;
  }
  const t = Math.max(0, Math.min(shape.radius, along));
  const offX = dx - shape.dirX * t;
  const offY = dy - shape.dirY * t;
  const reach = shape.width / 2 + r;
  return offX * offX + offY * offY <= reach * reach;
}

/** Centre of the shape's bounding circle (thrusts and lines are centred halfway along). */
export function boundingCenterX(shape: ShapeQuery): number {
  return shape.kind === 'thrust' || shape.kind === 'line' ? shape.originX + (shape.dirX * shape.radius) / 2 : shape.originX;
}

export function boundingCenterY(shape: ShapeQuery): number {
  return shape.kind === 'thrust' || shape.kind === 'line' ? shape.originY + (shape.dirY * shape.radius) / 2 : shape.originY;
}

/** Broad-phase radius around `boundingCenter*`. */
export function boundingRadiusAroundCenter(shape: ShapeQuery): number {
  return shape.kind === 'thrust' || shape.kind === 'line' ? Math.hypot(shape.radius / 2, shape.width / 2) : shape.radius;
}
