import Phaser from 'phaser';
import { snapToGrid } from '../systems/renderScale';

/** Anything with a world position that is drawn. */
interface Positioned {
  x: number;
  y: number;
}

/**
 * Rounds drawn positions to screen pixels (ART 2.3, TA 17.1) without touching
 * the simulation: right before rendering (`PRE_RENDER`) every tracked object is
 * moved to the nearest multiple of one screen pixel (3 / k u); right after
 * rendering (`POST_RENDER`) the exact positions are restored, so physics and
 * movement keep their sub-pixel precision. Together with a camera centre on the
 * same grid every sprite lands on whole screen pixels at any zoom k / 3.
 *
 * No allocations per frame after the first frames (the save buffer only grows).
 */
export class PixelSnapper {
  private readonly game: Phaser.Game;
  private readonly objects: Positioned[] = [];
  private readonly groups: Phaser.GameObjects.Group[] = [];
  private readonly saved: number[] = [];
  private step: number;
  private isSnapped = false;

  constructor(game: Phaser.Game, step: number) {
    this.game = game;
    this.step = step;
    game.events.on(Phaser.Core.Events.PRE_RENDER, this.snap, this);
    game.events.on(Phaser.Core.Events.POST_RENDER, this.restore, this);
  }

  /** Screen pixel size in u (3 / k); changes on resize. */
  setStep(step: number): void {
    this.step = step;
  }

  track(object: Positioned): void {
    this.objects.push(object);
  }

  trackGroup(group: Phaser.GameObjects.Group): void {
    this.groups.push(group);
  }

  destroy(): void {
    this.restore();
    this.game.events.off(Phaser.Core.Events.PRE_RENDER, this.snap, this);
    this.game.events.off(Phaser.Core.Events.POST_RENDER, this.restore, this);
    this.objects.length = 0;
    this.groups.length = 0;
  }

  private snap(): void {
    if (this.isSnapped) {
      return;
    }
    let slot = 0;
    for (const object of this.objects) {
      slot = this.snapOne(object, slot);
    }
    for (const group of this.groups) {
      const children = group.getChildren();
      for (let index = 0; index < children.length; index += 1) {
        slot = this.snapOne(children[index] as unknown as Positioned, slot);
      }
    }
    this.isSnapped = true;
  }

  private snapOne(object: Positioned, slot: number): number {
    // Inactive objects are snapped too, so restore can walk the same list blindly.
    this.saved[slot] = object.x;
    this.saved[slot + 1] = object.y;
    object.x = snapToGrid(object.x, this.step);
    object.y = snapToGrid(object.y, this.step);
    return slot + 2;
  }

  private restore(): void {
    if (!this.isSnapped) {
      return;
    }
    let slot = 0;
    for (const object of this.objects) {
      slot = this.restoreOne(object, slot);
    }
    for (const group of this.groups) {
      const children = group.getChildren();
      for (let index = 0; index < children.length; index += 1) {
        slot = this.restoreOne(children[index] as unknown as Positioned, slot);
      }
    }
    this.isSnapped = false;
  }

  private restoreOne(object: Positioned, slot: number): number {
    object.x = this.saved[slot] ?? object.x;
    object.y = this.saved[slot + 1] ?? object.y;
    return slot + 2;
  }
}
