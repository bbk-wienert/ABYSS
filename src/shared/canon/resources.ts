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
