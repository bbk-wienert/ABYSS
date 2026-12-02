import Phaser from 'phaser';
import type { DebugOptions } from '@/shared/contracts';

/** Logical resolution (docs/TECHNICAL_ARCHITECTURE.md 6.2). Same visible world for everyone. */
export const GAME_WIDTH = 1920;
export const GAME_HEIGHT = 1080;

/** `color.base.void` from ART_DIRECTION.md. */
export const BACKGROUND_COLOR = '#07060a';

/** Phaser configuration following docs/TECHNICAL_ARCHITECTURE.md 6.2. */
export function createGameConfig(
  parent: HTMLElement,
  scenes: readonly Phaser.Scene[],
  debug: DebugOptions,
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: BACKGROUND_COLOR,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: debug.isEnabled,
      },
    },
    render: {
      powerPreference: 'high-performance',
      // ART_DIRECTION.md 2.2: pixel art, nearest-neighbour filtering.
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },
    input: {
      gamepad: false,
    },
    disableContextMenu: true,
    banner: false,
    scene: [...scenes],
  };
}
