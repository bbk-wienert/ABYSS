import type { AttributeDef } from '@/shared/content';

/**
 * M1: attribute value without modifiers, clamped to its cap. The stacking
 * formula for class and upgrade modifiers belongs to COMBAT_SYSTEM.md and is
 * added by the combat-weapon-specialist.
 */
export function baseAttributeValue(attribute: AttributeDef): number {
  return attribute.cap === null ? attribute.base : Math.min(attribute.base, attribute.cap);
}

/** Movement speed in px/s: base speed × `move_speed` multiplier (canon 8.3). */
export function resolveMoveSpeed(baseMoveSpeed: number, moveSpeedAttribute: AttributeDef): number {
  return baseMoveSpeed * baseAttributeValue(moveSpeedAttribute);
}
