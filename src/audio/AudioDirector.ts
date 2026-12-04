import type { AudioPort, CreateAudioOptions, MusicStartOptions, PlaySfxOptions } from '@/shared/contracts';
import { AUDIO_USER_BUS_IDS, type AudioUserBusId, type MusicPieceDef, type MusicPieceId, type SoundRef } from '@/shared/content';
import type { BeatInfo, BossBeatInfo } from '@/shared/events';
import type { AudioSettings } from '@/shared/state';
import { createRng, type Rng } from '@/shared/utils';
import type { AudioBackend, AudioBackendFactory, MusicGroup, VoiceHandle } from './backend/audioBackend';
import {
  AGGREGATE_WINDOW,
  CLUSTER_THRESHOLD,
  MAX_SFX_STARTS_PER_FRAME,
  MUTE_RAMP,
  MUTE_SUSPEND_DELAY_MS,
  VOICE_POOL_BUDGETS,
  aggregateGain,
  dbToGain,
  userBusGain,
  volumesFromSettings,
  type VoicePoolId,
} from './mix';
import { MusicSequencer, type NoteEvent } from './music/musicSequencer';
import { transpositionFromReference } from './music/musicTheory';
import type { CancelTimer, TickScheduler } from './scheduler';
import { compilePatches } from './synth/patchCompiler';
import type { CompiledPatch } from './synth/synthTypes';
import { VoiceAllocator } from './voiceAllocator';

/*
 * AudioDirector (TA 17.3, AUDIO_DESIGN.md 8.1): the only place that starts
 * sounds. Implements AudioPort for the bridge. Owns the backend (and with it
 * the single AudioContext), the voice pools and the music sequencer.
 * Before `unlock()` nothing touches Web Audio: SFX are dropped, music is
 * remembered and started on unlock, mute/volumes are stored and applied then.
 */

/** Planning tick and lookahead (AUDIO 8.6). */
export const PLANNING_INTERVAL_MS = 25;
export const LOOKAHEAD = 0.12;
const DEFAULT_MUSIC_FADE = 2;

export interface AudioDirectorDeps {
  readonly backendFactory: AudioBackendFactory;
  readonly scheduler: TickScheduler;
  /** Development diagnostics (unknown sound ids, recipe issues). */
  readonly warn?: (message: string) => void;
}

interface PatchRuntime {
  readonly patch: CompiledPatch;
  lastVariant: number;
  ladderStep: number;
  ladderTime: number;
}

interface MusicPlayback {
  readonly piece: MusicPieceDef;
  readonly sequencer: MusicSequencer;
  readonly group: MusicGroup;
}

export interface AudioVoiceStats {
  readonly sfx: number;
  readonly music: number;
  readonly ambience: number;
  readonly ui: number;
}

const POOL_IDS: readonly VoicePoolId[] = ['sfx', 'ambience', 'ui', 'music'];

export class AudioDirector implements AudioPort {
  private readonly deps: AudioDirectorDeps;
  private readonly content: CreateAudioOptions['content'];
  private readonly rng: Rng;
  private readonly byId = new Map<string, PatchRuntime>();
  private readonly byRef = new Map<string, PatchRuntime>();
  private readonly pools: Readonly<Record<VoicePoolId, VoiceAllocator<VoiceHandle>>>;
  private readonly warned = new Set<string>();
  private readonly volumes: Record<AudioUserBusId, number>;
  private muted: boolean;
  private backend: AudioBackend | null = null;
  private unlocking: Promise<void> | null = null;
  private unlocked = false;
  private disposed = false;
  private music: MusicPlayback | null = null;
  private pendingMusic: { readonly piece: MusicPieceId; readonly options: MusicStartOptions | undefined } | null = null;
  private transposition = 0;
  private cancelTick: CancelTimer | null = null;
  private cancelSuspend: CancelTimer | null = null;
  private suspendedByMute = false;
  private readonly playNote = (note: NoteEvent): void => {
    this.startNote(note);
  };

