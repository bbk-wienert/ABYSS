import type { DamageType, StatusEffectId } from '@/shared/canon';
import { magicRules, type ElementalType, type ReactionDef } from '@/data/abilities';
import { statusIndex } from '../combat';

/*
 * Elemental reactions (MAGIC 5.2): a hit of one element on a target that
 * carries the status of another element. Reactions are events, not statuses;
 * at most one per target every 0.5 s. Evaluated after the hit, so the hit's
 * own status counts (e.g. the chill stacks of a frost hit for `shatter`).
 * Pure rules plus a per-target cooldown table (typed arrays, no allocation).
 */

/** Read access to the statuses of a target (the combat `StatusRuntime`). */
export interface StatusReader {
  stackCount(target: number, status: number): number;
}

export function elementOf(type: DamageType): ElementalType | null {
  return type === 'fire' || type === 'frost' || type === 'lightning' ? type : null;
}

const STATUS_INDEX_CACHE = new Map<StatusEffectId, number>();

function indexOf(id: StatusEffectId): number {
  let index = STATUS_INDEX_CACHE.get(id);
  if (index === undefined) {
    index = statusIndex(id);
    STATUS_INDEX_CACHE.set(id, index);
  }
  return index;
}

export function stacksOf(statuses: StatusReader, target: number, id: StatusEffectId): number {
  return statuses.stackCount(target, indexOf(id));
}

/** First reaction of `list` whose trigger matches (data order = priority), or null. */
export function findReaction(
  element: ElementalType,
  statuses: StatusReader,
  target: number,
  list: readonly ReactionDef[] = magicRules.reactions.list,
): ReactionDef | null {
  for (const reaction of list) {
    for (const trigger of reaction.triggers) {
      if (trigger.hitElement !== element) {
        continue;
      }
      let matches = true;
      for (const condition of trigger.allOf) {
        if (stacksOf(statuses, target, condition.status) < condition.minStacks) {
          matches = false;
          break;
        }
      }
      if (matches) {
        return reaction;
      }
    }
  }
  return null;
}

/**
 * Multiplier on the triggering hit. Reward reactions grow with `bonus`
 * (`prism_heart`, class traits); the price (`quench`) is lowered by
 * `quenchRelief` and never turns into a bonus (MAGIC 13 limits).
 */
export function reactionHitMultiplier(reaction: ReactionDef, frozen: boolean, bonus: number, quenchRelief: number): number {
  if (reaction.isPrice) {
    return Math.min(1, reaction.hitMultiplier + Math.max(0, quenchRelief));
  }
  const base = frozen && reaction.hitMultiplierVsFreeze !== undefined ? reaction.hitMultiplierVsFreeze : reaction.hitMultiplier;
  return 1 + (base - 1) * (1 + Math.max(0, bonus));
}

/** Per-target internal cooldown of reactions. */
export class ReactionCooldowns {
  private readonly last: Float64Array;
  readonly cooldown: number;

  constructor(capacity: number, cooldown: number = magicRules.reactions.perTargetCooldown) {
    this.last = new Float64Array(capacity).fill(Number.NEGATIVE_INFINITY);
    this.cooldown = cooldown;
  }

  canReact(target: number, now: number): boolean {
    const last = this.last[target];
    return last !== undefined && now - last >= this.cooldown - 1e-9;
  }

  mark(target: number, now: number): void {
    if (target >= 0 && target < this.last.length) {
      this.last[target] = now;
    }
  }

  release(target: number): void {
    if (target >= 0 && target < this.last.length) {
      this.last[target] = Number.NEGATIVE_INFINITY;
    }
  }

  clear(): void {
    this.last.fill(Number.NEGATIVE_INFINITY);
  }
}
