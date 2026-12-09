import { DASH_RULES, PLAYER_BASE_MOVE_SPEED } from '@/shared/canon';
import type { SoundRef } from '@/shared/content';
import type { ScreenShakeRules } from '@/shared/contracts';

/**
 * Technical player constants that are not part of the content bundle.
 * Units: world units u and u/s (canon 8.1), times in game seconds.
 */
export interface PlayerConstants {
  /** Base movement speed in u/s (canon 8.1); multiplied by the `move_speed` attribute. */
  readonly baseMoveSpeed: number;
  /** Collision radius of the player in u. */
  readonly radius: number;
  /**
   * M1 placeholder for the HUD until the level curve of PROGRESSION_SYSTEM.md
   * is implemented.
   */
  readonly placeholderXpToNextLevel: number;
  /** Dash (COMBAT_SYSTEM.md 8.3). Charges and cooldown come from the canon. */
  readonly dash: PlayerDashConstants;
}

export interface PlayerDashConstants {
  readonly charges: number;
  readonly cooldownSeconds: number;
  readonly durationSeconds: number;
  /** Distance in u; does not scale with `move_speed`. */
  readonly distance: number;
  readonly invulnerableSeconds: number;
  readonly inputBufferSeconds: number;
}

export const playerConstants: PlayerConstants = {
  baseMoveSpeed: PLAYER_BASE_MOVE_SPEED,
  radius: 18,
  placeholderXpToNextLevel: 10,
  dash: {
    charges: DASH_RULES.charges,
    cooldownSeconds: DASH_RULES.cooldown,
    // COMBAT 8.3 start values: 160 u in 0.2 s (800 u/s), 0.25 s I-frames, 0.15 s buffer.
    durationSeconds: 0.2,
    distance: 160,
    invulnerableSeconds: 0.25,
    inputBufferSeconds: 0.15,
  },
};

/**
 * Sound cues of player actions (AUDIO_DESIGN.md 6.4; patches in
 * src/data/audio/soundPatches.ts). `dashReady` is only sent when the setting
 * `audio.dashReadyCue` is on (TA 17.3).
 */
export interface PlayerSounds {
  readonly dash: SoundRef;
  readonly dashReady: SoundRef;
  /** C3: player hits on enemies (bundled per frame by the cue collector). */
  readonly impact: SoundRef;
  readonly impactCrit: SoundRef;
  /** C3: essence pickup by orb size (PROGRESSION 2.1 sizes). */
  readonly pickupEssence: { readonly small: SoundRef; readonly medium: SoundRef; readonly large: SoundRef };
  /** C3: a level-up or chest offer opens. */
  readonly levelUp: SoundRef;
}

export const playerSounds: PlayerSounds = {
  dash: 'sound:sfx_player_dash',
  dashReady: 'sound:sfx_player_dash_ready',
  impact: 'sound:sfx_impact_physical',
  impactCrit: 'sound:sfx_impact_crit',
  pickupEssence: {
    small: 'sound:sfx_pickup_essence_small',
    medium: 'sound:sfx_pickup_essence_medium',
    large: 'sound:sfx_pickup_essence_large',
  },
  levelUp: 'sound:sfx_progression_level_up',
};

/**
 * COMBAT 11.3 trauma model (TA 17.7, A4 proposal): trauma per source and
 * shake class, player hits by lost health share, decay, maximum offset in u
 * at 100 % `gameplay.screenShake`, throttle per key. Runs in game time.
 */
export const screenShakeRules: ScreenShakeRules = {
  traumaByClass: {
    player_weapon: { light: 0, medium: 0, heavy: 0.1 },
    enemy_attack: { light: 0.1, medium: 0.3, heavy: 0.6 },
  },
  // `referenceShare` 0.1 is a proposal (A4 report).
  playerHit: { trauma: 0.25, referenceShare: 0.1, maxTrauma: 0.5 },
  decayPerSecond: 1.5,
  maxOffset: 8,
  minIntervalPerKey: 0.3,
};

/**
 * Canon 8.4 path resources and spark (start values). Owned by the run core
 * until the class system (I1) takes them over. Gains are multiplied by
 * `1 + resource_gain` (resolve, resonance) and `1 + spark_gain` (spark).
 */
export interface PathResourceRules {
  readonly max: number;
  readonly resolve: {
    readonly perWeaponHit: number;
    readonly hitGainCapPerSecond: number;
    readonly perHitTaken: number;
    readonly perKill: number;
    /** Seconds without a dealt hit before the decay starts. */
    readonly decayDelay: number;
    readonly decayPerSecond: number;
  };
  readonly resonance: {
    /** Physical hit within `switchWindow` s after a magical one (or vice versa). */
    readonly switchGain: number;
    readonly switchWindow: number;
    readonly switchGainCapPerSecond: number;
    readonly hybridGain: number;
    readonly hybridGainCapPerSecond: number;
    /** Seconds without a gain before the decay starts. */
    readonly decayDelay: number;
    readonly decayPerSecond: number;
  };
  /** Union: at full resonance (canon 8.4 `attunement`). */
  readonly attunement: {
    readonly duration: number;
    readonly damageBonus: number;
    readonly attackSpeedBonus: number;
  };
  readonly spark: {
    readonly perNormalKill: number;
    readonly perElite: number;
    readonly perMiniboss: number;
  };
}

export const pathResourceRules: PathResourceRules = {
  max: 100,
  resolve: { perWeaponHit: 1, hitGainCapPerSecond: 8, perHitTaken: 3, perKill: 1, decayDelay: 3, decayPerSecond: 10 },
  resonance: {
    switchGain: 4,
    switchWindow: 1.5,
    switchGainCapPerSecond: 10,
    hybridGain: 2,
    hybridGainCapPerSecond: 6,
    decayDelay: 4,
    decayPerSecond: 5,
  },
  attunement: { duration: 6, damageBonus: 0.15, attackSpeedBonus: 0.15 },
  spark: { perNormalKill: 0.5, perElite: 10, perMiniboss: 25 },
};

/**
 * Presentation of a run (C3): damage numbers, pickups and the interim run
 * end. Colours from the ART_DIRECTION.md palette.
 */
export interface RunPresentation {
  readonly damageNumbers: {
    /** `reduced` mode: non-crit hits from this amount on are shown (crits and player damage always). */
    readonly reducedMinAmount: number;
    /** Font size in u at scale 1 (kind scale from the combat feed). */
    readonly fontSize: number;
    /** Rise over the lifetime in u. */
    readonly rise: number;
    readonly colors: { readonly hit: string; readonly crit: string; readonly dot: string; readonly player: string };
  };
  readonly pickups: {
    /** Pool size of essence orbs and other pickups (merging keeps essence below it). */
    readonly capacity: number;
    /** Spread of several orbs of one kill in u. */
    readonly scatter: number;
    /** Pickup animation rate (visual only). */
    readonly animationFps: number;
  };
}

export const runPresentation: RunPresentation = {
  damageNumbers: {
    reducedMinAmount: 100,
    fontSize: 21,
    rise: 36,
    colors: { hit: '#e8e0cf', crit: '#f2a541', dot: '#b8b4c8', player: '#ff2b2b' },
  },
  pickups: { capacity: 512, scatter: 18, animationFps: 8 },
};

/**
 * TODO(G2): until the region guardian and the boss exist, a run ends as
 * `victory` when the wave timeline reaches its boss event, at the latest
 * after `fallbackVictorySeconds` of game time.
 */
export const interimRunEnd = { fallbackVictorySeconds: 600 } as const;
