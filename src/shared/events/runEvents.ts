import type { ClassId } from '../canon/classes';
import type { PlayerStateId } from '../canon/combat';
import type { FallbackRewardId, RarityId } from '../canon/progression';
import type { BossId } from '../canon/world';
import type { ContentRef } from '../content/contentBundle';
import type { SoundRef, SpecializationId, TextKey } from '../content/ids';
import type { StatDelta } from './statDelta';

/*
 * M2 event payloads (TA 17.5, MILESTONE_2_PLAN A1). All payloads are plain,
 * serialisable data: ids, numbers, strings, no class instances or functions.
 * A new object per emit; never mutated after emitting.
 */

/** TA 17.5 – one beat of the game-owned beat clock (≤ 2 Hz). */
export interface BeatInfo {
  /** Counts from 0 since the beat clock started. */
  readonly beatIndex: number;
  /** 0-based position in the bar. */
  readonly beatInBar: number;
  readonly beatsPerBar: number;
  /** Effective tempo incl. the global time scale (`bpm × timeScale`). */
  readonly bpm: number;
  /** Game time in s (GameClock). */
  readonly gameTime: number;
}

export interface BossBeatInfo extends BeatInfo {
  readonly bossId: BossId;
  /** 0-based phase index. */
  readonly phase: number;
}

export type LevelUpOptionKind = 'new' | 'upgrade' | 'evolution';

/** A weapon, ability, passive, class stage, evolution or relic. */
export interface LevelUpContentOption {
  readonly ref: ContentRef;
  readonly kind: LevelUpOptionKind;
  /** Level the item has after picking this option (relics: 1). */
  readonly level: number;
  /** Passives and relics only (canon 8.9). */
  readonly rarity?: RarityId;
  /** A5b: effect lines, at most `STAT_DELTA_MAX_LINES`, most important first (UI 10.2). */
  readonly stats?: readonly StatDelta[];
}

/**
 * Fallback reward (canon 8.8, PROGRESSION 2.5.5/2.8) when the offer runs out of
 * candidates. Always after the content options; text and icon per id in the UI.
 */
export interface LevelUpFallbackOption {
  readonly kind: 'fallback';
  readonly fallbackId: FallbackRewardId;
}

export type LevelUpOption = LevelUpContentOption | LevelUpFallbackOption;

/** What opened the offer (PROGRESSION 2.4, 2.8). */
export type LevelUpOfferSource = 'level_up' | 'chest_elite' | 'chest_relic';

/**
 * Phaser → React: the run pauses (`level_up`, or `chest` for chests) until
 * `levelUpChosen` answers this offer.
 */
export interface LevelUpOffer {
  /** Increments per offer; stale answers are ignored. */
  readonly offerId: number;
  readonly source: LevelUpOfferSource;
  /** Player level the offer belongs to (level-up) or the current level (chests). */
  readonly level: number;
  /** Further queued level-ups after this one. */
  readonly pendingCount: number;
  readonly options: readonly LevelUpOption[];
  readonly rerollsLeft: number;
  readonly banishesLeft: number;
  /**
   * `chest_relic` only: the owned relics in slot order. When all
   * `SLOT_COUNTS.relic` slots are full, picking a relic needs
   * `replaceRelicIndex` (index into this list); `skip` declines (PROGRESSION 2.8).
   */
  readonly relics?: readonly ContentRef[];
}

export type LevelUpChoice =
  | {
      readonly action: 'pick';
      readonly optionIndex: number;
      /** Relic option with full relic slots: index of the relic to replace (`LevelUpOffer.relics`). */
      readonly replaceRelicIndex?: number;
    }
  | { readonly action: 'banish'; readonly optionIndex: number }
  | { readonly action: 'reroll' }
  | { readonly action: 'skip' };

export interface LevelUpChosenPayload {
  readonly offerId: number;
  readonly choice: LevelUpChoice;
}

/** Phaser → React: the run pauses (`specialization`) until `specializationChosen`. */
export interface SpecializationOffer {
  readonly offerId: number;
  readonly classId: ClassId;
  readonly options: readonly SpecializationId[];
}

export interface SpecializationChosenPayload {
  readonly offerId: number;
  readonly specializationId: SpecializationId;
}

/** Throttled boss bar (≤ 10 Hz, only on change). */
export interface BossBarSnapshot {
  readonly bossId: BossId;
  readonly nameKey: TextKey;
  readonly subtitleKey?: TextKey;
  readonly health: number;
  readonly maxHealth: number;
  /** 0-based phase index and count, for phase markers on the bar. */
  readonly phase: number;
  readonly phaseCount: number;
  /** A5b: name of the current phase (`BossPhaseDef.nameKey`); missing = no name. */
  readonly phaseNameKey?: TextKey;
  /** Stagger meter fill 0–1 (canon 8.6). */
  readonly stagger: number;
  readonly isStaggered: boolean;
}

export interface PlayerStateEntry {
  readonly id: PlayerStateId;
  /** `counter` states. */
  readonly stacks?: number;
  /** `mode` states: the active value. */
  readonly value?: string;
  /** `buff` states: remaining game time in s, if limited. */
  readonly remaining?: number;
  /** `buff` states with `remaining`: full length in s, for the time ring (UI 9.5.5; A5a). */
  readonly duration?: number;
}

/** Throttled with the HUD (≤ 10 Hz, only on change); the full list each time. */
export interface PlayerStatesSnapshot {
  readonly states: readonly PlayerStateEntry[];
}

export interface SoundCue {
  readonly sound: SoundRef;
  /** Number of triggers bundled into this cue (hot paths, TA 17.3). */
  readonly count: number;
  /** Stereo position −1 … 1 relative to the camera, if spatial. */
  readonly pan?: number;
  /**
   * Length in s of real time (game time ÷ time scale) for sounds whose length
   * follows the game, e.g. a telegraph (`params.duration`, AUDIO 8.4). Missing
   * = the patch's own `duration`.
   */
  readonly duration?: number;
}

/**
 * Handle of a looping sound (channel, aura, zone, AUDIO 8.4 `loop`). The game
 * picks it: a positive integer, unique within one game instance and never
 * reused while the loop runs (e.g. a counter). No answer from the audio layer
 * is needed, so loops work through the one-way bus.
 */
export type SoundLoopId = number;

/**
 * Loop commands (TA 17.3). Rules: `start` on a running id is ignored;
 * `update`/`stop` on an unknown id are ignored; `fadeOut` in s (missing =
 * patch release). `params` feed the patch's named live inputs (≤ 10 Hz per
 * loop, AUDIO 8.10).
 */
export type SoundLoopCue =
  | {
      readonly action: 'start';
      readonly loopId: SoundLoopId;
      readonly sound: SoundRef;
      readonly pan?: number;
      readonly params?: Readonly<Record<string, number>>;
    }
  | {
      readonly action: 'update';
      readonly loopId: SoundLoopId;
      readonly pan?: number;
      readonly params?: Readonly<Record<string, number>>;
    }
  | { readonly action: 'stop'; readonly loopId: SoundLoopId; readonly fadeOut?: number };

/**
 * Phaser → audio: all sound triggers of one frame in one event (only if any).
 * `cues` may be empty when the frame only has loop commands; `loops` are
 * applied in array order.
 */
export interface SoundCueBatch {
  readonly cues: readonly SoundCue[];
  readonly loops?: readonly SoundLoopCue[];
}
