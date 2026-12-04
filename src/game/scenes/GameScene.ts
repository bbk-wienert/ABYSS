import Phaser from 'phaser';
import { playerConstants } from '@/data';
import type { PauseReason } from '@/shared/events';
import type { RunOutcome, RunSetup, RunState, Settings } from '@/shared/state';
import { createRng } from '@/shared/utils';
import { MAX_PHYSICS_SUBSTEP_SECONDS } from '../config';
import { createGameErrorPayload } from '../core/gameErrors';
import type { GameContext } from '../core/gameContext';
import { PixelSnapper } from '../core/pixelSnapper';
import { sleepLoop, wakeLoop } from '../core/runController';
import { SCENE_KEYS } from '../core/sceneKeys';
import { PlayerAvatar } from '../objects/player/PlayerAvatar';
import { StressEnemyPool } from '../objects/StressEnemyPool';
import { createRegionMap } from '../objects/world/regionMap';
import { loadedGroup } from '../assets/spriteFrames';
import { substepCount } from '../systems/frameTime';
import { GameClock } from '../systems/gameClock';
import { HudReporter } from '../systems/hudReporter';
import { computeMoveDirection, createMoveInput, createWorldBounds, type MutableVector2 } from '../systems/movement';
import { PerfSampler } from '../systems/perfSampler';
import { baseAttributeValue, resolveMoveSpeed } from '../systems/playerStats';
import { cameraCenterOnAxis, VIEW_HEIGHT, VIEW_WIDTH, type RenderLayout } from '../systems/renderScale';
import { createRunState, createRunSummary } from '../systems/runLifecycle';
import { MAX_STRESS_ENEMIES, readMovementKeys, type MovementKeys } from './gameInput';

/**
 * Core play field (M2 C1): player with movement and dash, obstacles with Arcade
 * collisions, camera on the screen pixel grid, GameClock as the only time
 * source (time scale, hit-stop, pause), throttled HUD/perf reporting and the
 * realistic stress test. Started per run by the run controller with a RunSetup.
 */
export class GameScene extends Phaser.Scene {
  private readonly context: GameContext;
  /** The single time source for game logic (TA 17.4). */
  readonly clock = new GameClock();
  private readonly hudReporter = new HudReporter();
  private readonly perfSampler = new PerfSampler();
  // Reused per-frame work objects.
  private readonly moveInput = createMoveInput();
  private readonly moveDirection: MutableVector2 = { x: 0, y: 0 };

  private setup: RunSetup | null = null;
  private runState: RunState | null = null;
  private keys: MovementKeys | null = null;
  private player: PlayerAvatar | null = null;
  private stressPool: StressEnemyPool | null = null;
  private snapper: PixelSnapper | null = null;
  private worldWidth = 0;
  private worldHeight = 0;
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

  override update(time: number): void {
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
    // Unsmoothed frame time (PERF P-M2); the GameClock clamps and scales it.
    const rawDeltaMs = this.game.loop.rawDelta;
    const dt = this.clock.advance(rawDeltaMs);
    runState.elapsedSeconds = this.clock.now;

    readMovementKeys(keys, this.moveInput);
    computeMoveDirection(this.moveInput, this.moveDirection);
    if (Phaser.Input.Keyboard.JustDown(keys.dash)) {
      player.pressDash(this.moveDirection.x, this.moveDirection.y);
    }
    player.step(dt, this.moveDirection.x, this.moveDirection.y, this.moveSpeed);
    this.stressPool?.update(dt);
    this.stepPhysics(time, dt);
    player.updateVisuals();
    this.updateCamera();

    this.reportHud(dt, runState);
    this.reportPerf(rawDeltaMs);
  }

  /** New canvas size / k (render scaler): camera zoom k / 3 and the pixel grid. */
  applyRenderLayout(layout: RenderLayout): void {
    if (this.player === null) {
      return;
    }
    this.cameras.main.setSize(layout.canvasWidth, layout.canvasHeight).setZoom(layout.zoom);
    this.snapper?.setStep(layout.screenPixelSize);
    this.updateCamera();
  }

