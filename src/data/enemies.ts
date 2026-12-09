import type { DamageType, EnemyRoleId, StatusEffectId, TelegraphClass } from '@/shared/canon';
import {
  effectId,
  enemyId,
  type EffectDef,
  type EffectDefOf,
  type EnemyDef,
  type EnemyId,
  type EssenceSourceId,
  type SoundRef,
} from '@/shared/content';
import type { SpawnPatternId } from './waves/types';

/*
 * Enemies of Region 1 (`lost_forest`, ENEMY_BOSS_DESIGN.md 5.1; owner:
 * enemy-boss-designer). `enemies` are the registry entries (`EnemyDef`); every
 * attack is an `EffectDef` with a telegraph. Fields the shared schema does not
 * have yet (movement, armour, knockback resistance, damage growth, attack
 * timing, summons, auras, targeting flags) live in `enemyProfiles`; rules of
 * the enemy runtime (scaling, fairness, budgets, AI staggering) in
 * `enemyRules`. Both are wishes to the software-architect (G1 report).
 * Distances in u, speeds in u/s, times in game seconds.
 */

// ------------------------------------------------------------------ IDs

export const ENEMY_IDS = {
  rootling: enemyId('rootling'),
  bogWisp: enemyId('bog_wisp'),
  barrowSkeleton: enemyId('barrow_skeleton'),
  hollowWoodsman: enemyId('hollow_woodsman'),
  thornSpitter: enemyId('thorn_spitter'),
  antlerHound: enemyId('antler_hound'),
  fogWeaver: enemyId('fog_weaver'),
  rotbarkColossus: enemyId('rotbark_colossus'),
  wispMatron: enemyId('wisp_matron'),
} as const;

/** ID of the M1 stress test enemy (kept for `?stress=` comparisons). */
export const PLACEHOLDER_ENEMY_ID = enemyId('placeholder_swarmling');

/** The 7 enemies and 2 elites of Region 1 (MVP, DECISIONS Q21 b). */
export const LOST_FOREST_ENEMY_IDS: readonly EnemyId[] = [
  ENEMY_IDS.rootling,
  ENEMY_IDS.bogWisp,
  ENEMY_IDS.barrowSkeleton,
  ENEMY_IDS.hollowWoodsman,
  ENEMY_IDS.thornSpitter,
  ENEMY_IDS.antlerHound,
  ENEMY_IDS.fogWeaver,
  ENEMY_IDS.rotbarkColossus,
  ENEMY_IDS.wispMatron,
];

// ------------------------------------------------------- profile types

/** ENEMY 9.1 – movement building blocks of normal enemies and elites. */
export type EnemyMovementDef =
  | { readonly kind: 'seek' }
  | { readonly kind: 'weave'; readonly amplitude: number; readonly frequency: number }
  | {
      readonly kind: 'flock';
      readonly groupMin: number;
      readonly groupMax: number;
      /** Distance between followers and their leader. */
      readonly spacing: number;
      readonly weaveAmplitude: number;
      readonly weaveFrequency: number;
    }
  | { readonly kind: 'keep_range'; readonly min: number; readonly max: number }
  | { readonly kind: 'follow_allies'; readonly minPlayerDistance: number; readonly searchRadius: number };

/**
 * How an attack block is executed. The geometry comes from the `EffectDef`
 * (cone `range`/`angle`, aoe `radius`, beam `length`/`width`, melee thrust
 * `range`, projectile fields); the pattern adds what the block kinds lack.
 */
export type EnemyAttackPattern =
  /** `cone` or `aoe` circle around the attacker, checked once at the release. */
  | { readonly kind: 'strike' }
  /** `beam` lines in a fan towards the target (count, total spread ±`spreadAngle`). */
  | { readonly kind: 'lines'; readonly count: number; readonly spreadAngle: number }
  /** Melee `thrust`: the attacker charges along the telegraphed line and hits on body contact. */
  | { readonly kind: 'charge'; readonly speed: number; readonly width: number }
  /** `projectile`: fired along the locked aim line at the release. */
  | { readonly kind: 'projectile' };

