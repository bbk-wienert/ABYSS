import type { DebugOptions } from '@/shared/contracts';

export const DEBUG_DISABLED: DebugOptions = { isEnabled: false, stressEnemyCount: 0 };

/**
 * Reads `?debug=1` and `?stress=N` from the URL – only in development builds.
 * Production always gets `DEBUG_DISABLED`, whatever the URL says.
 */
export function readDebugOptions(
  search: string = window.location.search,
  isDev: boolean = import.meta.env.DEV,
): DebugOptions {
  if (!isDev) {
    return DEBUG_DISABLED;
  }
  const params = new URLSearchParams(search);
  return {
    isEnabled: params.get('debug') === '1',
    stressEnemyCount: parseStressCount(params.get('stress')),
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