  constructor(options: CreateAudioOptions, deps: AudioDirectorDeps) {
    this.deps = deps;
    this.content = options.content;
    this.rng = createRng(options.seed);
    this.volumes = { ...volumesFromSettings(options.settings) };
    this.muted = options.settings.muted;
    const { patches, issues } = compilePatches(options.content.all('sound'));
    for (const patch of patches.values()) {
      const runtime: PatchRuntime = { patch, lastVariant: -1, ladderStep: -1, ladderTime: Number.NEGATIVE_INFINITY };
      this.byId.set(patch.id, runtime);
      this.byRef.set(patch.ref, runtime);
    }
    if (issues.length > 0) {
      this.warn(`audio recipes: ${issues.join('; ')}`);
    }
    const stop = (handle: VoiceHandle, now: number): void => {
      handle.stop(now);
    };
    this.pools = {
      sfx: new VoiceAllocator(VOICE_POOL_BUDGETS.sfx, stop, { maxStartsPerFrame: MAX_SFX_STARTS_PER_FRAME }),
      ambience: new VoiceAllocator(VOICE_POOL_BUDGETS.ambience, stop),
      ui: new VoiceAllocator(VOICE_POOL_BUDGETS.ui, stop),
      music: new VoiceAllocator(VOICE_POOL_BUDGETS.music, stop),
    };
  }

