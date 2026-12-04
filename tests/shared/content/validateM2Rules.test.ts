import { describe, expect, it } from 'vitest';
import {
  CONTENT_KINDS,
  checkEffect,
  createIssueCollector,
  definitionsOf,
  effectId,
  formatValidationReport,
  passiveId,
  relicId,
  specializationId,
  validateContent,
  weaponId,
  type ContentBundle,
  type ContentDef,
  type ContentKind,
  type EffectContext,
  type EffectDef,
  type SoundPatchDef,
  type ValidationReport,
} from '@/shared/content';
import {
  attunement,
  biteAttack,
  boneKing,
  combatStance,
  createValidBundle,
  emberHeart,
  emberNovaEffect,
  emberStaff,
  fireball,
  firestorm,
  findIssue,
  forestAmbience,
  forestMusic,
  frenzy,
  guardEffect,
  hitFlesh,
  HIT_SOUND,
  ironSkin,
  lostForest,
  magicSwordsman,
  rustedSword,
  shambler,
  slamAttack,
  slashEffect,
  steadfast,
  stun,
  unchecked,
  warrior,
  type IssueQuery,
} from './fixtures';

/*
 * Positive and negative case per M2 validation rule (MILESTONE_2_PLAN.md A1/Q1,
 * groups 1–14). Every positive case must produce no issue at all.
 */

type Expectation = 'valid' | IssueQuery;

function expectOutcome(report: ValidationReport, expected: Expectation): void {
  const lines = formatValidationReport(report);
  if (expected === 'valid') {
    expect(lines).toEqual([]);
    return;
  }
  expect(findIssue(report, expected), `expected ${expected.code} at ${expected.path}, got:\n${lines.join('\n')}`).toBeDefined();
}

const SOUND_IDS: ReadonlySet<string> = new Set(definitionsOf(createValidBundle(), 'sound').map((patch) => patch.id));
const PLAYER: EffectContext = { side: 'player', soundIds: SOUND_IDS };
const WEAPON: EffectContext = { ...PLAYER, isWeapon: true };
const DRAWBACK: EffectContext = { ...PLAYER, allowDashLock: true };
const ENEMY: EffectContext = { side: 'enemy', soundIds: SOUND_IDS };
const ENEMY_ATTACK: EffectContext = { ...ENEMY, requireTelegraph: true };

const err = (code: IssueQuery['code'], path: string): IssueQuery => ({ code, path });

function checkOne(effect: unknown, ctx: EffectContext): ValidationReport {
  const issues = createIssueCollector();
  checkEffect(issues, 'e', effect as EffectDef, ctx);
  return issues.report();
}

/** Wraps `block` in `depth` parent blocks (children with trigger `on_hit`). */
function nest(block: EffectDef, depth: number): EffectDef {
  let current = block;
  for (let level = 0; level < depth; level += 1) {
    current = { ...slashEffect, effectId: effectId(`parent_${String(level)}`), children: [{ trigger: 'on_hit', block: current }] };
  }
  return current;
}

const depthPath = (depth: number): string => `e${'.children[0].block'.repeat(depth)}`;

function buff(buffModifiers: unknown, duration = guardEffect.duration): unknown {
  return { ...guardEffect, duration, buffModifiers };
}

const dashLock = (duration: number, telegraph: number): unknown => buff([{ id: 'dash_lock', duration, telegraph }]);

