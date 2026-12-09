import type { ClassDef, ContentBundle, ProgressionRulesDef } from '@/shared/content';
import type { ClassOfferProfile, ProgressionConfig, ProgressionContent } from './types';

/*
 * Builds the injected configuration from the content bundle, so the scene
 * needs one call. Offer metadata lives in the definitions (A4).
 */

export type ProgressionBundle = Pick<ContentBundle, 'weapon' | 'ability' | 'passive' | 'relic'>;

export function createProgressionContent(bundle: ProgressionBundle): ProgressionContent {
  return {
    weapons: bundle.weapon,
    abilities: bundle.ability,
    passives: bundle.passive,
    relics: bundle.relic,
  };
}

/** Offer profile of a class; specializations default to all of the class (M2: no meta locks). */
export function classOfferProfile(classDef: ClassDef): ClassOfferProfile {
  return {
    classId: classDef.id,
    path: classDef.path,
    startWeaponId: classDef.startWeaponId,
    ...(classDef.classAbilityId === undefined ? {} : { classAbilityId: classDef.classAbilityId }),
    ...(classDef.ultimateId === undefined ? {} : { ultimateId: classDef.ultimateId }),
    ...(classDef.primarySchool === undefined ? {} : { primarySchool: classDef.primarySchool }),
    ...(classDef.secondarySchool === undefined ? {} : { secondarySchool: classDef.secondarySchool }),
    leadWeaponFamilies: classDef.leadWeaponFamilies,
    specializations: classDef.specializations,
  };
}

export interface CreateProgressionConfigInput {
  readonly seed: number;
  readonly rules: ProgressionRulesDef;
  readonly bundle: ProgressionBundle;
  readonly classDef: ClassDef;
  readonly attribute?: ProgressionConfig['attribute'];
}

export function createProgressionConfig(input: CreateProgressionConfigInput): ProgressionConfig {
  return {
    seed: input.seed,
    rules: input.rules,
    content: createProgressionContent(input.bundle),
    profile: classOfferProfile(input.classDef),
    ...(input.attribute === undefined ? {} : { attribute: input.attribute }),
  };
}
