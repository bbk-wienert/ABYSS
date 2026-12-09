import type { CombatRulesDef } from '@/shared/content';

/*
 * Run-wide combat rules (COMBAT_SYSTEM.md 2–11; schema `CombatRulesDef`,
 * check `validateCombatRules`). Owner: combat-weapon-specialist.
 *
 * Registered by A5b, filled later: today the values still live in
 * `COMBAT_RULES` (src/game/systems/combat/combatRules.ts). Moving them here
 * means `combatRules: CombatRulesDef = { … }` (the shape is identical) and
 * `COMBAT_RULES = combatRules` in the combat core. Until then `undefined`.
 */
export const combatRules: CombatRulesDef | undefined = undefined;
