import type { AttributeId, PathId, Tag } from '@/shared/canon';
import { passiveId, type PassiveDef } from '@/shared/content';

/*
 * Passive upgrades (owner: roguelite-progression-specialist).
 * PROGRESSION_SYSTEM.md 3.2 – the 10 general MVP passives (12). Magic passives
 * (MAGIC_SYSTEM.md 13) and class passives (CLASS_SYSTEM.md) are added by their
 * owners' data on request.
 *
 * `levels[i]` is the increment of stage i + 1 at rarity `common`; the rolled
 * rarity multiplies this one stage (2.5.7). `rarity` is the base rarity of the
 * listed values, not a fixed rarity (canon 8.9: passive stages roll it).
 */

const ALL_PATHS: readonly PathId[] = ['steel', 'arcane', 'union'];
const STAGES = 5;

interface GeneralPassiveRow {
  readonly id: string;
  readonly attribute: AttributeId;
  /** Increment per stage at `common`. */
  readonly perStage: number;
  readonly baseWeight: number;
  readonly minLevel: number;
  readonly tags: readonly Tag[];
}

/** PROGRESSION 3.2, column MVP. */
const GENERAL_PASSIVES: readonly GeneralPassiveRow[] = [
  { id: 'war_fervor', attribute: 'damage', perStage: 0.05, baseWeight: 100, minLevel: 1, tags: ['passive'] },
  { id: 'vital_ember', attribute: 'max_health', perStage: 12, baseWeight: 100, minLevel: 1, tags: ['passive', 'defense'] },
  { id: 'mending_ash', attribute: 'health_regen', perStage: 0.3, baseWeight: 90, minLevel: 1, tags: ['passive', 'heal'] },
  { id: 'fleetfoot', attribute: 'move_speed', perStage: 0.04, baseWeight: 100, minLevel: 1, tags: ['passive', 'movement'] },
  { id: 'quick_hands', attribute: 'attack_speed', perStage: 0.06, baseWeight: 100, minLevel: 1, tags: ['passive'] },
  { id: 'clear_mind', attribute: 'cooldown_reduction', perStage: 0.04, baseWeight: 100, minLevel: 1, tags: ['passive'] },
  { id: 'wide_reach', attribute: 'area', perStage: 0.07, baseWeight: 100, minLevel: 1, tags: ['passive', 'aoe'] },
  { id: 'lingering', attribute: 'duration', perStage: 0.08, baseWeight: 90, minLevel: 1, tags: ['passive', 'zone'] },
  { id: 'keen_eye', attribute: 'crit_chance', perStage: 0.03, baseWeight: 100, minLevel: 1, tags: ['passive', 'crit'] },
  { id: 'lodestar', attribute: 'pickup_radius', perStage: 0.25, baseWeight: 80, minLevel: 1, tags: ['passive', 'pickup'] },
];

function toPassiveDef(row: GeneralPassiveRow): PassiveDef {
  return {
    id: passiveId(row.id),
    nameKey: `passive.${row.id}.name`,
    descriptionKey: `passive.${row.id}.description`,
    rarity: 'common',
    levels: Array.from({ length: STAGES }, () => ({
      modifiers: [{ attribute: row.attribute, mode: 'add' as const, value: row.perStage }],
    })),
    tags: row.tags,
    synergyTags: [],
    baseWeight: row.baseWeight,
    minLevel: row.minLevel,
    paths: ALL_PATHS,
    source: 'general',
  };
}

export const passives: readonly PassiveDef[] = GENERAL_PASSIVES.map(toPassiveDef);
