import Phaser from 'phaser';
import { playerConstants } from '@/data';
import { playerSounds } from '@/data/player';
import type { LevelUpChosenPayload, PauseReason, SpecializationChosenPayload } from '@/shared/events';
import type { RunOutcome, RunSetup, RunState, Settings } from '@/shared/state';
import { MAX_PHYSICS_SUBSTEP_SECONDS } from '../config';
import { ChoiceFlow, type ChoiceFlowPort } from '../core/choiceFlow';
import { createGameErrorPayload } from '../core/gameErrors';
import type { GameContext } from '../core/gameContext';
import { PixelSnapper } from '../core/pixelSnapper';
import { createFullRunSummary, RunReporter } from '../core/runReporter';
import { sleepLoop, wakeLoop } from '../core/runController';
import { RunSystems, streamRng } from '../core/runSystems';
import { SCENE_KEYS } from '../core/sceneKeys';
import { PlayerAvatar } from '../objects/player/PlayerAvatar';
import { createRegionMap, type GroundLayer } from '../objects/world/regionMap';
import { BeatClock } from '../systems/beatClock';
import { substepCount } from '../systems/frameTime';
import type { GameClock } from '../systems/gameClock';
import { computeMoveDirection, createMoveInput, type MutableVector2 } from '../systems/movement';
import { PerfSampler } from '../systems/perfSampler';
import { cameraCenterOnAxis, VIEW_HEIGHT, VIEW_WIDTH, type RenderLayout } from '../systems/renderScale';
import { createRunState, createRunSummary } from '../systems/runLifecycle';
import { MAX_STRESS_ENEMIES, readMovementKeys, type MovementKeys } from './gameInput';
import { RunViews } from './runViews';

/**
 * Play field of a run (M2 C3): player avatar with movement and dash, the run
 * systems (combat → magic → enemies → progression) on GameClock time, their
 * renderers, level-up/chest/specialization dialogs, HUD channels, screen
 * shake, region beat and the run end. Started per run by the run controller
 * with a RunSetup. Logic lives in `RunSystems`; this scene only feeds input
 * and draws.
 */
export class GameScene extends Phaser.Scene {
  private readonly context: GameContext;
  private readonly perfSampler = new PerfSampler();
  // Reused per-frame work objects.
  private readonly moveInput = createMoveInput();
  private readonly moveDirection: MutableVector2 = { x: 0, y: 0 };
  private readonly pointerWorld = new Phaser.Math.Vector2();

  private setup: RunSetup | null = null;
  private runState: RunState | null = null;
  private keys: MovementKeys | null = null;
  private player: PlayerAvatar | null = null;
  private systems: RunSystems | null = null;
  private views: RunViews | null = null;
  private reporter: RunReporter | null = null;
  private choices: ChoiceFlow | null = null;
  private snapper: PixelSnapper | null = null;
  private worldWidth = 0;
  private worldHeight = 0;
  private ground: GroundLayer | null = null;
  /** Region beat (TA 17.5); null when the region has no `beat`. */
  private beat: BeatClock | null = null;
  // Dash counters at the end of the previous frame (cue detection).
  private seenDashStarts = 0;
  private seenDashRecharges = 0;
  private rightButtonWasDown = false;

  constructor(context: GameContext) {
    super({ key: SCENE_KEYS.game });
    this.context = context;
  }

  /** The single time source for game logic (TA 17.4), shared through the context. */
  get clock(): GameClock {
    return this.context.clock;
  }

  /** A level-up, chest or specialization dialog waits for its answer. */
  get hasOpenChoice(): boolean {
    return this.choices?.isOpen ?? false;
  }

  get hasOpenOffer(): boolean {
    return this.choices?.openChoice?.type === 'upgrade';
  }

  get hasOpenSpecialization(): boolean {
    return this.choices?.openChoice?.type === 'specialization';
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
    this.reporter?.report(0, runState, this.clock.timeScale);
  }

