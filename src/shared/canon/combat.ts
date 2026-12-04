/** Canon 8.5 – closed set of damage types. */
export const DAMAGE_TYPES = [
  'physical',
  'fire',
  'frost',
  'lightning',
  'necrotic',
  'blood',
  'soul',
  'shadow',
  'chaos',
  'corruption',
  'radiant',
] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

/** Canon 8.5 – damage types that additionally carry the `elemental` tag. */
export const ELEMENTAL_DAMAGE_TYPES = ['fire', 'frost', 'lightning'] as const satisfies readonly DamageType[];

/** Canon 8.7 – techniques deal only these damage types. */
export const TECHNIQUE_DAMAGE_TYPES = ['physical', 'radiant'] as const satisfies readonly DamageType[];

/** Canon 8.6 – base status effects. */
export const STATUS_EFFECT_IDS = [
  'bleed',
  'burn',
  'chill',
  'freeze',
  'shock',
  'stun',
  'slow',
  'weaken',
  'armor_break',
  'mark',
  'rot',
  'curse',
  'fear',
  'soul_mark',
  'taint',
] as const;
export type StatusEffectId = (typeof STATUS_EFFECT_IDS)[number];

/** Canon 8.6 – stacking behaviour of status effects. */
export const STACK_RULES = ['refresh', 'stack', 'ignore'] as const;
export type StackRule = (typeof STACK_RULES)[number];

/** Canon 8.4 – hit class of a source, used for path resource gain. */
export const HIT_CLASSES = ['physical', 'magical', 'hybrid', 'none'] as const;
export type HitClass = (typeof HIT_CLASSES)[number];

/**
 * Canon 8.17 / COMBAT_SYSTEM.md 12.2 – binding names of the shared effect
 * building blocks (`kind`). New kinds only via COMBAT_SYSTEM.md.
 */
export const EFFECT_KINDS = [
  'melee',
  'projectile',
  'aoe',
  'zone',
  'aura',
  'chain',
  'cone',
  'beam',
  'orbit',
  'ally',
  'trap',
  'dash_effect',
  'buff',
  'barrier',
  'imbue',
  'heal',
  'apply_status',
  'resource',
] as const;
export type EffectKind = (typeof EFFECT_KINDS)[number];

/** COMBAT_SYSTEM.md 12.4 – modifiers a `buff` block may carry besides attributes. */
export const BUFF_MODIFIER_IDS = [
  'negate_charges',
  'block_cone',
  'parry_window',
  'life_floor',
  'untargetable',
  'dash_lock',
] as const;
export type BuffModifierId = (typeof BUFF_MODIFIER_IDS)[number];

/** Canon 8.3 – combat modifiers (not attributes, not raised by level-ups). */
export const COMBAT_MODIFIER_IDS = ['damage_reduction'] as const;
export type CombatModifierId = (typeof COMBAT_MODIFIER_IDS)[number];

/**
 * Canon 8.6 – `stagger` is a boss mechanic for `miniboss` and `boss`, not a
 * status effect. Thresholds live in enemy data.
 */
export const STAGGER_MECHANIC_ID = 'stagger';

/** Canon 8.7 – sub kinds of a player state (never a status effect). */
export const PLAYER_STATE_KINDS = ['buff', 'counter', 'mode'] as const;
export type PlayerStateKind = (typeof PLAYER_STATE_KINDS)[number];

/**
 * Canon 8.7 – known player states and their sub kind. Specialists add entries
 * in their area and report them to the game designer; `mode` states have a
 * fixed value list in the owning class data.
 */
export const PLAYER_STATE_KIND_BY_ID = {
  attunement: 'buff',
  shadow_veil: 'buff',
  concealed: 'buff',
  exposed: 'buff',
  madness_episode: 'buff',
  frenzy: 'counter',
  hunger: 'counter',
  glory: 'counter',
  lead_element: 'mode',
  druid_form: 'mode',
  combat_stance: 'mode',
} as const satisfies Readonly<Record<string, PlayerStateKind>>;
export type PlayerStateId = keyof typeof PLAYER_STATE_KIND_BY_ID;
export const PLAYER_STATE_IDS = Object.keys(PLAYER_STATE_KIND_BY_ID) as readonly PlayerStateId[];

/** Who owns an effect or projectile; decides the canon defaults below. */
export const EFFECT_OWNER_SIDES = ['player', 'enemy'] as const;
export type EffectOwnerSide = (typeof EFFECT_OWNER_SIDES)[number];

/**
 * Canon 4.4 / 8.5 / 8.6 – defaults of canon flags. Single projectiles or
 * effects may deviate only explicitly in their data.
 */
export const CANON_FLAG_DEFAULTS = {
  /** Player projectiles pass obstacles, enemy projectiles are blocked (Q20). */
  blockedByObstacles: { player: false, enemy: true },
  /** Enemy effects hit enemies only with this flag (canon 8.6). */
  hitsEnemies: false,
  /** Bosses and minibosses can be staggered unless their data says otherwise. */
  staggerable: true,
} as const satisfies {
  readonly blockedByObstacles: Readonly<Record<EffectOwnerSide, boolean>>;
  readonly hitsEnemies: boolean;
  readonly staggerable: boolean;
};

/**
 * Canon 8.3 / 8.6 – hard limits. These are binding canon rules, not tuning
 * values; caps win over multipliers. Times in seconds, speeds in u/s.
 */
export const COMBAT_CANON_LIMITS = {
  /** Cap of the combat modifier `damage_reduction`. */
  damageReductionCap: 0.4,
  /** Maximum slow on the player (−50 %). */
  playerSlowMax: 0.5,
  /** Pull on the player, per source and as the sum of all pulls. */
  playerPullMaxSpeed: 120,
  /** While slowed: pull sum at most this share of the current player speed. */
  playerPullMaxShareOfCurrentSpeed: 0.6,
  /** `dash_lock` (corruption drawbacks only). */
  dashLockMaxDuration: 3,
  dashLockMinTelegraph: 0.5,
  dashLockMinGap: 6,
  /** `untargetable` buff, per trigger (COMBAT 12.4). */
  untargetableMaxDuration: 1.5,
  /** Nesting depth of effect `children` (COMBAT 12.1). */
  effectChildMaxDepth: 3,
} as const;

/** ENEMY_BOSS_DESIGN 1.3 / GAME_DESIGN 9.5 – telegraph classes and their minimum duration (s). */
export const TELEGRAPH_MIN_DURATION = {
  minor: 0.6,
  major: 1,
  critical: 1.5,
} as const;
export type TelegraphClass = keyof typeof TELEGRAPH_MIN_DURATION;
export const TELEGRAPH_CLASSES = Object.keys(TELEGRAPH_MIN_DURATION) as readonly TelegraphClass[];

/** Canon 8.3 – dash is a core mechanic of every class (Q6). */
export const DASH_RULES = {
  charges: 1,
  cooldown: 3,
  /** `cooldown_reduction` does not affect the dash (it is not an ability). */
  affectedByCooldownReduction: false,
} as const;
