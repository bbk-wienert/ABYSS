import { describe, expect, it } from 'vitest';
import { readDebugOptions } from '@/bridge/debugOptions';
import { DEBUG_OPTIONS_DISABLED, DEBUG_TIME_SCALE_RANGE } from '@/shared/contracts';

describe('readDebugOptions', () => {
  it('returns DEBUG_OPTIONS_DISABLED in production, whatever the URL says', () => {
    expect(readDebugOptions('?debug=1&stress=300&timescale=2&physics=1', false)).toBe(DEBUG_OPTIONS_DISABLED);
  });

  it('equals DEBUG_OPTIONS_DISABLED in development without parameters', () => {
    expect(readDebugOptions('', true)).toEqual(DEBUG_OPTIONS_DISABLED);
  });

  it('reads debug and stress as before', () => {
    expect(readDebugOptions('?debug=1&stress=250', true)).toMatchObject({ isEnabled: true, stressEnemyCount: 250 });
    expect(readDebugOptions('?debug=true&stress=-3', true)).toMatchObject({ isEnabled: false, stressEnemyCount: 0 });
    expect(readDebugOptions('?stress=1.5', true).stressEnemyCount).toBe(0);
  });

  it('reads the time scale through normalizeDebugTimeScale', () => {
    expect(readDebugOptions('?timescale=0.5', true).timeScale).toBe(0.5);
    expect(readDebugOptions('?timescale=99', true).timeScale).toBe(DEBUG_TIME_SCALE_RANGE.max);
    expect(readDebugOptions('?timescale=0.01', true).timeScale).toBe(DEBUG_TIME_SCALE_RANGE.min);
    expect(readDebugOptions('?timescale=abc', true).timeScale).toBe(1);
    expect(readDebugOptions('?timescale=-2', true).timeScale).toBe(1);
    expect(readDebugOptions('?timescale=', true).timeScale).toBe(1);
  });

  it('defaults physicsDebug to the M1 behaviour: debug=1 without stress test', () => {
    expect(readDebugOptions('?debug=1', true).physicsDebug).toBe(true);
    expect(readDebugOptions('?debug=1&stress=0', true).physicsDebug).toBe(true);
    expect(readDebugOptions('?debug=1&stress=200', true).physicsDebug).toBe(false);
    expect(readDebugOptions('?stress=0', true).physicsDebug).toBe(false);
  });

  it('lets ?physics=1 / ?physics=0 override the default', () => {
    expect(readDebugOptions('?physics=1', true).physicsDebug).toBe(true);
    expect(readDebugOptions('?debug=1&stress=200&physics=1', true).physicsDebug).toBe(true);
    expect(readDebugOptions('?debug=1&physics=0', true).physicsDebug).toBe(false);
    expect(readDebugOptions('?debug=1&physics=yes', true).physicsDebug).toBe(true);
  });
});
