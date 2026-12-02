import { describe, expect, it } from 'vitest';
import {
  computeMoveDirection,
  createMoveInput,
  createWorldBounds,
  stepPosition,
  stepTowards,
  type MutableVector2,
} from '@/game/systems/movement';

describe('computeMoveDirection', () => {
  it('returns zero when no key is pressed', () => {
    const out = computeMoveDirection(createMoveInput(), { x: 5, y: 5 });
    expect(out).toEqual({ x: 0, y: 0 });
  });

  it('returns unit vectors for single directions (y grows downwards)', () => {
    const input = createMoveInput();
    input.up = true;
    expect(computeMoveDirection(input, { x: 0, y: 0 })).toEqual({ x: 0, y: -1 });
    input.up = false;
    input.right = true;
    expect(computeMoveDirection(input, { x: 0, y: 0 })).toEqual({ x: 1, y: 0 });
  });

  it('normalises diagonals to length 1', () => {
    const input = createMoveInput();
    input.down = true;
    input.left = true;
    const out = computeMoveDirection(input, { x: 0, y: 0 });
    expect(Math.hypot(out.x, out.y)).toBeCloseTo(1, 10);
    expect(out.x).toBeLessThan(0);
    expect(out.y).toBeGreaterThan(0);
  });

  it('cancels opposite keys', () => {
    const input = createMoveInput();
    input.left = true;
    input.right = true;
    input.up = true;
    expect(computeMoveDirection(input, { x: 0, y: 0 })).toEqual({ x: 0, y: -1 });
  });

  it('writes into and returns the given object', () => {
    const out: MutableVector2 = { x: 0, y: 0 };
    expect(computeMoveDirection(createMoveInput(), out)).toBe(out);
  });
});

describe('stepPosition', () => {
  const bounds = createWorldBounds(1000, 1000, 10);

  it('moves by speed × delta', () => {
    const position = { x: 500, y: 500 };
    stepPosition(position, { x: 1, y: 0 }, 200, 0.5, bounds);
    expect(position).toEqual({ x: 600, y: 500 });
  });

  it('is frame-rate independent', () => {
    const fast = { x: 100, y: 100 };
    const slow = { x: 100, y: 100 };
    for (let frame = 0; frame < 60; frame += 1) {
      stepPosition(fast, { x: 1, y: 0 }, 200, 1 / 60, bounds);
    }
    for (let frame = 0; frame < 30; frame += 1) {
      stepPosition(slow, { x: 1, y: 0 }, 200, 1 / 30, bounds);
    }
    expect(fast.x).toBeCloseTo(slow.x, 6);
  });

  it('clamps to the bounds including the radius', () => {
    const position = { x: 15, y: 990 };
    stepPosition(position, { x: -1, y: 1 }, 1000, 1, bounds);
    expect(position).toEqual({ x: 10, y: 990 });
  });
});

describe('stepTowards', () => {
  it('moves towards the target without overshooting', () => {
    const position = { x: 0, y: 0 };
    const remaining = stepTowards(position, 100, 0, 50, 1);
    expect(position).toEqual({ x: 50, y: 0 });
    expect(remaining).toBe(50);
    expect(stepTowards(position, 100, 0, 500, 1)).toBe(0);
    expect(position).toEqual({ x: 100, y: 0 });
  });

  it('handles a position already on the target', () => {
    const position = { x: 3, y: 4 };
    expect(stepTowards(position, 3, 4, 10, 1)).toBe(0);
    expect(position).toEqual({ x: 3, y: 4 });
  });
});

describe('createWorldBounds', () => {
  it('keeps a circle fully inside the world', () => {
    expect(createWorldBounds(200, 100, 20)).toEqual({ minX: 20, minY: 20, maxX: 180, maxY: 80 });
  });

  it('never produces inverted bounds for tiny worlds', () => {
    const bounds = createWorldBounds(10, 10, 20);
    expect(bounds.maxX).toBeGreaterThanOrEqual(bounds.minX);
    expect(bounds.maxY).toBeGreaterThanOrEqual(bounds.minY);
  });
});
