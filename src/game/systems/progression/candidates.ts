import {
  ATTRIBUTE_IDS,
  DAMAGE_TYPES,
  FORM_TAGS,
  SCHOOL_IDS,
  SLOT_COUNTS,
  THEME_TAGS,
  type AttributeId,
  type Tag,
} from '@/shared/canon';
import type { ClassStageRule, ContentRef, OfferCategory, ProgressionRulesDef } from '@/shared/content';
import { isAllowedForPath } from './pathFilter';
import type { RunBuild } from './runBuild';
import type { ClassOfferProfile, ItemSlot, OfferOption, OwnedItem, PoolEntry } from './types';

/*
 * Candidates and weights of an upgrade offer (PROGRESSION 2.5.2–2.5.4, 2.5.6).
 * `luck` never enters a weight (DECISIONS 4).
 */

export type ContentOption = Extract<OfferOption, { type: 'content' }>;

export interface Candidate {
  readonly option: ContentOption;
  readonly weight: number;
  readonly isNewWeapon: boolean;
  readonly isNewWeaponOrAbility: boolean;
  readonly isOwnedStage: boolean;
}

export interface CandidateContext {
  /** Level for `min_level`, class stages and guarantees. */
  readonly level: number;
  readonly build: RunBuild;
  readonly pool: ReadonlyMap<ContentRef, PoolEntry>;
  readonly profile: ClassOfferProfile;
  readonly rules: ProgressionRulesDef;
  /** Tags of every content ref (incl. evolution results and relics). */
  readonly tagsByRef: ReadonlyMap<ContentRef, readonly Tag[]>;
  /** Options of the previous offer that were not chosen (repeat brake). */
  readonly previousOptions: ReadonlySet<ContentRef>;
  /** Options of the offer being rerolled (2.6). */
  readonly rerollPrevious: ReadonlySet<ContentRef>;
  /** Within the first level-ups after the specialization choice. */
  readonly specializationFresh: boolean;
}

const SYNERGY_TAGS = new Set<string>([...DAMAGE_TYPES, 'elemental', ...SCHOOL_IDS, ...FORM_TAGS, ...THEME_TAGS]);
/** Object kind tags that count in `synergyTags` (not `class_ability`/`ultimate`, always in the build). */
const SYNERGY_OBJECT_KINDS = new Set<string>(['spell', 'technique', 'summon', 'companion']);
const ATTRIBUTE_LOOKUP = new Set<string>(ATTRIBUTE_IDS);

function isSynergyTag(tag: string): boolean {
  return SYNERGY_TAGS.has(tag) || tag.startsWith('status_');
}

export function weaponSlotCount(context: Pick<CandidateContext, 'profile'>): number {
  return SLOT_COUNTS.weapon + (context.profile.extraWeaponSlots ?? 0);
}

function slotLimit(slot: ItemSlot, context: CandidateContext): number {
  switch (slot) {
    case 'weapon':
      return weaponSlotCount(context);
    case 'ability':
      return SLOT_COUNTS.ability;
    case 'passive':
      return SLOT_COUNTS.passive;
  }
}

export function hasFreeSlot(slot: ItemSlot, context: CandidateContext): boolean {
  return context.build.countSlot(slot) < slotLimit(slot, context);
}

/** Rule 2.5.3 for a new item (owned items are always valid). */
function isNewEntryAllowed(entry: PoolEntry, context: CandidateContext): boolean {
  const { build, profile } = context;
  return (
    !build.banished.has(entry.ref) &&
    isAllowedForPath(entry, profile.path) &&
    (entry.classOnly === undefined || entry.classOnly === profile.classId) &&
    (entry.specializationOnly === undefined || entry.specializationOnly === build.specializationId) &&
    hasFreeSlot(entry.slot, context) &&
    entry.maxLevel >= 1 &&
    entry.minLevel <= context.level &&
    entry.requires.every((ref) => build.owns(ref)) &&
    !entry.excludes.some((ref) => build.owns(ref))
  );
}

