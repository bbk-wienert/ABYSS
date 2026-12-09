import { describe, expect, it } from 'vitest';
import { DEFAULT_TIME_SCALE } from '@/shared/canon';
import {
  DEBUG_OPTIONS_DISABLED,
  DEBUG_TIME_SCALE_RANGE,
  debugTimeScale,
  normalizeDebugTimeScale,
} from '@/shared/contracts';

describe('DebugOptions (A3)', () => {
  it('switches everything off in the production value', () => {
    expect(DEBUG_OPTIONS_DISABLED).toEqual({
      isEnabled: false,
      stressEnemyCount: 0,
      timeScale: DEFAULT_TIME_SCALE,
      physicsDebug: false,
    });
  });

  it.each<[string, unknown, number]>([
    ['a valid factor', 0.5, 0.5],
    ['a numeric string', '2', 2],
    ['a factor below the range', 0.01, DEBUG_TIME_SCALE_RANGE.min],
    ['a factor above the range', 10, DEBUG_TIME_SCALE_RANGE.max],
    ['undefined', undefined, DEFAULT_TIME_SCALE],
    ['0', 0, DEFAULT_TIME_SCALE],
    ['a negative factor', -1, DEFAULT_TIME_SCALE],
    ['NaN', Number.NaN, DEFAULT_TIME_SCALE],
    ['an empty string', '', DEFAULT_TIME_SCALE],
    ['text', 'fast', DEFAULT_TIME_SCALE],
  ])('normalises %s', (_label, raw, expected) => {
    expect(normalizeDebugTimeScale(raw)).toBe(expected);
  });

  it('reads the time factor of a debug configuration, defaulting to 1', () => {
    expect(debugTimeScale({ isEnabled: true, stressEnemyCount: 0 })).toBe(DEFAULT_TIME_SCALE);
    expect(debugTimeScale({ isEnabled: true, stressEnemyCount: 0, timeScale: 0.25 })).toBe(0.25);
  });
});