  get isUnlocked(): boolean {
    return this.unlocked;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** Active voices per pool (perf panel, TA 13.2). */
  voiceStats(): AudioVoiceStats {
    const now = this.backend?.currentTime ?? 0;
    return {
      sfx: this.pools.sfx.activeCount(now),
      music: this.pools.music.activeCount(now),
      ambience: this.pools.ambience.activeCount(now),
      ui: this.pools.ui.activeCount(now),
    };
  }

  unlock(): Promise<void> {
    if (this.disposed || this.unlocked) {
      return Promise.resolve();
    }
    this.unlocking ??= this.performUnlock().finally(() => {
      this.unlocking = null;
    });
    return this.unlocking;
  }

  applySettings(settings: AudioSettings): void {
    const volumes = volumesFromSettings(settings);
    for (const bus of AUDIO_USER_BUS_IDS) {
      this.setBusVolume(bus, volumes[bus]);
    }
    this.setMuted(settings.muted);
  }

  setMuted(muted: boolean): void {
    if (muted === this.muted) {
      return;
    }
    this.muted = muted;
    this.applyBusGain('master', MUTE_RAMP);
    this.updateMuteSuspend();
  }

  setBusVolume(bus: AudioUserBusId, volume: number): void {
    const clamped = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0;
    if (this.volumes[bus] === clamped) {
      return;
    }
    this.volumes[bus] = clamped;
    this.applyBusGain(bus, MUTE_RAMP);
  }

  playSfx(sound: SoundRef, options?: PlaySfxOptions): void {
    const backend = this.backend;
    if (!this.unlocked || backend === null || this.muted) {
      return;
    }
    let runtime = this.byRef.get(sound);
    if (runtime === undefined) {
      this.warnOnce(sound, `unknown sound "${sound}" (AUDIO 6.1: stays silent)`);
      return;
    }
    if (runtime.patch.loop) {
      this.warnOnce(sound, `"${sound}" is a loop; loops need a start/stop API (not in AudioPort yet)`);
      return;
    }
    const now = backend.currentTime;
    const count = Math.max(1, Math.floor(options?.count ?? 1));
    const pool = this.pools[runtime.patch.pool];
    if (runtime.patch.aggregate) {
      const recent = pool.findRecent(runtime.patch.id, now, AGGREGATE_WINDOW);
      if (recent !== null && recent.handle !== null) {
        const gain = (recent.gain / aggregateGain(recent.count)) * aggregateGain(recent.count + count);
        recent.count += count;
        recent.gain = gain;
        recent.handle.setGain(gain, now);
        return;
      }
      if (count >= CLUSTER_THRESHOLD && runtime.patch.cluster !== null) {
        runtime = this.byId.get(runtime.patch.cluster) ?? runtime;
      }
    }
    this.startSfx(backend, runtime, now, count, options?.pan ?? 0);
  }

  startMusic(pieceId: MusicPieceId, options?: MusicStartOptions): void {
    if (this.disposed) {
      return;
    }
    const piece = this.content.find('music', pieceId);
    if (piece === undefined) {
      this.warnOnce(pieceId, `unknown music piece "${pieceId}"`);
      return;
    }
    const backend = this.backend;
    if (!this.unlocked || backend === null) {
      this.pendingMusic = { piece: pieceId, options };
      return;
    }
    if (this.music?.piece.id === pieceId) {
      return;
    }
    this.stopMusic();
    const now = backend.currentTime;
    const group = backend.createMusicGroup('music');
    group.fadeTo(1, now, options?.fadeIn ?? transitionNumber(piece, 'fadeIn') ?? DEFAULT_MUSIC_FADE);
    const sequencer = new MusicSequencer(piece, this.rng, this.playNote);
    if (sequencer.issues.length > 0) {
      this.warn(`music ${piece.id}: ${sequencer.issues.map((issue) => `${issue.path} ${issue.message}`).join('; ')}`);
    }
    this.music = { piece, sequencer, group };
    this.transposition = transpositionFromReference(piece.key);
    sequencer.start(now);
    if (!this.suspendedByMute) {
      sequencer.schedule(now, LOOKAHEAD);
    }
  }

  stopMusic(fadeOut?: number): void {
    this.pendingMusic = null;
    const music = this.music;
    const backend = this.backend;
    if (music === null || backend === null) {
      return;
    }
    const now = backend.currentTime;
    const fade = fadeOut ?? transitionNumber(music.piece, 'fadeOut') ?? DEFAULT_MUSIC_FADE;
    music.sequencer.stop();
    music.group.fadeTo(0, now, fade);
    music.group.dispose(now + fade);
    this.pools.music.releaseAll(now + fade);
    this.music = null;
    this.transposition = 0;
  }

  onBeat(beat: BeatInfo | BossBeatInfo): void {
    const music = this.music;
    const backend = this.backend;
    if (music === null || backend === null || 'bpm' in music.piece.tempo) {
      return;
    }
    const isBoss = 'bossId' in beat;
    if ((music.piece.tempo.source === 'boss_beat') !== isBoss) {
      return;
    }
    const now = backend.currentTime;
    music.sequencer.onBeat(beat, now - backend.outputLatency, now, LOOKAHEAD);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.cancelTick?.();
    this.cancelTick = null;
    this.cancelSuspend?.();
    this.cancelSuspend = null;
    this.music?.sequencer.stop();
    this.music = null;
    this.pendingMusic = null;
    for (const pool of POOL_IDS) {
      this.pools[pool].clear();
    }
    const backend = this.backend;
    this.backend = null;
    this.unlocked = false;
    if (backend !== null) {
      backend.close().catch(() => undefined);
    }
  }

  /** One planning tick (also called by tests). */
  tick(): void {
    const backend = this.backend;
    if (backend === null || this.disposed) {
      return;
    }
    this.pools.sfx.beginFrame();
    if (this.music !== null && !this.suspendedByMute) {
      this.music.sequencer.schedule(backend.currentTime, LOOKAHEAD);
    }
  }

  private async performUnlock(): Promise<void> {
    let backend = this.backend;
    if (backend === null) {
      try {
        backend = this.deps.backendFactory();
      } catch (error) {
        this.warn(`audio unavailable: ${String(error)}`);
        return;
      }
      if (backend === null) {
        return;
      }
      this.backend = backend;
      for (const bus of AUDIO_USER_BUS_IDS) {
        this.applyBusGain(bus, 0);
      }
    }
    try {
      await backend.resume();
    } catch {
      // Blocked: stays locked; the next gesture retries with the same context.
    }
    if (this.disposed || backend.state !== 'running') {
      return;
    }
    this.unlocked = true;
    this.cancelTick = this.deps.scheduler.every(PLANNING_INTERVAL_MS, () => {
      this.tick();
    });
    backend.prepare([...this.byId.values()].map((runtime) => runtime.patch));
    this.updateMuteSuspend();
    const pending = this.pendingMusic;
    this.pendingMusic = null;
    if (pending !== null) {
      this.startMusic(pending.piece, pending.options);
    }
  }

  private startSfx(backend: AudioBackend, runtime: PatchRuntime, now: number, count: number, pan: number): void {
    const patch = runtime.patch;
    const jitterDb = patch.volumeRangeDb > 0 ? (this.rng.next() * 2 - 1) * patch.volumeRangeDb : 0;
    const gain = patch.gain * dbToGain(jitterDb) * (patch.aggregate ? aggregateGain(count) : 1);
    const slot = this.pools[patch.pool].allocate({
      key: patch.id,
      rank: patch.rank,
      live: patch.live || !backend.isBaked(patch, 0),
      now,
      endTime: now + patch.duration,
      gain,
      voiceLimit: patch.voiceLimit,
      steal: patch.steal,
      minInterval: patch.minInterval,
    });
    if (slot === null) {
      return;
    }
    const variant = this.pickVariant(runtime);
    let pitch = patch.pitchRange > 0 ? 1 + (this.rng.next() * 2 - 1) * patch.pitchRange : 1;
    let semitones = patch.keyTracked ? this.transposition : 0;
    const ladder = patch.ladder;
    if (ladder !== null) {
      runtime.ladderStep = now - runtime.ladderTime <= ladder.window ? (runtime.ladderStep + 1) % ladder.semitones.length : 0;
      runtime.ladderTime = now;
      semitones += ladder.semitones[runtime.ladderStep] ?? 0;
    }
    if (semitones !== 0) {
      pitch *= Math.pow(2, semitones / 12);
    }
    slot.count = count;
    slot.handle = backend.startVoice({
      patch,
      variant,
      when: now,
      noteLength: 0,
      frequency: 0,
      pitch,
      gain,
      pan,
      group: null,
    });
  }

  private startNote(note: NoteEvent): void {
    const backend = this.backend;
    const music = this.music;
    const runtime = this.byId.get(note.instrument);
    if (backend === null || music === null || runtime === undefined) {
      return;
    }
    const patch = runtime.patch;
    const gain = patch.gain * note.gain;
    const slot = this.pools.music.allocate({
      key: patch.id,
      rank: patch.rank,
      live: true,
      now: note.time,
      endTime: note.time + note.length + patch.release + 0.02,
      gain,
      voiceLimit: patch.voiceLimit,
      steal: patch.steal,
      minInterval: 0,
    });
    if (slot === null) {
      return;
    }
    slot.handle = backend.startVoice({
      patch,
      variant: 0,
      when: note.time,
      noteLength: note.length,
      frequency: note.frequency,
      pitch: 1,
      gain,
      pan: 0,
      group: music.group,
    });
  }

  private pickVariant(runtime: PatchRuntime): number {
    const count = runtime.patch.variants.length;
    let variant = 0;
    if (count > 1) {
      if (runtime.patch.noRepeat && runtime.lastVariant >= 0) {
        variant = this.rng.nextInt(0, count - 2);
        if (variant >= runtime.lastVariant) {
          variant += 1;
        }
      } else {
        variant = this.rng.nextInt(0, count - 1);
      }
    }
    runtime.lastVariant = variant;
    return variant;
  }

  private applyBusGain(bus: AudioUserBusId, ramp: number): void {
    this.backend?.setBusGain(bus, userBusGain(bus, this.volumes[bus], this.muted), ramp);
  }

  /** Muted > 2 s → suspend context and sequencer (AUDIO 7.1); unmute resumes. */
  private updateMuteSuspend(): void {
    const backend = this.backend;
    if (backend === null || !this.unlocked) {
      return;
    }
    this.cancelSuspend?.();
    this.cancelSuspend = null;
    if (this.muted) {
      this.cancelSuspend = this.deps.scheduler.after(MUTE_SUSPEND_DELAY_MS, () => {
        this.cancelSuspend = null;
        if (this.muted && this.backend === backend && backend.state === 'running') {
          this.suspendedByMute = true;
          backend.suspend().catch(() => undefined);
        }
      });
    } else if (this.suspendedByMute) {
      this.suspendedByMute = false;
      backend.resume().catch(() => undefined);
    }
  }

  private warnOnce(key: string, message: string): void {
    if (!this.warned.has(key)) {
      this.warned.add(key);
      this.warn(message);
    }
  }

  private warn(message: string): void {
    this.deps.warn?.(message);
  }
}

function transitionNumber(piece: MusicPieceDef, key: string): number | undefined {
  const value = piece.transitions?.[key];
  return typeof value === 'number' && value >= 0 ? value : undefined;
}
