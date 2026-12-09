import type { FallbackRewardId } from '@/shared/canon';
import type { OfferCategory } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import type { Candidate, ContentOption } from './candidates';
import type { OfferOption } from './types';

/*
 * Weighted draw without replacement with evolutions and guarantees G1–G4
 * (PROGRESSION 2.5.5). Every pick consumes exactly one random number.
 */

export interface DrawGuarantees {
  /** G1: at least one new weapon or ability. */
  readonly buildUp: boolean;
  /** G2: at least one stage of an owned item. */
  readonly ownedStage: boolean;
  /** G3: at least one new weapon. */
  readonly newWeapon: boolean;
}

export interface DrawRequest {
  readonly candidates: readonly Candidate[];
  readonly evolutions: readonly ContentOption[];
  readonly optionCount: number;
  readonly maxEvolutions: number;
  readonly maxSameCategory: number;
  readonly guarantees: DrawGuarantees;
}

/** Picks one item by weight; consumes one random number. */
export function pickWeighted<T>(rng: Rng, items: readonly T[], weightOf: (item: T) => number): T | undefined {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  const roll = rng.next() * total;
  if (items.length === 0 || !(total > 0)) {
    return undefined;
  }
  let remaining = roll;
  for (const item of items) {
    remaining -= weightOf(item);
    if (remaining < 0) {
      return item;
    }
  }
  return items[items.length - 1];
}

export function categoryOf(option: OfferOption): OfferCategory | undefined {
  return option.type === 'content' ? option.category : undefined;
}

/** Draws the content options of one offer (without fallbacks). */
export function drawContentOptions(request: DrawRequest, rng: Rng): ContentOption[] {
  const chosen: ContentOption[] = request.evolutions.slice(0, Math.min(request.maxEvolutions, request.optionCount));
  const remaining = [...request.candidates];
  const categoryCount = new Map<OfferCategory, number>();
  for (const option of chosen) {
    categoryCount.set(option.category, (categoryCount.get(option.category) ?? 0) + 1);
  }

  const take = (filter: (candidate: Candidate) => boolean): void => {
    if (chosen.length >= request.optionCount) {
      return;
    }
    const subset = remaining.filter(filter);
    // G4: prefer categories below the limit; ignore it only if nothing else is left.
    const varied = subset.filter((candidate) => (categoryCount.get(candidate.option.category) ?? 0) < request.maxSameCategory);
    const picked = pickWeighted(rng, varied.length > 0 ? varied : subset, (candidate) => candidate.weight);
    if (picked === undefined) {
      return;
    }
    remaining.splice(remaining.indexOf(picked), 1);
    chosen.push(picked.option);
    categoryCount.set(picked.option.category, (categoryCount.get(picked.option.category) ?? 0) + 1);
  };
  const satisfied = (test: (candidate: Candidate) => boolean): boolean =>
    chosen.some((option) => request.candidates.some((candidate) => candidate.option === option && test(candidate)));

  const guaranteed: [boolean, (candidate: Candidate) => boolean][] = [
    [request.guarantees.buildUp, (candidate) => candidate.isNewWeaponOrAbility],
    [request.guarantees.ownedStage, (candidate) => candidate.isOwnedStage],
    [request.guarantees.newWeapon, (candidate) => candidate.isNewWeapon],
  ];
  for (const [active, test] of guaranteed) {
    if (active && !satisfied(test)) {
      take(test);
    }
  }
  while (chosen.length < request.optionCount && remaining.length > 0) {
    take(() => true);
  }
  return chosen;
}

/** 2.5.5 rule 7 – fills free places with fallback rewards, each at most once. */
export function withFallbacks(
  options: readonly OfferOption[],
  optionCount: number,
  fallbacks: readonly FallbackRewardId[],
): OfferOption[] {
  const result = [...options];
  for (const fallbackId of fallbacks) {
    if (result.length >= optionCount) {
      break;
    }
    result.push({ type: 'fallback', fallbackId });
  }
  return result;
}
