import { isEnemyKindTag } from '../canon/tags';
import {
  AUDIO_PATCH_BUS_IDS,
  MUSIC_PICK_RULES,
  SOUND_PRIORITIES,
  SOUND_RENDER_MODES,
  VOICE_STEAL_RULES,
  type MusicPieceDef,
  type SoundPatchDef,
} from './audioDefinitions';
import type { EnemyKindTag } from '../canon/tags';
import type { SoundRef } from './ids';
import { checkEffect, type EffectContext } from './validateEffects';
import { checkTags } from './validateDefinitions';
import { checkSoundRef } from './validationRules';
import { checkNumber, checkOneOf, type IssueCollector } from './validation';
import { MAX_BEAT_BPM, type BeatDef, type BossDef } from './worldDefinitions';

/** Rules for bosses, beats and audio data (TA 17.3, 17.5, 17.6). */

export function checkBpm(issues: IssueCollector, path: string, bpm: number): void {
  checkNumber(issues, path, bpm, { greaterThan: 0, max: MAX_BEAT_BPM });
}

export function checkBeat(issues: IssueCollector, path: string, beat: BeatDef): void {
  checkBpm(issues, `${path}.bpm`, beat.bpm);
  checkNumber(issues, `${path}.beatsPerBar`, beat.beatsPerBar, { min: 1, isInteger: true });
}

export function checkKindTags(issues: IssueCollector, path: string, kindTags: readonly EnemyKindTag[]): void {
  kindTags.forEach((tag, index) => {
    if (typeof tag !== 'string' || !isEnemyKindTag(tag)) {
      issues.error('invalid_value', `${path}.kindTags[${String(index)}]`, `"${String(tag)}" is not an enemy kind tag`);
    }
  });
}

export function checkSfxKeys(
  issues: IssueCollector,
  path: string,
  sfxKeys: Readonly<Record<string, SoundRef>> | undefined,
  soundIds: ReadonlySet<string>,
): void {
  for (const [key, ref] of Object.entries(sfxKeys ?? {})) {
    checkSoundRef(issues, `${path}.sfxKeys.${key}`, ref, soundIds);
  }
}

/** `ctx` must be the enemy context with `requireTelegraph`. */
export function checkBoss(issues: IssueCollector, boss: BossDef, ctx: EffectContext): void {
  const path = `boss[${boss.id}]`;
  checkNumber(issues, `${path}.baseHealth`, boss.baseHealth, { greaterThan: 0 });
  checkNumber(issues, `${path}.moveSpeed`, boss.moveSpeed, { min: 0 });
  checkNumber(issues, `${path}.radius`, boss.radius, { greaterThan: 0 });
  if (boss.beatsPerBar !== undefined) {
    checkNumber(issues, `${path}.beatsPerBar`, boss.beatsPerBar, { min: 1, isInteger: true });
  }
  if (boss.phases.length === 0) {
    issues.error('invalid_value', `${path}.phases`, 'a boss needs at least one phase');
  }
  let previous = Number.POSITIVE_INFINITY;
  boss.phases.forEach((phase, index) => {
    const phasePath = `${path}.phases[${String(index)}]`;
    if (index === 0 && phase.healthThreshold !== 1) {
      issues.error('invalid_value', `${phasePath}.healthThreshold`, 'the first phase starts at 1');
    }
    checkNumber(issues, `${phasePath}.healthThreshold`, phase.healthThreshold, { greaterThan: 0, max: 1 });
    if (phase.healthThreshold >= previous) {
      issues.error('invalid_value', `${phasePath}.healthThreshold`, 'thresholds must strictly descend');
    }
    previous = phase.healthThreshold;
    if (phase.bpm !== undefined) {
      checkBpm(issues, `${phasePath}.bpm`, phase.bpm);
    }
    phase.attacks.forEach((attack, attackIndex) => {
      checkEffect(issues, `${phasePath}.attacks[${String(attackIndex)}]`, attack, ctx);
    });
  });
  checkNumber(issues, `${path}.stagger.threshold`, boss.stagger.threshold, { greaterThan: 0 });
  checkNumber(issues, `${path}.stagger.escalation`, boss.stagger.escalation, { min: 1 });
  checkKindTags(issues, path, boss.kindTags);
  checkTags(issues, path, boss.tags);
  checkSfxKeys(issues, path, boss.sfxKeys, ctx.soundIds);
}