/** ENEMY 3.2 `duration_by_distance`: telegraph ≥ escape distance ÷ speed + extra. */
export interface TelegraphByDistance {
  readonly speed: number;
  readonly extra: number;
}

/** ENEMY 3.2 timing and conditions of one attack (`effectId` of a block in `EnemyDef.attacks`). */
export interface EnemyAttackProfile {
  readonly effectId: string;
  readonly pattern: EnemyAttackPattern;
  /** Starts when the target is at most this far away (centre to centre). */
  readonly triggerRange: number;
  readonly activeTime: number;
  readonly recovery: number;
  readonly cooldown: number;
  /** Cooldown after spawning. */
  readonly initialCooldown: number;
  /** ENEMY 1.4.6 – only while the attacker is inside the visible area. */
  readonly requiresOnScreen: boolean;
  /** ENEMY 1.4.6a – projectiles need a free line (obstacles block them). */
  readonly requiresLineOfSight: boolean;
  /** Duration of `statuses` on the player (slow 2 s …). */
  readonly statusDuration?: number;
  readonly durationByDistance?: TelegraphByDistance;
  /** ENEMY 8.9 – own projectiles alive at once. */
  readonly maxOwnProjectiles?: number;
  /** Selection weight of elites (ENEMY 9.3). */
  readonly weight?: number;
}

/** Elite summon (`wisp_brood`); spawns in sight get a ground marker (ENEMY 1.4.5). */
export interface EnemySummonProfile {
  readonly enemyId: EnemyId;
  readonly count: number;
  readonly interval: number;
  readonly initialDelay: number;
  readonly maxOwned: number;
  readonly telegraph: number;
  readonly radiusMin: number;
  readonly radiusMax: number;
}

/** ENEMY 3.3 – enemy buff around a supporter. */
export interface EnemyAuraProfile {
  readonly buff: 'fog_veil';
  readonly radius: number;
  /** Share of damage taken that the buff removes (−25 %). */
  readonly damageTakenReduction: number;
  /** The buff ends this long after the source died or left (0.5 s). */
  readonly linger: number;
}

export interface EnemyBehaviorProfile {
  readonly enemyId: EnemyId;
  /** Elite: base role; swarm: `fast` variant (ENEMY 3.1 `sub_role`). */
  readonly subRole?: EnemyRoleId | 'fast';
  readonly armor: number;
  /** COMBAT 7.5 `knockback_resist` (ENEMY `mass`): 0 = full knockback, 1 = immune. */
  readonly knockbackResist: number;
  readonly damagePerMinute: number;
  readonly healthCurve: 'standard' | 'swarm';
  readonly contactDamageType: DamageType;
  readonly movement: EnemyMovementDef;
  readonly attacks: readonly EnemyAttackProfile[];
  readonly summon?: EnemySummonProfile;
  readonly aura?: EnemyAuraProfile;
  /** ENEMY 9.5 – may choose allies of the player as target. */
  readonly targetableAllies: boolean;
  /** ENEMY 9.5 – elites ignore `target_lost`. */
  readonly targetLostImmune: boolean;
  /** PROGRESSION 2.3.2 – drop list (role standard). */
  readonly essenceSource: EssenceSourceId;
  readonly spawnPatternHint?: SpawnPatternId;
  /** Art frame group prefix (ART 9.1): `<artKey>_run`, `<artKey>_attack` … */
  readonly artKey: string;
}

// -------------------------------------------------------------- rules

export interface EnemyFairnessCaps {
  /** Contact, projectiles without ground marker, zone ticks. */
  readonly contact: number;
  readonly minor: number;
  readonly major: number;
  readonly critical: number;
}

