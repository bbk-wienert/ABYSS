import type { ContentRef } from '@/shared/content';
import type { AppliedReward } from '../systems/progression/applyOption';
import type { OwnedSlot } from '../systems/progression/types';

/*
 * Applies a progression reward to the run systems (PROGRESSION 2.4 step 4):
 * equips or levels weapons and abilities in stable slots, evolves in place,
 * sets class stages, adds magic passive stages, heals and refreshes the
 * attributes after passives and relics. Pure logic over a port, so the
 * level-up flow is testable without Phaser.
 */

export interface RewardPort {
  equipWeapon(slot: number, weaponId: string, level: number): void;
  equipAbility(slot: number, abilityId: string, level: number): void;
  setClassAbility(abilityId: string, level: number): void;
  setUltimate(abilityId: string, level: number): void;
  /** A passive stage was taken; `ref` is `passive:<id>` (magic passives get their own stage). */
  addPassiveStage(passiveId: string, ref: ContentRef): void;
  /** Passives, relics or class stages changed: recompute attributes. */
  refreshAttributes(): void;
  healShare(maxHealthShare: number): void;
  addLightshards(amount: number): void;
  /** The loadout changed (send `loadoutUpdated`). */
  loadoutChanged(): void;
  /** Rewards the run cannot apply yet are reported, never swallowed (TA 11.1). */
  warn(message: string): void;
}

/** `kind:id` → id. */
export function refId(ref: ContentRef): string {
  return ref.slice(ref.indexOf(':') + 1);
}

export class RewardApplier {
  private readonly port: RewardPort;
  private readonly weaponSlots = new Map<ContentRef, number>();
  private readonly abilitySlots = new Map<ContentRef, number>();

  constructor(port: RewardPort) {
    this.port = port;
  }

  /** Run start: the start weapon sits in slot 0. */
  registerStartWeapon(ref: ContentRef): void {
    this.weaponSlots.set(ref, 0);
  }

  weaponSlotOf(ref: ContentRef): number | undefined {
    return this.weaponSlots.get(ref);
  }

  apply(reward: AppliedReward): void {
    const port = this.port;
    switch (reward.type) {
      case 'item_gained':
        this.applyItem(reward.ref, reward.slot, reward.level);
        port.loadoutChanged();
        return;
      case 'evolved':
        this.applyEvolution(reward.from, reward.to, reward.level);
        port.loadoutChanged();
        return;
      case 'relic_gained':
        port.refreshAttributes();
        port.loadoutChanged();
        return;
      case 'heal':
        port.healShare(reward.maxHealthShare);
        return;
      case 'lightshards':
        port.addLightshards(reward.amount);
        return;
      case 'specialization':
        // Specialization content follows with the class system (I1); the id is in the build.
        port.loadoutChanged();
        return;
      case 'offer_changed':
        return;
    }
  }

  private applyItem(ref: ContentRef, slot: OwnedSlot, level: number): void {
    const port = this.port;
    const id = refId(ref);
    switch (slot) {
      case 'weapon':
        port.equipWeapon(this.slotFor(this.weaponSlots, ref), id, level);
        return;
      case 'ability':
        port.equipAbility(this.slotFor(this.abilitySlots, ref), id, level);
        return;
      case 'passive':
        port.addPassiveStage(id, ref);
        port.refreshAttributes();
        return;
      case 'class_ability':
        port.setClassAbility(id, level);
        return;
      case 'ultimate':
        port.setUltimate(id, level);
        return;
    }
  }

  private applyEvolution(from: ContentRef, to: ContentRef, level: number): void {
    const weaponSlot = this.weaponSlots.get(from);
    if (weaponSlot !== undefined) {
      this.weaponSlots.delete(from);
      this.weaponSlots.set(to, weaponSlot);
      this.port.equipWeapon(weaponSlot, refId(to), level);
      return;
    }
    const abilitySlot = this.abilitySlots.get(from);
    if (abilitySlot !== undefined) {
      this.abilitySlots.delete(from);
      this.abilitySlots.set(to, abilitySlot);
      this.port.equipAbility(abilitySlot, refId(to), level);
      return;
    }
    this.port.warn(`[game] Evolution ${from} → ${to} has no equipped source`);
  }

  /** Existing slot of `ref` or the next free one (slots never move, WEAPON 4.2). */
  private slotFor(slots: Map<ContentRef, number>, ref: ContentRef): number {
    const existing = slots.get(ref);
    if (existing !== undefined) {
      return existing;
    }
    const slot = slots.size;
    slots.set(ref, slot);
    return slot;
  }
}
