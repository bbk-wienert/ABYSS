import type Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import type { RunController } from './commandRouter';
import type { GameContext } from './gameContext';
import { SCENE_KEYS } from './sceneKeys';

/**
 * Wakes the game loop if it was put to sleep. Must not be called before the
 * loop was started once (Phaser starts it after the texture manager is ready).
 * The delta is reset so the first frame after waking does not report the
 * whole sleep as one long frame (GameClock, `maxFrameTimeMs`).
 */
export function wakeLoop(game: Phaser.Game): void {
  if (game.loop.started && !game.loop.running) {
    game.loop.wake();
    game.loop.resetDelta();
  }
}

/**
 * Puts the game loop to sleep (menus, pause – TA 6.4, PERF P-L2). The canvas
 * keeps showing the last frame.
 */
export function sleepLoop(game: Phaser.Game): void {
  if (game.loop.running) {
    game.loop.sleep();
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
  refreshRenderLayout: () => void,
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
      sleepLoop(game);
    },
    canResume: () => !context.session.isContextLost && !gameScene.hasOpenChoice,
    hasOpenOffer: () => gameScene.hasOpenOffer,
    hasOpenSpecialization: () => gameScene.hasOpenSpecialization,
    chooseLevelUp(answer) {
      gameScene.answerChoice(answer);
    },
    chooseSpecialization(answer) {
      gameScene.answerChoice(answer);
    },
    applySettings(settings) {
      context.settings = settings;
      // Audio is not used in M1; the master volume is already applied globally.
      game.sound.volume = settings.audio.masterVolume;
      gameScene.applySettings(settings);
      // `graphics.renderQuality` may have changed the k cap.
      refreshRenderLayout();
    },
  };
}