  override update(time: number): void {
    const { runState, keys, player, systems } = this;
    if (runState === null || keys === null || player === null || systems === null) {
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(keys.pause)) {
      this.pauseRun('menu');
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(keys.mute)) {
      this.context.bus.emit('muteToggleRequested');
    }
    // Unsmoothed frame time (PERF P-M2); the GameClock clamps and scales it.
    const rawDeltaMs = this.game.loop.rawDelta;
    const dt = this.clock.advance(rawDeltaMs);

    // 1. Player: movement, dash, actions.
    readMovementKeys(keys, this.moveInput);
    computeMoveDirection(this.moveInput, this.moveDirection);
    if (Phaser.Input.Keyboard.JustDown(keys.dash)) {
      player.pressDash(this.moveDirection.x, this.moveDirection.y);
    }
    player.step(dt, this.moveDirection.x, this.moveDirection.y, systems.moveSpeed);
    this.emitDashCues(player, systems);
    this.readActions(keys, systems);
    this.stepPhysics(time, dt);
    this.writePlayerFrame(player, systems);

    // 2.–5. Combat, magic, enemies, progression.
    systems.step(dt);

    player.updateVisuals();
    this.views?.sync();
    // Game time: pause and hit-stop freeze the shake (ScreenShakePort contract).
    this.context.shake.update(dt);
    this.updateCamera();
    this.emitBeats();
    this.reporter?.report(dt, runState, this.clock.timeScale);

    const outcome = systems.outcome;
    if (outcome !== null) {
      this.endRun(outcome);
      return;
    }
    this.choices?.update();
    this.reportPerf(rawDeltaMs, systems);
    this.context.sound.flush();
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
    this.context.shake.setStrength(settings.gameplay.screenShake);
    this.views?.setDamageNumberMode(settings.gameplay.damageNumbers);
  }

  /** Pauses the running run (Esc, focus loss, `pauseGame` or a dialog); React takes over the input. */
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

