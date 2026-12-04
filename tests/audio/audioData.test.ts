import { describe, expect, it } from 'vitest';
import { contentBundle } from '@/data';
import { musicPieces, soundPatches } from '@/data/audio';
import { createRng } from '@/shared/utils';
import { formatValidationReport, validateContent } from '@/shared/content';
import { MusicSequencer } from '@/audio/music/musicSequencer';
import { compilePatches } from '@/audio/synth/patchCompiler';
import { VOICE_POOL_BUDGETS } from '@/audio/mix';
import { buildVoice, createGraphResources } from '@/audio/backend/voiceGraph';
import { saturationCurve } from '@/audio/backend/dsp';
import type { VoiceStart } from '@/audio';
import { audioBundle, createFakeContext } from './fakes';

/** Sound ids of the F1 core actions (AUDIO_DESIGN.md 6.4, 6.7, 6.12, 6.13, 6.14, 6.15). */
const CORE_SOUND_IDS = [
  'sfx_impact_physical',
  'sfx_impact_physical_cluster',
  'sfx_impact_crit',
  'sfx_player_hurt_small',
  'sfx_player_hurt_large',
  'sfx_player_dash',
  'sfx_player_dash_ready',
  'sfx_progression_level_up',
  'sfx_pickup_essence_small',
  'sfx_pickup_essence_medium',
  'sfx_pickup_essence_large',
  'ui_hover',
  'ui_confirm',
  'ui_back',
  'ui_denied',
  'sfx_telegraph_minor',
  'sfx_telegraph_major',
  'sfx_telegraph_tick',
];

describe('audio data (src/data/audio)', () => {
  it('passes the shared content validation (audio kinds alone)', () => {
    const report = validateContent(audioBundle());
    const audioIssues = report.issues.filter((issue) => /^(sound|music)\[/.test(issue.path));
    expect(audioIssues).toEqual([]);
  });

  it('passes the shared content validation as part of the full bundle', () => {
    const report = validateContent(contentBundle);
    expect(formatValidationReport(report)).toEqual([]);
    expect(report.isValid).toBe(true);
  });

  it('compiles every recipe without issues', () => {
    const { patches, issues } = compilePatches(soundPatches);
    expect(issues).toEqual([]);
    expect(patches.size).toBe(soundPatches.length);
  });

  it('contains all core-action sounds', () => {
    const ids = new Set(soundPatches.map((patch) => patch.id));
    for (const id of CORE_SOUND_IDS) {
      expect(ids.has(id as never), id).toBe(true);
    }
  });

  it('keeps UI sounds short and frequent sounds baked (AUDIO 6.15, 8.3)', () => {
    for (const patch of soundPatches) {
      if (patch.bus === 'ui') {
        expect(patch.duration, patch.id).toBeLessThanOrEqual(0.4);
      }
      if (patch.priority === 'feedback' && patch.bus !== 'music') {
        expect(patch.render, patch.id).toBe('baked');
      }
      if (patch.id.startsWith('sfx_telegraph_') && patch.id !== 'sfx_telegraph_tick') {
        expect(patch.render, patch.id).toBe('live');
      }
    }
  });

  it('gives every warning a caption and a visual counterpart (AUDIO 9)', () => {
    for (const patch of soundPatches) {
      if (patch.priority === 'alert' || patch.priority === 'critical') {
        expect(patch.visualCue, patch.id).not.toBeNull();
      }
    }
  });

  it('builds sequencers for all pieces without issues and stays inside the music voice budget', () => {
    const byId = new Map(soundPatches.map((patch) => [patch.id as string, patch]));
    for (const piece of musicPieces) {
      const sequencer = new MusicSequencer(piece, createRng(1), () => undefined);
      expect(sequencer.issues).toEqual([]);
      let polyphony = 0;
      for (const layer of Object.values(piece.layers)) {
        const instrument = byId.get(layer.instrument);
        expect(instrument?.loop, layer.instrument).toBe(true);
        polyphony += instrument?.voiceLimit ?? 0;
      }
      expect(polyphony).toBeLessThanOrEqual(VOICE_POOL_BUDGETS.music.maxVoices);
    }
  });

  it('follows the game beat in the Lost Forest at 70 BPM (AUDIO 3.3.1, TA 17.5)', () => {
    const forest = musicPieces.find((piece) => piece.id === 'music_lost_forest');
    expect(forest?.tempo).toEqual({ source: 'region_beat' });
    expect(forest?.transitions?.['freeRunBpm']).toBe(70);
    expect(forest?.mode).toBe('dorian');
    expect(forest?.key).toBe('D');
  });

  it('builds every patch on a (fake) audio context with valid automation and few nodes', () => {
    const { patches } = compilePatches(soundPatches);
    const { ctx, stats } = createFakeContext();
    const context = ctx as unknown as BaseAudioContext;
    const noise = ctx.createBuffer(1, 96000, 48000) as unknown as AudioBuffer;
    const resources = createGraphResources(
      context,
      { white: noise, pink: noise, brown: noise },
      { soft: saturationCurve('soft'), hard: saturationCurve('hard') },
    );
    const destination = ctx.createGain() as unknown as AudioNode;
    let maxNodes = 0;
    let maxSources = 0;
    for (const patch of patches.values()) {
      for (let variant = 0; variant < patch.variants.length; variant += 1) {
        const before = { ...stats };
        const start: VoiceStart = {
          patch,
          variant,
          when: 1,
          noteLength: patch.loop ? 0.5 : 0,
          frequency: patch.instrument ? 146.83 : 0,
          pitch: 1.05,
          gain: 0.5,
          pan: 0.3,
          group: null,
        };
        const voice = buildVoice(resources, start, destination, destination);
        expect(Number.isFinite(voice.endTime), patch.id).toBe(true);
        maxNodes = Math.max(maxNodes, stats.nodes - before.nodes);
        maxSources = Math.max(maxSources, stats.sources - before.sources);
      }
    }
    // Budget per live voice (AUDIO 8.9: ≤ 160 sources, ≤ 60 new nodes per frame overall).
    expect(maxNodes).toBeLessThanOrEqual(24);
    expect(maxSources).toBeLessThanOrEqual(8);
  });
});
