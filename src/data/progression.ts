import type { ProgressionRulesDef } from '@/shared/content';

/**
 * Run progression constants (owner: roguelite-progression-specialist).
 * Start values from PROGRESSION_SYSTEM.md 2 (xp_to_next).
 */
export const progressionRules: ProgressionRulesDef = {
  xpCurve: { a: 5, b: 5, c: 0.15 },
};
