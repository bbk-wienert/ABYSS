import Phaser from 'phaser';
import type { CreateGame, GameHandle } from '@/shared/contracts';
import { createGameConfig, MAX_RENDER_SCALE } from './config';
import { startCommandRouter, type WarnFn } from './core/commandRouter';
import { createGameContext } from './core/gameContext';
import { attachRenderScaler, measureRenderLayout } from './core/renderScaler';
import { createRunController, wakeLoop } from './core/runController';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { PreloadScene } from './scenes/PreloadScene';

/** Ignored commands are only reported in development builds (docs/TECHNICAL_ARCHITECTURE.md 8.2). */
const warnInDev: WarnFn = import.meta.env.DEV
  ? (message) => {
      console.warn(message);
    }
  : () => undefined;

/**
 * Creates the one Phaser instance (contract: shared/contracts/gameContract.ts).
 * Errors are thrown; the bridge reports them.
 */
export const createGame: CreateGame = (options) => {
  const initialLayout = measureRenderLayout(options.parent, MAX_RENDER_SCALE);
  const context = createGameContext(options, initialLayout);
  const gameScene = new GameScene(context);
  const scenes = [new BootScene(context), new PreloadScene(context), gameScene];
  const game = new Phaser.Game(createGameConfig(options.parent, scenes, options.debug, initialLayout));
  game.sound.volume = options.settings.audio.masterVolume;
  const detachScaler = attachRenderScaler(
    {
      game,
      parent: options.parent,
      maxK: MAX_RENDER_SCALE,
      onLayout(layout) {
        context.render.layout = layout;
        if (gameScene.sys.isActive() || gameScene.sys.isPaused()) {
          gameScene.applyRenderLayout(layout);
        }
      },
      onRedrawNeeded() {
        // The resized canvas is blank; while paused, draw the frozen scene once.
        if (context.session.phase === 'paused') {
          game.step(performance.now(), 0);
        }
      },
    },
    initialLayout,
  );
  const stopRouter = startCommandRouter(options.bus, createRunController(game, gameScene, context), warnInDev);

  let isDestroyed = false;
  const handle: GameHandle = {
    destroy() {
      if (isDestroyed) {
        return;
      }
      isDestroyed = true;
      stopRouter();
      detachScaler();
      // Phaser destroys on the next loop step, so a sleeping loop must be woken.
      wakeLoop(game);
      game.destroy(true);
    },
  };
  return handle;
};
