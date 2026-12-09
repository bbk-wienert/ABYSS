import { MAX_LEVEL_BY_SLOT, SLOT_COUNTS, type AttributeId } from '@/shared/canon';
import {
  toContentRef,
  type AttributeModifier,
  type ContentRef,
  type EssenceOrbSize,
  type PassiveDef,
  type ProgressionRulesDef,
  type RelicDef,
  type RelicId,
} from '@/shared/content';
import type {
  LevelUpChosenPayload,
  LevelUpOffer,
  SpecializationChosenPayload,
  SpecializationOffer,
} from '@/shared/events';
import { createRng, type Rng } from '@/shared/utils';
import { applyChoiceOption, rewardFor, type AppliedReward } from './applyOption';
import { essenceToXp } from './essence';
import { createOfferOptions, drawReplacementOption, type OfferFactoryContext } from './offerFactory';
import { hasOnlyFallbacks, toLevelUpOffer } from './offerPayload';
import { buildOfferPool } from './offerPool';
import { KillDropRoller } from './pickupDrops';
import { createRunResult, type ProgressionRunResult } from './runResult';
import { buildAttributeModifiers, RunBuild } from './runBuild';
import { applyXp, totalXpForLevel, xpToNext, type XpProgress } from './xpCurve';
import type { Offer, OfferSource, PoolEntry, ProgressionConfig, SelectionAidCharges } from './types';
import { deriveStreamSeed } from './streams';

/*
 * Run progression of one run (PROGRESSION_SYSTEM.md 2): XP and level-ups,
 * a queue of choices (level-ups, chests), the mandatory specialization at
 * level 15 before that level's offer, offers, the build and the run result.
 * Pure logic without Phaser; all randomness from streams derived from the seed.
 */

type QueueEntry =
  | { readonly type: 'level_up'; readonly level: number }
  | { readonly type: 'chest'; readonly source: 'chest_elite' | 'chest_relic' };

export type PendingChoice =
  | { readonly type: 'specialization'; readonly offer: SpecializationOffer }
  | { readonly type: 'upgrade'; readonly source: OfferSource; readonly offer: Offer; readonly payload: LevelUpOffer };

type ActiveChoice =
  | { readonly type: 'specialization'; readonly offer: SpecializationOffer }
  | { readonly type: 'upgrade'; readonly offer: Offer; readonly fresh: boolean };

export type ChestOpenResult =
  | { readonly type: 'queued'; readonly source: 'chest_elite' | 'chest_relic' }
  /** Above the chest cap: spawn this orb and count the lightshards instead (2.8). */
  | { readonly type: 'overflow'; readonly essenceOrb: EssenceOrbSize; readonly lightshards: number };

export type ChoiceRejectReason =
  | 'no_choice'
  | 'stale_offer'
  | 'invalid_option'
  | 'no_charges'
  | 'reroll_locked'
  | 'not_banishable'
  | 'relic_slots_full';

export interface ChoiceResult {
  readonly accepted: boolean;
  readonly reason?: ChoiceRejectReason;
  readonly reward?: AppliedReward;
  /** A level-up entry was completed: fire `on_level_up` effects (2.4 step 7). */
  readonly completedLevelUp: boolean;
  /** Next dialog to show; undefined = resume the run. */
  readonly next: PendingChoice | undefined;
}

const NO_AIDS: SelectionAidCharges = { reroll: 0, banish: 0, skip: 0 };

export class ProgressionSystem {
  private readonly config: ProgressionConfig;
  private readonly rules: ProgressionRulesDef;
  private readonly pool: ReadonlyMap<ContentRef, PoolEntry>;
  private readonly tagsByRef = new Map<ContentRef, PoolEntry['tags']>();
  private readonly passivesByRef = new Map<ContentRef, PassiveDef>();
  private readonly relicsByRef = new Map<ContentRef, RelicDef>();
  private readonly unlockedRelics: ReadonlySet<RelicId>;
  private readonly offerRng: Rng;
  private readonly progress: XpProgress = { level: 1, xp: 0 };
  private readonly queue: QueueEntry[] = [];
  private readonly autoRewards: AppliedReward[] = [];
  private active: ActiveChoice | undefined;
  private aids: SelectionAidCharges;
  private offerCounter = 0;
  private previousOptions = new Set<ContentRef>();
  private offersWithoutNewWeapon = 0;
  private specializationResolved = false;
  private freshLevelUpsLeft = 0;
  private chestsOpened = 0;
  private relicConversions = 0;
  private lightshardsCounted = 0;
  private essenceCollected = 0;
  private totalXp = 0;
  readonly build = new RunBuild();