export interface EnemyRules {
  /** ENEMY 8.9 – budgets. */
  readonly limits: {
    readonly total: number;
    readonly normal: number;
    readonly telegraphMarkers: number;
    readonly enemyProjectiles: number;
    /** No new projectile attack starts above this many enemy projectiles. */
    readonly enemyProjectilesSoft: number;
    /** ENEMY 1.4.8 – chargers telegraphing at once. */
    readonly chargersTelegraphing: number;
    /** ENEMY 1.4.8 – share of ranged enemies among the active ones. */
    readonly rangedShare: number;
  };
  /** ENEMY 2.1–2.4 */
  readonly scaling: {
    /** Factor at full minutes 0 … 10; linear in between. */
    readonly healthCurve: readonly number[];
    readonly healthSlopeAfterCurve: number;
    /** `swarm` until the end of this list (minutes), then `healthCurve`. */
    readonly swarmHealthCurve: readonly number[];
    readonly referenceHealth: { readonly base: number; readonly perMinute: number; readonly perRegion: number };
    readonly fairnessCaps: EnemyFairnessCaps;
  };
  readonly timing: {
    /** ENEMY 1.4.5 – no contact damage after spawning. */
    readonly spawnProtection: number;
    /** Appear animation of spawns out of sight (state SPAWNING). */
    readonly spawnAppear: number;
    /** Marker fade after a cancelled telegraph (ENEMY 1.3.5). */
    readonly markerFade: number;
    /** ENEMY 9.2 – cooldown of a cancelled attack × this. */
    readonly cancelledCooldownFactor: number;
    /** ENEMY 9.3 – elites rest after this many attacks. */
    readonly eliteBreatherEvery: number;
    readonly eliteBreather: number;
    readonly eliteRetry: number;
  };
  readonly fairness: {
    /** ENEMY 1.3.3 – the hit zone is 90 % of the marker. */
    readonly mercy: number;
    /** ENEMY 1.4.3 – escape speed without dash. */
    readonly escapeSpeed: number;
    /** ENEMY 1.4.6 – ranged enemies fire only this far inside the view. */
    readonly onScreenMargin: number;
    readonly minInSightSpawnDistance: number;
    /** COMBAT 7.1 – player hurtbox. */
    readonly playerHurtRadius: number;
  };
  /** ENEMY 9.4 – staggered updates. */
  readonly ai: {
    readonly decisionGroupsOnScreen: number;
    readonly decisionGroupsOffScreen: number;
    readonly directionFramesOnScreen: number;
    readonly directionFramesOffScreen: number;
    readonly separationEveryFrames: number;
    readonly separationNeighbours: number;
    /** Push speed in u/s at full overlap. */
    readonly separationSpeed: number;
    readonly gridCellSize: number;
    /** Strafe speed share inside the `keep_range` corridor. */
    readonly strafeShare: number;
    /** Steps of the line-of-sight test (u). */
    readonly lineOfSightStep: number;
  };
  /** ENEMY 8.4 – leash rule. */
  readonly leash: { readonly distance: number; readonly time: number; readonly checkInterval: number };
  /** ENEMY 9.5 */
  readonly targeting: {
    readonly interval: number;
    readonly radius: number;
    readonly minDistance: number;
    readonly playerAggro: number;
    readonly holdTime: number;
    readonly dropDistance: number;
    readonly maxAttackersPerAlly: number;
    readonly allyContactInterval: number;
  };
  readonly targetLost: { readonly circleRadius: number; readonly speedFactor: number; readonly untargetableRefresh: number };
  /** AUDIO 6.12 – telegraph and hit cues. */
  readonly sounds: {
    readonly telegraphTick: SoundRef;
    readonly tickLead: number;
    /** ENEMY 1.3 – `minor` telegraph sounds at once. */
    readonly minorVoices: number;
    /** AUDIO 6.12.2 – one `minor` sound per enemy type and interval. */
    readonly minorTypeGap: number;
    readonly playerHurtSmall: SoundRef;
    readonly playerHurtLarge: SoundRef;
    /** AUDIO 6.4 – share of max health from which the large cue plays. */
    readonly playerHurtLargeShare: number;
  };
}

