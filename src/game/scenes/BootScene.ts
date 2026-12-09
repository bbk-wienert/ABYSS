import Phaser from 'phaser';
import { playerConstants } from '@/data';
import { generatePlaceholderTextures } from '../assets/placeholderTextures';
import { ContextLossGuard } from '../core/contextLoss';
import { createGameErrorPayload } from '../core/gameErrors';
import type { GameContext } from '../core/gameContext';
import { SCENE_KEYS } from '../core/sceneKeys';

/** What the BootScene needs from the running game for the context-loss handling. */
export interface ContextLossHooks {
  /** Pauses a running run with reason `focus_lost`. */
  pauseRun(): void;
  /** Called after `contextrestored` once the runtime textures are rebuilt (redraw the frozen frame). */
  redraw(): void;
}

/**
 * First scene: generates placeholder textures, registers the WebGL context-loss
 * handling (TA 11.2) for the lifetime of the game and starts the PreloadScene.
 */
export class BootScene extends Phaser.Scene {
  private readonly context: GameContext;
  private readonly hooks: ContextLossHooks;

  constructor(context: GameContext, hooks: ContextLossHooks) {
    super({ key: SCENE_KEYS.boot });
    this.context = context;
    this.hooks = hooks;
  }

  create(): void {
    try {
      this.registerContextLossHandler();
      generatePlaceholderTextures(this, playerConstants.radius);
    } catch (error) {
      this.context.bus.emit('gameError', createGameErrorPayload('scene', error, true, SCENE_KEYS.boot));
      return;
    }
    this.context.bus.emit('sceneReady', { sceneKey: SCENE_KEYS.boot });
    this.scene.start(SCENE_KEYS.preload);
  }

  private registerContextLossHandler(): void {
    const renderer = this.game.renderer;
    if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) {
      return;
    }
    const bus = this.context.bus;
    const hooks = this.hooks;
    const guard = new ContextLossGuard(this.context.session, {
      pauseRun: () => {
        hooks.pauseRun();
      },
      emitError: (isFatal) => {
        bus.emit('gameError', createGameErrorPayload('webgl_context_lost', new Error('WebGL context lost'), isFatal));
      },
      restoreGraphics: () => {
        // Atlas textures are re-uploaded by Phaser; generated ones are redrawn.
        generatePlaceholderTextures(this, playerConstants.radius);
        hooks.redraw();
      },
      setTimer: (callback, delayMs) => window.setTimeout(callback, delayMs),
      clearTimer: (handle) => {
        window.clearTimeout(handle);
      },
    });
    const handleLost = (): void => {
      guard.handleLost();
    };
    const handleRestored = (): void => {
      guard.handleRestored();
    };
    // Game-lifetime handlers: removed when the game is destroyed, not on scene shutdown.
    renderer.on(Phaser.Renderer.Events.LOSE_WEBGL, handleLost);
    renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, handleRestored);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      renderer.off(Phaser.Renderer.Events.LOSE_WEBGL, handleLost);
      renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, handleRestored);
      guard.dispose();
    });
  }
}
