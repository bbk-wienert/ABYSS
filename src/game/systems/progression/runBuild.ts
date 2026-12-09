import type { AttributeId, RolledRarityId } from '@/shared/canon';
import type {
  AttributeModifier,
  ContentRef,
  PassiveDef,
  RarityRules,
  RelicDef,
  SpecializationId,
} from '@/shared/content';
import type { ItemSlot, OwnedItem, OwnedSlot } from './types';

/*
 * The build of one run (PROGRESSION 2.5): owned weapons, abilities, passives,
 * class stages, relics, specialization and banished refs. Discarded at the end
 * of the run (no save state in M2).
 */
export class RunBuild {
  readonly items: OwnedItem[] = [];
  readonly relics: ContentRef[] = [];
  readonly banished = new Set<ContentRef>();
  specializationId: SpecializationId | undefined;
  private nextOrder = 0;

  add(ref: ContentRef, slot: OwnedSlot, maxLevel: number, rarity?: RolledRarityId): OwnedItem {
    const item: OwnedItem = { ref, slot, level: 1, maxLevel, order: this.nextOrder, stageRarities: [] };
    this.nextOrder += 1;
    if (rarity !== undefined) {
      item.stageRarities.push(rarity);
    }
    this.items.push(item);
    return item;
  }

  find(ref: ContentRef): OwnedItem | undefined {
    return this.items.find((item) => item.ref === ref || item.evolvedFrom === ref);
  }

  owns(ref: ContentRef): boolean {
    return this.find(ref) !== undefined || this.relics.includes(ref);
  }

  countSlot(slot: ItemSlot): number {
    return this.items.reduce((count, item) => (item.slot === slot ? count + 1 : count), 0);
  }

  bySlot(slot: OwnedSlot): OwnedItem[] {
    return this.items.filter((item) => item.slot === slot);
  }
}

/** Stage value multiplied by the rarity factor (2.5.7); `multiply` scales the delta. */
function scaledModifier(modifier: AttributeModifier, factor: number): number {
  return modifier.mode === 'multiply' ? 1 + (modifier.value - 1) * factor : modifier.value * factor;
}

/**
 * Attribute modifiers of all owned passives (each stage × its rarity factor)
 * and relics, summed per attribute and mode. Integer attributes (`amount`,
 * `revives`) are summed as decimals and rounded down (canon 8.9). The stacking
 * with class and meta values is up to the combat stats (COMBAT_SYSTEM.md).
 */
export function buildAttributeModifiers(
  build: RunBuild,
  passives: ReadonlyMap<ContentRef, PassiveDef>,
  relics: ReadonlyMap<ContentRef, RelicDef>,
  rules: RarityRules,
): AttributeModifier[] {
  const sums = new Map<AttributeId, number>();
  const products = new Map<AttributeId, number>();
  const addModifier = (modifier: AttributeModifier, value: number): void => {
    if (modifier.mode === 'add') {
      sums.set(modifier.attribute, (sums.get(modifier.attribute) ?? 0) + value);
    } else {
      products.set(modifier.attribute, (products.get(modifier.attribute) ?? 1) * value);
    }
  };
  for (const item of build.items) {
    const passive = item.slot === 'passive' ? passives.get(item.ref) : undefined;
    if (passive === undefined) {
      continue;
    }
    item.stageRarities.forEach((rarity, stage) => {
      for (const modifier of passive.levels[stage]?.modifiers ?? []) {
        addModifier(modifier, scaledModifier(modifier, rules.factors[rarity]));
      }
    });
  }
  for (const ref of build.relics) {
    for (const modifier of relics.get(ref)?.modifiers ?? []) {
      addModifier(modifier, modifier.value);
    }
  }
  const integer: readonly AttributeId[] = rules.integerAttributes;
  const result: AttributeModifier[] = [];
  for (const [attribute, value] of sums) {
    // Round first so 1.6 + 1.0 stays 2 despite binary decimals.
    const rounded = Math.round(value * 1e9) / 1e9;
    result.push({ attribute, mode: 'add', value: integer.includes(attribute) ? Math.floor(rounded) : rounded });
  }
  for (const [attribute, value] of products) {
    result.push({ attribute, mode: 'multiply', value });
  }
  return result;
}