export const enemyRules: EnemyRules = {
  limits: {
    total: 300,
    normal: 280,
    telegraphMarkers: 64,
    enemyProjectiles: 250,
    enemyProjectilesSoft: 200,
    chargersTelegraphing: 6,
    rangedShare: 0.2,
  },
  scaling: {
    healthCurve: [1, 1.6, 2.5, 3.6, 5, 7, 9.5, 12, 15, 17, 19],
    healthSlopeAfterCurve: 2,
    swarmHealthCurve: [1, 1.5, 2, 3.4, 5],
    referenceHealth: { base: 100, perMinute: 6.25, perRegion: 0.07 },
    fairnessCaps: { contact: 0.15, minor: 0.25, major: 0.4, critical: 0.4 },
  },
  timing: {
    spawnProtection: 0.4,
    spawnAppear: 0.4,
    markerFade: 0.2,
    cancelledCooldownFactor: 0.5,
    eliteBreatherEvery: 3,
    eliteBreather: 1.5,
    eliteRetry: 0.25,
  },
  fairness: {
    mercy: 0.9,
    escapeSpeed: 126,
    onScreenMargin: 40,
    minInSightSpawnDistance: 220,
    playerHurtRadius: 12,
  },
  ai: {
    decisionGroupsOnScreen: 4,
    decisionGroupsOffScreen: 10,
    directionFramesOnScreen: 2,
    directionFramesOffScreen: 6,
    separationEveryFrames: 2,
    separationNeighbours: 4,
    separationSpeed: 60,
    gridCellSize: 64,
    strafeShare: 0.35,
    lineOfSightStep: 32,
  },
  leash: { distance: 1760, time: 3, checkInterval: 0.5 },
  targeting: {
    interval: 1,
    radius: 300,
    minDistance: 50,
    playerAggro: 1,
    holdTime: 2,
    dropDistance: 600,
    maxAttackersPerAlly: 6,
    allyContactInterval: 0.5,
  },
  targetLost: { circleRadius: 80, speedFactor: 0.5, untargetableRefresh: 0.25 },
  sounds: {
    telegraphTick: 'sound:sfx_telegraph_tick',
    tickLead: 0.2,
    minorVoices: 3,
    minorTypeGap: 0.25,
    playerHurtSmall: 'sound:sfx_player_hurt_small',
    playerHurtLarge: 'sound:sfx_player_hurt_large',
    playerHurtLargeShare: 0.1,
  },
};

// ------------------------------------------------------- attack blocks

const TELEGRAPH_SOUND: Readonly<Record<TelegraphClass, SoundRef>> = {
  minor: 'sound:sfx_telegraph_minor',
  major: 'sound:sfx_telegraph_major',
  critical: 'sound:sfx_telegraph_major',
};

interface AttackSpec {
  readonly id: string;
  readonly damage: number;
  readonly type: DamageType;
  readonly telegraph: TelegraphClass;
  readonly duration: number;
  readonly marker: string;
  readonly statuses?: readonly { readonly id: StatusEffectId; readonly chance: number }[];
  readonly vfxKey?: string;
}

/** Shared fields of an enemy attack block (COMBAT 12.1); `kind` fields are added per attack. */
function attackBase(spec: AttackSpec) {
  return {
    effectId: effectId(spec.id),
    tags: [],
    synergyTags: [],
    hitClass: spec.type === 'physical' ? 'physical' : 'magical',
    damage: { base: spec.damage, components: [{ type: spec.type, share: 1 }] },
    statuses: spec.statuses ?? [],
    targeting: 'nearest',
    scaling: [],
    children: [],
    telegraph: {
      class: spec.telegraph,
      duration: spec.duration,
      markerKey: spec.marker,
      sfxKey: TELEGRAPH_SOUND[spec.telegraph],
    },
    ...(spec.vfxKey === undefined ? {} : { vfxKey: spec.vfxKey }),
  } as const;
}

const axeChop: EffectDefOf<'cone'> = {
  ...attackBase({ id: 'axe_chop', damage: 14, type: 'physical', telegraph: 'minor', duration: 0.8, marker: 'fx_telegraph_cone' }),
  kind: 'cone',
  range: 110,
  angle: 70,
};

