import { DASH_RULES, PLAYER_BASE_MOVE_SPEED } from '@/shared/canon';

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
 * Obstacle layout of the core world until regions define their own obstacles
 * (request to software-architect: obstacle layout in `RegionDef`). Obstacles
 * are placed from the run seed; with art atlases they are region props with
 * their collision footprint, otherwise placeholder blocks (`minSize`–`maxSize`). Sizes in u.
 */
export interface ObstacleLayoutConstants {
  /** Obstacles per 1000 × 1000 u of world area. */
  readonly densityPerMillionU2: number;
  readonly minSize: number;
  readonly maxSize: number;
  /** No obstacle within this distance of the player start. */
  readonly startClearRadius: number;
  /** Minimum gap between obstacles in u (keeps paths walkable). */
  readonly minGap: number;
  /** Placement attempts per obstacle before it is skipped. */
  readonly maxAttempts: number;
}

export const obstacleLayoutConstants: ObstacleLayoutConstants = {
  // About 10 obstacles in the visible 1920 × 1080 u.
  densityPerMillionU2: 5,
  minSize: 72,
  maxSize: 192,
  startClearRadius: 360,
  minGap: 96,
  maxAttempts: 12,
};
