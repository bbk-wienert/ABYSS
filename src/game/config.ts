import Phaser from 'phaser';
import type { DebugOptions } from '@/shared/contracts';
import type { RenderLayout } from './systems/renderScale';

/**
 * Cap for the backbuffer factor k (TA 17.1 "Leistungsgrenze", proposal 4).
 * Becomes the `render_quality` setting once it exists; the rest of the
 * magnification is done by integer CSS scaling.
 */
export const MAX_RENDER_SCALE = 4;

/**
 * Longest physics substep in s. Frames longer than this (slow frames, up to
 * the GameClock's 0.1 s cap) are split, so a dash (800 u/s) cannot tunnel
 * through obstacles.
 */
export const MAX_PHYSICS_SUBSTEP_SECONDS = 1 / 60;

/** `color.base.void` from ART_DIRECTION.md. */
export const BACKGROUND_COLOR = '#07060a';

/**
 * Phaser configuration following docs/TECHNICAL_ARCHITECTURE.md 6.2 and 17.1:
 * backbuffer 640·k × 360·k, `scale.mode: NONE` (the render scaler in
 * core/renderScaler.ts sizes and centres the canvas), nearest-neighbour
 * filtering. Rounding to screen pixels is done by the PixelSnapper and the
 * camera (Phaser's own `roundPixels` floors to whole world units and only
 * works at integer zoom, so it stays off).
 * Arcade physics is stepped manually with GameClock time (`customUpdate`).
 */
export function createGameConfig(
  parent: HTMLElement,
  scenes: readonly Phaser.Scene[],
  debug: DebugOptions,
  layout: RenderLayout,
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: layout.canvasWidth,
    height: layout.canvasHeight,
    backgroundColor: BACKGROUND_COLOR,
    scale: {
      mode: Phaser.Scale.NONE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        // Body outlines cost more than the whole simulation at 300 enemies, so the
        // stress test (`?debug=1&stress=N`) measures without them.
        debug: debug.isEnabled && debug.stressEnemyCount === 0,
        fixedStep: false,
        customUpdate: true,
      },
    },
    render: {
      powerPreference: 'high-performance',
      // ART_DIRECTION.md 2.2: pixel art, nearest-neighbour filtering.
      pixelArt: true,
      antialias: false,
      roundPixels: false,
    },
    input: {
      gamepad: false,
    },
    disableContextMenu: true,
    banner: false,
    scene: [...scenes],
  };
}
