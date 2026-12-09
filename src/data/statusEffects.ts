import type { DamageType, StatusEffectId } from '@/shared/canon';
import type { StatusControlRule, StatusEffectDef } from '@/shared/content';

/*
 * Canon 8.6 status effects with the start values of COMBAT_SYSTEM.md 6.2
 * (owner: combat-weapon-specialist).
 *
 * `controlByRole`: for control statuses (`stun`, `freeze`, `fear`) the factor
 * scales the duration; for slows (`slow`, `chill`) it scales the strength
 * (COMBAT 6.2, DR C16). Missing roles = `full`.
 *
 * `statusEffectTuning` holds the COMBAT 6.2 fields that `StatusEffectDef` does
 * not have yet (dot ratio, strength, immunity window, death jumps). Wish to the
 * software-architect: move them into the shared schema.
 */

const ELITE_CC: StatusControlRule = { mode: 'reduced', factor: 0.5 };
const ELITE_SLOW: StatusControlRule = { mode: 'reduced', factor: 0.75 };
const BOSS_SLOW: StatusControlRule = { mode: 'reduced', factor: 0.5 };

function status(
  id: StatusEffectId,
  fields: Omit<StatusEffectDef, 'id' | 'nameKey' | 'descriptionKey' | 'iconKey'>,
): StatusEffectDef {
  return {
    id,
    nameKey: `status.${id}.name`,
    descriptionKey: `status.${id}.description`,
    iconKey: `status_${id}`,
    ...fields,
  };
}

export const statusEffects: readonly StatusEffectDef[] = [
  status('bleed', {
    stackRule: 'stack', maxStacks: 10, duration: 2, tickInterval: 0.5, damageType: 'physical',
    affectedByDuration: true, tags: ['dot', 'status_bleed'],
  }),
  status('burn', {
    stackRule: 'refresh', maxStacks: 1, duration: 3, tickInterval: 0.5, damageType: 'fire',
    affectedByDuration: true, tags: ['dot', 'status_burn', 'fire'],
  }),
  status('chill', {
    stackRule: 'stack', maxStacks: 5, duration: 3,
    controlByRole: { elite: ELITE_SLOW, miniboss: BOSS_SLOW, boss: BOSS_SLOW },
    affectedByDuration: true, tags: ['status_chill', 'frost'],
  }),
  status('freeze', {
    stackRule: 'ignore', maxStacks: 1, duration: 1.5,
    controlByRole: { elite: ELITE_CC, miniboss: { mode: 'immune' }, boss: { mode: 'immune' } },
    affectedByDuration: false, tags: ['status_freeze', 'frost'],
  }),
  status('shock', {
    stackRule: 'refresh', maxStacks: 1, duration: 3,
    affectedByDuration: true, tags: ['status_shock', 'lightning'],
  }),
  status('stun', {
    stackRule: 'ignore', maxStacks: 1, duration: 0.6,
    controlByRole: { elite: ELITE_CC, miniboss: { mode: 'stagger' }, boss: { mode: 'stagger' } },
    affectedByDuration: false, tags: ['status_stun'],
  }),
  status('slow', {
    stackRule: 'refresh', maxStacks: 1, duration: 2,
    controlByRole: { elite: ELITE_SLOW, miniboss: BOSS_SLOW, boss: BOSS_SLOW },
    affectedByDuration: true, tags: ['status_slow'],
  }),
  status('weaken', { stackRule: 'refresh', maxStacks: 1, duration: 3, affectedByDuration: true, tags: ['status_weaken'] }),
  status('armor_break', {
    stackRule: 'stack', maxStacks: 5, duration: 4, affectedByDuration: true, tags: ['status_armor_break'],
  }),
  status('mark', { stackRule: 'refresh', maxStacks: 1, duration: 5, affectedByDuration: true, tags: ['status_mark'] }),
  status('rot', {
    stackRule: 'stack', maxStacks: 5, duration: 4, tickInterval: 1, damageType: 'necrotic',
    affectedByDuration: true, tags: ['dot', 'status_rot', 'necrotic'],
  }),
  status('curse', { stackRule: 'refresh', maxStacks: 1, duration: 4, affectedByDuration: true, tags: ['status_curse'] }),
  status('fear', {
    stackRule: 'ignore', maxStacks: 1, duration: 1.5,
    controlByRole: { elite: ELITE_CC, miniboss: { mode: 'immune' }, boss: { mode: 'immune' } },
    affectedByDuration: false, tags: ['status_fear'],
  }),
  status('soul_mark', {
    stackRule: 'refresh', maxStacks: 1, duration: 5, affectedByDuration: true, tags: ['status_soul_mark', 'soul'],
  }),
  status('taint', {
    stackRule: 'stack', maxStacks: 5, duration: 3, tickInterval: 0.5, damageType: 'corruption',
    affectedByDuration: true, tags: ['dot', 'status_taint', 'corruption'],
  }),
];

