/**
 * Technical player constants that are not part of the content bundle.
 * Units: px and px/s. The final values are owned by the specialists from M2 on.
 */
export interface PlayerConstants {
  /** Base movement speed in px/s; multiplied by the `move_speed` attribute. */
  readonly baseMoveSpeed: number;
  /** Visual / collision radius of the player placeholder in px. */
  readonly radius: number;
  /**
   * M1 placeholder for the HUD until the level curve of PROGRESSION_SYSTEM.md
   * is implemented.
   */
  readonly placeholderXpToNextLevel: number;
}

export const playerConstants: PlayerConstants = {
  // Assumption A1 in ENEMY_BOSS_DESIGN.md: player base speed 200 px/s.
  baseMoveSpeed: 200,
  radius: 18,
  placeholderXpToNextLevel: 10,
};
