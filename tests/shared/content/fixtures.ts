import { ATTRIBUTE_IDS } from '@/shared/canon';
import {
  abilityId,
  effectId,
  enemyId,
  musicPieceId,
  passiveId,
  relicId,
  soundId,
  specializationId,
  toSoundRef,
  weaponId,
  type BossDef,
  type EffectDefOf,
  type MusicPieceDef,
  type NeutralPassiveDef,
  type PassiveDef,
  type PlayerStateDef,
  type RelicDef,
  type SoundPatchDef,
  type SpecializationDef,
  type StatusEffectDef,
  type AttributeDef,
  type ClassDef,
  type ContentBundle,
  type EnemyDef,
  type RegionDef,
  type SpellDef,
  type TechniqueDef,
  type ValidationCode,
  type ValidationIssue,
  type ValidationReport,
  type ValidationSeverity,
  type WeaponDef,
} from '@/shared/content';

/*
 * Minimal content bundle with every content kind (core and M2) that satisfies
 * every rule of validateContent (docs/TECHNICAL_ARCHITECTURE.md 10.5, 17.6).
 * The core fixtures also carry the optional M2 fields, so the valid bundle is
 * the positive case of the M2 rules. Tests derive invalid variants from it.
 */

// --- Audio (referenced as `sound:<id>` by effects, enemies and bosses) ---

export const hitFlesh: SoundPatchDef = {
  id: soundId('hit_flesh'),
  bus: 'player',
  priority: 'feedback',
  render: 'baked',
  volumeDb: -6,
  voiceLimit: 4,
  duration: 0.3,
  layers: [{ source: 'noise', decay: 0.2 }],
  captionKey: null,
  visualCue: null,
};

export const bossRoar: SoundPatchDef = {
  id: soundId('boss_roar'),
  bus: 'alerts',
  priority: 'alert',
  render: 'baked',
  volumeDb: -3,
  voiceLimit: 1,
  duration: 1.2,
  layers: [{ source: 'saw', pitch: 40 }],
  captionKey: 'caption.boss_roar',
  visualCue: 'screen_edge',
};

export const forestAmbience: SoundPatchDef = {
  id: soundId('amb_forest'),
  bus: 'region',
  priority: 'ambient',
  render: 'live',
  volumeDb: -12,
  voiceLimit: 1,
  loop: true,
  layers: [{ source: 'noise', filter: 'lowpass' }],
  captionKey: null,
  visualCue: null,
};

export const bassInstrument: SoundPatchDef = {
  id: soundId('inst_bass'),
  bus: 'music',
  priority: 'ambient',
  render: 'live',
  volumeDb: -9,
  voiceLimit: 2,
  duration: 1,
  layers: [{ source: 'sine' }],
  captionKey: null,
  visualCue: null,
};

export const forestMusic: MusicPieceDef = {
  id: musicPieceId('music_lost_forest'),
  key: 'd',
  mode: 'dorian',
  meter: [4, 4],
  stepsPerBeat: 4,
  phraseBars: 4,
  tempo: { source: 'region_beat' },
  layers: { bass: { instrument: bassInstrument.id, patterns: ['bass_a'], pick: 'sequence' } },
  patterns: [{ id: 'bass_a', bars: 1, notes: [[0, 1, 2, 4, 0.8]] }],
};

export const HIT_SOUND = toSoundRef(hitFlesh.id);
export const ROAR_SOUND = toSoundRef(bossRoar.id);

// --- Effect blocks (COMBAT 12) ---

export const slashEffect: EffectDefOf<'melee'> = {
  kind: 'melee',
  effectId: effectId('slash'),
  tags: ['melee', 'physical'],
  synergyTags: [],
  hitClass: 'physical',
  damage: { base: 10, components: [{ type: 'physical', share: 1 }] },
  statuses: [{ id: 'bleed', chance: 0.2 }],
  targeting: 'facing',
  scaling: ['area'],
  children: [],
  sfxKey: HIT_SOUND,
  shape: 'arc',
  range: 80,
  angle: 90,
};

