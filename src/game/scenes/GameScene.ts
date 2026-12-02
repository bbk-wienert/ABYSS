import Phaser from 'phaser';
import { playerConstants } from '@/data';
import type { PauseReason } from '@/shared/events';
import type { RunOutcome, RunSetup, RunState } from '@/shared/state';
import { createRng } from '@/shared/utils';
import { PLACEHOLDER_TEXTURE_KEYS } from '../assets/placeholderTextures';
import { createGameErrorPayload } from '../core/gameErrors';
import type { GameContext } from '../core/gameContext';
import { SCENE_KEYS } from '../core/sceneKeys';
import { StressEnemyPool } from '../objects/StressEnemyPool';
import { createWorldBackdrop } from '../objects/worldBackdrop';
import { toDeltaSeconds } from '../systems/frameTime';
import { HudReporter } from '../systems/hudReporter';
import {
  computeMoveDirection,
  createMoveInput,
  createWorldBounds,
  stepPosition,
  type MovementBounds,
  type MutableVector2,
} from '../systems/movement';
import { PerfSampler } from '../systems/perfSampler';
import { baseAttributeValue, resolveMoveSpeed } from '../systems/playerStats';
import { createRunState, createRunSummary } from '../systems/runLifecycle';
import { MAX_STRESS_ENEMIES, readMovementKeys, type MovementKeys } from './gameInput';

/**
 * M1 placeholder play field: player placeholder with WASD/arrow movement,
 * camera follow, run timer, throttled HUD/perf reporting, pause/resume and an
 * optional stress test. Started per run by the run controller with a RunSetup.
 */
export class GameScene extends Phaser.Scene {
  private readonly context: GameContext;
  private readonly hudReporter = new HudReporter();
  private readonly perfSampler = new PerfSampler();
  // Reused per-frame work objects.
  private readonly moveInput = createMoveInput();
  private readonly moveDirection: MutableVector2 = { x: 0, y: 0 };
  private readonly playerPosition: MutableVector2 = { x: 0, y: 0 };

  private setup: RunSetup | null = null;
  private runState: RunState | null = null;
  private keys: MovementKeys | null = null;
  private player: Phaser.GameObjects.Image | null = null;
  private stressPool: StressEnemyPool | null = null;
  private bounds: MovementBounds = createWorldBounds(0, 0, 0);
  private moveSpeed = 0;

  constructor(context: GameContext) {
    super({ key: SCENE_KEYS.game });
    this.context = context;
  }

  /** Receives the RunSetup passed to `scene.start('game', setup)`. */
  init(setup: RunSetup): void {
    this.setup = setup;
  }

  create(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    let runState: RunState;
    try {
      runState = this.buildRun();
    } catch (error) {
      this.context.bus.emit('gameError', createGameErrorPayload('scene', error, true, SCENE_KEYS.game));
      return;
    }
    this.runState = runState;
    this.context.bus.emit('sceneReady', { sceneKey: SCENE_KEYS.game });
    this.context.bus.emit('runStarted', { setup: runState.setup });
    this.reportHud(0, runState);
  }

  override update(_time: number, delta: number): void {
    const runState = this.runState;
    const keys = this.keys;
    const player = this.player;
    if (runState === null || keys === null || player === null) {
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(keys.pause)) {
      this.pauseRun('menu');
      return;
    }
    const deltaSeconds = toDeltaSeconds(delta);
    runState.elapsedSeconds += deltaSeconds;

    readMovementKeys(keys, this.moveInput);
    computeMoveDirection(this.moveInput, this.moveDirection);
    stepPosition(this.playerPosition, this.moveDirection, this.moveSpeed, deltaSeconds, this.bounds);
    player.setPosition(this.playerPosition.x, this.playerPosition.y);

    this.stressPool?.update(deltaSeconds, this.playerPosition.x, this.playerPosition.y);
    this.reportHud(deltaSeconds, runState);
    this.reportPerf(delta);
  }

  /** Pauses the running run (Esc, focus loss or `pauseGame`); React takes over the input. */
  pauseRun(reason: PauseReason): void {
    const session = this.context.session;
    if (session.phase !== 'running' || this.runState === null) {
      return;
    }
    session.phase = 'paused';
    this.runState.isPaused = true;
    const keyboard = this.input.keyboard;
    if (keyboard !== null) {
      keyboard.enabled = false;
      keyboard.disableGlobalCapture();
    }
    this.scene.pause();
    this.context.bus.emit('gamePaused', { reason });
  }

  /** Resumes a paused run (`resumeGame`); Phaser takes the input back. */
  resumeRun(): void {
    const session = this.context.session;
    if (session.phase !== 'paused' || this.runState === null) {
      return;
    }
    session.phase = 'running';
    this.runState.isPaused = false;
    const keyboard = this.input.keyboard;
    if (keyboard !== null) {
      // Keys pressed while React had the input must not leak into the run.
      keyboard.resetKeys();
      keyboard.enabled = true;
      keyboard.enableGlobalCapture();
    }
    this.scene.resume();
    this.context.bus.emit('gameResumed');
  }

