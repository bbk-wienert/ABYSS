import Phaser from 'phaser';
import { playerConstants } from '@/data';
import { generatePlaceholderTextures } from '../assets/placeholderTextures';
import { createGameErrorPayload } from '../core/gameErrors';
import type { GameContext } from '../core/gameContext';
import { SCENE_KEYS } from '../core/sceneKeys';

/**
 * First scene: generates placeholder textures, registers the WebGL context-loss
 * handling for the lifetime of the game and starts the PreloadScene.
 */
export class BootScene extends Phaser.Scene {
  private readonly context: GameContext;

  constructor(context: GameContext) {
    super({ key: SCENE_KEYS.boot });
    this.context = context;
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
    const handleContextLost = (): void => {
      bus.emit(
        'gameError',
        createGameErrorPayload('webgl_context_lost', new Error('WebGL context lost'), true),
      );
    };
    // Game-lifetime handler: removed when the game is destroyed, not on scene shutdown.
    renderer.on(Phaser.Renderer.Events.LOSE_WEBGL, handleContextLost);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      renderer.off(Phaser.Renderer.Events.LOSE_WEBGL, handleContextLost);
    });
  }
}