  constructor(config: ProgressionConfig) {
    this.config = config;
    this.rules = config.rules;
    this.pool = buildOfferPool(config.content, config.rules.offer);
    this.offerRng = createRng(deriveStreamSeed(config.seed, 'offer'));
    this.aids = config.selectionAids ?? NO_AIDS;
    const { content, profile } = config;
    for (const weapon of content.weapons) this.tagsByRef.set(toContentRef('weapon', weapon.id), weapon.tags);
    for (const ability of content.abilities) this.tagsByRef.set(toContentRef('ability', ability.id), ability.tags);
    for (const passive of content.passives) {
      const ref = toContentRef('passive', passive.id);
      this.tagsByRef.set(ref, passive.tags);
      this.passivesByRef.set(ref, passive);
    }
    for (const relic of content.relics) {
      const ref = toContentRef('relic', relic.id);
      this.tagsByRef.set(ref, relic.tags);
      this.relicsByRef.set(ref, relic);
    }
    this.unlockedRelics = new Set(
      config.unlockedRelics ?? content.relics.filter((relic) => relic.inStartPool).map((relic) => relic.id),
    );
    const startWeapon = toContentRef('weapon', profile.startWeaponId);
    this.build.add(startWeapon, 'weapon', this.pool.get(startWeapon)?.maxLevel ?? MAX_LEVEL_BY_SLOT.weapon);
    if (profile.classAbilityId !== undefined) {
      this.build.add(toContentRef('ability', profile.classAbilityId), 'class_ability', MAX_LEVEL_BY_SLOT.class_ability);
    }
    if (profile.ultimateId !== undefined) {
      this.build.add(toContentRef('ability', profile.ultimateId), 'ultimate', MAX_LEVEL_BY_SLOT.ultimate);
    }
  }

  // --- XP and essence (2.1–2.4) ---------------------------------------------

  get level(): number {
    return this.progress.level;
  }

  /** XP inside the current level (decimal; show rounded down). */
  get xp(): number {
    return this.progress.xp;
  }

  get xpToNextLevel(): number {
    return xpToNext(this.progress.level, this.rules.xpCurve);
  }

  /** Total XP since the start of the run. */
  get totalXpGained(): number {
    return this.totalXp;
  }

  get totalXpForCurrentLevel(): number {
    return totalXpForLevel(this.progress.level, this.rules.xpCurve);
  }

  /** Collected essence → XP with `xp_gain` (capped). Returns the levels reached. */
  collectEssence(essence: number): number[] {
    if (!(essence > 0)) {
      return [];
    }
    this.essenceCollected += essence;
    return this.addXp(essenceToXp(essence, this.attribute('xp_gain'), this.rules.essence));
  }

  /** Adds XP directly; every level reached queues one level-up entry. */
  addXp(xp: number): number[] {
    if (!(xp > 0)) {
      return [];
    }
    this.totalXp += xp;
    const reached = applyXp(this.progress, xp, this.rules.xpCurve);
    for (const level of reached) {
      this.queue.push({ type: 'level_up', level });
    }
    return reached;
  }

  // --- Chests (2.8) ---------------------------------------------------------

  /** Elite killed: queues an elite chest (maybe converted to a relic chest) or overflows. */
  openEliteChest(): ChestOpenResult {
    const { chests } = this.rules;
    if (this.chestsOpened >= chests.maxChestsPerRun) {
      this.lightshardsCounted += chests.overflowLightshards;
      return { type: 'overflow', essenceOrb: chests.overflowOrb, lightshards: chests.overflowLightshards };
    }
    this.chestsOpened += 1;
    const conversion = chests.relicConversion;
    const chance = conversion.baseChance * (1 + Math.max(0, this.attribute('luck')) / conversion.luckDivisor);
    // Always one random number, so the conversion never shifts later offers.
    const converts = this.offerRng.next() < chance && this.relicConversions < conversion.maxPerRun;
    if (converts) {
      this.relicConversions += 1;
    }
    const source = converts ? 'chest_relic' : 'chest_elite';
    this.queue.push({ type: 'chest', source });
    return { type: 'queued', source };
  }