export const emberNovaEffect: EffectDefOf<'aoe'> = {
  kind: 'aoe',
  effectId: effectId('ember_nova'),
  tags: ['aoe', 'fire'],
  synergyTags: ['undead'],
  hitClass: 'magical',
  damage: { base: 6, components: [{ type: 'fire', share: 1 }] },
  statuses: [{ id: 'burn', chance: 1 }],
  targeting: 'around',
  scaling: ['area', 'duration'],
  children: [],
  shape: 'circle',
  radius: 60,
};

export const guardEffect: EffectDefOf<'buff'> = {
  kind: 'buff',
  effectId: effectId('guard'),
  tags: ['buff', 'defense'],
  synergyTags: [],
  hitClass: 'none',
  statuses: [],
  targeting: 'self',
  scaling: ['duration'],
  children: [],
  target: 'self',
  modifiers: [{ attribute: 'armor', mode: 'add', value: 5 }],
  buffModifiers: [{ id: 'block_cone', angle: 90, direction: 'facing', damageReduction: 0.4, negatesProjectiles: true }],
  duration: 1.5,
  stackRule: 'refresh',
};

/** Enemy attack: telegraphed, no knockback on the player. */
export const biteAttack: EffectDefOf<'melee'> = {
  kind: 'melee',
  effectId: effectId('bite'),
  tags: ['melee', 'physical'],
  synergyTags: [],
  hitClass: 'physical',
  damage: { base: 5, components: [{ type: 'physical', share: 1 }] },
  statuses: [],
  targeting: 'nearest',
  scaling: [],
  children: [],
  telegraph: { class: 'minor', duration: 0.6 },
  shape: 'arc',
  range: 30,
};

export const slamAttack: EffectDefOf<'aoe'> = {
  kind: 'aoe',
  effectId: effectId('slam'),
  tags: ['aoe', 'physical'],
  synergyTags: [],
  hitClass: 'physical',
  damage: { base: 20, components: [{ type: 'physical', share: 1 }] },
  statuses: [],
  pull: { strength: 120, to: 'source', duration: 0.5 },
  targeting: 'nearest',
  scaling: [],
  children: [],
  telegraph: { class: 'major', duration: 1, sfxKey: ROAR_SOUND },
  shakeClass: 'heavy',
  shape: 'circle',
  radius: 120,
};

export const attributes: readonly AttributeDef[] = ATTRIBUTE_IDS.map((id) => ({
  id,
  base: 1,
  cap: id === 'revives' ? 3 : null,
}));

export const rustedSword: WeaponDef = {
  id: weaponId('rusted_sword'),
  family: 'sword',
  nameKey: 'weapon.rusted_sword.name',
  descriptionKey: 'weapon.rusted_sword.description',
  targeting: 'facing',
  damageSplit: [{ type: 'physical', share: 1 }],
  levels: [
    { damage: 10, attackInterval: 1, effects: [slashEffect] },
    { damage: 12, attackInterval: 0.9, modifiers: [{ attribute: 'area', mode: 'add', value: 0.1 }], effects: [] },
  ],
  tags: ['weapon', 'physical_weapon', 'sword', 'melee', 'physical'],
  baseWeight: 100,
  synergyTags: ['undead', 'status_bleed'],
};

export const emberStaff: WeaponDef = {
  id: weaponId('ember_staff'),
  family: 'staff',
  nameKey: 'weapon.ember_staff.name',
  descriptionKey: 'weapon.ember_staff.description',
  targeting: 'nearest',
  damageSplit: [{ type: 'fire', share: 1 }],
  levels: [{ damage: 8, attackInterval: 1.2, effects: [] }],
  tags: ['weapon', 'magic_weapon', 'staff', 'projectile', 'fire'],
  baseWeight: 70,
  synergyTags: [],
  evolution: { partner: 'passive:iron_skin', resultId: weaponId('storm_blade') },
};

