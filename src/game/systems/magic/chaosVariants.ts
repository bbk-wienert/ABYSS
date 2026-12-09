import { STATUS_EFFECT_IDS, type StatusEffectId } from '@/shared/canon';
import type { EffectChild, EffectDef, EffectDefOf } from '@/shared/content';
import { effectId } from '@/shared/content';

/*
 * Per-cast variants of chaos projectiles (MAGIC 9.3.1): bounces as an
 * `on_hit` chain child, level-5 splits as extra one-bounce chains and the
 * rolled random status of the cast. The combat `castEffect` has no per-cast
 * extras (wish: `CastContext.randomStatus` / bounce support), so variants are
 * built once per combination and cached: at most a few hundred small
 * objects per run, never one per frame.
 */

const NO_STATUS = STATUS_EFFECT_IDS.length;

export class ChaosVariantCache {
  private readonly cache = new Map<EffectDef, Map<number, EffectDef>>();

  get size(): number {
    let count = 0;
    for (const variants of this.cache.values()) {
      count += variants.size;
    }
    return count;
  }

  /** `block` with `jumps` bounces (range `jumpRange`), `splits` extra chains and a random status. */
  variant(block: EffectDef, jumps: number, splits: number, jumpRange: number, status: StatusEffectId | null, statusChance: number): EffectDef {
    const statusKey = status === null ? NO_STATUS : STATUS_EFFECT_IDS.indexOf(status);
    const key = (jumps * 16 + splits) * 32 + statusKey;
    let variants = this.cache.get(block);
    if (variants === undefined) {
      variants = new Map<number, EffectDef>();
      this.cache.set(block, variants);
    }
    const cached = variants.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const built = build(block, jumps, splits, jumpRange, status, statusChance);
    variants.set(key, built);
    return built;
  }
}

function build(block: EffectDef, jumps: number, splits: number, jumpRange: number, status: StatusEffectId | null, statusChance: number): EffectDef {
  const statuses = status === null ? block.statuses : [...block.statuses, { id: status, chance: statusChance }];
  const chain = (count: number, suffix: string): EffectChild => {
    const child: EffectDefOf<'chain'> = {
      kind: 'chain',
      effectId: effectId(`${block.effectId}_${suffix}`),
      tags: block.tags,
      synergyTags: block.synergyTags,
      ...(block.school === undefined ? {} : { school: block.school }),
      hitClass: block.hitClass,
      ...(block.damage === undefined ? {} : { damage: block.damage }),
      statuses,
      targeting: 'nearest',
      scaling: block.scaling,
      children: [],
      jumps: count,
      jumpRange,
      falloff: 1,
    };
    return { trigger: 'on_hit', block: child };
  };
  const children: EffectChild[] = [...block.children];
  if (jumps > 0) {
    children.push(chain(jumps, 'bounce'));
  }
  for (let split = 0; split < splits; split += 1) {
    children.push(chain(1, `split_${String(split)}`));
  }
  return { ...block, statuses, children } as EffectDef;
}
