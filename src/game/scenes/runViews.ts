import type Phaser from 'phaser';
import type { DamageNumbersMode } from '@/shared/state';
import { enemyRules } from '@/data/enemies';
import { runPresentation } from '@/data/player';
import { progressionRules } from '@/data/progression';
import { waveTunings } from '@/data/waves';
import type { PixelSnapper } from '../core/pixelSnapper';
import type { RunSystems } from '../core/runSystems';
import { EnemyView } from '../objects/enemies';
import { DamageNumberView } from '../objects/feedback/DamageNumberView';
import { PickupView } from '../objects/pickups/PickupView';
import { ProjectileRenderer } from '../objects/projectiles/ProjectileRenderer';

/** Default encircle gap when a region has no wave tuning (never in valid content). */
const DEFAULT_RING_GAP_DEGREES = 30;

/**
 * Renderers of one run (C3): enemies with telegraphs and enemy projectiles,
 * player projectiles, pickups and damage numbers. All read the logic pools
 * once per frame; nothing here changes game state.
 */
export class RunViews {
  private readonly enemies: EnemyView;
  private readonly projectiles: ProjectileRenderer;
  private readonly pickups: PickupView;
  private readonly damageNumbers: DamageNumberView;
  private readonly systems: RunSystems;

  constructor(scene: Phaser.Scene, systems: RunSystems) {
    this.systems = systems;
    const tuning = waveTunings[systems.region.id];
    this.enemies = new EnemyView(scene, systems.enemies, {
      ringGapDegrees: tuning?.patterns.encircle.gapDegrees ?? DEFAULT_RING_GAP_DEGREES,
      markerFade: enemyRules.timing.markerFade,
    });
    const combat = systems.combat;
    this.projectiles = new ProjectileRenderer(scene, combat.playerProjectiles, {
      vfxKeyOf: (slot) => combat.projectileVfxKey(slot),
    });
    this.pickups = new PickupView(scene, systems.pickups, progressionRules.essence, runPresentation.pickups.animationFps);
    this.damageNumbers = new DamageNumberView(scene, combat.damageNumbers, runPresentation.damageNumbers);
  }

  trackWith(snapper: PixelSnapper): void {
    this.enemies.trackWith(snapper);
  }

  setDamageNumberMode(mode: DamageNumbersMode): void {
    this.damageNumbers.setMode(mode);
  }

  sync(): void {
    this.enemies.sync();
    this.projectiles.sync();
    this.pickups.sync(this.systems.now);
    this.damageNumbers.sync();
  }

  destroy(): void {
    this.enemies.destroy();
    this.projectiles.destroy();
    this.pickups.destroy();
    this.damageNumbers.destroy();
  }
}
