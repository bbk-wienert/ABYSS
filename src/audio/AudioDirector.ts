import type {
  AudioPort,
  AudioVoiceStats,
  CreateAudioOptions,
  LoopOptions,
  MusicStartOptions,
  PlaySfxOptions,
} from '@/shared/contracts';
import { AUDIO_USER_BUS_IDS, type AudioUserBusId, type MusicPieceDef, type MusicPieceId, type SoundRef } from '@/shared/content';
import type { BeatInfo, BossBeatInfo, SoundLoopId } from '@/shared/events';
import type { AudioSettings } from '@/shared/state';
import { createRng, type Rng } from '@/shared/utils';
import type { AudioBackend, AudioBackendFactory, MusicGroup, VoiceHandle } from './backend/audioBackend';
import {
  AGGREGATE_WINDOW,
  CLUSTER_THRESHOLD,
  LOOP_RETRY_INTERVAL,
  LOOP_UPDATE_INTERVAL,
  MAX_SFX_STARTS_PER_FRAME,
  MUTE_RAMP,
  MUTE_SUSPEND_DELAY_MS,
  STEAL_FADE,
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
import type { CompiledPatch, LiveControls } from './synth/synthTypes';
import { VoiceAllocator, type VoiceSlot } from './voiceAllocator';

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

/**
 * A running (or remembered) loop (TA 17.3 `SoundLoopCue`). Created once per
 * `startLoop`; updates only write numbers into it.
 */
interface LoopState {
  readonly id: SoundLoopId;
  readonly runtime: PatchRuntime;
  pan: number;
  /** Latest input values in game units, one per `patch.inputs` entry. */
  readonly values: Float64Array;
  /** Target values derived from `values` (reused, passed to the backend). */
  readonly controls: LiveControls;
  /** Null before unlock, after a refused start or when the voice was stolen. */
  slot: VoiceSlot<VoiceHandle> | null;
  /** `slot.serial` at the start; differs once the slot was reused (stolen). */
  serial: number;
  /** Values changed since the last apply (10 Hz throttle). */
  dirty: boolean;
  lastApply: number;
  /** Audio time of the next start attempt while `slot` is null. */
  nextTry: number;
  /** This loss of the voice is already counted in `dropped`. */
  dropCounted: boolean;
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
  private readonly loops = new Map<SoundLoopId, LoopState>();
  /** Same loops as an array: the planning tick walks it without iterators. */
  private readonly loopList: LoopState[] = [];
  private loopsPaused = false;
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

  /** Active voices per pool and budget drops since creation (perf panel, TA 13.2). */
  voiceStats(): AudioVoiceStats {
    const now = this.backend?.currentTime ?? 0;
    const pools = this.pools;
    return {
      sfx: pools.sfx.activeCount(now),
      music: pools.music.activeCount(now),
      ambience: pools.ambience.activeCount(now),
      ui: pools.ui.activeCount(now),
      dropped: pools.sfx.dropped + pools.music.dropped + pools.ambience.dropped + pools.ui.dropped,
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
      this.warnOnce(sound, `"${sound}" is a loop; start it with startLoop and end it with stopLoop`);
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
    this.startSfx(backend, runtime, now, count, options?.pan ?? 0, options?.duration);
  }

  /*
   * Loops (TA 17.3, AUDIO 3.7, 8.10). One voice per loop id with endTime
   * Infinity in the pool of its patch. Remembered before unlock, kept running
   * (silently) while muted, faded to 0 and back on pause.
   */

  startLoop(loopId: SoundLoopId, sound: SoundRef, options?: LoopOptions): void {
    if (this.disposed || this.loops.has(loopId)) {
      return;
    }
    const runtime = this.byRef.get(sound);
    if (runtime === undefined) {
      this.warnOnce(sound, `unknown sound "${sound}" (AUDIO 6.1: stays silent)`);
      return;
    }
    const patch = runtime.patch;
    if (!patch.loop || patch.instrument) {
      this.warnOnce(sound, `"${sound}" is not a loop patch; use playSfx`);
      return;
    }
    const values = new Float64Array(patch.inputs.length);
    patch.inputs.forEach((input, index) => {
      values[index] = input.initial;
    });
    const loop: LoopState = {
      id: loopId,
      runtime,
      pan: clampPan(options?.pan, 0),
      values,
      controls: { gain: 1, pitch: 0, filter: 0 },
      slot: null,
      serial: 0,
      dirty: false,
      lastApply: Number.NEGATIVE_INFINITY,
      nextTry: Number.NEGATIVE_INFINITY,
      dropCounted: false,
    };
    readLoopParams(loop, options?.params);
    this.loops.set(loopId, loop);
    this.loopList.push(loop);
    const backend = this.backend;
    if (this.unlocked && backend !== null) {
      this.startLoopVoice(loop, backend, backend.currentTime);
    }
  }

  updateLoop(loopId: SoundLoopId, options: LoopOptions): void {
    const loop = this.loops.get(loopId);
    if (loop === undefined) {
      return;
    }
    loop.pan = clampPan(options.pan, loop.pan);
    readLoopParams(loop, options.params);
    loop.dirty = true;
    // ≤ 10 Hz per loop (AUDIO 8.10); a throttled update is applied by the tick.
    const backend = this.backend;
    if (backend !== null && loop.slot !== null && backend.currentTime - loop.lastApply >= LOOP_UPDATE_INTERVAL) {
      this.applyLoop(loop, backend.currentTime);
    }
  }

  stopLoop(loopId: SoundLoopId, fadeOut?: number): void {
    const loop = this.loops.get(loopId);
    if (loop === undefined) {
      return;
    }
    this.loops.delete(loopId);
    const list = this.loopList;
    const index = list.indexOf(loop);
    const last = list.pop();
    if (last !== undefined && last !== loop && index >= 0) {
      list[index] = last;
    }
    this.releaseLoopVoice(loop, fadeOut);
  }

  stopAllLoops(fadeOut?: number): void {
    for (const loop of this.loopList) {
      this.releaseLoopVoice(loop, fadeOut);
    }
    this.loops.clear();
    this.loopList.length = 0;
  }

  setLoopsPaused(paused: boolean): void {
    if (paused === this.loopsPaused) {
      return;
    }
    this.loopsPaused = paused;
    const backend = this.backend;
    if (backend === null) {
      return;
    }
    const now = backend.currentTime;
    for (const loop of this.loopList) {
      if (loopVoiceAlive(loop)) {
        loop.slot?.handle?.setGain(paused ? 0 : loop.runtime.patch.gain, now);
      }
    }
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
    this.loops.clear();
    this.loopList.length = 0;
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
    if (this.loopList.length > 0) {
      this.serviceLoops(backend, backend.currentTime);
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
    // Loops started before the gesture (contract: remembered, started on unlock).
    const now = backend.currentTime;
    for (const loop of this.loopList) {
      if (loop.slot === null) {
        this.startLoopVoice(loop, backend, now);
      }
    }
  }

  /** Planning tick: restarts lost loop voices and applies throttled updates. */
  private serviceLoops(backend: AudioBackend, now: number): void {
    const list = this.loopList;
    for (let index = 0; index < list.length; index += 1) {
      const loop = list[index];
      if (loop === undefined) {
        continue;
      }
      if (loop.slot !== null && !loopVoiceAlive(loop)) {
        // Stolen (counted by the allocator): try again later.
        loop.slot = null;
        loop.dropCounted = true;
        loop.nextTry = now + LOOP_RETRY_INTERVAL;
      }
      if (loop.slot === null) {
        if (now >= loop.nextTry) {
          this.startLoopVoice(loop, backend, now);
        }
      } else if (loop.dirty && now - loop.lastApply >= LOOP_UPDATE_INTERVAL) {
        this.applyLoop(loop, now);
      }
    }
  }

  private startLoopVoice(loop: LoopState, backend: AudioBackend, now: number): void {
    const runtime = loop.runtime;
    const patch = runtime.patch;
    const slot = this.pools[patch.pool].allocate(
      {
        key: patch.id,
        rank: patch.rank,
        live: true,
        now,
        endTime: Number.POSITIVE_INFINITY,
        gain: patch.gain,
        voiceLimit: patch.voiceLimit,
        // A retry never steals a voice of its own sound (no ping-pong between loops).
        steal: loop.dropCounted ? 'none' : patch.steal,
        minInterval: 0,
      },
      !loop.dropCounted,
    );
    if (slot === null) {
      loop.dropCounted = true;
      loop.nextTry = now + LOOP_RETRY_INTERVAL;
      return;
    }
    loop.dropCounted = false;
    loop.slot = slot;
    loop.serial = slot.serial;
    computeLoopControls(loop);
    const semitones = patch.keyTracked ? this.transposition : 0;
    slot.handle = backend.startVoice({
      patch,
      variant: this.pickVariant(runtime),
      when: now,
      noteLength: Number.POSITIVE_INFINITY,
      frequency: 0,
      pitch: semitones !== 0 ? Math.pow(2, semitones / 12) : 1,
      gain: this.loopsPaused ? 0 : patch.gain,
      pan: loop.pan,
      group: null,
      controls: loop.controls,
    });
    loop.dirty = false;
    loop.lastApply = now;
  }

  private applyLoop(loop: LoopState, now: number): void {
    const handle = loop.slot?.handle;
    loop.dirty = false;
    loop.lastApply = now;
    if (handle === null || handle === undefined || !loopVoiceAlive(loop)) {
      return;
    }
    computeLoopControls(loop);
    handle.setPan(loop.pan, now);
    if (loop.runtime.patch.inputs.length > 0) {
      const controls = loop.controls;
      handle.setControl('gain', controls.gain, now);
      handle.setControl('pitch', controls.pitch, now);
      handle.setControl('filter', controls.filter, now);
    }
  }

  /** `fadeOut` missing → the patch release (contract). The slot stays busy until silent. */
  private releaseLoopVoice(loop: LoopState, fadeOut: number | undefined): void {
    const slot = loop.slot;
    const backend = this.backend;
    loop.slot = null;
    if (slot === null || backend === null || slot.serial !== loop.serial || !slot.active) {
      return;
    }
    const now = backend.currentTime;
    const requested = fadeOut !== undefined && Number.isFinite(fadeOut) && fadeOut >= 0 ? fadeOut : loop.runtime.patch.release;
    const fade = Math.max(STEAL_FADE, requested);
    slot.handle?.stop(now, fade);
    slot.endTime = now + fade;
  }

  private startSfx(
    backend: AudioBackend,
    runtime: PatchRuntime,
    now: number,
    count: number,
    pan: number,
    duration: number | undefined,
  ): void {
    const patch = runtime.patch;
    // Live patches with a duration input stretch to the requested real time (telegraphs).
    let length = patch.duration;
    const input = patch.durationInput;
    if (input !== null && duration !== undefined && Number.isFinite(duration) && duration > 0) {
      length = Math.min(input.max, Math.max(input.min, duration));
    }
    const jitterDb = patch.volumeRangeDb > 0 ? (this.rng.next() * 2 - 1) * patch.volumeRangeDb : 0;
    const gain = patch.gain * dbToGain(jitterDb) * (patch.aggregate ? aggregateGain(count) : 1);
    const slot = this.pools[patch.pool].allocate({
      key: patch.id,
      rank: patch.rank,
      live: patch.live || !backend.isBaked(patch, 0),
      now,
      endTime: now + length,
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
      timeScale: patch.duration > 0 ? length / patch.duration : 1,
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

function loopVoiceAlive(loop: LoopState): boolean {
  const slot = loop.slot;
  return slot !== null && slot.active && slot.serial === loop.serial;
}

function clampPan(pan: number | undefined, fallback: number): number {
  return pan !== undefined && Number.isFinite(pan) ? Math.min(1, Math.max(-1, pan)) : fallback;
}

/** Copies known inputs (no allocation); unknown names are ignored. */
function readLoopParams(loop: LoopState, params: Readonly<Record<string, number>> | undefined): void {
  if (params === undefined) {
    return;
  }
  const inputs = loop.runtime.patch.inputs;
  for (let index = 0; index < inputs.length; index += 1) {
    const input = inputs[index];
    const value = input === undefined ? undefined : params[input.name];
    if (typeof value === 'number' && Number.isFinite(value)) {
      loop.values[index] = value;
    }
  }
}

/** Input values (game units) → target values: gain factors multiply, cents add up. */
function computeLoopControls(loop: LoopState): void {
  const controls = loop.controls;
  controls.gain = 1;
  controls.pitch = 0;
  controls.filter = 0;
  const inputs = loop.runtime.patch.inputs;
  for (let index = 0; index < inputs.length; index += 1) {
    const input = inputs[index];
    if (input === undefined) {
      continue;
    }
    const value = Math.min(input.inMax, Math.max(input.inMin, loop.values[index] ?? input.initial));
    const out = input.outMin + ((input.outMax - input.outMin) * (value - input.inMin)) / (input.inMax - input.inMin);
    if (input.target === 'gain') {
      controls.gain *= out;
    } else if (input.target === 'pitch') {
      controls.pitch += out;
    } else {
      controls.filter += out;
    }
  }
}

function transitionNumber(piece: MusicPieceDef, key: string): number | undefined {
  const value = piece.transitions?.[key];
  return typeof value === 'number' && value >= 0 ? value : undefined;
}
