import type { PathId, Tag } from '@/shared/canon';
import { passiveId, type PassiveDef } from '@/shared/content';

/*
 * The 4 magic MVP passives (MAGIC 13, DECISIONS Q21 c; owner: magic-ability-specialist).
 *
 * Data proposal for the registry: `src/data/passives.ts` belongs to the
 * progression owner, so these definitions are exported here and merged into
 * the content bundle by the software-architect (`passive: [...passives,
 * ...magicPassives]`). The passives have no attribute modifiers; their rules
 * are run by the magic system from `magicPassiveRules`.
 *
 * Values are increments per stage at rarity `common` (index 0 = stage 1); the
 * rolled rarity multiplies one stage (canon 8.9, PROGRESSION 2.5.7), exactly as
 * in `passives.ts`.
 */

export type MagicPassiveId = 'spell_weave' | 'mana_overflow' | 'resonant_edge' | 'prism_heart';

const STAGES = 5;

interface MagicPassiveRow {
  readonly id: MagicPassiveId;
  readonly paths: readonly PathId[];
  readonly tags: readonly Tag[];
  readonly synergyTags: readonly Tag[];
}

const ROWS: readonly MagicPassiveRow[] = [
  { id: 'spell_weave', paths: ['arcane', 'union'], tags: ['passive', 'on_hit'], synergyTags: ['spell'] },
  { id: 'mana_overflow', paths: ['arcane'], tags: ['passive', 'resource'], synergyTags: ['spell'] },
  { id: 'resonant_edge', paths: ['union'], tags: ['passive', 'resource'], synergyTags: ['spell'] },
  { id: 'prism_heart', paths: ['arcane', 'union'], tags: ['passive'], synergyTags: ['elemental', 'elemental_magic'] },
];

export const magicPassives: readonly PassiveDef[] = ROWS.map((row) => ({
  id: passiveId(row.id),
  nameKey: `passive.${row.id}.name`,
  descriptionKey: `passive.${row.id}.description`,
  rarity: 'common',
  levels: Array.from({ length: STAGES }, () => ({ modifiers: [] })),
  tags: row.tags,
  synergyTags: row.synergyTags,
  baseWeight: 100,
  minLevel: 1,
  paths: row.paths,
  source: 'magic',
}));

/** MAGIC 13 – rule values per stage increment (common). Bonus group C for the conditional damage bonuses (COMBAT 4.3). */
export const magicPassiveRules = {
  spell_weave: {
    /** Spells of two different schools hit the same target within this window … */
    window: 2,
    /** … then it takes more spell damage for this long. */
    duration: 3,
    bonusPerStage: [0.06, 0.03, 0.03, 0.03, 0.03],
  },
  mana_overflow: {
    manaThreshold: 80,
    bonusPerStage: [0.05, 0.03, 0.03, 0.03, 0.03],
  },
  resonant_edge: {
    attunementSecondsPerStage: [0.5, 0.5, 0.5, 0.5, 0.5],
    /** From this stage on spell cooldowns run faster during attunement. */
    cooldownSpeedFromStage: 3,
    cooldownSpeedBonus: 0.2,
  },
  prism_heart: {
    reactionBonusPerStage: [0.1, 0.05, 0.05, 0.05, 0.05],
    /** Lowers the quench malus (−25 %); never beyond 0 (MAGIC 13 limits). */
    quenchReliefPerStage: [0.05, 0.05, 0.05, 0.05, 0.05],
  },
} as const;
