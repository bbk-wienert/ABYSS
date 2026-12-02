import type Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import type { RunController } from './commandRouter';
import type { GameContext } from './gameContext';
import { SCENE_KEYS } from './sceneKeys';

/**
 * Wakes the game loop if it was put to sleep. Must not be called before the
 * loop was started once (Phaser starts it after the texture manager is ready).
 */
export function wakeLoop(game: Phaser.Game): void {
  if (game.loop.started && !game.loop.running) {
    game.loop.wake();
  }
}

/**
 * Phaser implementation of the command router's controller. State checks
 * happen in the router; this object only executes.
 */
export function createRunController(
  game: Phaser.Game,
  gameScene: GameScene,
  context: GameContext,
): RunController {
  return {
    getPhase: () => context.session.phase,
    isReady: () => context.session.isReady,
    startRun(setup) {
      // Set synchronously so a second startRun before GameScene.create is ignored.
      context.session.phase = 'running';
      wakeLoop(game);
      game.scene.start(SCENE_KEYS.game, setup);
    },
    pauseRun(reason) {
      gameScene.pauseRun(reason);
    },
    resumeRun() {
      gameScene.resumeRun();
    },
    abandonRun() {
      gameScene.endRun('abandoned');
      // Menus need no game loop (docs/TECHNICAL_ARCHITECTURE.md 6.4).
      game.loop.sleep();
    },
    applySettings(settings) {
      context.settings = settings;
      // Audio is not used in M1; the master volume is already applied globally.
      game.sound.volume = settings.audio.masterVolume;
    },
  };
}