describe('checkEffect (M2 effect rules)', () => {
  it.each<[string, unknown, EffectContext, Expectation]>([
    // 1. Effects
    ['child depth 3', nest(slashEffect, 3), PLAYER, 'valid'],
    ['child depth 4', nest(slashEffect, 4), PLAYER, err('out_of_range', depthPath(4))],
    ['unknown kind', { ...slashEffect, kind: 'smash' }, PLAYER, err('invalid_value', 'e.kind')],
    ['effectId not snake_case', { ...slashEffect, effectId: 'Big-Slash' }, PLAYER, err('invalid_id', 'e.effectId')],
    [
      'damage shares summing to 1',
      { ...slashEffect, damage: { base: 5, components: [{ type: 'physical', share: 0.6 }, { type: 'fire', share: 0.4 }] } },
      PLAYER,
      'valid',
    ],
    [
      'damage shares summing to 0.9',
      { ...slashEffect, damage: { base: 5, components: [{ type: 'physical', share: 0.6 }, { type: 'fire', share: 0.3 }] } },
      PLAYER,
      err('invalid_value', 'e.damage.components'),
    ],
    ['weapon targeting nearest', { ...slashEffect, targeting: 'nearest' }, WEAPON, 'valid'],
    ['weapon targeting densest', { ...slashEffect, targeting: 'densest' }, WEAPON, err('invalid_value', 'e.targeting')],
    ['ability targeting densest', { ...slashEffect, targeting: 'densest' }, PLAYER, 'valid'],
    // 2. Side rules
    ['enemy pull of 120', slamAttack, ENEMY_ATTACK, 'valid'],
    ['enemy pull of 121', { ...slamAttack, pull: { ...slamAttack.pull, strength: 121 } }, ENEMY_ATTACK, err('out_of_range', 'e.pull.strength')],
    ['player pull above the enemy cap', { ...emberNovaEffect, pull: { strength: 300, to: 'center', duration: 0.5 } }, PLAYER, 'valid'],
    ['enemy attack with telegraph', biteAttack, ENEMY_ATTACK, 'valid'],
    ['enemy attack without telegraph', { ...biteAttack, telegraph: undefined }, ENEMY_ATTACK, err('path_rule', 'e.telegraph')],
    ['untelegraphed enemy pull', { ...slamAttack, telegraph: undefined }, ENEMY, err('path_rule', 'e.pull')],
    ['telegraphed enemy pull', slamAttack, ENEMY, 'valid'],
    ['enemy knockback on the player', { ...biteAttack, knockback: 50 }, ENEMY_ATTACK, err('path_rule', 'e.knockback')],
    ['enemy knockback with hitsEnemies', { ...biteAttack, knockback: 50, hitsEnemies: true }, ENEMY_ATTACK, 'valid'],
    ['player knockback', { ...slashEffect, knockback: 50 }, PLAYER, 'valid'],
    ['player telegraph', { ...slashEffect, telegraph: biteAttack.telegraph }, PLAYER, err('path_rule', 'e.telegraph')],
    ['player hitsEnemies', { ...slashEffect, hitsEnemies: true }, PLAYER, err('path_rule', 'e.hitsEnemies')],
    ['major telegraph of 1 s', { ...biteAttack, telegraph: { class: 'major', duration: 1 } }, ENEMY_ATTACK, 'valid'],
    ['major telegraph of 0.9 s', { ...biteAttack, telegraph: { class: 'major', duration: 0.9 } }, ENEMY_ATTACK, err('out_of_range', 'e.telegraph.duration')],
    ['critical telegraph of 1.4 s', { ...biteAttack, telegraph: { class: 'critical', duration: 1.4 } }, ENEMY_ATTACK, err('out_of_range', 'e.telegraph.duration')],
    ['minor telegraph of 0.5 s', { ...biteAttack, telegraph: { class: 'minor', duration: 0.5 } }, ENEMY_ATTACK, err('out_of_range', 'e.telegraph.duration')],
    ['unknown telegraph class', { ...biteAttack, telegraph: { class: 'huge', duration: 2 } }, ENEMY_ATTACK, err('invalid_value', 'e.telegraph.class')],
    ['telegraph in beats', { ...biteAttack, telegraph: { class: 'major', beats: 2 } }, ENEMY_ATTACK, 'valid'],
    ['telegraph with fractional beats', { ...biteAttack, telegraph: { class: 'major', beats: 1.5 } }, ENEMY_ATTACK, err('out_of_range', 'e.telegraph.beats')],
    ['telegraph with duration and beats', { ...biteAttack, telegraph: { class: 'major', duration: 1, beats: 2 } }, ENEMY_ATTACK, err('invalid_value', 'e.telegraph')],
    ['telegraph without duration and beats', { ...biteAttack, telegraph: { class: 'major' } }, ENEMY_ATTACK, err('invalid_value', 'e.telegraph')],
    // 3. Buffs
    ['dash_lock in a corruption drawback', dashLock(3, 0.5), DRAWBACK, 'valid'],
    ['dash_lock outside a drawback', dashLock(3, 0.5), PLAYER, err('path_rule', 'e.buffModifiers[0]')],
    ['dash_lock of 3.5 s', dashLock(3.5, 0.5), DRAWBACK, err('out_of_range', 'e.buffModifiers[0].duration')],
    ['dash_lock warning of 0.4 s', dashLock(3, 0.4), DRAWBACK, err('out_of_range', 'e.buffModifiers[0].telegraph')],
    ['untargetable for 1.5 s', buff([{ id: 'untargetable' }], 1.5), PLAYER, 'valid'],
    ['untargetable for 1.6 s', buff([{ id: 'untargetable' }], 1.6), PLAYER, err('out_of_range', 'e.duration')],
    ['block_cone reduction of 0.4', guardEffect, PLAYER, 'valid'],
    [
      'block_cone reduction of 0.5',
      buff([{ id: 'block_cone', angle: 90, direction: 'facing', damageReduction: 0.5, negatesProjectiles: false }]),
      PLAYER,
      err('out_of_range', 'e.buffModifiers[0].damageReduction'),
    ],
    ['unknown buff modifier', buff([{ id: 'invulnerable' }]), PLAYER, err('invalid_value', 'e.buffModifiers[0].id')],
    // 4. SoundRef
    ['known sound reference', { ...slashEffect, sfxKey: HIT_SOUND }, PLAYER, 'valid'],
    ['unknown sound reference', { ...slashEffect, sfxKey: 'sound:missing_sound' }, PLAYER, err('unknown_reference', 'e.sfxKey')],
    ['sound reference without prefix', { ...slashEffect, sfxKey: 'hit_flesh' }, PLAYER, err('invalid_id', 'e.sfxKey')],
    ['sound reference with a bad id', { ...slashEffect, sfxKey: 'sound:Hit-Flesh' }, PLAYER, err('invalid_id', 'e.sfxKey')],
    [
      'unknown telegraph sound',
      { ...biteAttack, telegraph: { class: 'minor', duration: 0.6, sfxKey: 'sound:missing_sound' } },
      ENEMY_ATTACK,
      err('unknown_reference', 'e.telegraph.sfxKey'),
    ],
    // 5. Enemy kind tags (player effects only)
    ['enemy kind tag in player synergyTags', emberNovaEffect, PLAYER, 'valid'],
    ['enemy kind tag in player tags', { ...slashEffect, tags: ['undead'] }, PLAYER, err('path_rule', 'e.tags[0]')],
    ['enemy kind tag in enemy tags', { ...biteAttack, tags: ['undead'] }, ENEMY_ATTACK, 'valid'],
  ])('%s', (_label, effect, ctx, expected) => {
    expectOutcome(checkOne(effect, ctx), expected);
  });
});