export function checkSoundPatch(issues: IssueCollector, patch: SoundPatchDef, soundIds: ReadonlySet<string>): void {
  const path = `sound[${patch.id}]`;
  checkOneOf(issues, `${path}.bus`, AUDIO_PATCH_BUS_IDS, patch.bus, 'audio bus');
  checkOneOf(issues, `${path}.priority`, SOUND_PRIORITIES, patch.priority, 'sound priority');
  checkOneOf(issues, `${path}.render`, SOUND_RENDER_MODES, patch.render, 'render mode');
  checkNumber(issues, `${path}.volumeDb`, patch.volumeDb, { max: 0 });
  checkNumber(issues, `${path}.voiceLimit`, patch.voiceLimit, { min: 1, isInteger: true });
  if (patch.variants !== undefined) {
    checkNumber(issues, `${path}.variants`, patch.variants, { min: 1, isInteger: true });
  }
  if (patch.minInterval !== undefined) {
    checkNumber(issues, `${path}.minInterval`, patch.minInterval, { min: 0 });
  }
  if (patch.steal !== undefined) {
    checkOneOf(issues, `${path}.steal`, VOICE_STEAL_RULES, patch.steal, 'steal rule');
  }
  const isLoop = patch.loop === true;
  if (isLoop === (patch.duration !== undefined)) {
    issues.error('invalid_value', path, 'needs exactly one of duration and loop: true');
  }
  if (patch.duration !== undefined) {
    checkNumber(issues, `${path}.duration`, patch.duration, { greaterThan: 0 });
  }
  if (isLoop && patch.render !== 'live') {
    issues.error('invalid_value', `${path}.render`, 'loops are always live (AUDIO 8.4)');
  }
  if (patch.layers.length === 0) {
    issues.error('invalid_value', `${path}.layers`, 'a patch needs at least one layer');
  }
  if (patch.cluster !== undefined && !soundIds.has(patch.cluster)) {
    issues.error('unknown_reference', `${path}.cluster`, `unknown sound "${patch.cluster}"`);
  }
}

export function checkMusicPiece(issues: IssueCollector, piece: MusicPieceDef, soundIds: ReadonlySet<string>): void {
  const path = `music[${piece.id}]`;
  piece.meter.forEach((value, index) => {
    checkNumber(issues, `${path}.meter[${String(index)}]`, value, { min: 1, isInteger: true });
  });
  checkNumber(issues, `${path}.stepsPerBeat`, piece.stepsPerBeat, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.phraseBars`, piece.phraseBars, { min: 1, isInteger: true });
  if ('bpm' in piece.tempo) {
    checkNumber(issues, `${path}.tempo.bpm`, piece.tempo.bpm, { greaterThan: 0 });
  } else {
    checkOneOf(issues, `${path}.tempo.source`, ['region_beat', 'boss_beat'] as const, piece.tempo.source, 'tempo source');
  }
  const patternIds = new Set<string>();
  piece.patterns.forEach((pattern, index) => {
    const patternPath = `${path}.patterns[${String(index)}]`;
    checkNumber(issues, `${patternPath}.bars`, pattern.bars, { min: 1, isInteger: true });
    if (patternIds.has(pattern.id)) {
      issues.error('duplicate_id', `${patternPath}.id`, `duplicate pattern id "${pattern.id}"`);
    }
    patternIds.add(pattern.id);
  });
  for (const [name, layer] of Object.entries(piece.layers)) {
    const layerPath = `${path}.layers.${name}`;
    if (!soundIds.has(layer.instrument)) {
      issues.error('unknown_reference', `${layerPath}.instrument`, `unknown instrument "${layer.instrument}"`);
    }
    checkOneOf(issues, `${layerPath}.pick`, MUSIC_PICK_RULES, layer.pick, 'pick rule');
    layer.patterns.forEach((patternId, index) => {
      if (!patternIds.has(patternId)) {
        issues.error('unknown_reference', `${layerPath}.patterns[${String(index)}]`, `unknown pattern "${patternId}"`);
      }
    });
  }
}
