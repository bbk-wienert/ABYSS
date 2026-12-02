/*
 * Pure movement math for the game loop. No Phaser import, no allocations:
 * every function writes into caller-owned objects.
 */

/** Pressed state of the four movement directions (WASD or arrow keys). */
export interface MoveInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export interface MutableVector2 {
  x: number;
  y: number;
}

/** Axis-aligned rectangle the position is clamped to (inclusive). */
export interface MovementBounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export function createMoveInput(): MoveInput {
  return { up: false, down: false, left: false, right: false };
}

/**
 * Writes the movement direction for `input` into `out`: length 1 when moving
 * (diagonals are normalised), (0, 0) when idle or when opposite keys cancel out.
 */
export function computeMoveDirection(input: MoveInput, out: MutableVector2): MutableVector2 {
  const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (x !== 0 && y !== 0) {
    out.x = x * Math.SQRT1_2;
    out.y = y * Math.SQRT1_2;
  } else {
    out.x = x;
    out.y = y;
  }
  return out;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * Moves `position` along `direction` by `speed * deltaSeconds` and clamps it to
 * `bounds`. `direction` is expected to have length 0 or 1.
 */
export function stepPosition(
  position: MutableVector2,
  direction: MutableVector2,
  speed: number,
  deltaSeconds: number,
  bounds: MovementBounds,
): void {
  const distance = speed * deltaSeconds;
  position.x = clamp(position.x + direction.x * distance, bounds.minX, bounds.maxX);
  position.y = clamp(position.y + direction.y * distance, bounds.minY, bounds.maxY);
}

/**
 * Moves `position` towards the target by at most `speed * deltaSeconds` without
 * overshooting. Returns the remaining distance to the target.
 */
export function stepTowards(
  position: MutableVector2,
  targetX: number,
  targetY: number,
  speed: number,
  deltaSeconds: number,
): number {
  const dx = targetX - position.x;
  const dy = targetY - position.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const step = speed * deltaSeconds;
  if (distance <= step || distance === 0) {
    position.x = targetX;
    position.y = targetY;
    return 0;
  }
  const factor = step / distance;
  position.x += dx * factor;
  position.y += dy * factor;
  return distance - step;
}

/** Bounds that keep a circle of `radius` fully inside a world of the given size. */
export function createWorldBounds(
  worldWidth: number,
  worldHeight: number,
  radius: number,
): MovementBounds {
  return {
    minX: radius,
    minY: radius,
    maxX: Math.max(radius, worldWidth - radius),
    maxY: Math.max(radius, worldHeight - radius),
  };
}