const thornShot: EffectDefOf<'projectile'> = {
  ...attackBase({
    id: 'thorn_shot', damage: 6, type: 'physical', telegraph: 'minor', duration: 0.6, marker: 'fx_telegraph_aim',
    vfxKey: 'proj_enemy_thorn',
  }),
  kind: 'projectile',
  speed: 220,
  range: 700,
  radius: 9,
  blockedByObstacles: true,
};

const antlerCharge: EffectDefOf<'melee'> = {
  ...attackBase({ id: 'antler_charge', damage: 12, type: 'physical', telegraph: 'minor', duration: 0.7, marker: 'fx_telegraph_line' }),
  kind: 'melee',
  shape: 'thrust',
  range: 450,
};

const rootSlam: EffectDefOf<'aoe'> = {
  ...attackBase({ id: 'root_slam', damage: 25, type: 'physical', telegraph: 'major', duration: 1, marker: 'fx_telegraph_circle' }),
  kind: 'aoe',
  shape: 'circle',
  radius: 200,
};

const rootLines: EffectDefOf<'beam'> = {
  ...attackBase({
    id: 'root_lines', damage: 18, type: 'physical', telegraph: 'major', duration: 1, marker: 'fx_telegraph_line',
    statuses: [{ id: 'slow', chance: 1 }],
  }),
  kind: 'beam',
  length: 500,
  width: 60,
  duration: 0.15,
  tickInterval: 0.15,
};

const coldLantern: EffectDefOf<'projectile'> = {
  ...attackBase({
    id: 'cold_lantern', damage: 10, type: 'soul', telegraph: 'minor', duration: 0.8, marker: 'fx_telegraph_aim',
    vfxKey: 'proj_enemy_wisp_orb',
  }),
  kind: 'projectile',
  speed: 200,
  range: 700,
  radius: 9,
  count: 5,
  spreadAngle: 12,
  blockedByObstacles: true,
};

// ------------------------------------------------------------ enemies

const NO_ATTACKS: readonly EffectDef[] = [];

/** Registry entries. Values: ENEMY 5.1 (base values before time and region). */
export const enemies: readonly EnemyDef[] = [
  {
    id: PLACEHOLDER_ENEMY_ID,
    role: 'swarm',
    nameKey: 'enemy.placeholder_swarmling.name',
    baseHealth: 10,
    contactDamage: 5,
    moveSpeed: 90,
    radius: 12,
    essenceValue: 1,
    tags: [],
    kindTags: [],
    attacks: NO_ATTACKS,
  },
  {
    id: ENEMY_IDS.rootling, role: 'swarm', nameKey: 'enemy.rootling.name',
    baseHealth: 10, contactDamage: 4, moveSpeed: 95, radius: 13, essenceValue: 1,
    tags: [], kindTags: ['plant'], attacks: NO_ATTACKS,
  },
  {
    id: ENEMY_IDS.bogWisp, role: 'swarm', nameKey: 'enemy.bog_wisp.name',
    baseHealth: 6, contactDamage: 3, moveSpeed: 135, radius: 12, essenceValue: 1,
    resistances: { radiant: -0.25 }, tags: [], kindTags: ['spirit'], attacks: NO_ATTACKS,
  },
  {
    id: ENEMY_IDS.barrowSkeleton, role: 'swarm', nameKey: 'enemy.barrow_skeleton.name',
    baseHealth: 14, contactDamage: 5, moveSpeed: 85, radius: 14, essenceValue: 1,
    resistances: { radiant: -0.25 }, tags: [], kindTags: ['undead'], attacks: NO_ATTACKS,
  },
  {
    id: ENEMY_IDS.hollowWoodsman, role: 'brute', nameKey: 'enemy.hollow_woodsman.name',
    baseHealth: 55, contactDamage: 8, moveSpeed: 62, radius: 30, essenceValue: 4,
    resistances: { radiant: -0.1 }, tags: [], kindTags: ['cursed_mortal'], attacks: [axeChop],
  },
  {
    id: ENEMY_IDS.thornSpitter, role: 'ranged', nameKey: 'enemy.thorn_spitter.name',
    baseHealth: 30, contactDamage: 6, moveSpeed: 78, radius: 18, essenceValue: 2,
    tags: [], kindTags: ['plant'], attacks: [thornShot], maxAlive: 30,
  },
  {
    id: ENEMY_IDS.antlerHound, role: 'charger', nameKey: 'enemy.antler_hound.name',
    baseHealth: 40, contactDamage: 8, moveSpeed: 90, radius: 18, essenceValue: 2,
    tags: [], kindTags: ['beast'], attacks: [antlerCharge],
  },
  {
    id: ENEMY_IDS.fogWeaver, role: 'support', nameKey: 'enemy.fog_weaver.name',
    baseHealth: 35, contactDamage: 6, moveSpeed: 75, radius: 18, essenceValue: 2,
    resistances: { radiant: -0.25 }, tags: [], kindTags: ['spirit'], attacks: NO_ATTACKS, maxAlive: 4,
  },
  {
    id: ENEMY_IDS.rotbarkColossus, role: 'elite', nameKey: 'enemy.rotbark_colossus.name',
    baseHealth: 220, contactDamage: 12, moveSpeed: 70, radius: 45, essenceValue: 40,
    tags: [], kindTags: ['plant'], attacks: [rootSlam, rootLines], maxAlive: 2,
  },
  {
    id: ENEMY_IDS.wispMatron, role: 'elite', nameKey: 'enemy.wisp_matron.name',
    baseHealth: 200, contactDamage: 10, moveSpeed: 85, radius: 27, essenceValue: 40,
    resistances: { radiant: -0.1 }, tags: [], kindTags: ['cursed_mortal'], attacks: [coldLantern], maxAlive: 2,
  },
];

