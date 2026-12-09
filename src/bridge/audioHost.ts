import { createAudioModule } from '@/audio';
import { musicPieceId, type ContentRegistry, type MusicPieceId } from '@/shared/content';
import type { AudioModule, AudioPort, AudioVoiceStats } from '@/shared/contracts';
import type { GameEventBus, SoundCueBatch, Unsubscribe } from '@/shared/events';
import type { AudioSettings } from '@/shared/state';
import { createAudioUnlockGate, type AudioUnlockGate } from './audioUnlock';
import { gameBus } from './gameBus';

/**
 * Audio host (docs/TECHNICAL_ARCHITECTURE.md 17.3): creates the audio layer once,
 * independent of the Phaser instance, and connects it to the bus.
 *
 * - No AudioContext before the first real user gesture: `unlock()` runs inside the
 *   gesture (audioUnlock gate). If the browser still blocks it, the next gesture retries.
 * - Settings: initial value at creation, then every `settingsChanged` command.
 * - `soundCuesEmitted`: cues → `playSfx`, then `loops` in array order.
 * - `regionBeat` / `bossBeat` → `onBeat` (music phase correction, TA 17.5).
 * - Run start → region music (`music_<regionId>`, if present in the content);
 *   run end / `abandonRun` → stop all loops, menu music (if present) or silence.
 * - Pause / resume → `setLoopsPaused` (AUDIO 3.7: world loops pause, music keeps running).
 *
 * The loop methods of the AudioPort are required since A4 (no `?.`).
 */

/** AUDIO 3.1 – main menu piece; only played if it exists in src/data/audio. */
export const MENU_MUSIC_ID: MusicPieceId = musicPieceId('music_main_theme');

/** AUDIO 3.3 naming: `music_<region_id>`. */
export function regionMusicId(regionId: string): MusicPieceId {
  return musicPieceId(`music_${regionId}`);
}

export interface AudioHostOptions {
  readonly content: ContentRegistry;
  readonly settings: AudioSettings;
  /** Default: the app bus. */
  readonly bus?: GameEventBus;
  /** Default: `createAudioModule()` from `@/audio`. */
  readonly audioModule?: AudioModule;
  /** Default: a gate on `window`. Called again if a gesture did not unlock the context. */
  readonly createUnlockGate?: () => AudioUnlockGate;
  /** Seed of the audio layer's own Rng. Default: platform CSPRNG. */
  readonly seed?: number;
}

export interface AudioHost {
  readonly port: AudioPort;
  /** Removes all bus handlers and the unlock gate, stops every sound. Idempotent. */
  dispose(): void;
}

