import type { AttributeId } from '../canon/attributes';

/*
 * Effect lines of a level-up card (UI 5.3 `StatDelta`, 10.2; K1 wish, A5b).
 * The game computes the numbers (it knows the build and the formulas); the UI
 * only formats them and looks up the label per `stat` (`stat.<stat>` texts).
 */

/** Item values that are not player attributes. Attribute ids cover the rest. */
export const ITEM_STAT_IDS = [
  'hit_damage',
  'tick_damage',
  'attack_interval',
  'cooldown',
  'instances',
  'projectiles',
  'targets',
  'pierce',
  'jumps',
  'radius',
  'range',
  'effect_duration',
  'cost',
  'heal',
  'barrier',
  'max_stacks',
] as const;
export type ItemStatId = (typeof ITEM_STAT_IDS)[number];

/** Attribute ids (passives, relics: bonus values) or item values (weapons, abilities). */
export type StatDeltaId = AttributeId | ItemStatId;

/**
 * Display unit. `percent` values are decimals (0.4 = 40 %); `seconds` real
 * seconds; `flat` plain numbers (damage, counts, distances in u).
 */
export const STAT_DELTA_UNITS = ['flat', 'percent', 'seconds'] as const;
export type StatDeltaUnit = (typeof STAT_DELTA_UNITS)[number];

/** UI 10.2 – at most this many lines per card, most important first. */
export const STAT_DELTA_MAX_LINES = 4;

export interface StatDelta {
  readonly stat: StatDeltaId;
  readonly unit: StatDeltaUnit;
  /** Value before the pick; missing = new object, the line shows the core value `to` only. */
  readonly from?: number;
  /** Value after the pick (bonus attributes: the total bonus, e.g. 0.53 for „+53 %“). */
  readonly to: number;
  /** Canon 8.3 cap that `to` reaches; set only then (UI „erreicht Obergrenze“). */
  readonly cap?: number;
  /** Part of the pick without effect because of `cap` (same unit, ≥ 0). */
  readonly overCap?: number;
}