  /** Region guardian: guaranteed relic chest (counts towards the cap). */
  openRelicChest(): ChestOpenResult {
    this.chestsOpened += 1;
    this.queue.push({ type: 'chest', source: 'chest_relic' });
    return { type: 'queued', source: 'chest_relic' };
  }

  // --- Choices (2.4–2.7) ----------------------------------------------------

  /** Queued level-ups and chests, including the open one. */
  get pendingChoiceCount(): number {
    return this.queue.length;
  }

  hasPendingChoice(): boolean {
    return this.currentChoice() !== undefined;
  }

  /**
   * The dialog to show now (created on first access). The scene pauses the
   * run and emits `specializationOffered` or `levelUpOffered` with `payload`.
   */
  currentChoice(): PendingChoice | undefined {
    this.active ??= this.activateNext();
    return this.active === undefined ? undefined : this.toPendingChoice(this.active);
  }

  /** Rewards applied without a dialog (offers with fallbacks only). Drained on read. */
  takeAutoRewards(): AppliedReward[] {
    return this.autoRewards.splice(0, this.autoRewards.length);
  }

  choose(answer: LevelUpChosenPayload | SpecializationChosenPayload): ChoiceResult {
    return 'specializationId' in answer ? this.chooseSpecialization(answer) : this.chooseUpgrade(answer);
  }

  private chooseSpecialization(answer: SpecializationChosenPayload): ChoiceResult {
    const active = this.currentActive();
    if (active?.type !== 'specialization') {
      return this.reject(active === undefined ? 'no_choice' : 'stale_offer');
    }
    if (answer.offerId !== active.offer.offerId) {
      return this.reject('stale_offer');
    }
    if (!active.offer.options.includes(answer.specializationId)) {
      return this.reject('invalid_option');
    }
    this.build.specializationId = answer.specializationId;
    this.specializationResolved = true;
    this.freshLevelUpsLeft = this.rules.specialization.freshLevelUps;
    // The same queue entry continues with the normal offer of this level.
    this.active = undefined;
    return this.accept({ type: 'specialization', specializationId: answer.specializationId }, false);
  }

  private chooseUpgrade(answer: LevelUpChosenPayload): ChoiceResult {
    const active = this.currentActive();
    if (active?.type !== 'upgrade') {
      return this.reject(active === undefined ? 'no_choice' : 'stale_offer');
    }
    if (answer.offerId !== active.offer.offerId) {
      return this.reject('stale_offer');
    }
    const { choice } = answer;
    switch (choice.action) {
      case 'pick': {
        const option = active.offer.options[choice.optionIndex];
        if (option === undefined) {
          return this.reject('invalid_option');
        }
        if (option.type === 'relic' && this.build.relics.length >= SLOT_COUNTS.relic) {
          const replace = choice.replaceRelicIndex;
          if (replace === undefined || this.build.relics[replace] === undefined) {
            return this.reject('relic_slots_full');
          }
        }
        const reward = applyChoiceOption(option, this.build, this.pool, this.rules, choice.replaceRelicIndex);
        return this.completeUpgrade(active.offer, choice.optionIndex, reward);
      }
      case 'reroll':
        return this.reroll(active);
      case 'banish':
        return this.banish(active, choice.optionIndex);
      case 'skip':
        return this.skip(active);
    }
  }

  private reroll(active: Extract<ActiveChoice, { type: 'upgrade' }>): ChoiceResult {
    if (this.config.rerollLocked === true) {
      return this.reject('reroll_locked');
    }
    if (this.aids.reroll <= 0) {
      return this.reject('no_charges');
    }
    this.aids = { ...this.aids, reroll: this.aids.reroll - 1 };
    const previous = new Set<ContentRef>();
    for (const option of active.offer.options) {
      if (option.type !== 'fallback' && !(option.type === 'content' && option.kind === 'evolution')) previous.add(option.ref);
    }
    const offer = this.newOffer(active.offer.source, active.offer.level, active.fresh, previous);
    this.active = { type: 'upgrade', offer, fresh: active.fresh };
    return this.accept({ type: 'offer_changed' }, false);
  }