export const stormBlade: WeaponDef = {
  id: weaponId('storm_blade'),
  family: 'elemental_blade',
  nameKey: 'weapon.storm_blade.name',
  descriptionKey: 'weapon.storm_blade.description',
  targeting: 'facing',
  damageSplit: [
    { type: 'physical', share: 0.6 },
    { type: 'lightning', share: 0.4 },
  ],
  levels: [{ damage: 9, attackInterval: 1, effects: [] }],
  tags: ['weapon', 'hybrid_weapon', 'elemental_blade', 'melee', 'lightning'],
  baseWeight: 100,
  synergyTags: [],
};

export const cleave: TechniqueDef = {
  id: abilityId('cleave'),
  category: 'technique',
  nameKey: 'ability.cleave.name',
  descriptionKey: 'ability.cleave.description',
  activation: 'active',
  damageTypes: ['physical'],
  levels: [{ damage: 30, cooldown: 8, cost: { resource: 'resolve', amount: 20 }, effects: [] }],
  tags: ['technique', 'class_ability', 'melee'],
  targeting: 'facing',
  synergyTags: [],
};

export const firestorm: SpellDef = {
  id: abilityId('firestorm'),
  category: 'spell',
  school: 'elemental_magic',
  nameKey: 'ability.firestorm.name',
  descriptionKey: 'ability.firestorm.description',
  activation: 'ultimate',
  damageTypes: ['fire'],
  levels: [{ damage: 100, cooldown: 60, effects: [emberNovaEffect] }],
  tags: ['spell', 'elemental_magic', 'ultimate', 'aoe', 'fire'],
  targeting: 'densest',
  synergyTags: ['undead'],
};

export const fireball: SpellDef = {
  id: abilityId('fireball'),
  category: 'spell',
  school: 'elemental_magic',
  nameKey: 'ability.fireball.name',
  descriptionKey: 'ability.fireball.description',
  activation: 'active',
  damageTypes: ['fire'],
  levels: [{ damage: 25, cooldown: 4, cost: { resource: 'mana', amount: 10 }, effects: [] }],
  tags: ['spell', 'elemental_magic', 'class_ability', 'projectile', 'fire'],
  targeting: 'nearest',
  synergyTags: [],
};

export const steadfast: NeutralPassiveDef = {
  id: abilityId('steadfast'),
  category: 'neutral',
  nameKey: 'ability.steadfast.name',
  descriptionKey: 'ability.steadfast.description',
  activation: 'class_passive',
  damageTypes: [],
  levels: [{ damage: 0, cooldown: 0, effects: [] }],
  tags: ['passive', 'defense'],
  targeting: 'self',
  synergyTags: [],
};

export const warrior: ClassDef = {
  id: 'warrior',
  path: 'steel',
  nameKey: 'class.warrior.name',
  descriptionKey: 'class.warrior.description',
  isStarter: true,
  startWeaponId: rustedSword.id,
  classAbilityId: cleave.id,
  attributeModifiers: [{ attribute: 'max_health', mode: 'add', value: 20 }],
  tags: ['steel', 'melee'],
  playerStates: ['frenzy'],
  specializations: [specializationId('berserker')],
  traitEffects: [guardEffect],
  leadWeaponFamilies: ['sword', 'shield'],
};

export const elementalist: ClassDef = {
  id: 'elementalist',
  path: 'arcane',
  nameKey: 'class.elementalist.name',
  descriptionKey: 'class.elementalist.description',
  isStarter: true,
  startWeaponId: emberStaff.id,
  classAbilityId: fireball.id,
  ultimateId: firestorm.id,
  primarySchool: 'elemental_magic',
  secondarySchool: 'necromancy',
  attributeModifiers: [],
  tags: ['arcane', 'elemental'],
  playerStates: ['attunement'],
  specializations: [],
  traitEffects: [],
  leadWeaponFamilies: ['staff'],
};

export const magicSwordsman: ClassDef = {
  id: 'magic_swordsman',
  path: 'union',
  nameKey: 'class.magic_swordsman.name',
  descriptionKey: 'class.magic_swordsman.description',
  isStarter: true,
  startWeaponId: stormBlade.id,
  primarySchool: 'elemental_magic',
  attributeModifiers: [{ attribute: 'damage', mode: 'multiply', value: 1.1 }],
  tags: ['union'],
  playerStates: [],
  specializations: [],
  traitEffects: [],
  leadWeaponFamilies: ['elemental_blade', 'sword'],
};

