import type Phaser from 'phaser';
import { ART_PIXEL_SIZE } from '@/shared/canon';
import type { ObstacleRect } from '../../systems/obstacleLayout';
import { snapToGrid } from '../../systems/renderScale';

/** Colours from the ART_DIRECTION.md base palette (placeholder stone blocks). */
const COLORS = {
  outline: 0x0b0a0e,
  stone: 0x2c2a33,
  stoneTop: 0x3b3843,
} as const;

/** Height of the lighter top band in u (two art pixels). */
const TOP_BAND = 2 * ART_PIXEL_SIZE;

/** Art frame drawn for an obstacle kind (pivot = centre of its collision footprint). */
export interface ObstacleVisual {
  readonly atlas: string;
  readonly frame: string;
}

export interface ObstacleField {
  /** Static Arcade bodies (invisible zones) for colliders and overlaps. */
  readonly group: Phaser.Physics.Arcade.StaticGroup;
}

/**
 * Creates the obstacles of a run: static Arcade bodies for the footprints,
 * drawn either as region props (`visuals[kind]`, y-sorted with the actors) or
 * as placeholder stone blocks in one static Graphics object.
 */
export function createObstacleField(
  scene: Phaser.Scene,
  rects: readonly ObstacleRect[],
  visuals: readonly ObstacleVisual[],
): ObstacleField {
  const group = scene.physics.add.staticGroup();
  let graphics: Phaser.GameObjects.Graphics | null = null;
  for (const rect of rects) {
    const centerX = rect.x + rect.width / 2;
    const centerY = rect.y + rect.height / 2;
    const visual = visuals[rect.kind];
    if (visual === undefined) {
      graphics ??= scene.add.graphics().setDepth(-1);
      drawBlock(graphics, rect);
    } else {
      // Static sprites sit on the art pixel grid, which is on the screen pixel grid for every k.
      const prop = scene.add.image(
        snapToGrid(centerX, ART_PIXEL_SIZE),
        snapToGrid(centerY, ART_PIXEL_SIZE),
        visual.atlas,
        visual.frame,
      );
      prop.setScale(ART_PIXEL_SIZE).setDepth(centerY);
    }
    group.add(scene.add.zone(centerX, centerY, rect.width, rect.height));
  }
  return { group };
}

function drawBlock(graphics: Phaser.GameObjects.Graphics, rect: ObstacleRect): void {
  const inner = ART_PIXEL_SIZE;
  graphics.fillStyle(COLORS.outline, 1).fillRect(rect.x, rect.y, rect.width, rect.height);
  graphics
    .fillStyle(COLORS.stone, 1)
    .fillRect(rect.x + inner, rect.y + inner, rect.width - 2 * inner, rect.height - 2 * inner);
  graphics.fillStyle(COLORS.stoneTop, 1).fillRect(rect.x + inner, rect.y + inner, rect.width - 2 * inner, TOP_BAND);
}
