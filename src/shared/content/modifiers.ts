import type { AttributeId } from '../canon/attributes';

/**
 * Change of one attribute. `add` adds `value` (percentages as decimals, canon 8.1),
 * `multiply` multiplies. The exact stacking formula is defined in COMBAT_SYSTEM.md.
 */
export const MODIFIER_MODES = ['add', 'multiply'] as const;
export type ModifierMode = (typeof MODIFIER_MODES)[number];

export interface AttributeModifier {
  readonly attribute: AttributeId;
  readonly mode: ModifierMode;
  readonly value: number;
}