export const shambler: EnemyDef = {
  id: enemyId('shambler'),
  role: 'swarm',
  nameKey: 'enemy.shambler.name',
  baseHealth: 10,
  contactDamage: 5,
  moveSpeed: 60,
  radius: 12,
  essenceValue: 1,
  resistances: { radiant: 0.5, fire: -0.25 },
  tags: ['melee'],
  kindTags: ['undead'],
  attacks: [biteAttack],
  maxAlive: 200,
  sfxKeys: { death: HIT_SOUND },
};

export const lostForest: RegionDef = {
  id: 'lost_forest',
  order: 1,
  nameKey: 'region.lost_forest.name',
  descriptionKey: 'region.lost_forest.description',
  bossId: 'bone_king',
  worldWidth: 4000,
  worldHeight: 4000,
  healthMultiplier: 1,
  damageMultiplier: 1,
  densityMultiplier: 1,
  enemyIds: [shambler.id],
  mechanicId: 'fog_bank',
  eventId: 'fog_wall',
  beat: { bpm: 100, beatsPerBar: 4 },
  map: {
    obstacles: {
      densityPerMillionU2: 5,
      minSize: 72,
      maxSize: 192,
      startClearRadius: 360,
      minGap: 96,
      maxAttempts: 12,
      positionStep: 6,
      kinds: [
        { prop: 'twisted_tree', weight: 4 },
        { prop: 'dead_trunk', weight: 1 },
      ],
    },
  },
  spawnProfile: {
    segments: [
      {
        id: 'opening',
        startTime: 0,
        endTime: 60,
        aliveMinStart: 5,
        aliveMinEnd: 10,
        aliveMaxStart: 20,
        aliveMaxEnd: 40,
        spawnRate: 2,
        composition: [{ enemyId: shambler.id, weight: 1 }],
        roleCaps: { swarm: 40 },
      },
    ],
    events: [{ id: 'first_horde', time: 30, type: 'horde', enemyIds: [shambler.id] }],
    bossTime: 600,
  },
};

// --- M2 kinds (TA 17.6) ---

export const burn: StatusEffectDef = {
  id: 'burn',
  nameKey: 'status.burn.name',
  descriptionKey: 'status.burn.description',
  stackRule: 'refresh',
  maxStacks: 1,
  duration: 3,
  tickInterval: 0.5,
  damageType: 'fire',
  affectedByDuration: true,
  tags: ['dot', 'fire'],
};

export const stun: StatusEffectDef = {
  id: 'stun',
  nameKey: 'status.stun.name',
  descriptionKey: 'status.stun.description',
  stackRule: 'ignore',
  maxStacks: 1,
  duration: 1,
  controlByRole: { elite: { mode: 'reduced', factor: 0.5 }, boss: { mode: 'stagger' } },
  affectedByDuration: false,
  tags: [],
};

export const frenzy: PlayerStateDef = { id: 'frenzy', nameKey: 'state.frenzy.name', iconKey: 'frenzy', kind: 'counter', maxStacks: 10 };
export const attunement: PlayerStateDef = { id: 'attunement', nameKey: 'state.attunement.name', iconKey: 'attunement', kind: 'buff' };
export const combatStance: PlayerStateDef = {
  id: 'combat_stance',
  nameKey: 'state.combat_stance.name',
  iconKey: 'combat_stance',
  kind: 'mode',
  values: ['offense', 'defense'],
};
export const madnessEpisode: PlayerStateDef = {
  id: 'madness_episode',
  nameKey: 'state.madness_episode.name',
  iconKey: 'madness_episode',
  kind: 'buff',
  variant: 'mirror',
};

export const ironSkin: PassiveDef = {
  id: passiveId('iron_skin'),
  nameKey: 'passive.iron_skin.name',
  descriptionKey: 'passive.iron_skin.description',
  rarity: 'common',
  levels: [
    { modifiers: [{ attribute: 'armor', mode: 'add', value: 2 }] },
    { modifiers: [{ attribute: 'armor', mode: 'add', value: 4 }] },
  ],
  tags: ['passive', 'defense'],
  synergyTags: ['undead'],
  evolutionPartnerFor: ['weapon:ember_staff'],
  classOnly: 'warrior',
  specializationOnly: specializationId('berserker'),
  baseWeight: 90,
  minLevel: 3,
  paths: ['steel', 'union'],
  source: 'class',
  requires: ['weapon:rusted_sword'],
  excludes: ['relic:ember_heart'],
};

