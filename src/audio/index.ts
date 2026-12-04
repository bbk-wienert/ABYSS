import type { AudioModule, AudioPort, CreateAudioOptions } from '@/shared/contracts';
import { AudioDirector, type AudioDirectorDeps } from './AudioDirector';
import { createWebAudioBackend } from './backend/webAudioBackend';
import { browserScheduler } from './scheduler';

/*
 * Public entry of the audio layer (TA 17.3). Only src/bridge imports this
 * module (`bridge/audioHost.ts`): `createAudioModule().createAudio(options)`
 * creates the AudioDirector once at app start; no AudioContext exists until
 * `unlock()` is called from the first real user gesture.
 */

function devWarn(message: string): void {
  if (import.meta.env.DEV) {
    console.warn(`[audio] ${message}`);
  }
}

/** Creates the audio layer with the browser backend (Web Audio) and timers. */
export function createAudio(options: CreateAudioOptions, deps: Partial<AudioDirectorDeps> = {}): AudioPort {
  return new AudioDirector(options, {
    backendFactory: deps.backendFactory ?? createWebAudioBackend,
    scheduler: deps.scheduler ?? browserScheduler,
    warn: deps.warn ?? devWarn,
  });
}

export function createAudioModule(): AudioModule {
  return { createAudio: (options) => createAudio(options) };
}

export { AudioDirector, LOOKAHEAD, PLANNING_INTERVAL_MS, type AudioDirectorDeps, type AudioVoiceStats } from './AudioDirector';
export type {
  AudioBackend,
  AudioBackendFactory,
  BackendState,
  MusicGroup,
  VoiceHandle,
  VoiceStart,
} from './backend/audioBackend';
export type { TickScheduler } from './scheduler';
