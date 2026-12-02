import Phaser from 'phaser';

/** Keys of textures generated at runtime by the BootScene (M1 placeholders). */
export const PLACEHOLDER_TEXTURE_KEYS = {
  player: 'placeholder_player',
  enemy: 'placeholder_enemy',
} as const;

/** Radius of the generic enemy texture; instances are scaled to their EnemyDef radius. */
export const PLACEHOLDER_ENEMY_TEXTURE_RADIUS = 16;

/** Colours from the ART_DIRECTION.md base palette. */
const COLORS = {
  black: 0x0b0a0e,
  bone100: 0xe8e0cf,
  spark: 0xf4eee2,
  violet400: 0x8250ae,
} as const;

/** Generates all placeholder textures. Must run once before any scene uses them. */
export function generatePlaceholderTextures(scene: Phaser.Scene, playerRadius: number): void {
  const graphics = scene.make.graphics({}, false);
  try {
    // Player: bone-white disc with a dark outline and a bright spark core.
    const playerSize = playerRadius * 2 + 4;
    const playerCenter = playerSize / 2;
    graphics.clear();
    graphics.fillStyle(COLORS.black, 1).fillCircle(playerCenter, playerCenter, playerRadius + 2);
    graphics.fillStyle(COLORS.bone100, 1).fillCircle(playerCenter, playerCenter, playerRadius);
    graphics.fillStyle(COLORS.spark, 1).fillCircle(playerCenter, playerCenter, playerRadius * 0.35);
    graphics.generateTexture(PLACEHOLDER_TEXTURE_KEYS.player, playerSize, playerSize);

    // Enemy: violet disc with outline.
    const enemyRadius = PLACEHOLDER_ENEMY_TEXTURE_RADIUS;
    const enemySize = enemyRadius * 2 + 4;
    const enemyCenter = enemySize / 2;
    graphics.clear();
    graphics.fillStyle(COLORS.black, 1).fillCircle(enemyCenter, enemyCenter, enemyRadius + 2);
    graphics.fillStyle(COLORS.violet400, 1).fillCircle(enemyCenter, enemyCenter, enemyRadius);
    graphics.generateTexture(PLACEHOLDER_TEXTURE_KEYS.enemy, enemySize, enemySize);
  } finally {
    graphics.destroy();
  }
}
