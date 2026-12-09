import type { EffectDef } from '@/shared/content';
import type { PlayerDefense } from '../systems/combat/playerDefense';
import type { ManaPool } from '../systems/magic/manaPool';
import type { PathResources } from '../systems/pathResources';

/*
 * Ability blocks that act on the player (`MagicHostPort.applySelfEffect`):
 * buff modifiers, barriers, heals and resources (COMBAT 12.4). Attribute
 * modifiers of timed buffs and `dash_lock` are not applied yet (class system
 * I1 / corruption M3); every other M2 block is.
 */

export interface SelfEffectTarget {
  readonly defense: PlayerDefense;
  readonly resources: PathResources;
  readonly mana: ManaPool;
}

export function applySelfEffect(block: EffectDef, damageFactor: number, target: SelfEffectTarget): void {
  const { defense } = target;
  switch (block.kind) {
    case 'buff':
      for (const modifier of block.buffModifiers ?? []) {
        switch (modifier.id) {
          case 'negate_charges':
            defense.addNegateCharges(modifier.charges, block.duration);
            break;
          case 'block_cone':
            defense.setBlockCone(modifier.angle, modifier.damageReduction, modifier.negatesProjectiles, block.duration);
            break;
          case 'parry_window':
            defense.openParryWindow(modifier.window, modifier.charges ?? 1);
            break;
          case 'life_floor':
            defense.setLifeFloor(modifier.minHealth ?? 1, block.duration);
            break;
          case 'untargetable':
            defense.setUntargetable(block.duration);
            break;
          case 'dash_lock':
            break;
        }
      }
      return;
    case 'barrier': {
      const base = block.amountMode === 'max_health_share' ? block.amount * defense.maxHealth : block.amount;
      defense.addBarrier(base * Math.max(0, damageFactor), block.duration, block.stackRule, block.maxAmount);
      return;
    }
    case 'heal': {
      const amount = block.amountMode === 'max_health_share' ? block.amount * defense.maxHealth : block.amount;
      defense.heal(amount);
      return;
    }
    case 'resource':
      switch (block.resource) {
        case 'mana':
          target.mana.add(block.amount);
          return;
        case 'resolve':
        case 'resonance':
        case 'spark':
          target.resources.add(block.resource, block.amount);
          return;
        default:
          return;
      }
    default:
      return;
  }
}