/** Valid bundle with the definition at `index` of `kind` replaced. */
function replaceAt<K extends ContentKind>(kind: K, index: number, definition: ContentDef<K>): ContentBundle {
  const bundle = createValidBundle();
  const definitions = [...definitionsOf(bundle, kind)];
  definitions[index] = definition;
  return { ...bundle, [kind]: definitions };
}

/** Runtime data may omit the telegraph; the type keeps it optional. */
const untelegraphed = (effect: EffectDef): EffectDef => unchecked<EffectDef>({ ...effect, telegraph: undefined });

const hitFleshWithoutDuration = unchecked<SoundPatchDef>({ ...hitFlesh, duration: undefined });
const fiveLevels = Array.from({ length: 5 }, () => ironSkin.levels[0] ?? { modifiers: [] });
const bassLayer = forestMusic.layers.bass;

describe('validateContent (M2 content rules)', () => {
  it.each<[string, ContentBundle, Expectation]>([
    // 4. SoundRef in content data
    ['enemy sfxKeys with a known sound', createValidBundle(), 'valid'],
    [
      'enemy sfxKeys with an unknown sound',
      replaceAt('enemy', 0, { ...shambler, sfxKeys: { death: 'sound:missing_sound' } }),
      err('unknown_reference', 'enemy[shambler].sfxKeys.death'),
    ],
    [
      'boss sfxKeys with a malformed reference',
      replaceAt('boss', 0, { ...boneKing, sfxKeys: { roar: unchecked('boss_roar') } }),
      err('invalid_id', 'boss[bone_king].sfxKeys.roar'),
    ],
    // 5. Global IDs and enemy kind tags
    ['a passive with a weapon id', replaceAt('passive', 0, { ...ironSkin, id: passiveId('rusted_sword') }), err('duplicate_id', 'passive[0]')],
    ['a relic with an ability id', replaceAt('relic', 0, { ...emberHeart, id: relicId('cleave') }), err('duplicate_id', 'relic[0]')],
    [
      'a specialization with a passive id',
      replaceAt('specialization', 1, { ...definitionsOf(createValidBundle(), 'specialization')[1]!, id: specializationId('iron_skin') }),
      err('duplicate_id', 'specialization[1]'),
    ],
    ['an enemy kind tag in passive synergyTags', createValidBundle(), 'valid'],
    ['an enemy kind tag in passive tags', replaceAt('passive', 0, { ...ironSkin, tags: ['passive', 'undead'] }), err('path_rule', 'passive[iron_skin].tags[1]')],
    ['an enemy kind tag in relic tags', replaceAt('relic', 0, { ...emberHeart, tags: ['beast'] }), err('path_rule', 'relic[ember_heart].tags[0]')],
    ['an enemy kind tag in weapon tags', replaceAt('weapon', 0, { ...rustedSword, tags: [...rustedSword.tags, 'undead'] }), err('path_rule', 'weapon[rusted_sword].tags[5]')],
    ['an enemy kind tag in ability tags', replaceAt('ability', 1, { ...fireball, tags: [...fireball.tags, 'spirit'] }), err('path_rule', 'ability[fireball].tags[5]')],
    ['an enemy kind tag in class tags', replaceAt('class', 0, { ...warrior, tags: ['steel', 'construct'] }), err('path_rule', 'class[warrior].tags[1]')],
    // 6. Status effects and player states
    ['stun not affected by duration', createValidBundle(), 'valid'],
    ['stun affected by duration', replaceAt('status_effect', 1, { ...stun, affectedByDuration: true }), err('canon_mismatch', 'status_effect[stun].affectedByDuration')],
    [
      'a player state with a non-canon kind',
      replaceAt('player_state', 0, { id: 'frenzy', nameKey: frenzy.nameKey, iconKey: frenzy.iconKey, kind: 'buff' }),
      err('canon_mismatch', 'player_state[frenzy].kind'),
    ],
    ['a mode with one value', replaceAt('player_state', 2, { ...combatStance, kind: 'mode', values: ['offense'] }), err('invalid_value', 'player_state[combat_stance].values')],
    ['a mode with duplicate values', replaceAt('player_state', 2, { ...combatStance, kind: 'mode', values: ['offense', 'offense'] }), err('invalid_value', 'player_state[combat_stance].values')],
    ['a variant on madness_episode', createValidBundle(), 'valid'],
    ['a variant outside madness_episode', replaceAt('player_state', 1, { ...attunement, kind: 'buff', variant: 'mirror' }), err('invalid_value', 'player_state[attunement].variant')],
    // 7. Passives and relics
    ['a passive with five levels', replaceAt('passive', 0, { ...ironSkin, levels: fiveLevels }), 'valid'],
    ['a passive with six levels', replaceAt('passive', 0, { ...ironSkin, levels: [...fiveLevels, ...fiveLevels.slice(0, 1)] }), err('out_of_range', 'passive[iron_skin].levels.length')],
    ['a corrupted passive', replaceAt('passive', 0, { ...ironSkin, rarity: 'corrupted' }), err('path_rule', 'passive[iron_skin].rarity')],
    ['a corrupted relic', replaceAt('relic', 0, { ...emberHeart, rarity: 'corrupted' }), err('path_rule', 'relic[ember_heart].rarity')],
    ['an evolution partner for a known weapon', createValidBundle(), 'valid'],
    [
      'an evolution partner for an unknown weapon',
      replaceAt('passive', 0, { ...ironSkin, evolutionPartnerFor: ['weapon:missing_blade'] }),
      err('unknown_reference', 'passive[iron_skin].evolutionPartnerFor[0]'),
    ],
    [
      'an evolution partner for a non-weapon',
      replaceAt('passive', 0, { ...ironSkin, evolutionPartnerFor: ['ability:cleave'] }),
      err('unknown_reference', 'passive[iron_skin].evolutionPartnerFor[0]'),
    ],
    // 8. Weapon evolution
    ['an evolution with an attribute partner', replaceAt('weapon', 1, { ...emberStaff, evolution: { partner: 'area', resultId: weaponId('storm_blade') } }), 'valid'],
    ['an evolution with a relic partner', replaceAt('weapon', 1, { ...emberStaff, evolution: { partner: 'relic:ember_heart', resultId: weaponId('storm_blade') } }), 'valid'],
    [
      'an evolution into itself',
      replaceAt('weapon', 1, { ...emberStaff, evolution: { partner: 'area', resultId: emberStaff.id } }),
      err('unknown_reference', 'weapon[ember_staff].evolution.resultId'),
    ],
    [
      'an evolution into an unknown weapon',
      replaceAt('weapon', 1, { ...emberStaff, evolution: { partner: 'area', resultId: weaponId('missing_blade') } }),
      err('unknown_reference', 'weapon[ember_staff].evolution.resultId'),
    ],
    [
      'an evolution with an unknown partner',
      replaceAt('weapon', 1, { ...emberStaff, evolution: { partner: 'passive:missing_passive', resultId: weaponId('storm_blade') } }),
      err('unknown_reference', 'weapon[ember_staff].evolution.partner'),
    ],
    [
      'a weapon effect with ability targeting',
      replaceAt('weapon', 0, { ...rustedSword, levels: [{ damage: 10, attackInterval: 1, effects: [{ ...slashEffect, targeting: 'densest' }] }] }),
      err('invalid_value', 'weapon[rusted_sword].levels[0].effects[0].targeting'),
    ],
    // 9. Abilities
    ['an active spell with mana costs', createValidBundle(), 'valid'],
    [
      'an ultimate with mana costs',
      replaceAt('ability', 2, { ...firestorm, levels: [{ damage: 100, cooldown: 60, cost: { resource: 'mana', amount: 50 }, effects: [] }] }),
      err('path_rule', 'ability[firestorm].levels[0].cost'),
    ],
    [
      'a class passive with mana costs',
      replaceAt('ability', 3, { ...steadfast, levels: [{ damage: 0, cooldown: 0, cost: { resource: 'mana', amount: 5 }, effects: [] }] }),
      err('path_rule', 'ability[steadfast].levels[0].cost'),
    ],
    // 10. Enemies and regions
    [
      'stagger data on a miniboss',
      replaceAt('enemy', 0, { ...shambler, role: 'miniboss', staggerable: true, staggerThreshold: 50, staggerEscalation: 1.5 }),
      'valid',
    ],
    ['stagger data on a swarm enemy', replaceAt('enemy', 0, { ...shambler, staggerThreshold: 50 }), err('path_rule', 'enemy[shambler]')],
    ['staggerable flag on a swarm enemy', replaceAt('enemy', 0, { ...shambler, staggerable: false }), err('path_rule', 'enemy[shambler]')],
    ['an enemy attack without telegraph', replaceAt('enemy', 0, { ...shambler, attacks: [untelegraphed(biteAttack)] }), err('path_rule', 'enemy[shambler].attacks[0].telegraph')],
    ['an unknown enemy kind tag', replaceAt('enemy', 0, { ...shambler, kindTags: [unchecked('melee')] }), err('invalid_value', 'enemy[shambler].kindTags[0]')],
    ['a wrong region mechanic', replaceAt('region', 0, { ...lostForest, mechanicId: 'shallow_water' }), err('canon_mismatch', 'region[lost_forest].mechanicId')],
    ['a wrong region event', replaceAt('region', 0, { ...lostForest, eventId: 'flood' }), err('canon_mismatch', 'region[lost_forest].eventId')],
    ['a beat of 120 bpm', replaceAt('region', 0, { ...lostForest, beat: { bpm: 120, beatsPerBar: 4 } }), 'valid'],
    ['a beat of 121 bpm', replaceAt('region', 0, { ...lostForest, beat: { bpm: 121, beatsPerBar: 4 } }), err('out_of_range', 'region[lost_forest].beat.bpm')],
    ['a wave plan with known enemies', createValidBundle(), 'valid'],
    ...waveCases(),
    // 11. Bosses
    ['a boss with descending phases', createValidBundle(), 'valid'],
    ['a first phase below 1', replaceAt('boss', 0, { ...boneKing, phases: boneKing.phases.map((phase, index) => (index === 0 ? { ...phase, healthThreshold: 0.9 } : phase)) }), err('invalid_value', 'boss[bone_king].phases[0].healthThreshold')],
    [
      'equal phase thresholds',
      replaceAt('boss', 0, { ...boneKing, phases: [...boneKing.phases, { healthThreshold: 0.5, attacks: [] }] }),
      err('invalid_value', 'boss[bone_king].phases[2].healthThreshold'),
    ],
    [
      'rising phase thresholds',
      replaceAt('boss', 0, { ...boneKing, phases: [...boneKing.phases, { healthThreshold: 0.7, attacks: [] }] }),
      err('invalid_value', 'boss[bone_king].phases[2].healthThreshold'),
    ],
    ['a stagger escalation of 1', replaceAt('boss', 0, { ...boneKing, stagger: { threshold: 300, escalation: 1 } }), 'valid'],
    ['a stagger escalation below 1', replaceAt('boss', 0, { ...boneKing, stagger: { threshold: 300, escalation: 0.9 } }), err('out_of_range', 'boss[bone_king].stagger.escalation')],
    [
      'a boss attack without telegraph',
      replaceAt('boss', 0, { ...boneKing, phases: [{ healthThreshold: 1, attacks: [untelegraphed(slamAttack)] }] }),
      err('path_rule', 'boss[bone_king].phases[0].attacks[0].telegraph'),
    ],
    ['a boss phase above 120 bpm', replaceAt('boss', 0, { ...boneKing, phases: [{ healthThreshold: 1, bpm: 121, attacks: [] }] }), err('out_of_range', 'boss[bone_king].phases[0].bpm')],
    // 12. Classes
    ['a specialization of the own class', replaceAt('class', 2, { ...magicSwordsman, specializations: [specializationId('spellblade')] }), 'valid'],
    [
      'a specialization of another class',
      replaceAt('class', 0, { ...warrior, specializations: [specializationId('spellblade')] }),
      err('unknown_reference', 'class[warrior].specializations[0]'),
    ],
    ['an unknown specialization', replaceAt('class', 0, { ...warrior, specializations: [specializationId('nobody')] }), err('unknown_reference', 'class[warrior].specializations[0]')],
    ['an unknown player state', replaceAt('class', 0, { ...warrior, playerStates: [unchecked('rage')] }), err('invalid_value', 'class[warrior].playerStates[0]')],
    // 13. Audio
    ['a live loop', createValidBundle(), 'valid'],
    ['a baked loop', replaceAt('sound', 2, { ...forestAmbience, render: 'baked' }), err('invalid_value', 'sound[amb_forest].render')],
    ['a loop with a duration', replaceAt('sound', 2, { ...forestAmbience, duration: 4 }), err('invalid_value', 'sound[amb_forest]')],
    ['a patch without duration and loop', replaceAt('sound', 0, hitFleshWithoutDuration), err('invalid_value', 'sound[hit_flesh]')],
    [
      'an unknown instrument',
      replaceAt('music', 0, { ...forestMusic, layers: { bass: { ...bassLayer!, instrument: unchecked('inst_missing') } } }),
      err('unknown_reference', 'music[music_lost_forest].layers.bass.instrument'),
    ],
    [
      'an unknown pattern',
      replaceAt('music', 0, { ...forestMusic, layers: { bass: { ...bassLayer!, patterns: ['bass_missing'] } } }),
      err('unknown_reference', 'music[music_lost_forest].layers.bass.patterns[0]'),
    ],
  ])('%s', (_label, bundle, expected) => {
    expectOutcome(validateContent(bundle), expected);
  });

  function waveCases(): [string, ContentBundle, Expectation][] {
    const profile = lostForest.spawnProfile!;
    const segment = profile.segments[0]!;
    const event = profile.events[0]!;
    const withProfile = (changes: Partial<typeof profile>): ContentBundle =>
      replaceAt('region', 0, { ...lostForest, spawnProfile: { ...profile, ...changes } });
    const base = 'region[lost_forest].spawnProfile';
    return [
      [
        'a wave segment with an unknown enemy',
        withProfile({ segments: [{ ...segment, composition: [{ enemyId: unchecked('ghost'), weight: 1 }] }] }),
        err('unknown_reference', `${base}.segments[0].composition[0].enemyId`),
      ],
      [
        'a spawn event with an unknown enemy',
        withProfile({ events: [{ ...event, enemyIds: [unchecked('ghost')] }] }),
        err('unknown_reference', `${base}.events[0].enemyIds[0]`),
      ],
      ['a wave segment ending at its start', withProfile({ segments: [{ ...segment, endTime: segment.startTime }] }), err('out_of_range', `${base}.segments[0].endTime`)],
      ['a wave segment ending before its start', withProfile({ segments: [{ ...segment, startTime: 70 }] }), err('out_of_range', `${base}.segments[0].endTime`)],
    ];
  }
});