/** What a status does against an enemy (COMBAT 6.2 column "Wirkung gegen Gegner"). */
export type StatusEffectKind =
  | 'dot'
  | 'slow'
  | 'control'
  | 'vulnerability'
  | 'weaken'
  | 'armor_break'
  | 'crit_mark'
  | 'marker';

export interface StatusEffectTuning {
  readonly kind: StatusEffectKind;
  /** DoT: share of the triggering hit per stack and tick. */
  readonly dotRatio?: number;
  /** Strength: slow share (per stack for `chill`), vulnerability, crit bonus, damage or armor reduction. */
  readonly magnitude?: number;
  /** Vulnerability only for this damage type (`shock` → `lightning`). */
  readonly vulnerabilityType?: DamageType;
  /** Control statuses: immunity against the same status after expiry. */
  readonly immunityAfter?: number;
  /** `chill`: this many stacks turn into `freeze` (all stacks are removed). */
  readonly convertsAtStacks?: { readonly stacks: number; readonly into: StatusEffectId };
  /** Replacement on bosses where the status itself is immune (`freeze` → −30 % speed for 1.5 s). */
  readonly bossSubstituteSlow?: { readonly magnitude: number; readonly duration: number };
  /** Spreads on death (6.4): `keepStacks` moves all stacks with full duration, else the remaining duration (min). */
  readonly deathJump?: { readonly range: number; readonly keepStacks: boolean; readonly minDuration: number };
  /** Control statuses stop contact damage and the target's attacks (6.3). */
  readonly stopsContactDamage?: boolean;
}

export const statusEffectTuning: Readonly<Record<StatusEffectId, StatusEffectTuning>> = {
  bleed: { kind: 'dot', dotRatio: 0.1 },
  burn: { kind: 'dot', dotRatio: 0.1 },
  chill: { kind: 'slow', magnitude: 0.1, convertsAtStacks: { stacks: 5, into: 'freeze' } },
  freeze: {
    kind: 'control', immunityAfter: 2, stopsContactDamage: true,
    bossSubstituteSlow: { magnitude: 0.3, duration: 1.5 },
  },
  shock: {
    kind: 'vulnerability', magnitude: 0.15, vulnerabilityType: 'lightning',
    deathJump: { range: 220, keepStacks: false, minDuration: 1 },
  },
  stun: { kind: 'control', immunityAfter: 1, stopsContactDamage: true },
  slow: { kind: 'slow', magnitude: 0.3 },
  weaken: { kind: 'weaken', magnitude: 0.25 },
  armor_break: { kind: 'armor_break', magnitude: 0.1 },
  mark: { kind: 'crit_mark', magnitude: 0.15 },
  rot: { kind: 'dot', dotRatio: 0.1 },
  curse: { kind: 'vulnerability', magnitude: 0.15 },
  fear: { kind: 'control', immunityAfter: 3 },
  soul_mark: { kind: 'marker' },
  taint: { kind: 'dot', dotRatio: 0.08, deathJump: { range: 200, keepStacks: true, minDuration: 0 } },
};

/** COMBAT 6.2 / 5 – rules shared by all statuses. */
export const statusRules = {
  /** Sum of all speed reductions on an enemy (−70 %). */
  enemySlowCap: 0.7,
} as const;
