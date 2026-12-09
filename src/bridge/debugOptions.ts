import { DEBUG_OPTIONS_DISABLED, normalizeDebugTimeScale, type DebugOptions } from '@/shared/contracts';

/**
 * Reads the debug URL parameters – only in development builds. Production always
 * gets `DEBUG_OPTIONS_DISABLED`, whatever the URL says.
 *
 * - `?debug=1` – debug overlay and perf stats
 * - `?stress=N` – N placeholder enemies (non-negative integer)
 * - `?timescale=X` – GameClock time factor (TA 17.4), via `normalizeDebugTimeScale`
 * - `?physics=1` / `?physics=0` – Arcade physics debug drawing; without the parameter
 *   the M1 behaviour applies: on with `debug=1` and no stress test
 */
export function readDebugOptions(
  search: string = window.location.search,
  isDev: boolean = import.meta.env.DEV,
): DebugOptions {
  if (!isDev) {
    return DEBUG_OPTIONS_DISABLED;
  }
  const params = new URLSearchParams(search);
  const isEnabled = params.get('debug') === '1';
  const stressEnemyCount = parseStressCount(params.get('stress'));
  return {
    isEnabled,
    stressEnemyCount,
    timeScale: normalizeDebugTimeScale(params.get('timescale') ?? undefined),
    physicsDebug: parsePhysicsDebug(params.get('physics'), isEnabled && stressEnemyCount === 0),
  };
}

/** Non-negative integer, anything else (missing, negative, NaN, decimals) → 0. */
function parseStressCount(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) {
    return 0;
  }
  const count = Number(value);
  return Number.isSafeInteger(count) ? count : 0;
}

/** `1` → on, `0` → off, anything else → `fallback`. */
function parsePhysicsDebug(value: string | null, fallback: boolean): boolean {
  if (value === '1') {
    return true;
  }
  if (value === '0') {
    return false;
  }
  return fallback;
}
