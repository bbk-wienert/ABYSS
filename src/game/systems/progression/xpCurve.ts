import type { ProgressionRulesDef } from '@/shared/content';

type XpCurve = ProgressionRulesDef['xpCurve'];

/** Decimal XP sums (e.g. 0.1 + 0.2) must not miss a level by a rounding error. */
const XP_EPSILON = 1e-9;

/** PROGRESSION 2.2 – XP needed from `level` to `level + 1`; no maximum level. */
export function xpToNext(level: number, curve: XpCurve): number {
  const steps = level - 1;
  return Math.round(curve.a + curve.b * steps + curve.c * steps * steps);
}

/** Total XP needed to reach `level` from level 1. */
export function totalXpForLevel(level: number, curve: XpCurve): number {
  let total = 0;
  for (let current = 1; current < level; current += 1) {
    total += xpToNext(current, curve);
  }
  return total;
}

export interface XpProgress {
  level: number;
  /** XP inside the current level (decimal, PROGRESSION 2.3.1). */
  xp: number;
}

/**
 * Adds XP and returns the levels reached, in order. Excess XP carries over;
 * one call may reach several levels (2.4).
 */
export function applyXp(progress: XpProgress, amount: number, curve: XpCurve): number[] {
  const reached: number[] = [];
  if (!(amount > 0)) {
    return reached;
  }
  progress.xp += amount;
  let needed = xpToNext(progress.level, curve);
  while (progress.xp + XP_EPSILON >= needed) {
    progress.xp = Math.max(0, progress.xp - needed);
    progress.level += 1;
    reached.push(progress.level);
    needed = xpToNext(progress.level, curve);
  }
  return reached;
}
