import type Phaser from 'phaser';

/** Grid spacing of the placeholder ground in px. */
const GRID_SPACING = 96;
const GRID_LINE_WIDTH = 2;
const BORDER_WIDTH = 6;

/** Colours from the ART_DIRECTION.md base palette. */
const COLORS = {
  ground: 0x16161c, // anthracite_900
  grid: 0x1f1f27, // anthracite_800
  border: 0x6e1018, // blood_700
} as const;

/**
 * Draws the placeholder play field once: dark ground, a subtle grid (so movement
 * is visible) and the world border. Static geometry, nothing is updated per frame.
 */
export function createWorldBackdrop(
  scene: Phaser.Scene,
  worldWidth: number,
  worldHeight: number,
): Phaser.GameObjects.Graphics {
  const graphics = scene.add.graphics();
  graphics.fillStyle(COLORS.ground, 1).fillRect(0, 0, worldWidth, worldHeight);
  graphics.fillStyle(COLORS.grid, 1);
  for (let x = 0; x < worldWidth; x += GRID_SPACING) {
    graphics.fillRect(x, 0, GRID_LINE_WIDTH, worldHeight);
  }
  for (let y = 0; y < worldHeight; y += GRID_SPACING) {
    graphics.fillRect(0, y, worldWidth, GRID_LINE_WIDTH);
  }
  graphics.lineStyle(BORDER_WIDTH, COLORS.border, 1).strokeRect(0, 0, worldWidth, worldHeight);
  return graphics;
}