  /** Resumes a paused run (`resumeGame` or the last dialog answer); Phaser takes the input back. */
  resumeRun(): void {
    const session = this.context.session;
    if (session.phase !== 'paused' || this.runState === null || session.isContextLost) {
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
    this.rightButtonWasDown = true;
    // 0.5 s protection after every pause (COMBAT 8.2).
    this.systems?.defense.onResume();
    wakeLoop(this.game);
    this.clock.resume();
    this.scene.resume();
    this.context.bus.emit('gameResumed');
  }

  /** `levelUpChosen` / `specializationChosen` (the router checked that a dialog is open). */
  answerChoice(answer: LevelUpChosenPayload | SpecializationChosenPayload): void {
    this.choices?.answer(answer);
    // The answer may have changed the build while the loop sleeps.
    const runState = this.runState;
    if (runState !== null && this.context.session.phase === 'paused') {
      this.reporter?.report(0, runState, this.clock.timeScale);
    }
  }

  /** Redraws what a restored WebGL context lost (TA 11.2): the ground RenderTexture. */
  restoreGraphics(): void {
    this.ground?.rebuild();
  }

  /** Ends the run, sends `runEnded` and stops this scene. */
  endRun(outcome: RunOutcome): void {
    const runState = this.runState;
    // Loops (channels, auras) never outlive the run; the batch goes out before `runEnded`.
    this.context.sound.stopAllLoops();
    this.context.sound.flush();
    if (runState !== null) {
      const systems = this.systems;
      this.context.bus.emit(
        'runEnded',
        systems === null ? createRunSummary(runState, outcome) : createFullRunSummary(systems, runState, outcome),
      );
    }
    this.choices?.clear();
    this.context.session.phase = 'idle';
    this.scene.stop();
  }

  private buildRun(): RunState {
    const setup = this.setup;
    if (setup === null) {
      throw new Error('GameScene started without a RunSetup');
    }
    const content = this.context.content;
    const region = content.get('region', setup.regionId);
    const { worldWidth, worldHeight } = region;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;

    this.clock.reset();
    this.context.shake.reset();
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    const startX = worldWidth / 2;
    const startY = worldHeight / 2;
    const { obstacles, rects, ground } = createRegionMap(this, region, startX, startY, streamRng(setup.seed, 'map'));
    this.ground = ground;
    this.beat = region.beat === undefined ? null : new BeatClock(region.beat);
    this.context.sound.clearCues();

    const stressCount = Math.min(Math.max(0, Math.floor(this.context.debug.stressEnemyCount)), MAX_STRESS_ENEMIES);
    const systems = new RunSystems({
      setup,
      content,
      obstacles: rects,
      startX,
      startY,
      sound: this.context.sound,
      feedback: this.context.feedback,
      stressEnemyCount: stressCount,
      warn: warnInDev,
    });
    this.systems = systems;

    const player = new PlayerAvatar(this, {
      classId: setup.classId,
      x: startX,
      y: startY,
      radius: playerConstants.radius,
      dash: playerConstants.dash,
    });
    this.player = player;
    this.seenDashStarts = player.dash.startCount;
    this.seenDashRecharges = player.dash.rechargeCount;
    this.physics.add.collider(player.sprite, obstacles.group);

    this.views = new RunViews(this, systems);
    const reporter = new RunReporter(this.context.bus, systems, content);
    reporter.setDash(player.dash, playerConstants.dash);
    this.reporter = reporter;
    this.choices = new ChoiceFlow(systems.progression, this.createChoicePort(systems), stressCount > 0);

    this.keys = this.createKeys();
    this.input.mouse?.disableContextMenu();
    this.rightButtonWasDown = false;
    this.game.events.on(Phaser.Core.Events.BLUR, this.handleFocusLost, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.handleFocusLost, this);

    const layout = this.context.render.layout;
    const snapper = new PixelSnapper(this.game, layout.screenPixelSize);
    snapper.track(player.sprite);
    this.views.trackWith(snapper);
    this.snapper = snapper;
    this.applyRenderLayout(layout);
    this.applySettings(this.context.settings);

    this.perfSampler.reset();
    const runState = createRunState(setup, systems.defense.maxHealth);
    reporter.reset();
    return runState;
  }

  private createChoicePort(systems: RunSystems): ChoiceFlowPort {
    const bus = this.context.bus;
    return {
      pause: (reason) => {
        if (reason === 'level_up') {
          this.context.sound.play(playerSounds.levelUp);
        }
        this.pauseRun(reason);
      },
      resume: () => {
        if (this.context.session.isContextLost) {
          // The dialog is done, but the context is gone: the pause menu takes over (TA 11.2).
          bus.emit('gamePaused', { reason: 'focus_lost' });
          return;
        }
        this.resumeRun();
      },
      emitLevelUp: (offer) => {
        bus.emit('levelUpOffered', offer);
      },
      emitSpecialization: (offer) => {
        bus.emit('specializationOffered', offer);
      },
      applyReward: (reward) => {
        systems.rewards.apply(reward);
      },
      warn: warnInDev,
    };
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
      ultimate: keyboard.addKey(codes.Q),
      mute: keyboard.addKey(codes.M),
    };
  }

  /** Right mouse button (press edge) = class ability, Q = ultimate. */
  private readActions(keys: MovementKeys, systems: RunSystems): void {
    const rightDown = this.input.activePointer.rightButtonDown();
    if (rightDown && !this.rightButtonWasDown) {
      systems.requestClassAbility();
    }
    this.rightButtonWasDown = rightDown;
    if (Phaser.Input.Keyboard.JustDown(keys.ultimate)) {
      systems.requestUltimate();
    }
  }