export function createAudioHost(options: AudioHostOptions): AudioHost {
  const bus = options.bus ?? gameBus;
  const content = options.content;
  const createGate = options.createUnlockGate ?? (() => createAudioUnlockGate());
  const port = (options.audioModule ?? createAudioModule()).createAudio({
    content,
    settings: options.settings,
    seed: options.seed ?? createAudioSeed(),
  });

  let isDisposed = false;
  let gate: AudioUnlockGate | null = null;
  let loopsPaused = false;

  const hasMusic = (id: MusicPieceId): boolean => content.find('music', id) !== undefined;

  const setLoopsPaused = (paused: boolean): void => {
    if (loopsPaused !== paused) {
      loopsPaused = paused;
      port.setLoopsPaused(paused);
    }
  };

  const playMenuMusic = (): void => {
    if (hasMusic(MENU_MUSIC_ID)) {
      port.startMusic(MENU_MUSIC_ID);
    } else {
      port.stopMusic();
    }
  };

  const endRun = (): void => {
    port.stopAllLoops();
    setLoopsPaused(false);
    playMenuMusic();
  };

  const playBatch = (batch: SoundCueBatch): void => {
    for (const cue of batch.cues) {
      // A SoundCue is a PlaySfxOptions ({ count, pan?, duration? }); passing it avoids an object per cue.
      port.playSfx(cue.sound, cue);
    }
    const loops = batch.loops;
    if (loops === undefined) {
      return;
    }
    for (const loop of loops) {
      switch (loop.action) {
        case 'start':
          // The cue carries the LoopOptions fields (pan?, params?).
          port.startLoop(loop.loopId, loop.sound, loop);
          break;
        case 'update':
          port.updateLoop(loop.loopId, loop);
          break;
        case 'stop':
          port.stopLoop(loop.loopId, loop.fadeOut);
          break;
      }
    }
  };

  const armUnlock = (): void => {
    gate?.dispose();
    const current = createGate();
    gate = current;
    current.onUnlock(() => {
      // Runs synchronously inside the gesture: the AudioContext is created right here.
      void port.unlock().then(() => {
        if (!isDisposed && !port.isUnlocked && gate === current) {
          armUnlock();
        }
      });
    });
  };

  const subscriptions: Unsubscribe[] = [
    bus.on('settingsChanged', (settings) => {
      port.applySettings(settings.audio);
    }),
    bus.on('soundCuesEmitted', playBatch),
    bus.on('regionBeat', (beat) => {
      port.onBeat(beat);
    }),
    bus.on('bossBeat', (beat) => {
      port.onBeat(beat);
    }),
    bus.on('runStarted', ({ setup }) => {
      port.stopAllLoops();
      setLoopsPaused(false);
      const music = regionMusicId(setup.regionId);
      if (hasMusic(music)) {
        port.startMusic(music);
      } else {
        port.stopMusic();
      }
    }),
    bus.on('runEnded', endRun),
    bus.on('abandonRun', endRun),
    bus.on('gamePaused', () => {
      setLoopsPaused(true);
    }),
    bus.on('gameResumed', () => {
      setLoopsPaused(false);
    }),
  ];

  armUnlock();
  if (hasMusic(MENU_MUSIC_ID)) {
    // Remembered by the audio layer and started on unlock.
    port.startMusic(MENU_MUSIC_ID);
  }

  return {
    port,
    dispose: () => {
      if (isDisposed) {
        return;
      }
      isDisposed = true;
      for (const unsubscribe of subscriptions) {
        unsubscribe();
      }
      gate?.dispose();
      gate = null;
      port.stopAllLoops(0);
      port.dispose();
    },
  };
}

/* ------------------------------------------------------------------------------------------
 * App-wide instance: reference counted with a deferred dispose (like gameHost), so React
 * StrictMode's effect → cleanup → effect creates exactly one audio layer.
 * ---------------------------------------------------------------------------------------- */

export interface AcquireAudioOptions {
  readonly content: ContentRegistry;
  /** Read when the host is created. */
  readonly getSettings: () => AudioSettings;
}

let activeHost: AudioHost | null = null;
let audioReferenceCount = 0;
let disposeTimer: ReturnType<typeof setTimeout> | null = null;

export function acquireAudio(options: AcquireAudioOptions): void {
  audioReferenceCount += 1;
  cancelScheduledDispose();
  if (activeHost !== null) {
    return;
  }
  try {
    activeHost = createAudioHost({ content: options.content, settings: options.getSettings() });
  } catch (error) {
    // Sound is optional (AUDIO 8.7): the game runs silently instead of failing.
    console.error('[audio] audio host could not be created:', error);
  }
}

export function releaseAudio(): void {
  if (audioReferenceCount === 0) {
    return;
  }
  audioReferenceCount -= 1;
  if (audioReferenceCount === 0) {
    cancelScheduledDispose();
    disposeTimer = setTimeout(destroyAudioNow, 0);
  }
}

/** Disposes the app-wide host immediately (scheduled release, HMR, test teardown). */
export function destroyAudioNow(): void {
  cancelScheduledDispose();
  audioReferenceCount = 0;
  const host = activeHost;
  activeHost = null;
  host?.dispose();
}

/** Voice counters of the app-wide host for the perf panel; `null` without a host. */
export function readAudioVoiceStats(): AudioVoiceStats | null {
  return activeHost?.port.voiceStats() ?? null;
}

function cancelScheduledDispose(): void {
  if (disposeTimer !== null) {
    clearTimeout(disposeTimer);
    disposeTimer = null;
  }
}

/** Seed for the audio layer's own Rng (not gameplay randomness). */
function createAudioSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

import.meta.hot?.dispose(() => {
  destroyAudioNow();
});
