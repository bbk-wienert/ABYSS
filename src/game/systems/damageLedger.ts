import { toContentRef, type AbilityDef, type ContentRef, type EffectDef } from '@/shared/content';
import type { StatusEffectId } from '@/shared/canon';
import type { RunDamageSource } from '@/shared/state';

/*
 * Damage dealt per source for the result screen (`RunSummary.damageBySource`,
 * TA 17.8): weapons by id, spells and class abilities by the effect that hit
 * (effect id → ability, built once from the ability data), damage over time
 * by status. Hot path: map lookups only; refs are interned on first use.
 */

export class DamageLedger {
  private readonly totals = new Map<ContentRef, number>();
  private readonly weaponRefs = new Map<string, ContentRef>();
  private readonly statusRefs = new Map<string, ContentRef>();
  private readonly abilityByEffect = new Map<string, ContentRef>();

  constructor(abilities: readonly AbilityDef[]) {
    for (const ability of abilities) {
      const ref = toContentRef('ability', ability.id);
      for (const level of ability.levels) {
        for (const block of level.effects) {
          this.indexEffect(block, ref, 0);
        }
      }
    }
  }

  /** A hit of a weapon (`weaponId`) or of an ability effect (`effectId`). */
  addHit(amount: number, weaponId: string | null, effectId: string | null): void {
    if (amount <= 0) {
      return;
    }
    let ref: ContentRef | undefined;
    if (weaponId !== null) {
      ref = this.weaponRefs.get(weaponId);
      if (ref === undefined) {
        ref = `weapon:${weaponId}`;
        this.weaponRefs.set(weaponId, ref);
      }
    } else if (effectId !== null) {
      ref = this.abilityByEffect.get(effectId);
    }
    if (ref !== undefined) {
      this.totals.set(ref, (this.totals.get(ref) ?? 0) + amount);
    }
  }

  addDot(amount: number, status: StatusEffectId): void {
    if (amount <= 0) {
      return;
    }
    let ref = this.statusRefs.get(status);
    if (ref === undefined) {
      ref = toContentRef('status_effect', status);
      this.statusRefs.set(status, ref);
    }
    this.totals.set(ref, (this.totals.get(ref) ?? 0) + amount);
  }

  /** Sources sorted by damage (descending), rounded down; zero entries are left out. */
  toSources(): RunDamageSource[] {
    const sources: RunDamageSource[] = [];
    for (const [ref, damage] of this.totals) {
      const rounded = Math.floor(damage);
      if (rounded > 0) {
        sources.push({ ref, damage: rounded });
      }
    }
    return sources.sort((a, b) => b.damage - a.damage || (a.ref < b.ref ? -1 : 1));
  }

  clear(): void {
    this.totals.clear();
  }

  private indexEffect(block: EffectDef, ref: ContentRef, depth: number): void {
    if (!this.abilityByEffect.has(block.effectId)) {
      this.abilityByEffect.set(block.effectId, ref);
    }
    if (depth >= 4) {
      return;
    }
    for (const child of block.children) {
      this.indexEffect(child.block, ref, depth + 1);
    }
  }
}
