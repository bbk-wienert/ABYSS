import { STATUS_EFFECT_IDS, type StatusEffectId } from '@/shared/canon';
import type { StatusControlRule, StatusEffectDef } from '@/shared/content';
import type { StatusEffectTuning } from '@/data/statusEffects';
import { damageTypeIndex, type TargetCategory } from './combatRules';

/** Resolved status definition used by the runtime (index = position in STATUS_EFFECT_IDS). */
export interface StatusEntry {
  readonly id: StatusEffectId;
  readonly index: number;
  readonly stackRule: StatusEffectDef['stackRule'];
  readonly maxStacks: number;
  readonly duration: number;
  /** 0 = no ticks. */
  readonly tickInterval: number;
  readonly damageTypeIndex: number;
  readonly affectedByDuration: boolean;
  readonly tuning: StatusEffectTuning;
  readonly isDot: boolean;
  readonly isControl: boolean;
  readonly rules: Readonly<Record<TargetCategory, StatusControlRule>>;
}

export const STATUS_COUNT = STATUS_EFFECT_IDS.length;

const STATUS_INDEX = new Map<StatusEffectId, number>(STATUS_EFFECT_IDS.map((id, index) => [id, index]));

export function statusIndex(id: StatusEffectId): number {
  return STATUS_INDEX.get(id) ?? -1;
}

export function statusIdAt(index: number): StatusEffectId {
  return STATUS_EFFECT_IDS[index] ?? 'bleed';
}

const FULL: StatusControlRule = { mode: 'full' };

/** Builds the runtime table from the status data; every canon status needs a definition. */
export function buildStatusTable(
  definitions: readonly StatusEffectDef[],
  tuning: Readonly<Record<StatusEffectId, StatusEffectTuning>>,
): readonly StatusEntry[] {
  return STATUS_EFFECT_IDS.map((id, index) => {
    const def = definitions.find((entry) => entry.id === id);
    if (def === undefined) {
      throw new Error(`Status effect "${id}" has no definition`);
    }
    const statusTuning = tuning[id];
    const byRole = def.controlByRole ?? {};
    return {
      id,
      index,
      stackRule: def.stackRule,
      maxStacks: def.maxStacks,
      duration: def.duration,
      tickInterval: def.tickInterval ?? 0,
      damageTypeIndex: damageTypeIndex(def.damageType ?? 'physical'),
      affectedByDuration: def.affectedByDuration,
      tuning: statusTuning,
      isDot: statusTuning.kind === 'dot' && (def.tickInterval ?? 0) > 0,
      isControl: statusTuning.kind === 'control',
      rules: {
        normal: FULL,
        elite: byRole.elite ?? FULL,
        boss: byRole.boss ?? byRole.miniboss ?? FULL,
      },
    };
  });
}

/** Largest `maxStacks` of the table (size of the per-stack potency arrays). */
export function maxStacksOf(table: readonly StatusEntry[]): number {
  let max = 1;
  for (const entry of table) {
    max = Math.max(max, entry.maxStacks);
  }
  return max;
}
