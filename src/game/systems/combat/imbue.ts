import type { DamageType, WeaponCategory } from '@/shared/canon';
import type { EffectDefOf, EffectStatusApplication } from '@/shared/content';

/*
 * Weapon imbue (COMBAT_SYSTEM.md 12.4 `imbue`, 4.8, MAGIC 12.2). Charges count
 * attack instances: every instance of an affected weapon that hits at least
 * one target uses exactly one charge; all its hits are imbued. Additional
 * instances from `amount` and child instances belong to their root attack and
 * use no charge of their own. Only one imbue at a time; a new one replaces it.
 * The hit class of the weapon never changes (10).
 */

const CATEGORY_TAG: Readonly<Record<WeaponCategory, string>> = {
  physical: 'physical_weapon',
  magical: 'magic_weapon',
  hybrid: 'hybrid_weapon',
};

export class ImbueState {
  private charges = 0;
  private remaining = 0;
  private affects: readonly string[] = [];
  /** Additional component (4.8): share × Ok in this damage type. */
  componentType: DamageType = 'fire';
  componentShare = 0;
  statuses: readonly EffectStatusApplication[] = [];

  get isActive(): boolean {
    return this.charges > 0 && this.remaining > 0;
  }

  get chargesLeft(): number {
    return this.isActive ? this.charges : 0;
  }

  get timeLeft(): number {
    return this.isActive ? this.remaining : 0;
  }

  /** Starts (or replaces) an imbue. `durationBonus` is the attribute `duration`. */
  apply(block: EffectDefOf<'imbue'>, durationBonus = 0): void {
    this.charges = Math.max(0, Math.floor(block.charges));
    this.remaining = block.duration * (1 + Math.max(0, durationBonus));
    this.affects = block.affects;
    this.componentType = block.addComponent.type;
    this.componentShare = block.addComponent.share;
    this.statuses = block.statuses;
  }

  /** Does the imbue apply to a weapon of this category? */
  affectsCategory(category: WeaponCategory): boolean {
    return this.isActive && this.affects.includes(CATEGORY_TAG[category]);
  }

  /**
   * Called once when an attack (root instance) lands its first hit.
   * Returns true when the attack is imbued and uses one charge.
   */
  consumeForAttack(category: WeaponCategory): boolean {
    if (!this.affectsCategory(category)) {
      return false;
    }
    this.charges -= 1;
    return true;
  }

  update(dt: number): void {
    if (this.remaining > 0) {
      this.remaining = Math.max(0, this.remaining - dt);
      if (this.remaining === 0) {
        this.charges = 0;
      }
    }
  }

  clear(): void {
    this.charges = 0;
    this.remaining = 0;
  }
}
