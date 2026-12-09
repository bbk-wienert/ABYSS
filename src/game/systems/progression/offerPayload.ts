import type { ContentRef } from '@/shared/content';
import type { LevelUpOffer, LevelUpOption } from '@/shared/events';
import type { RunBuildEntry } from '@/shared/state';
import type { RunBuild } from './runBuild';
import type { Offer, OfferOption } from './types';

/*
 * Mapping to the shared event payloads (`levelUpOffered`, `runEnded`).
 * Options keep their order, so `optionIndex` of the answer indexes both the
 * payload and the internal offer. Fallbacks are always the last options.
 */

export function toLevelUpOption(option: OfferOption): LevelUpOption {
  switch (option.type) {
    case 'content':
      return {
        ref: option.ref,
        kind: option.kind,
        level: option.level,
        ...(option.rarity === undefined ? {} : { rarity: option.rarity }),
      };
    case 'relic':
      return { ref: option.ref, kind: 'new', level: 1, rarity: option.rarity };
    case 'fallback':
      return { kind: 'fallback', fallbackId: option.fallbackId };
  }
}

export interface OfferPayloadExtras {
  readonly pendingCount: number;
  readonly rerollsLeft: number;
  readonly banishesLeft: number;
  /** Owned relics in slot order (sent with `chest_relic` offers). */
  readonly relics: readonly ContentRef[];
}

export function toLevelUpOffer(offer: Offer, extras: OfferPayloadExtras): LevelUpOffer {
  return {
    offerId: offer.offerId,
    source: offer.source,
    level: offer.level,
    pendingCount: extras.pendingCount,
    options: offer.options.map(toLevelUpOption),
    rerollsLeft: extras.rerollsLeft,
    banishesLeft: extras.banishesLeft,
    ...(offer.source === 'chest_relic' ? { relics: [...extras.relics] } : {}),
  };
}

/** True if the offer has no real choice (only fallbacks left); the system applies it directly. */
export function hasOnlyFallbacks(offer: Offer): boolean {
  return offer.options.every((option) => option.type === 'fallback');
}

/** Final build for `RunSummary.build`: items with their level, relics with level 1. */
export function toRunBuildEntries(build: RunBuild): RunBuildEntry[] {
  const entries: RunBuildEntry[] = build.items.map((item) => ({ ref: item.ref, level: item.level }));
  for (const ref of build.relics) {
    entries.push({ ref, level: 1 });
  }
  return entries;
}

export function evolvedRefs(build: RunBuild): ContentRef[] {
  return build.items.flatMap((item) => (item.evolvedFrom === undefined ? [] : [item.ref]));
}
