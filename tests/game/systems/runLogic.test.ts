import { describe, expect, it } from 'vitest';
import { createWorldBounds } from '@/game/systems/movement';
import { baseAttributeValue, resolveMoveSpeed } from '@/game/systems/playerStats';
import { createRunState, createRunSummary } from '@/game/systems/runLifecycle';
import { pickRingPosition } from '@/game/systems/spawnRing';
import { createRng } from '@/shared/utils';

describe('playerStats', () => {
  it('clamps the base value to the cap', () => {
    expect(baseAttributeValue({ id: 'move_speed', base: 2, cap: 1.6 })).toBe(1.6);
    expect(baseAttributeValue({ id: 'max_health', base: 100, cap: null })).toBe(100);
  });

  it('multiplies base speed with the move_speed attribute', () => {
    expect(resolveMoveSpeed(200, { id: 'move_speed', base: 1, cap: 1.6 })).toBe(200);
    expect(resolveMoveSpeed(200, { id: 'move_speed', base: 1.5, cap: 1.6 })).toBe(300);
  });
});

describe('runLifecycle', () => {
  const setup = { classId: 'warrior', regionId: 'lost_forest', seed: 42 } as const;

  it('starts a run at level 1 with full health', () => {
    expect(createRunState(setup, 120)).toEqual({
      setup,
      elapsedSeconds: 0,
      level: 1,
      xp: 0,
      health: 120,
      maxHealth: 120,
      kills: 0,
      isPaused: false,
    });
  });

  it('summarises a run with whole seconds', () => {
    const state = createRunState(setup, 100);
    state.elapsedSeconds = 61.9;
    state.kills = 7;
    expect(createRunSummary(state, 'abandoned')).toEqual({
      setup,
      outcome: 'abandoned',
      elapsedSeconds: 61,
      levelReached: 1,
      kills: 7,
    });
  });
});

describe('pickRingPosition', () => {
  it('places positions on the ring', () => {
    const rng = createRng(7);
    const bounds = createWorldBounds(10000, 10000, 0);
    const out = { x: 0, y: 0 };
    for (let index = 0; index < 50; index += 1) {
      pickRingPosition(rng, 5000, 5000, 100, 200, bounds, out);
      const distance = Math.hypot(out.x - 5000, out.y - 5000);
      expect(distance).toBeGreaterThanOrEqual(100 - 1e-9);
      expect(distance).toBeLessThanOrEqual(200 + 1e-9);
    }
  });

  it('clamps positions into the bounds', () => {
    const rng = createRng(3);
    const bounds = createWorldBounds(300, 300, 0);
    const out = { x: 0, y: 0 };
    for (let index = 0; index < 50; index += 1) {
      pickRingPosition(rng, 0, 0, 500, 600, bounds, out);
      expect(out.x).toBeGreaterThanOrEqual(0);
      expect(out.x).toBeLessThanOrEqual(300);
      expect(out.y).toBeGreaterThanOrEqual(0);
      expect(out.y).toBeLessThanOrEqual(300);
    }
  });

  it('is deterministic for the same seed', () => {
    const bounds = createWorldBounds(10000, 10000, 0);
    const first = pickRingPosition(createRng(9), 0, 0, 10, 20, bounds, { x: 0, y: 0 });
    const second = pickRingPosition(createRng(9), 0, 0, 10, 20, bounds, { x: 0, y: 0 });
    expect(first).toEqual(second);
  });
});
