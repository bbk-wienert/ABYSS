import Phaser from 'phaser';
import { ART_PIXEL_SIZE } from '@/shared/canon';

/**
 * Keys of textures generated at runtime by the BootScene (placeholders until
 * the art atlases deliver a frame). Like atlas frames they are drawn in
 * **art pixels** (1 texel = 1 art pixel) and displayed with
 * `setScale(ART_PIXEL_SIZE)` (TA 17.1).
 */
export const PLACEHOLDER_TEXTURE_KEYS = {
  player: 'placeholder_player',
  enemy: 'placeholder_enemy',
  projectile: 'placeholder_projectile',
  essence: 'placeholder_pickup_essence',
  healVial: 'placeholder_pickup_heal_vial',
  sparkLure: 'placeholder_pickup_spark_lure',
  lightshard: 'placeholder_pickup_lightshard',
} as const;

/** Radius of the generic enemy disc in u; instances are scaled to their EnemyDef radius. */
export const PLACEHOLDER_ENEMY_RADIUS_U = 18;

/** Colours from the ART_DIRECTION.md base palette. */
const COLORS = {
  black: 0x0b0a0e,
  bone100: 0xe8e0cf,
  spark: 0xf4eee2,
  violet400: 0x8250ae,
  ember: 0xf2a541,
  violet300: 0xa77fcf,
  rot400: 0x6f8a4a,
} as const;

/** Draws an outlined disc of `radius` art pixels into a texture with an even edge length. */
function generateDisc(
  graphics: Phaser.GameObjects.Graphics,
  key: string,
  radius: number,
  fill: number,
  core: number | null,
): void {
  const size = (radius + 1) * 2;
  const center = size / 2;
  graphics.clear();
  graphics.fillStyle(COLORS.black, 1).fillCircle(center, center, radius + 1);
  graphics.fillStyle(fill, 1).fillCircle(center, center, radius);
  if (core !== null) {
    graphics.fillStyle(core, 1).fillCircle(center, center, Math.max(1, Math.round(radius * 0.35)));
  }
  graphics.generateTexture(key, size, size);
}

/** Draws an outlined diamond (lightshard) of `radius` art pixels. */
function generateDiamond(graphics: Phaser.GameObjects.Graphics, key: string, radius: number, fill: number): void {
  const size = (radius + 1) * 2;
  const c = size / 2;
  graphics.clear();
  graphics.fillStyle(COLORS.black, 1);
  graphics.fillTriangle(c, 0, size, c, 0, c).fillTriangle(c, size, size, c, 0, c);
  graphics.fillStyle(fill, 1);
  graphics.fillTriangle(c, 1, size - 1, c, 1, c).fillTriangle(c, size - 1, size - 1, c, 1, c);
  graphics.generateTexture(key, size, size);
}

/**
 * Generates all placeholder textures. Must run once before any scene uses
 * them; calling it again redraws the existing textures (WebGL context restore).
 */
export function generatePlaceholderTextures(scene: Phaser.Scene, playerRadiusU: number): void {
  const graphics = scene.make.graphics({}, false);
  try {
    // Player: bone-white disc with a dark outline and a bright spark core.
    generateDisc(
      graphics,
      PLACEHOLDER_TEXTURE_KEYS.player,
      Math.max(1, Math.round(playerRadiusU / ART_PIXEL_SIZE)),
      COLORS.bone100,
      COLORS.spark,
    );
    // Enemy: violet disc with outline.
    generateDisc(
      graphics,
      PLACEHOLDER_TEXTURE_KEYS.enemy,
      Math.round(PLACEHOLDER_ENEMY_RADIUS_U / ART_PIXEL_SIZE),
      COLORS.violet400,
      null,
    );
    // Projectile: small ember dot.
    generateDisc(graphics, PLACEHOLDER_TEXTURE_KEYS.projectile, 2, COLORS.ember, COLORS.spark);
    // Pickups (until the core atlas delivers `pickup_*` frames).
    generateDisc(graphics, PLACEHOLDER_TEXTURE_KEYS.essence, 2, COLORS.violet300, COLORS.spark);
    generateDisc(graphics, PLACEHOLDER_TEXTURE_KEYS.healVial, 3, COLORS.rot400, COLORS.bone100);
    generateDisc(graphics, PLACEHOLDER_TEXTURE_KEYS.sparkLure, 3, COLORS.ember, COLORS.spark);
    generateDiamond(graphics, PLACEHOLDER_TEXTURE_KEYS.lightshard, 3, COLORS.spark);
  } finally {
    graphics.destroy();
  }
}
