import type { ContentRegistry } from '@/shared/content';
import { debugTimeScale, type CreateGameOptions, type DebugOptions, type ScreenShakePort } from '@/shared/contracts';
import { createSoundCaptionIndex, type GameSideBus } from '@/shared/events';
import type { Settings } from '@/shared/state';
import { screenShakeRules } from '@/data/player';
import { GameClock } from '../systems/gameClock';
import type { RenderLayout } from '../systems/renderScale';
import { ScreenShake } from '../systems/screenShake';
import { SoundCaptionGate } from '../systems/soundCaptions';
import { SoundCueCollector } from '../systems/soundCues';

/**
 * Lifecycle of a run as seen by the command router:
 * - `idle`: no run (menus); the game loop sleeps.
 * - `running`: GameScene simulates.
 * - `paused`: GameScene is paused; React owns the input.
 */
export type RunPhase = 'idle' | 'running' | 'paused';

/** Mutable session flags shared by scenes and the command router. */
export interface GameSession {
  phase: RunPhase;
  /** True after the PreloadScene finished without a fatal error (`gameReady` sent). */
  isReady: boolean;
  /**
   * The WebGL context is lost (TA 11.2): the run stays paused and
   * `resumeGame` is ignored until `contextrestored`.
   */
  isContextLost: boolean;
}

/**
 * Game-feel requests of gameplay systems (combat, enemies, bosses). Values
 * come from data; settings are applied here, so callers never check them.
 */
export interface GameFeedback extends ScreenShakePort {
  /**
   * Freezes game time for `durationSeconds` real seconds (TA 17.4; start value
   * 0.04 s on elite and boss death). No stacking: the longer remaining
   * duration wins. Ignored while `settings.gameplay.hitStop` is off.
   */
  hitStop(durationSeconds: number): void;
}

/**
 * Everything a scene needs, injected via the constructor instead of module
 * singletons (docs/TECHNICAL_ARCHITECTURE.md 6.1).
 */
export interface GameContext {
  readonly bus: GameSideBus;
  readonly content: ContentRegistry;
  readonly debug: DebugOptions;
  /** Current settings; replaced on `settingsChanged`. */
  settings: Settings;
  readonly session: GameSession;
  /** Current render layout (TA 17.1); updated by the render scaler on resize. */
  readonly render: { layout: RenderLayout };
  /**
   * The single time source for game logic (TA 17.4). GameScene advances,
   * pauses and resets it; systems only read `now`, `dt` and `timeScale`.
   */
  readonly clock: GameClock;
  /**
   * Sound triggers (TA 17.3): `play`/`playAt` for one-shots, `startLoop`/
   * `stopLoop` for loops. GameScene sends one batch per frame and stops all
   * loops at the run end.
   */
  readonly sound: SoundCueCollector;
  /** Hit-stop and screen shake requests (TA 17.4, 17.7). */
  readonly feedback: GameFeedback;
  /** The screen shake model behind `feedback.screenShake`; the GameScene updates and applies it. */
  readonly shake: ScreenShake;
}

export function createGameContext(options: CreateGameOptions, layout: RenderLayout): GameContext {
  const bus = options.bus;
  const clock = new GameClock({ timeScale: debugTimeScale(options.debug) });
  clock.setHitStopEnabled(options.settings.gameplay.hitStop);
  const shake = new ScreenShake(screenShakeRules, options.settings.gameplay.screenShake);
  // Sound captions (TA 17.8): one lookup per game instance, built on first use.
  let captions: SoundCaptionGate | null = null;
  const context: GameContext = {
    render: { layout },
    bus,
    content: options.content,
    debug: options.debug,
    settings: options.settings,
    session: { phase: 'idle', isReady: false, isContextLost: false },
    clock,
    sound: new SoundCueCollector((batch) => {
      bus.emit('soundCuesEmitted', batch);
      if (context.settings.audio.soundCaptions) {
        captions ??= new SoundCaptionGate(createSoundCaptionIndex(options.content.all('sound')));
        captions.process(batch, performance.now() / 1000, (caption) => {
          bus.emit('soundCaptioned', caption);
        });
      }
    }),
    feedback: {
      hitStop(durationSeconds) {
        clock.hitStop(durationSeconds);
      },
      screenShake(request) {
        shake.screenShake(request);
      },
    },
    shake,
  };
  return context;
}
