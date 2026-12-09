import Phaser from 'phaser';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import { ART_ANIMATION_FPS, characterAnimationGroup, type CharacterAction } from '../../assets/artAtlases';
import { PLACEHOLDER_TEXTURE_KEYS } from '../../assets/placeholderTextures';
import { loadedFrames } from '../../assets/spriteFrames';
import {
  createDashState,
  dashSpeed,
  isDashInvulnerable,
  isDashing,
  pressDash,
  resetDashState,
  updateDash,
  writeFrameVelocity,
  type DashConfig,
  type DashPressResult,
  type DashState,
} from '../../systems/dash';
import type { MutableVector2 } from '../../systems/movement';
import { requireDynamicBody, setCircleBody } from '../world/physicsBodies';

const CHARACTER_ACTIONS: readonly CharacterAction[] = ['idle', 'run', 'dodge'];
/** Fallback animation rate when the art module recommends none (visual only, real time). */
const DEFAULT_ANIMATION_FPS = 10;
/** Alpha while dash I-frames are active (visual cue). */
const INVULNERABLE_ALPHA = 0.65;

export interface PlayerAvatarOptions {
  readonly classId: string;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly dash: DashConfig;
}

/**
 * The player in the world: an Arcade sprite (circle body of `radius` u) drawn
 * with `ART_PIXEL_SIZE` per texel. Uses the class atlas frames when the art
 * atlases are loaded, otherwise the placeholder texture. Movement and dash are
 * driven by `step` with GameClock time; the Arcade world integrates the
 * resulting velocity and resolves obstacle collisions.
 */
export class PlayerAvatar {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  readonly body: Phaser.Physics.Arcade.Body;
  readonly dash: DashState;
  private readonly dashConfig: DashConfig;
  private readonly speedOfDash: number;
  private readonly animationKeys: Partial<Record<CharacterAction, string>> = {};
  private readonly velocity: MutableVector2 = { x: 0, y: 0 };
  private facingX = 1;
  private facingY = 0;
  private currentAction: CharacterAction | null = null;

  constructor(scene: Phaser.Scene, options: PlayerAvatarOptions) {
    this.dashConfig = options.dash;
    this.speedOfDash = dashSpeed(options.dash);
    this.dash = createDashState(options.dash);
    const idleGroup = characterAnimationGroup(options.classId, 'idle');
    const idleFrame = loadedFrames(scene.textures, idleGroup)[0];
    this.sprite =
      idleGroup === undefined || idleFrame === undefined
        ? scene.physics.add.sprite(options.x, options.y, PLACEHOLDER_TEXTURE_KEYS.player)
        : scene.physics.add.sprite(options.x, options.y, idleGroup.atlas, idleFrame);
    this.sprite.setScale(ART_PIXEL_SIZE);
    this.body = requireDynamicBody(this.sprite);
    setCircleBody(this.sprite, options.radius);
    this.sprite.setCollideWorldBounds(true);
    if (idleFrame !== undefined) {
      this.createAnimations(scene, options.classId);
    }
    this.playAction('idle');
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  /** Last non-zero movement direction (unit vector). */
  get facingDirectionX(): number {
    return this.facingX;
  }

  get facingDirectionY(): number {
    return this.facingY;
  }

  get isDashing(): boolean {
    return isDashing(this.dash);
  }

  /** Dash I-frames (COMBAT 8.3: 0.25 s from the start). */
  get isInvulnerable(): boolean {
    return isDashInvulnerable(this.dash);
  }

  reset(x: number, y: number): void {
    resetDashState(this.dash, this.dashConfig);
    this.body.reset(x, y);
  }

  /** Handles a dash key press (before `step` of the same frame). */
  pressDash(moveX: number, moveY: number): DashPressResult {
    return pressDash(this.dash, this.dashConfig, moveX, moveY, this.facingX, this.facingY);
  }

  /**
   * Advances dash timers by `dt` game seconds and sets the body velocity for
   * this frame. `moveX/moveY` is the unit input direction (or 0, 0).
   */
  step(dt: number, moveX: number, moveY: number, moveSpeed: number): void {
    if (moveX !== 0 || moveY !== 0) {
      this.facingX = moveX;
      this.facingY = moveY;
    }
    const dashSeconds = updateDash(this.dash, this.dashConfig, dt, moveX, moveY, this.facingX, this.facingY);
    writeFrameVelocity(this.velocity, this.dash, this.speedOfDash, dashSeconds, dt, moveX, moveY, moveSpeed);
    this.body.velocity.set(this.velocity.x, this.velocity.y);
  }

  /** Visual state after the physics step (depth sort, flip, animation, I-frame cue). */
  updateVisuals(): void {
    const sprite = this.sprite;
    sprite.setDepth(sprite.y);
    if (this.facingX !== 0) {
      sprite.setFlipX(this.facingX < 0);
    }
    sprite.setAlpha(this.isInvulnerable ? INVULNERABLE_ALPHA : 1);
    const isMoving = this.body.velocity.x !== 0 || this.body.velocity.y !== 0;
    this.playAction(this.isDashing ? 'dodge' : isMoving ? 'run' : 'idle');
  }

  /** Stops the body (pause / hit-stop keep their last frame; nothing integrates while dt = 0). */
  halt(): void {
    this.body.velocity.set(0, 0);
  }

  private playAction(action: CharacterAction): void {
    if (this.currentAction === action) {
      return;
    }
    this.currentAction = action;
    const key = this.animationKeys[action];
    if (key !== undefined) {
      this.sprite.anims.play(key, true);
    }
  }

  private createAnimations(scene: Phaser.Scene, classId: string): void {
    for (const action of CHARACTER_ACTIONS) {
      const group = characterAnimationGroup(classId, action);
      const frames = loadedFrames(scene.textures, group);
      if (group === undefined || frames.length === 0) {
        continue;
      }
      const key = `player_${classId}_${action}`;
      if (!scene.anims.exists(key)) {
        scene.anims.create({
          key,
          frames: frames.map((frame) => ({ key: group.atlas, frame })),
          frameRate: ART_ANIMATION_FPS.get(action) ?? DEFAULT_ANIMATION_FPS,
          repeat: action === 'dodge' ? 0 : -1,
        });
      }
      this.animationKeys[action] = key;
    }
  }
}