  private banish(active: Extract<ActiveChoice, { type: 'upgrade' }>, index: number): ChoiceResult {
    if (this.aids.banish <= 0) {
      return this.reject('no_charges');
    }
    const option = active.offer.options[index];
    const banishable = option?.type === 'relic' || (option?.type === 'content' && option.kind === 'new');
    if (option === undefined || option.type === 'fallback' || !banishable) {
      return this.reject('not_banishable');
    }
    this.aids = { ...this.aids, banish: this.aids.banish - 1 };
    this.build.banished.add(option.ref);
    const shown = active.offer.options.filter((_, position) => position !== index);
    const context = this.factoryContext(active.offer.source, active.offer.level, active.fresh, new Set());
    const replacement = drawReplacementOption(context, shown);
    const replaced = active.offer.options.flatMap((current, position) => {
      if (position !== index) return [current];
      return replacement === undefined ? [] : [replacement];
    });
    // Keep fallbacks last (see offerPayload).
    const ordered = [...replaced.filter((o) => o.type !== 'fallback'), ...replaced.filter((o) => o.type === 'fallback')];
    this.offerCounter += 1;
    const offer: Offer = { ...active.offer, offerId: this.offerCounter, options: ordered };
    this.active = { type: 'upgrade', offer, fresh: active.fresh };
    return this.accept({ type: 'offer_changed' }, false);
  }

  private skip(active: Extract<ActiveChoice, { type: 'upgrade' }>): ChoiceResult {
    const relicDecline = active.offer.source === 'chest_relic' && this.build.relics.length >= SLOT_COUNTS.relic;
    if (!relicDecline && this.aids.skip <= 0) {
      return this.reject('no_charges');
    }
    if (!relicDecline) {
      this.aids = { ...this.aids, skip: this.aids.skip - 1 };
    }
    const amount = relicDecline ? this.rules.fallbacks.relicDeclineLightshards : this.rules.fallbacks.skipLightshards;
    return this.completeUpgrade(active.offer, -1, { type: 'lightshards', amount });
  }

  private completeUpgrade(offer: Offer, chosenIndex: number, reward: AppliedReward): ChoiceResult {
    if (reward.type === 'lightshards') {
      this.lightshardsCounted += reward.amount;
    }
    this.previousOptions = new Set(
      offer.options.flatMap((option, index) => (option.type === 'fallback' || index === chosenIndex ? [] : [option.ref])),
    );
    const entry = this.queue.shift();
    this.active = undefined;
    return this.accept(reward, entry?.type === 'level_up');
  }

  private currentActive(): ActiveChoice | undefined {
    this.active ??= this.activateNext();
    return this.active;
  }

  private activateNext(): ActiveChoice | undefined {
    for (;;) {
      const entry = this.queue[0];
      if (entry === undefined) {
        return undefined;
      }
      if (entry.type === 'level_up' && entry.level >= this.rules.specialization.level && !this.specializationResolved) {
        const options = this.config.profile.specializations;
        if (options.length > 0) {
          this.offerCounter += 1;
          return {
            type: 'specialization',
            offer: { offerId: this.offerCounter, classId: this.config.profile.classId, options: [...options] },
          };
        }
        // No specialization in the data yet: nothing to choose, continue (J1 report).
        this.specializationResolved = true;
      }
      const source: OfferSource = entry.type === 'level_up' ? 'level_up' : entry.source;
      const level = entry.type === 'level_up' ? entry.level : this.progress.level;
      const fresh = entry.type === 'level_up' && this.freshLevelUpsLeft > 0;
      if (fresh) {
        this.freshLevelUpsLeft -= 1;
      }
      const offer = this.newOffer(source, level, fresh, new Set());
      if (source === 'level_up') {
        this.trackWeaponPity(offer);
      }
      if (!hasOnlyFallbacks(offer)) {
        return { type: 'upgrade', offer, fresh };
      }
      // Only fallbacks: no real choice, apply the first one without a dialog (J1 behaviour).
      const [first] = offer.options;
      if (first?.type === 'fallback') {
        const reward = rewardFor(first, this.rules);
        if (reward.type === 'lightshards') this.lightshardsCounted += reward.amount;
        this.autoRewards.push(reward);
      }
      this.queue.shift();
    }
  }