  /** Ends the run, sends `runEnded` and stops this scene. */
  endRun(outcome: RunOutcome): void {
    const runState = this.runState;
    if (runState !== null) {
      this.context.bus.emit('runEnded', createRunSummary(runState, outcome));
    }
    this.context.session.phase = 'idle';
    this.scene.stop();
  }

  private buildRun(): RunState {
    const setup = this.setup;
    if (setup === null) {
      throw new Error('GameScene started without a RunSetup');
    }
    const content = this.context.content;
    // Validates the class ID early; class values are applied from the class milestone on.
    content.get('class', setup.classId);
    const region = content.get('region', setup.regionId);
    const maxHealth = baseAttributeValue(content.get('attribute', 'max_health'));
    this.moveSpeed = resolveMoveSpeed(playerConstants.baseMoveSpeed, content.get('attribute', 'move_speed'));
    this.bounds = createWorldBounds(region.worldWidth, region.worldHeight, playerConstants.radius);

    createWorldBackdrop(this, region.worldWidth, region.worldHeight);
    this.playerPosition.x = region.worldWidth / 2;
    this.playerPosition.y = region.worldHeight / 2;
    const player = this.add.image(this.playerPosition.x, this.playerPosition.y, PLACEHOLDER_TEXTURE_KEYS.player);
    player.setDepth(1);
    this.player = player;
    this.cameras.main.setBounds(0, 0, region.worldWidth, region.worldHeight).startFollow(player, true);

    this.keys = this.createKeys();
    this.game.events.on(Phaser.Core.Events.BLUR, this.handleFocusLost, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.handleFocusLost, this);

    const stressCount = Math.min(Math.max(0, Math.floor(this.context.debug.stressEnemyCount)), MAX_STRESS_ENEMIES);
    if (stressCount > 0) {
      const enemyId = region.enemyIds[0];
      if (enemyId === undefined) {
        throw new Error(`Region "${region.id}" has no enemy for the stress test`);
      }
      this.stressPool = new StressEnemyPool(
        this,
        content.get('enemy', enemyId),
        stressCount,
        createRng(setup.seed),
        createWorldBounds(region.worldWidth, region.worldHeight, 0),
        this.playerPosition.x,
        this.playerPosition.y,
      );
    }

    this.hudReporter.reset();
    this.perfSampler.reset();
    return createRunState(setup, maxHealth);
  }

  private createKeys(): MovementKeys {
    const keyboard = this.input.keyboard;
    if (keyboard === null) {
      throw new Error('Keyboard input is not available');
    }
    // A previous run may have ended while paused (input disabled).
    keyboard.enabled = true;
    keyboard.enableGlobalCapture();
    const codes = Phaser.Input.Keyboard.KeyCodes;
    return {
      up: keyboard.addKey(codes.W),
      down: keyboard.addKey(codes.S),
      left: keyboard.addKey(codes.A),
      right: keyboard.addKey(codes.D),
      upAlt: keyboard.addKey(codes.UP),
      downAlt: keyboard.addKey(codes.DOWN),
      leftAlt: keyboard.addKey(codes.LEFT),
      rightAlt: keyboard.addKey(codes.RIGHT),
      pause: keyboard.addKey(codes.ESC),
    };
  }

  private reportHud(deltaSeconds: number, runState: RunState): void {
    const snapshot = this.hudReporter.update(deltaSeconds, runState, playerConstants.placeholderXpToNextLevel);
    if (snapshot !== null) {
      this.context.bus.emit('hudUpdated', snapshot);
    }
  }

  private reportPerf(deltaMs: number): void {
    if (!this.context.debug.isEnabled && !this.context.settings.display.showFps) {
      return;
    }
    if (!this.perfSampler.sample(deltaMs)) {
      return;
    }
    this.context.bus.emit('perfStatsUpdated', {
      fps: this.perfSampler.fps,
      frameTimeMs: this.perfSampler.frameTimeMs,
      activeEnemies: this.stressPool?.activeCount ?? 0,
      activeProjectiles: 0,
      activeParticles: 0,
    });
  }

  private handleFocusLost(): void {
    this.pauseRun('focus_lost');
  }

  private handleShutdown(): void {
    this.game.events.off(Phaser.Core.Events.BLUR, this.handleFocusLost, this);
    this.game.events.off(Phaser.Core.Events.HIDDEN, this.handleFocusLost, this);
    const keyboard = this.input.keyboard;
    if (keyboard !== null) {
      // The keyboard plugin removes its keys itself, but not the global captures.
      keyboard.clearCaptures();
      keyboard.enabled = true;
      keyboard.enableGlobalCapture();
    }
    this.stressPool?.destroy();
    this.stressPool = null;
    this.player = null;
    this.keys = null;
    this.runState = null;
    this.setup = null;
  }
}
