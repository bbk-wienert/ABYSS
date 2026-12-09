import Phaser from 'phaser';
import type { DamageNumbersMode } from '@/shared/state';
import type { RunPresentation } from '@/data/player';
import { COMBAT_RULES, type DamageNumberFeed, type DamageNumberMode } from '../../systems/combat';

/** Above all world objects (depth = y ≤ world height). */
const DAMAGE_NUMBER_DEPTH = 1_000_000;

/** Feed mode for the setting (`reduced` filters in the view: crits, player damage, large hits). */
export function damageNumberFeedMode(setting: DamageNumbersMode): DamageNumberMode {
  return setting === 'off' ? 'off' : 'merged';
}

/**
 * Pooled damage numbers (COMBAT 11.2): one Text per feed slot, created at run
 * start. `setText` only when the slot shows a new or merged number (version
 * change), so the hot path allocates nothing while numbers just rise and fade.
 */
export class DamageNumberView {
  private readonly texts: Phaser.GameObjects.Text[] = [];
  private readonly seenVersion: Uint32Array;
  private readonly shown: Uint8Array;
  private readonly feed: DamageNumberFeed;
  private readonly presentation: RunPresentation['damageNumbers'];
  private mode: DamageNumbersMode = 'on';

  constructor(scene: Phaser.Scene, feed: DamageNumberFeed, presentation: RunPresentation['damageNumbers']) {
    this.feed = feed;
    this.presentation = presentation;
    this.seenVersion = new Uint32Array(feed.capacity);
    this.shown = new Uint8Array(feed.capacity);
    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: `${presentation.fontSize}px`,
      fontStyle: 'bold',
      color: presentation.colors.hit,
      stroke: '#0b0a0e',
      strokeThickness: 4,
    };
    for (let slot = 0; slot < feed.capacity; slot += 1) {
      const text = scene.add.text(0, 0, '', style).setOrigin(0.5, 1).setDepth(DAMAGE_NUMBER_DEPTH).setVisible(false);
      this.texts.push(text);
    }
  }

  setMode(mode: DamageNumbersMode): void {
    this.mode = mode;
    this.feed.mode = damageNumberFeedMode(mode);
  }

  sync(): void {
    const feed = this.feed;
    const lifetime = COMBAT_RULES.feedback.damageNumberLifetime;
    const { rise, colors, reducedMinAmount } = this.presentation;
    for (let slot = 0; slot < feed.capacity; slot += 1) {
      const text = this.texts[slot];
      if (text === undefined) {
        continue;
      }
      if (feed.alive[slot] !== 1) {
        if (this.shown[slot] === 1) {
          this.shown[slot] = 0;
          text.setVisible(false);
        }
        continue;
      }
      const kind = feed.kind[slot] ?? 'hit';
      const amount = feed.amount[slot] ?? 0;
      if (this.mode === 'reduced' && kind !== 'crit' && kind !== 'player' && amount < reducedMinAmount) {
        if (this.shown[slot] === 1) {
          this.shown[slot] = 0;
          text.setVisible(false);
        }
        continue;
      }
      const version = feed.version[slot] ?? 0;
      if (this.shown[slot] !== 1 || this.seenVersion[slot] !== version) {
        this.seenVersion[slot] = version;
        this.shown[slot] = 1;
        text.setText(String(Math.max(1, Math.round(amount))));
        text.setColor(colors[kind]);
        text.setScale(feed.scale[slot] ?? 1);
        text.setVisible(true);
      }
      const progress = Math.min(1, (feed.age[slot] ?? 0) / lifetime);
      text.setPosition(feed.x[slot] ?? 0, (feed.y[slot] ?? 0) - rise * progress);
      text.setAlpha(1 - progress * progress);
    }
  }

  /** Hides all numbers (run end, mode change). */
  hideAll(): void {
    for (let slot = 0; slot < this.texts.length; slot += 1) {
      this.shown[slot] = 0;
      this.texts[slot]?.setVisible(false);
    }
  }

  destroy(): void {
    for (const text of this.texts) {
      text.destroy();
    }
    this.texts.length = 0;
  }
}
