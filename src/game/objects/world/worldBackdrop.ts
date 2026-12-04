import type Phaser from 'phaser';
import { ART_PIXEL_SIZE } from '@/shared/canon';

/**
 * Placeholder ground in u, aligned to the art raster (multiples of one art
 * pixel = 3 u), so lines stay whole screen pixels at every k.
 */
const GRID_SPACING = 32 * ART_PIXEL_SIZE;
const GRID_LINE_WIDTH = ART_PIXEL_SIZE;
const BORDER_WIDTH = 2 * ART_PIXEL_SIZE;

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
  graphics.setDepth(-2);
  graphics.fillStyle(COLORS.ground, 1).fillRect(0, 0, worldWidth, worldHeight);
  graphics.fillStyle(COLORS.grid, 1);
  for (let x = 0; x < worldWidth; x += GRID_SPACING) {
    graphics.fillRect(x, 0, GRID_LINE_WIDTH, worldHeight);
  }
  for (let y = 0; y < worldHeight; y += GRID_SPACING) {
    graphics.fillRect(0, y, worldWidth, GRID_LINE_WIDTH);
  }
  graphics.fillStyle(COLORS.border, 1);
  graphics.fillRect(0, 0, worldWidth, BORDER_WIDTH);
  graphics.fillRect(0, worldHeight - BORDER_WIDTH, worldWidth, BORDER_WIDTH);
  graphics.fillRect(0, 0, BORDER_WIDTH, worldHeight);
  graphics.fillRect(worldWidth - BORDER_WIDTH, 0, BORDER_WIDTH, worldHeight);
  return graphics;
}
