import type { ClassId } from '../canon/classes';
import type { PlayerStateId } from '../canon/combat';
import type { RarityId } from '../canon/progression';
import type { BossId } from '../canon/world';
import type { ContentRef } from '../content/contentBundle';
import type { SoundRef, SpecializationId, TextKey } from '../content/ids';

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

export interface LevelUpOption {
  readonly ref: ContentRef;
  readonly kind: LevelUpOptionKind;
  /** Level the item has after picking this option. */
  readonly level: number;
  /** Passives and relics only (canon 8.9). */
  readonly rarity?: RarityId;
}

/** Phaser → React: the run pauses (`level_up`) until `levelUpChosen` answers this offer. */
export interface LevelUpOffer {
  /** Increments per offer; stale answers are ignored. */
  readonly offerId: number;
  readonly level: number;
  /** Further queued level-ups after this one. */
  readonly pendingCount: number;
  readonly options: readonly LevelUpOption[];
  readonly rerollsLeft: number;
  readonly banishesLeft: number;
}

export type LevelUpChoice =
  | { readonly action: 'pick'; readonly optionIndex: number }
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
}

/** Phaser → audio: all sound triggers of one frame in one event (only if any). */
export interface SoundCueBatch {
  readonly cues: readonly SoundCue[];
}
