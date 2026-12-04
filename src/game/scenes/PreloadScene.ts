import Phaser from 'phaser';
import { assertNever } from '@/shared/utils';
import { ART_ATLASES } from '../assets/artAtlases';
import { ASSET_MANIFEST, findManifestEntry, type AssetManifestEntry } from '../assets/assetManifest';
import type { GameContext } from '../core/gameContext';
import { SCENE_KEYS } from '../core/sceneKeys';
import { createRateLimiter } from '../systems/rateLimiter';

/** docs/TECHNICAL_ARCHITECTURE.md 9.2 – `loadProgress` at most 10 Hz. */
const LOAD_PROGRESS_MAX_HZ = 10;

/**
 * Loads every asset from the manifest, reports progress and load errors, sends
 * `gameReady` and then stops itself and puts the game loop to sleep until a run
 * starts (6.4).
 */
export class PreloadScene extends Phaser.Scene {
  private readonly context: GameContext;
  private readonly progressLimiter = createRateLimiter(LOAD_PROGRESS_MAX_HZ);
  private hasFatalError = false;

  constructor(context: GameContext) {
    super({ key: SCENE_KEYS.preload });
    this.context = context;
  }

  preload(): void {
    this.hasFatalError = false;
    this.progressLimiter.reset();
    this.load.on(Phaser.Loader.Events.PROGRESS, this.handleProgress, this);
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, this.handleFileError, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    for (const entry of ASSET_MANIFEST) {
      this.queueAsset(entry);
    }
    // Art atlases are optional: missing files fall back to the placeholder textures.
    for (const atlas of ART_ATLASES) {
      this.load.atlas(atlas.key, atlas.png, atlas.json);
    }
  }

  create(): void {
    // Completion is always reported, independent of the rate limit.
    this.context.bus.emit('loadProgress', { progress: 1 });
    this.context.bus.emit('sceneReady', { sceneKey: SCENE_KEYS.preload });
    if (this.hasFatalError) {
      // The app shows the error screen and destroys the game; no gameReady.
      return;
    }
    this.context.session.isReady = true;
    this.context.bus.emit('gameReady');
    this.scene.stop();
    // Menus need no game loop (6.4); the run controller wakes it on startRun.
    this.game.loop.sleep();
  }

  private queueAsset(entry: AssetManifestEntry): void {
    switch (entry.type) {
      case 'image':
        this.load.image(entry.key, entry.url);
        return;
      case 'atlas':
        this.load.atlas(entry.key, entry.textureUrl, entry.atlasUrl);
        return;
      case 'audio':
        this.load.audio(entry.key, [...entry.urls]);
        return;
      default:
        assertNever(entry, 'asset entry');
    }
  }

  private handleProgress(progress: number): void {
    if (progress >= 1 || !this.progressLimiter.tryAcquire(performance.now())) {
      // 1.0 is sent once in create().
      return;
    }
    this.context.bus.emit('loadProgress', { progress });
  }

  private handleFileError(file: Phaser.Loader.File): void {
    const entry = findManifestEntry(file.key);
    const isArtAtlas = ART_ATLASES.some((atlas) => atlas.key === file.key);
    const isFatal = !isArtAtlas && (entry?.isRequired ?? true);
    const message = `Failed to load asset "${file.key}" (${file.type})`;
    if (!isFatal) {
      // Optional asset (art atlas, audio): placeholders / silence are used instead.
      console.warn(`[game] ${message}`);
      return;
    }
    this.hasFatalError = true;
    this.context.bus.emit('gameError', {
      kind: 'asset_load',
      message,
      isFatal: true,
      sceneKey: SCENE_KEYS.preload,
      assetKey: file.key,
    });
  }

  private handleShutdown(): void {
    this.load.off(Phaser.Loader.Events.PROGRESS, this.handleProgress, this);
    this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, this.handleFileError, this);
  }
}
