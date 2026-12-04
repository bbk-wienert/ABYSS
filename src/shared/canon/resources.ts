import type { AbilityActivation, AbilityCategory } from './progression';
import type { PathId } from './paths';

/** Canon 8.4 – resources every run tracks. */
export const RESOURCE_IDS = ['health', 'resolve', 'mana', 'resonance', 'spark'] as const;
export type ResourceId = (typeof RESOURCE_IDS)[number];

/** Canon 8.4 – school resources (health as a cost is covered by ResourceId). */
export const SCHOOL_RESOURCE_IDS = ['corpses', 'souls', 'corruption_temporary'] as const;
export type SchoolResourceId = (typeof SCHOOL_RESOURCE_IDS)[number];

/** Anything an ability may consume. */
export type CostResourceId = ResourceId | SchoolResourceId;

export type PathResourceId = 'resolve' | 'mana' | 'resonance';

/** Canon 8.4 – each path has exactly one path resource. */
export const PATH_RESOURCE: Readonly<Record<PathId, PathResourceId>> = {
  steel: 'resolve',
  arcane: 'mana',
  union: 'resonance',
};

/**
 * Canon 8.4 – mana rule: every Arcane spell in an ability slot (automatic or
 * active) and the Arcane class ability cost mana per cast. Ultimates and class
 * passives never cost mana; Union never pays mana. Amounts are data. The blood
 * threshold of automatic blood spells (start value 0.35) is data as well.
 */
export const MANA_COST_RULE = {
  path: 'arcane',
  abilitySlotCategory: 'spell',
  includesClassAbility: true,
  excludedActivations: ['ultimate', 'class_passive'],
} as const satisfies {
  readonly path: PathId;
  readonly abilitySlotCategory: AbilityCategory;
  readonly includesClassAbility: boolean;
  readonly excludedActivations: readonly AbilityActivation[];
};
