import Phaser from 'phaser';
import { paletteColor, type PaletteToken } from '@/data/art';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import type { EnemyRoleId } from '@/shared/canon';
import type { EnemyType } from '../../systems/enemies/enemyTypes';

/*
 * Placeholder textures of the enemies (until the art atlases deliver the
 * `enemy_lost_forest_<id>_*` frames): one silhouette per role (ART 9.4:
 * swarm disc, brute block, ranged diamond, charger wedge, support ringed
 * disc, elite with a heavy outline) in a muted colour per enemy, drawn in
 * art pixels like the atlas frames. Signal red is reserved for dangers and
 * never used here. Generated on demand; existing keys are kept.
 */

export const ENEMY_PLACEHOLDER_PREFIX = 'placeholder_enemy_';
export const ELITE_CROWN_TEXTURE = 'placeholder_elite_crown';
export const ENEMY_PROJECTILE_TEXTURE = 'placeholder_proj_enemy';

const OUTLINE = paletteColor('base.black');
const DANGER_RIM = paletteColor('danger.rim');
const DANGER_RIM_INNER = paletteColor('danger.rim_inner');
const DANGER_CORE = paletteColor('danger.core');
const CROWN = paletteColor('base.violet_300');

/** Muted body colour tokens per enemy id (fallback: violet). */
const BODY_COLORS: Readonly<Record<string, PaletteToken>> = {
  rootling: 'base.rot_500',
  bog_wisp: 'base.blue_300',
  barrow_skeleton: 'base.ash_400',
  hollow_woodsman: 'base.rust_500',
  thorn_spitter: 'base.rot_400',
  antler_hound: 'base.gold_600',
  fog_weaver: 'base.ash_500',
  rotbark_colossus: 'base.rust_700',
  wisp_matron: 'region.lost_forest.wisp',
};
const DEFAULT_COLOR: PaletteToken = 'base.violet_400';

function bodyColor(enemyId: string): number {
  return paletteColor(BODY_COLORS[enemyId] ?? DEFAULT_COLOR);
}

export function enemyPlaceholderKey(enemyId: string): string {
  return `${ENEMY_PLACEHOLDER_PREFIX}${enemyId}`;
}

function drawSilhouette(graphics: Phaser.GameObjects.Graphics, role: EnemyRoleId, radius: number, color: number): number {
  const size = (radius + 2) * 2;
  const c = size / 2;
  graphics.clear();
  switch (role) {
    case 'brute':
      graphics.fillStyle(OUTLINE, 1).fillRect(c - radius - 1, c - radius - 1, radius * 2 + 2, radius * 2 + 2);
      graphics.fillStyle(color, 1).fillRect(c - radius, c - radius, radius * 2, radius * 2);
      break;
    case 'ranged':
      graphics.fillStyle(OUTLINE, 1).fillTriangle(c, c - radius - 1, c + radius + 1, c, c - radius - 1, c);
      graphics.fillTriangle(c, c + radius + 1, c + radius + 1, c, c - radius - 1, c);
      graphics.fillStyle(color, 1).fillTriangle(c, c - radius, c + radius, c, c - radius, c);
      graphics.fillTriangle(c, c + radius, c + radius, c, c - radius, c);
      break;
    case 'charger':
      graphics.fillStyle(OUTLINE, 1).fillTriangle(c - radius - 1, c - radius - 1, c + radius + 1, c, c - radius - 1, c + radius + 1);
      graphics.fillStyle(color, 1).fillTriangle(c - radius, c - radius + 1, c + radius - 1, c, c - radius, c + radius - 1);
      break;
    case 'support':
      graphics.fillStyle(OUTLINE, 1).fillCircle(c, c, radius + 1);
      graphics.fillStyle(color, 1).fillCircle(c, c, radius);
      graphics.lineStyle(1, OUTLINE, 1).strokeCircle(c, c, Math.max(1, radius - 2));
      break;
    case 'elite':
    case 'miniboss':
    case 'boss':
      graphics.fillStyle(OUTLINE, 1).fillCircle(c, c, radius + 2);
      graphics.fillStyle(color, 1).fillCircle(c, c, radius);
      break;
    default:
      graphics.fillStyle(OUTLINE, 1).fillCircle(c, c, radius + 1);
      graphics.fillStyle(color, 1).fillCircle(c, c, radius);
      break;
  }
  return size;
}

/** Generates the missing placeholder textures for `types` (idempotent). */
export function ensureEnemyTextures(scene: Phaser.Scene, types: readonly EnemyType[]): void {
  const textures = scene.textures;
  const graphics = scene.make.graphics({}, false);
  try {
    for (const type of types) {
      const key = enemyPlaceholderKey(type.def.id);
      if (textures.exists(key)) {
        continue;
      }
      const radius = Math.max(2, Math.round(type.def.radius / ART_PIXEL_SIZE));
      const size = drawSilhouette(graphics, type.role, radius, bodyColor(type.def.id));
      graphics.generateTexture(key, size, size);
    }
    if (!textures.exists(ELITE_CROWN_TEXTURE)) {
      graphics.clear();
      graphics.fillStyle(OUTLINE, 1).fillRect(0, 2, 9, 4);
      graphics.fillStyle(CROWN, 1).fillRect(1, 3, 7, 2);
      graphics.fillTriangle(1, 3, 2, 0, 3, 3).fillTriangle(3, 3, 4.5, 0, 6, 3).fillTriangle(6, 3, 7, 0, 8, 3);
      graphics.generateTexture(ELITE_CROWN_TEXTURE, 9, 6);
    }
    if (!textures.exists(ENEMY_PROJECTILE_TEXTURE)) {
      // ART 7.5: dark core, signal-red rim, 1 px inner rim, ≥ 6 art pixels.
      graphics.clear();
      graphics.fillStyle(DANGER_RIM, 1).fillCircle(4, 4, 4);
      graphics.fillStyle(DANGER_RIM_INNER, 1).fillCircle(4, 4, 3);
      graphics.fillStyle(DANGER_CORE, 1).fillCircle(4, 4, 2);
      graphics.generateTexture(ENEMY_PROJECTILE_TEXTURE, 8, 8);
    }
  } finally {
    graphics.destroy();
  }
}
