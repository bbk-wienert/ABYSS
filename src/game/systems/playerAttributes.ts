import { ATTRIBUTE_IDS, type AttributeId } from '@/shared/canon';
import type { AttributeDef, AttributeModifier } from '@/shared/content';

/*
 * Final player attributes of a run (canon 8.3): base value, plus the sum of
 * `add` modifiers, times the product of `multiply` modifiers, clamped to the
 * cap. Sources: class modifiers and the progression build
 * (`ProgressionSystem.attributeModifiers()`). Recomputed only when the build
 * changes (allocation allowed there); reads are allocation-free.
 * Interim stacking rule until the combat specialist defines COMBAT 4.
 */

const INDEX = new Map<AttributeId, number>(ATTRIBUTE_IDS.map((id, index) => [id, index]));

export class PlayerAttributes {
  private readonly base = new Float64Array(ATTRIBUTE_IDS.length);
  private readonly caps = new Float64Array(ATTRIBUTE_IDS.length);
  private readonly values = new Float64Array(ATTRIBUTE_IDS.length);
  private readonly sums = new Float64Array(ATTRIBUTE_IDS.length);
  private readonly products = new Float64Array(ATTRIBUTE_IDS.length);

  constructor(defs: readonly AttributeDef[]) {
    this.caps.fill(Number.POSITIVE_INFINITY);
    for (const def of defs) {
      const index = INDEX.get(def.id);
      if (index !== undefined) {
        this.base[index] = def.base;
        this.caps[index] = def.cap ?? Number.POSITIVE_INFINITY;
      }
    }
    this.recompute([]);
  }

  get(id: AttributeId): number {
    return this.values[INDEX.get(id) ?? 0] ?? 0;
  }

  /** Recomputes every attribute from the base values and `modifiers` (any order). */
  recompute(...modifierLists: readonly (readonly AttributeModifier[])[]): void {
    this.sums.fill(0);
    this.products.fill(1);
    for (const list of modifierLists) {
      for (const modifier of list) {
        const index = INDEX.get(modifier.attribute);
        if (index === undefined) {
          continue;
        }
        if (modifier.mode === 'add') {
          this.sums[index] = (this.sums[index] ?? 0) + modifier.value;
        } else {
          this.products[index] = (this.products[index] ?? 1) * modifier.value;
        }
      }
    }
    for (let index = 0; index < ATTRIBUTE_IDS.length; index += 1) {
      const raw = ((this.base[index] ?? 0) + (this.sums[index] ?? 0)) * (this.products[index] ?? 1);
      this.values[index] = Math.min(raw, this.caps[index] ?? Number.POSITIVE_INFINITY);
    }
  }
}
