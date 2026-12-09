import type Phaser from 'phaser';
import type { MoveInput } from '../systems/movement';

/**
 * Canon 2.2 / docs/TECHNICAL_ARCHITECTURE.md 13.2 – technical cap of active
 * enemies; the stress test never spawns more.
 */
export const MAX_STRESS_ENEMIES = 300;

/** Keys read by the GameScene. Key bindings become settings in a later milestone. */
export interface MovementKeys {
  readonly up: Phaser.Input.Keyboard.Key;
  readonly down: Phaser.Input.Keyboard.Key;
  readonly left: Phaser.Input.Keyboard.Key;
  readonly right: Phaser.Input.Keyboard.Key;
  readonly upAlt: Phaser.Input.Keyboard.Key;
  readonly downAlt: Phaser.Input.Keyboard.Key;
  readonly leftAlt: Phaser.Input.Keyboard.Key;
  readonly rightAlt: Phaser.Input.Keyboard.Key;
  readonly pause: Phaser.Input.Keyboard.Key;
  /** `dash` (GAME_DESIGN: default Space). */
  readonly dash: Phaser.Input.Keyboard.Key;
  /** Ultimate (default Q); the class ability is the right mouse button. */
  readonly ultimate: Phaser.Input.Keyboard.Key;
  /** Mute toggle (default M, AUDIO 9.1) – handled by the app. */
  readonly mute: Phaser.Input.Keyboard.Key;
}

/** Copies the pressed state of WASD and arrow keys into `out` (no allocation). */
export function readMovementKeys(keys: MovementKeys, out: MoveInput): void {
  out.up = keys.up.isDown || keys.upAlt.isDown;
  out.down = keys.down.isDown || keys.downAlt.isDown;
  out.left = keys.left.isDown || keys.leftAlt.isDown;
  out.right = keys.right.isDown || keys.rightAlt.isDown;
}