  private trackWeaponPity(offer: Offer): void {
    const showsNewWeapon = offer.options.some(
      (option) => option.type === 'content' && option.kind === 'new' && this.pool.get(option.ref)?.slot === 'weapon',
    );
    const weaponSlots = SLOT_COUNTS.weapon + (this.config.profile.extraWeaponSlots ?? 0);
    if (showsNewWeapon) {
      this.offersWithoutNewWeapon = 0;
    } else if (this.build.countSlot('weapon') < weaponSlots && offer.level < this.rules.guarantees.weaponPityBelowLevel) {
      this.offersWithoutNewWeapon += 1;
    }
  }

  private newOffer(source: OfferSource, level: number, fresh: boolean, rerollPrevious: ReadonlySet<ContentRef>): Offer {
    const options = createOfferOptions(this.factoryContext(source, level, fresh, rerollPrevious));
    this.offerCounter += 1;
    return { offerId: this.offerCounter, source, level, options };
  }

  private factoryContext(
    source: OfferSource,
    level: number,
    fresh: boolean,
    rerollPrevious: ReadonlySet<ContentRef>,
  ): OfferFactoryContext {
    const { offer } = this.rules;
    const optionCount = Math.min(
      offer.maxOptionCount,
      Math.max(offer.minOptionCount, offer.baseOptionCount + (this.config.optionCountModifier ?? 0)),
    );
    return {
      source,
      level,
      build: this.build,
      pool: this.pool,
      profile: this.config.profile,
      rules: this.rules,
      tagsByRef: this.tagsByRef,
      previousOptions: this.previousOptions,
      rerollPrevious,
      specializationFresh: fresh,
      content: this.config.content,
      optionCount,
      luck: this.attribute('luck'),
      rng: this.offerRng,
      offersWithoutNewWeapon: this.offersWithoutNewWeapon,
      unlockedRelics: this.unlockedRelics,
    };
  }

  private toPendingChoice(active: ActiveChoice): PendingChoice {
    if (active.type === 'specialization') {
      return active;
    }
    const locked = this.config.rerollLocked === true;
    const payload = toLevelUpOffer(active.offer, {
      pendingCount: Math.max(0, this.queue.length - 1),
      rerollsLeft: locked ? 0 : this.aids.reroll,
      banishesLeft: this.aids.banish,
      relics: this.build.relics,
    });
    return { type: 'upgrade', source: active.offer.source, offer: active.offer, payload };
  }

  private accept(reward: AppliedReward, completedLevelUp: boolean): ChoiceResult {
    return { accepted: true, reward, completedLevelUp, next: this.currentChoice() };
  }

  private reject(reason: ChoiceRejectReason): ChoiceResult {
    return { accepted: false, reason, completedLevelUp: false, next: this.currentChoice() };
  }

  // --- Build, stats and result ----------------------------------------------

  get selectionAids(): SelectionAidCharges {
    return this.aids;
  }

  /** Attribute modifiers of passives (× rarity) and relics; see `buildAttributeModifiers`. */
  attributeModifiers(): AttributeModifier[] {
    return buildAttributeModifiers(this.build, this.passivesByRef, this.relicsByRef, this.rules.rarity);
  }

  /** Bonus drops of normal kills from their own random stream (2.1). */
  createKillDropRoller(): KillDropRoller {
    return new KillDropRoller(createRng(deriveStreamSeed(this.config.seed, 'drops')), this.rules.bonusDrops);
  }

  /** Run result as data (no save state in M2). */
  createRunResult(): ProgressionRunResult {
    return createRunResult(this.build, {
      levelReached: this.progress.level,
      totalXp: this.totalXp,
      essenceCollected: this.essenceCollected,
      chestsOpened: this.chestsOpened,
      relicChestConversions: this.relicConversions,
      lightshardsCounted: this.lightshardsCounted,
    });
  }

  private attribute(id: AttributeId): number {
    return this.config.attribute?.(id) ?? 0;
  }
}