/** Facts of the current build, computed once per offer (hot enough for property tests). */
interface BuildFacts {
  /** Synergy tag → number of build items (weapons, abilities, passives, class, relics) carrying it. */
  readonly tagCounts: ReadonlyMap<string, number>;
  readonly partnerAttributes: ReadonlySet<string>;
  readonly partnerRefs: ReadonlySet<string>;
  readonly equippedFamilies: ReadonlySet<string>;
}

function collectBuildFacts(context: CandidateContext): BuildFacts {
  const tagCounts = new Map<string, number>();
  const refs = [...context.build.items.map((item) => item.ref), ...context.build.relics];
  for (const ref of refs) {
    for (const tag of new Set(context.tagsByRef.get(ref) ?? [])) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const partnerAttributes = new Set<string>();
  const partnerRefs = new Set<string>();
  const equippedFamilies = new Set<string>();
  for (const item of context.build.bySlot('weapon')) {
    const entry = context.pool.get(item.evolvedFrom ?? item.ref);
    if (entry?.family !== undefined) equippedFamilies.add(entry.family);
    const partner = item.evolvedFrom === undefined ? entry?.evolution?.partner : undefined;
    if (partner !== undefined) {
      (ATTRIBUTE_LOOKUP.has(partner) ? partnerAttributes : partnerRefs).add(partner);
    }
  }
  return { tagCounts, partnerAttributes, partnerRefs, equippedFamilies };
}

/**
 * 2.5.4 synergy: a damage type, school, form, status or theme tag of the
 * candidate (`tags` or `synergyTags`; object kinds only from `synergyTags`)
 * matches a `tag` of another item in the build.
 */
function hasSynergy(entry: PoolEntry, self: ContentRef | undefined, context: CandidateContext, facts: BuildFacts): boolean {
  const selfTags = self === undefined ? undefined : context.tagsByRef.get(self);
  const matches = (tag: string): boolean => {
    const count = facts.tagCounts.get(tag) ?? 0;
    return count - (selfTags?.includes(tag as Tag) === true ? 1 : 0) > 0;
  };
  return (
    entry.tags.some((tag) => isSynergyTag(tag) && matches(tag)) ||
    entry.synergyTags.some((tag) => (isSynergyTag(tag) || SYNERGY_OBJECT_KINDS.has(tag)) && matches(tag))
  );
}

function entryWeight(entry: PoolEntry, owned: OwnedItem | undefined, context: CandidateContext, facts: BuildFacts): number {
  const { weights } = context.rules;
  const { profile } = context;
  let weight = entry.baseWeight;
  if (owned !== undefined) {
    weight *= weights.ownedStage;
  } else if (entry.slot === 'ability' && entry.school !== undefined) {
    if (entry.school === profile.primarySchool) weight *= weights.schoolPrimary;
    else if (entry.school === profile.secondarySchool) weight *= weights.schoolSecondary;
    else weight *= weights.schoolOther;
  } else if (entry.slot === 'weapon' && entry.family !== undefined) {
    weight *= newWeaponFactor(entry.family, context, facts);
  }
  if (hasSynergy(entry, owned?.ref, context, facts)) {
    weight *= weights.synergy;
  }
  if (
    entry.slot === 'passive' &&
    (facts.partnerRefs.has(entry.ref) || entry.modifiedAttributes.some((attribute) => facts.partnerAttributes.has(attribute)))
  ) {
    weight *= weights.evolutionPartner;
  }
  if (context.specializationFresh && entry.specializationOnly !== undefined && entry.specializationOnly === context.build.specializationId) {
    weight *= weights.specializationFresh;
  }
  return weight * commonFactors(entry.ref, context);
}

/** Lead family ×2, or the class weight rule that replaces it (Weaponmaster, DR C25). */
function newWeaponFactor(family: NonNullable<PoolEntry['family']>, context: CandidateContext, facts: BuildFacts): number {
  const rules = context.profile.classWeightRules ?? [];
  let factor = 1;
  if (!rules.some((rule) => rule.replaces === 'lead_weapon') && context.profile.leadWeaponFamilies.includes(family)) {
    factor *= context.rules.weights.leadWeapon;
  }
  for (const rule of rules) {
    if (rule.condition === 'weapon_family_not_equipped' && !facts.equippedFamilies.has(family)) {
      factor *= rule.factor;
    }
  }
  return factor;
}

function commonFactors(ref: ContentRef, context: CandidateContext): number {
  let factor = 1;
  if (context.previousOptions.has(ref)) factor *= context.rules.weights.repeatBrake;
  if (context.rerollPrevious.has(ref)) factor *= context.rules.weights.rerollPrevious;
  return factor;
}

function classStageRules(item: OwnedItem, rules: ProgressionRulesDef): readonly ClassStageRule[] {
  return item.slot === 'class_ability' ? rules.classStages.classAbility : rules.classStages.ultimate;
}

function classStageCandidate(item: OwnedItem, context: CandidateContext): Candidate | undefined {
  const next = classStageRules(item, context.rules).find((rule) => rule.stage === item.level + 1);
  if (next === undefined || item.level >= item.maxLevel || next.minLevel > context.level) {
    return undefined;
  }
  return {
    option: { type: 'content', ref: item.ref, kind: 'upgrade', level: next.stage, category: 'class', targetRef: item.ref },
    weight: context.rules.offer.defaultBaseWeight * commonFactors(item.ref, context),
    isNewWeapon: false,
    isNewWeaponOrAbility: false,
    isOwnedStage: true,
  };
}

/** All valid candidates of an upgrade offer with their weights (evolutions excluded). */
export function buildCandidates(context: CandidateContext): Candidate[] {
  const candidates: Candidate[] = [];
  const facts = collectBuildFacts(context);
  for (const entry of context.pool.values()) {
    const owned = context.build.find(entry.ref);
    if (owned !== undefined) {
      if (owned.evolvedFrom !== undefined || owned.level >= owned.maxLevel) {
        continue;
      }
      candidates.push({
        option: { type: 'content', ref: entry.ref, kind: 'upgrade', level: owned.level + 1, category: entry.category, targetRef: entry.ref },
        weight: entryWeight(entry, owned, context, facts),
        isNewWeapon: false,
        isNewWeaponOrAbility: false,
        isOwnedStage: true,
      });
    } else if (isNewEntryAllowed(entry, context)) {
      candidates.push({
        option: { type: 'content', ref: entry.ref, kind: 'new', level: 1, category: entry.category },
        weight: entryWeight(entry, undefined, context, facts),
        isNewWeapon: entry.slot === 'weapon',
        isNewWeaponOrAbility: entry.slot === 'weapon' || entry.slot === 'ability',
        isOwnedStage: false,
      });
    }
  }
  for (const item of context.build.items) {
    if (item.slot === 'class_ability' || item.slot === 'ultimate') {
      const candidate = classStageCandidate(item, context);
      if (candidate !== undefined) candidates.push(candidate);
    }
  }
  return candidates;
}

function isPartnerOwned(partner: string, context: Pick<CandidateContext, 'build' | 'pool'>): boolean {
  if (ATTRIBUTE_LOOKUP.has(partner)) {
    const attribute = partner as AttributeId;
    return context.build
      .bySlot('passive')
      .some((item) => context.pool.get(item.ref)?.modifiedAttributes.includes(attribute) === true);
  }
  return context.build.owns(partner as ContentRef);
}

/**
 * 2.5.6 – evolutions ready now, oldest weapon first (WEAPON 4.2): weapon on its
 * maximum stage and partner (passive id or any passive changing the partner
 * attribute, any stage) owned. Without a partner in the pool nothing is offered.
 */
export function readyEvolutions(context: Pick<CandidateContext, 'build' | 'pool'>): ContentOption[] {
  const category: OfferCategory = 'weapon';
  return context.build
    .bySlot('weapon')
    .filter((item) => item.evolvedFrom === undefined && item.level >= item.maxLevel)
    .sort((a, b) => a.order - b.order)
    .flatMap((item): ContentOption[] => {
      const evolution = context.pool.get(item.ref)?.evolution;
      if (evolution === undefined || !isPartnerOwned(evolution.partner, context)) {
        return [];
      }
      return [{ type: 'content', ref: evolution.resultRef, kind: 'evolution', level: evolution.resultLevel, category, targetRef: item.ref }];
    });
}