  /** Settings that affect the running game (`settingsChanged`). */
  applySettings(settings: Settings): void {
    this.clock.setHitStopEnabled(settings.gameplay.hitStop);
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
    this.clock.pause();
    this.scene.pause();
    this.context.bus.emit('gamePaused', { reason });
    // The canvas keeps the last frame; no CPU/GPU work while paused (PERF P-L2).
    sleepLoop(this.game);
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
    wakeLoop(this.game);
    this.clock.resume();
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
    const { worldWidth, worldHeight } = region;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    const rng = createRng(setup.seed);

    this.clock.reset();
    this.applySettings(this.context.settings);
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    const startX = worldWidth / 2;
    const startY = worldHeight / 2;
    const { obstacles } = createRegionMap(this, region.id, worldWidth, worldHeight, startX, startY, rng);
    const player = new PlayerAvatar(this, {
      classId: setup.classId,
      x: startX,
      y: startY,
      radius: playerConstants.radius,
      dash: playerConstants.dash,
    });
    this.player = player;
    this.physics.add.collider(player.sprite, obstacles.group);

    this.keys = this.createKeys();
    this.game.events.on(Phaser.Core.Events.BLUR, this.handleFocusLost, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.handleFocusLost, this);

    const stressCount = Math.min(Math.max(0, Math.floor(this.context.debug.stressEnemyCount)), MAX_STRESS_ENEMIES);
    if (stressCount > 0) {
      const enemyId = region.enemyIds[0];
      if (enemyId === undefined) {
        throw new Error(`Region "${region.id}" has no enemy for the stress test`);
      }
      this.stressPool = new StressEnemyPool(this, {
        enemy: content.get('enemy', enemyId),
        enemyCount: stressCount,
        rng,
        worldWidth,
        worldHeight,
        spawnBounds: createWorldBounds(worldWidth, worldHeight, 0),
        target: player.sprite,
        obstacles: obstacles.group,
        isTargetIntangible: () => player.isDashing,
        projectileFrame: stressProjectileFrame(this),
      });
    }

    const layout = this.context.render.layout;
    const snapper = new PixelSnapper(this.game, layout.screenPixelSize);
    snapper.track(player.sprite);
    if (this.stressPool !== null) {
      snapper.trackGroup(this.stressPool.enemies);
      snapper.trackGroup(this.stressPool.projectiles);
    }
    this.snapper = snapper;
    this.applyRenderLayout(layout);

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
      dash: keyboard.addKey(codes.SPACE),
    };
  }

  /**
   * Advances Arcade physics by `dt` game seconds (customUpdate). Long frames are
   * split into substeps so fast bodies (dash) cannot tunnel through obstacles.
   */
  private stepPhysics(time: number, dt: number): void {
    const steps = substepCount(dt, MAX_PHYSICS_SUBSTEP_SECONDS);
    if (steps === 0) {
      return;
    }
    const world = this.physics.world;
    const stepMs = (dt / steps) * 1000;
    for (let index = 0; index < steps; index += 1) {
      world.update(time, stepMs);
      world.postUpdate();
    }
  }

  /** Camera centre follows the player, clamped to the world and snapped to screen pixels. */
  private updateCamera(): void {
    const player = this.player;
    if (player === null) {
      return;
    }
    const step = this.context.render.layout.screenPixelSize;
    this.cameras.main.centerOn(
      cameraCenterOnAxis(player.x, this.worldWidth, VIEW_WIDTH, step),
      cameraCenterOnAxis(player.y, this.worldHeight, VIEW_HEIGHT, step),
    );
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
      maxFrameTimeMs: this.perfSampler.maxFrameTimeMs,
      activeEnemies: this.stressPool?.activeCount ?? 0,
      activeProjectiles: this.stressPool?.activeProjectiles ?? 0,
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
    this.snapper?.destroy();
    this.snapper = null;
    this.stressPool?.destroy();
    this.stressPool = null;
    this.player = null;
    this.keys = null;
    this.runState = null;
    this.setup = null;
  }
}

/** Art frame for stress projectiles (physical orb) when the weapons atlas is loaded. */
function stressProjectileFrame(scene: Phaser.Scene): { atlas: string; frame: string } | undefined {
  const group = loadedGroup(scene.textures, 'proj_player_orb_physical');
  const frame = group?.frames[0];
  return group === undefined || frame === undefined ? undefined : { atlas: group.atlas, frame };
}