// ------------------------------------------------------------ profiles

const SWARM_BASE = {
  armor: 0,
  knockbackResist: 0,
  damagePerMinute: 0.25,
  healthCurve: 'swarm',
  attacks: [],
  targetableAllies: true,
  targetLostImmune: false,
  essenceSource: 'swarm',
} as const;

const STANDARD_BASE = {
  damagePerMinute: 0.19,
  healthCurve: 'standard',
  targetableAllies: true,
  targetLostImmune: false,
} as const;

const ELITE_BASE = {
  ...STANDARD_BASE,
  knockbackResist: 0.7,
  targetLostImmune: true,
  essenceSource: 'elite',
} as const;

const profileList: readonly EnemyBehaviorProfile[] = [
  {
    ...SWARM_BASE, enemyId: PLACEHOLDER_ENEMY_ID, contactDamageType: 'physical', movement: { kind: 'seek' },
    artKey: 'enemy_placeholder_swarmling',
  },
  {
    ...SWARM_BASE, enemyId: ENEMY_IDS.rootling, contactDamageType: 'physical', movement: { kind: 'seek' },
    artKey: 'enemy_lost_forest_rootling',
  },
  {
    ...SWARM_BASE, enemyId: ENEMY_IDS.bogWisp, subRole: 'fast', contactDamageType: 'soul',
    movement: { kind: 'flock', groupMin: 6, groupMax: 8, spacing: 30, weaveAmplitude: 40, weaveFrequency: 0.8 },
    spawnPatternHint: 'flock', artKey: 'enemy_lost_forest_bog_wisp',
  },
  {
    ...SWARM_BASE, enemyId: ENEMY_IDS.barrowSkeleton, contactDamageType: 'physical', movement: { kind: 'seek' },
    spawnPatternHint: 'grave_burst', artKey: 'enemy_lost_forest_barrow_skeleton',
  },
  {
    ...STANDARD_BASE, enemyId: ENEMY_IDS.hollowWoodsman, armor: 10, knockbackResist: 0.6, contactDamageType: 'physical',
    movement: { kind: 'seek' }, essenceSource: 'brute', artKey: 'enemy_lost_forest_hollow_woodsman',
    attacks: [
      {
        effectId: 'axe_chop', pattern: { kind: 'strike' }, triggerRange: 90, activeTime: 0.15, recovery: 0.8,
        cooldown: 3, initialCooldown: 1, requiresOnScreen: false, requiresLineOfSight: false,
      },
    ],
  },
  {
    ...STANDARD_BASE, enemyId: ENEMY_IDS.thornSpitter, armor: 0, knockbackResist: 0.2, contactDamageType: 'physical',
    movement: { kind: 'keep_range', min: 360, max: 460 }, essenceSource: 'ranged', artKey: 'enemy_lost_forest_thorn_spitter',
    attacks: [
      {
        effectId: 'thorn_shot', pattern: { kind: 'projectile' }, triggerRange: 520, activeTime: 0.1, recovery: 0.3,
        cooldown: 2.5, initialCooldown: 1, requiresOnScreen: true, requiresLineOfSight: true, maxOwnProjectiles: 3,
      },
    ],
  },
  {
    ...STANDARD_BASE, enemyId: ENEMY_IDS.antlerHound, armor: 0, knockbackResist: 0.3, contactDamageType: 'physical',
    movement: { kind: 'seek' }, essenceSource: 'charger', artKey: 'enemy_lost_forest_antler_hound',
    attacks: [
      {
        effectId: 'antler_charge', pattern: { kind: 'charge', speed: 500, width: 50 }, triggerRange: 420,
        activeTime: 0.8, recovery: 1, cooldown: 4, initialCooldown: 1.5, requiresOnScreen: true, requiresLineOfSight: false,
      },
    ],
  },
  {
    ...STANDARD_BASE, enemyId: ENEMY_IDS.fogWeaver, armor: 0, knockbackResist: 0, contactDamageType: 'physical',
    movement: { kind: 'follow_allies', minPlayerDistance: 250, searchRadius: 400 }, essenceSource: 'support',
    attacks: [], aura: { buff: 'fog_veil', radius: 180, damageTakenReduction: 0.25, linger: 0.5 },
    artKey: 'enemy_lost_forest_fog_weaver',
  },
  {
    ...ELITE_BASE, enemyId: ENEMY_IDS.rotbarkColossus, subRole: 'brute', armor: 25, contactDamageType: 'physical',
    movement: { kind: 'seek' }, artKey: 'enemy_lost_forest_rotbark_colossus',
    attacks: [
      {
        effectId: 'root_slam', pattern: { kind: 'strike' }, triggerRange: 190, activeTime: 0.15, recovery: 1.2,
        cooldown: 6, initialCooldown: 2, requiresOnScreen: true, requiresLineOfSight: false, weight: 1,
        durationByDistance: { speed: 126, extra: 0.15 },
      },
      {
        effectId: 'root_lines', pattern: { kind: 'lines', count: 3, spreadAngle: 25 }, triggerRange: 480,
        activeTime: 0.15, recovery: 1, cooldown: 7, initialCooldown: 3, requiresOnScreen: true, requiresLineOfSight: false,
        statusDuration: 2, weight: 1,
      },
    ],
  },
  {
    ...ELITE_BASE, enemyId: ENEMY_IDS.wispMatron, subRole: 'ranged', armor: 0, contactDamageType: 'soul',
    movement: { kind: 'keep_range', min: 350, max: 450 }, artKey: 'enemy_lost_forest_wisp_matron',
    attacks: [
      {
        effectId: 'cold_lantern', pattern: { kind: 'projectile' }, triggerRange: 520, activeTime: 0.1, recovery: 0.4,
        cooldown: 3, initialCooldown: 1.5, requiresOnScreen: true, requiresLineOfSight: true, maxOwnProjectiles: 10, weight: 1,
      },
    ],
    summon: {
      enemyId: ENEMY_IDS.bogWisp, count: 6, interval: 8, initialDelay: 3, maxOwned: 12, telegraph: 0.8,
      radiusMin: 60, radiusMax: 140,
    },
  },
];

/** Runtime data per enemy id (wish: fields of `EnemyDef`). */
export const enemyProfiles: Readonly<Record<string, EnemyBehaviorProfile>> = Object.fromEntries(
  profileList.map((profile) => [profile.enemyId, profile]),
);