  /** Player position, facing, cursor and aim for the systems (reused frame object). */
  private writePlayerFrame(player: PlayerAvatar, systems: RunSystems): void {
    const frame = systems.frame;
    frame.x = player.x;
    frame.y = player.y;
    frame.vx = player.body.velocity.x;
    frame.vy = player.body.velocity.y;
    frame.facingX = player.facingDirectionX;
    frame.facingY = player.facingDirectionY;
    frame.isDashing = player.isDashing;
    frame.viewWidth = VIEW_WIDTH;
    frame.viewHeight = VIEW_HEIGHT;
    const pointer = this.input.activePointer;
    const world = pointer.positionToCamera(this.cameras.main, this.pointerWorld) as Phaser.Math.Vector2;
    frame.cursorX = world.x;
    frame.cursorY = world.y;
    const dx = world.x - player.x;
    const dy = world.y - player.y;
    const length = Math.hypot(dx, dy);
    if (length > 1) {
      frame.aimX = dx / length;
      frame.aimY = dy / length;
    } else {
      frame.aimX = frame.facingX;
      frame.aimY = frame.facingY;
    }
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

  /** Dash cues and the dash start for the systems (immediate and buffered starts, returned charges). */
  private emitDashCues(player: PlayerAvatar, systems: RunSystems): void {
    const dash = player.dash;
    const sound = this.context.sound;
    if (dash.startCount !== this.seenDashStarts) {
      this.seenDashStarts = dash.startCount;
      systems.frame.dashStarted = true;
      sound.play(playerSounds.dash);
    }
    if (dash.rechargeCount !== this.seenDashRecharges) {
      this.seenDashRecharges = dash.rechargeCount;
      // The HUD rim always shows; the sound is opt-in (TA 17.3 `audio_dash_ready_cue`).
      if (this.context.settings.audio.dashReadyCue) {
        sound.play(playerSounds.dashReady);
      }
    }
  }

  /** `regionBeat` for every beat reached this frame (game time, so it holds with pause and hit-stop). */
  private emitBeats(): void {
    const beat = this.beat;
    if (beat === null) {
      return;
    }
    const clock = this.context.clock;
    for (let index = beat.nextBeat(clock.now); index >= 0; index = beat.nextBeat(clock.now)) {
      this.context.bus.emit('regionBeat', beat.createBeatInfo(index, clock.timeScale));
    }
  }

  /** Camera centre follows the player, clamped to the world, plus screen shake, snapped to screen pixels. */
  private updateCamera(): void {
    const player = this.player;
    if (player === null) {
      return;
    }
    const step = this.context.render.layout.screenPixelSize;
    const shake = this.context.shake;
    const centerX = cameraCenterOnAxis(player.x, this.worldWidth, VIEW_WIDTH, step);
    const centerY = cameraCenterOnAxis(player.y, this.worldHeight, VIEW_HEIGHT, step);
    this.cameras.main.centerOn(centerX + snapTo(shake.offsetX, step), centerY + snapTo(shake.offsetY, step));
    // Pan reference for `playAt` (screen position of world sounds).
    this.context.sound.setListener(centerX, VIEW_WIDTH / 2);
  }

  private reportPerf(deltaMs: number, systems: RunSystems): void {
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
      activeEnemies: systems.enemies.aliveCount,
      activeProjectiles: systems.combat.playerProjectiles.activeCount + systems.enemies.projectiles.activeCount,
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
    this.views?.destroy();
    this.views = null;
    this.systems?.clear();
    this.systems = null;
    this.choices?.clear();
    this.choices = null;
    this.reporter = null;
    this.context.shake.reset();
    this.player = null;
    this.ground = null;
    this.beat = null;
    this.keys = null;
    this.runState = null;
    this.setup = null;
  }
}

function snapTo(value: number, step: number): number {
  return step > 0 ? Math.round(value / step) * step : value;
}

/** Ignored answers and missing content are only reported in development builds. */
function warnInDev(message: string): void {
  if (import.meta.env.DEV) {
    console.warn(message);
  }
}