describe('validateContent bundle structure (M2 kinds)', () => {
  it('contains every content kind in the valid fixture bundle', () => {
    const bundle = createValidBundle();

    for (const kind of CONTENT_KINDS) {
      expect(definitionsOf(bundle, kind).length, kind).toBeGreaterThan(0);
    }
  });

  it('reports every missing M2 kind of an M1-only bundle as invalid_structure (A2)', () => {
    const m2Kinds = ['status_effect', 'player_state', 'passive', 'relic', 'specialization', 'boss', 'sound', 'music'];
    const bundle: Readonly<Record<string, unknown>> = Object.fromEntries(
      Object.entries(createValidBundle()).filter(([kind]) => !m2Kinds.includes(kind)),
    );

    const report = validateContent(bundle as ContentBundle);

    expect(report.issues.map((issue) => [issue.code, issue.path]).sort()).toEqual(
      m2Kinds.map((kind) => ['invalid_structure', kind]).sort(),
    );
  });

  it('reports a missing required kind as invalid_structure', () => {
    for (const kind of CONTENT_KINDS) {
      const bundle: Readonly<Record<string, unknown>> = { ...createValidBundle(), [kind]: undefined };

      expectOutcome(validateContent(bundle as ContentBundle), err('invalid_structure', kind));
    }
  });

  it.each(CONTENT_KINDS.map((kind) => [kind]))('reports %s as invalid_structure when it is not an array', (kind) => {
    const bundle: Readonly<Record<string, unknown>> = { ...createValidBundle(), [kind]: { id: 'not_a_list' } };

    const report = validateContent(bundle as ContentBundle);

    expectOutcome(report, err('invalid_structure', kind));
    expect(report.issues).toHaveLength(1);
  });
});
