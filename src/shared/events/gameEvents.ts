import type { RunSetup, RunSummary } from '../state/runState';
import type { Settings } from '../state/settings';
import type { EventEmitter, EventSubscriber, TypedEventBus } from './eventBus';
import type { ActionBarSnapshot, HudSnapshot, LoadoutSnapshot, SoundCaption } from './hudEvents';
import type {
  BeatInfo,
  BossBarSnapshot,
  BossBeatInfo,
  LevelUpChosenPayload,
  LevelUpOffer,
  PlayerStatesSnapshot,
  SoundCueBatch,
  SpecializationChosenPayload,
  SpecializationOffer,
} from './runEvents';

/**
 * Central event map between React (UI) and Phaser (game).
 * Every event is documented in docs/TECHNICAL_ARCHITECTURE.md ("Event-Liste M1",
 * M2 additions: 17.5 and MILESTONE_2_PLAN A1; payloads in runEvents.ts).
 * New events only via the software architect.
 *
 * Naming: notifications (Phaser → React) are past tense / state (`runStarted`),
 * commands (React → Phaser) are imperatives (`startRun`).
 */

export type GameSceneKey = 'boot' | 'preload' | 'game';

/**
 * Why the run is paused (AUDIO 3.7 mixes per reason). `chest`: elite or relic
 * chest offer (`LevelUpOffer.source`). Later milestones add e.g. 'altar'.
 */
export type PauseReason = 'menu' | 'focus_lost' | 'level_up' | 'specialization' | 'chest';

export type GameErrorKind = 'startup' | 'asset_load' | 'scene' | 'webgl_context_lost';

export interface LoadProgressPayload {
  /** 0–1 */
  readonly progress: number;
}

export interface SceneReadyPayload {
  readonly sceneKey: GameSceneKey;
}

export interface RunStartedPayload {
  readonly setup: RunSetup;
}

export interface PausePayload {
  readonly reason: PauseReason;
}

/** Debug/performance data (max. 2 Hz, only when debug or showFps is on). */
export interface PerfStats {
  readonly fps: number;
  readonly frameTimeMs: number;
  readonly activeEnemies: number;
  readonly activeProjectiles: number;
  readonly activeParticles: number;
  /** Longest frame of the sample window (M2; optional until the game sends it). */
  readonly maxFrameTimeMs?: number;
}

export interface GameErrorPayload {
  readonly kind: GameErrorKind;
  readonly message: string;
  readonly isFatal: boolean;
  readonly sceneKey?: GameSceneKey;
  readonly assetKey?: string;
  readonly stack?: string;
}

/** Phaser → React: notifications. */
export interface GameToUiEvents {
  loadProgress: LoadProgressPayload;
  gameReady: void;
  sceneReady: SceneReadyPayload;
  runStarted: RunStartedPayload;
  gamePaused: PausePayload;
  gameResumed: void;
  hudUpdated: HudSnapshot;
  perfStatsUpdated: PerfStats;
  runEnded: RunSummary;
  gameError: GameErrorPayload;
  // M2
  levelUpOffered: LevelUpOffer;
  specializationOffered: SpecializationOffer;
  bossBarUpdated: BossBarSnapshot;
  bossBarHidden: void;
  playerStatesUpdated: PlayerStatesSnapshot;
  /** TA 17.5 `region_beat`. */
  regionBeat: BeatInfo;
  /** TA 17.5 `boss_beat`. */
  bossBeat: BossBeatInfo;
  /** Sound triggers of one frame, for the AudioDirector (TA 17.3). */
  soundCuesEmitted: SoundCueBatch;
  /** The mute key was pressed in the run; the app toggles `audio.muted` (TA 17.3). */
  muteToggleRequested: void;
  // M2 HUD (A5a, TA 17.8; payloads in hudEvents.ts)
  /** Dash, class ability, ultimate: at run start and on change (never per frame). */
  actionsUpdated: ActionBarSnapshot;
  /** Equipped weapons, abilities, passives, relics: at run start and on change. */
  loadoutUpdated: LoadoutSnapshot;
  /** A captioned sound was triggered (only with `audio.soundCaptions`, rate-limited). */
  soundCaptioned: SoundCaption;
}

/** React → Phaser: commands. */
export interface UiToGameEvents {
  startRun: RunSetup;
  pauseGame: PausePayload;
  resumeGame: void;
  abandonRun: void;
  settingsChanged: Settings;
  // M2
  levelUpChosen: LevelUpChosenPayload;
  specializationChosen: SpecializationChosenPayload;
}

export type GameEventMap = GameToUiEvents & UiToGameEvents;
export type GameToUiEventName = keyof GameToUiEvents;
export type UiToGameEventName = keyof UiToGameEvents;

/** The single bus instance type (created once in src/bridge). */
export type GameEventBus = TypedEventBus<GameEventMap>;

/** What the Phaser layer may do: emit notifications, listen to commands. */
export type GameSideBus = EventEmitter<GameToUiEvents> & EventSubscriber<UiToGameEvents>;

/** What the React layer may do: emit commands, listen to notifications. */
export type UiSideBus = EventEmitter<UiToGameEvents> & EventSubscriber<GameToUiEvents>;

// Compile-time guard: a name must belong to exactly one direction.
type Expect<T extends true> = T;
export type EventDirectionsAreDisjoint = Expect<
  [Extract<GameToUiEventName, UiToGameEventName>] extends [never] ? true : false
>;