export const emberHeart: RelicDef = {
  id: relicId('ember_heart'),
  nameKey: 'relic.ember_heart.name',
  descriptionKey: 'relic.ember_heart.description',
  rarity: 'rare',
  effects: [emberNovaEffect],
  modifiers: [{ attribute: 'damage', mode: 'multiply', value: 1.05 }],
  tags: ['relic', 'fire'],
  synergyTags: ['status_burn'],
  unique: true,
  paths: ['arcane', 'union'],
  startable: false,
  sources: ['chest_relic'],
  inStartPool: true,
  triggers: [
    { kind: 'periodic_hit_discharge', intervalSeconds: 8, effectId: emberNovaEffect.effectId, damagePerLevel: 8 },
    { kind: 'damage_type_bonus', damageType: 'fire', value: 0.1 },
  ],
};

export const berserker: SpecializationDef = {
  id: specializationId('berserker'),
  classId: 'warrior',
  nameKey: 'specialization.berserker.name',
  descriptionKey: 'specialization.berserker.description',
  traitEffects: [slashEffect],
  attributeModifiers: [{ attribute: 'damage', mode: 'multiply', value: 1.1 }],
  tags: ['steel', 'melee'],
  synergyTags: ['on_kill'],
};

export const spellblade: SpecializationDef = {
  ...berserker,
  id: specializationId('spellblade'),
  classId: 'magic_swordsman',
  nameKey: 'specialization.spellblade.name',
  descriptionKey: 'specialization.spellblade.description',
  traitEffects: [],
  tags: ['union'],
};

export const boneKing: BossDef = {
  id: 'bone_king',
  nameKey: 'boss.bone_king.name',
  baseHealth: 5000,
  moveSpeed: 80,
  radius: 48,
  beatsPerBar: 4,
  phases: [
    { healthThreshold: 1, attacks: [slamAttack] },
    {
      healthThreshold: 0.5,
      bpm: 110,
      attacks: [{ ...slamAttack, effectId: effectId('slam_beat'), telegraph: { class: 'critical', beats: 2 } }],
    },
  ],
  stagger: { threshold: 300, escalation: 1.5 },
  kindTags: ['undead'],
  tags: ['melee'],
  sfxKeys: { roar: ROAR_SOUND },
};

export function createValidBundle(): ContentBundle {
  return {
    attribute: attributes,
    class: [warrior, elementalist, magicSwordsman],
    weapon: [rustedSword, emberStaff, stormBlade],
    ability: [cleave, fireball, firestorm, steadfast],
    enemy: [shambler],
    region: [lostForest],
    status_effect: [burn, stun],
    player_state: [frenzy, attunement, combatStance, madnessEpisode],
    passive: [ironSkin],
    relic: [emberHeart],
    specialization: [berserker, spellblade],
    boss: [boneKing],
    sound: [hitFlesh, bossRoar, forestAmbience, bassInstrument],
    music: [forestMusic],
  };
}

/** Bundle with one content kind replaced. */
export function withKind<K extends keyof ContentBundle>(kind: K, definitions: ContentBundle[K]): ContentBundle {
  return { ...createValidBundle(), [kind]: definitions };
}

/** For values that the compiler would reject but runtime data could still contain. */
export function unchecked<T>(value: unknown): T {
  return value as T;
}

export interface IssueQuery {
  readonly code: ValidationCode;
  readonly path: string;
  readonly severity?: ValidationSeverity;
}

export function findIssue(report: ValidationReport, query: IssueQuery): ValidationIssue | undefined {
  const severity = query.severity ?? 'error';
  return report.issues.find(
    (issue) => issue.code === query.code && issue.path === query.path && issue.severity === severity,
  );
}
