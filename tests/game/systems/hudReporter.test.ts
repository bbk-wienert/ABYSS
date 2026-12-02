import { describe, expect, it } from 'vitest';
import { HudReporter } from '@/game/systems/hudReporter';
import { createRunState } from '@/game/systems/runLifecycle';
import type { RunState } from '@/shared/state';

function createState(): RunState {
  return createRunState({ classId: 'warrior', regionId: 'lost_forest', seed: 1 }, 100);
}

describe('HudReporter', () => {
  it('emits immediately after reset', () => {
    const reporter = new HudReporter();
    expect(reporter.update(0, createState(), 10)).toEqual({
      health: 100,
      maxHealth: 100,
      level: 1,
      xp: 0,
      xpToNextLevel: 10,
      elapsedSeconds: 0,
      kills: 0,
    });
  });

  it('emits nothing when no displayed value changed', () => {
    const reporter = new HudReporter();
    const state = createState();
    reporter.update(0, state, 10);
    for (let frame = 0; frame < 120; frame += 1) {
      state.elapsedSeconds += 0.005; // stays below one full second
      expect(reporter.update(1 / 60, state, 10)).toBeNull();
    }
  });

  it('emits at most 10 times per second even if values change every frame', () => {
    const reporter = new HudReporter();
    const state = createState();
    reporter.update(0, state, 10);
    let emits = 0;
    for (let frame = 0; frame < 60; frame += 1) {
      state.kills += 1;
      if (reporter.update(1 / 60, state, 10) !== null) {
        emits += 1;
      }
    }
    expect(emits).toBeGreaterThan(0);
    expect(emits).toBeLessThanOrEqual(10);
  });

  it('rounds values before comparing', () => {
    const reporter = new HudReporter();
    const state = createState();
    reporter.update(0, state, 10);
    state.health = 99.6; // displayed as 100
    expect(reporter.update(1, state, 10)).toBeNull();
    state.health = 98.5; // displayed as 99
    expect(reporter.update(1, state, 10)?.health).toBe(99);
  });

  it('reports elapsed seconds rounded down', () => {
    const reporter = new HudReporter();
    const state = createState();
    reporter.update(0, state, 10);
    state.elapsedSeconds = 1.9;
    expect(reporter.update(0.2, state, 10)?.elapsedSeconds).toBe(1);
  });

  it('creates a new snapshot object per emit', () => {
    const reporter = new HudReporter();
    const state = createState();
    const first = reporter.update(0, state, 10);
    state.kills = 1;
    const second = reporter.update(1, state, 10);
    expect(second).not.toBe(first);
    expect(first?.kills).toBe(0);
  });

  it('rejects an invalid rate', () => {
    expect(() => new HudReporter(0)).toThrow(RangeError);
  });
});
