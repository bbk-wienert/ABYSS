// Essence pickups (ART 2.4, 3.3.2): rhombus 3 / 5 / 7 px, the large one with a ring; black
// 1-px outline, cold light core (L* ≥ 80), 4 frames: hover 1 px, glint. Frame 10 × 10
// instead of 8 × 8 (ART 2.4): 7 px body + outline + 1 px hover do not fit into 8 px.

import type { FrameSpec } from '../core/atlas.ts';
import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';

export const ESSENCE_SIZES = { small: 3, medium: 5, large: 7 } as const;
type EssenceSize = keyof typeof ESSENCE_SIZES;

const FRAME = 10;
const HOVER = [0, 0, -1, -1] as const;

function essence(p: Palette, size: EssenceSize, frame: number): Canvas {
  const c = new Canvas(FRAME, FRAME);
  const d = ESSENCE_SIZES[size];
  const r = (d - 1) / 2;
  const cx = 4;
  const cy = 5 + (HOVER[frame as 0] ?? 0);
  const body = new Canvas(FRAME, FRAME);
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (Math.abs(x) + Math.abs(y) > r) continue;
      let token = 'pickup.essence';
      if (x + y > 0 && Math.abs(x) + Math.abs(y) === r) token = 'base.blue_400';
      body.set(cx + x, cy + y, p.index(token));
    }
  }
  if (size === 'large') {
    // Ring: diagonal corners outside the rhombus.
    for (const [x, y] of [
      [-2, -2],
      [2, -2],
      [-2, 2],
      [2, 2],
    ] as const) {
      body.set(cx + x, cy + y, p.index('base.blue_300'));
    }
  }
  if (frame === 1) body.set(cx - (r > 0 ? 1 : 0), cy - (r > 1 ? 1 : 0), p.index('pickup.essence_glow'));
  else body.set(cx, cy, p.index('pickup.essence_glow'));
  c.blit(body, 0, 0);
  c.outline(p.index('base.black'));
  // Re-blit so the ring corners keep their colour over neighbouring outline pixels.
  c.blit(body, 0, 0);
  return c;
}

export function pickupFrames(palette: Palette): FrameSpec[] {
  const frames: FrameSpec[] = [];
  for (const size of Object.keys(ESSENCE_SIZES) as EssenceSize[]) {
    for (let i = 0; i < 4; i++) {
      frames.push({
        name: `pickup_essence_orb_${size}_${String(i).padStart(2, '0')}`,
        canvas: essence(palette, size, i),
        pivot: { x: 4.5 / FRAME, y: 5.5 / FRAME },
      });
    }
  }
  return frames;
}
