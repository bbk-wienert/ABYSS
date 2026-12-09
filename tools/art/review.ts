// Contact sheet for the visual review (ART 9.6): every frame scaled up on the region floor
// colour, original and greyscale/silhouette row. Written only with `--review <dir>`,
// never checked in. Pure, no Node APIs.

import type { GeneratedAtlas } from './core/atlas.ts';
import { hexToRgb, type Palette } from './core/palette.ts';

export interface ContactSheet {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

export function contactSheet(
  atlas: GeneratedAtlas,
  palette: Palette,
  scale: number,
  background = 'region.lost_forest.floor',
): ContactSheet {
  const frames = Object.entries(atlas.json.frames);
  const cell = Math.max(...frames.map(([, f]) => Math.max(f.frame.w, f.frame.h))) + 2;
  const columns = Math.min(frames.length, Math.max(1, Math.floor(1600 / (cell * scale))));
  const rows = Math.ceil(frames.length / columns);
  const width = columns * cell * scale;
  const height = rows * cell * scale * 2;
  const rgba = new Uint8Array(width * height * 4);
  const floor = hexToRgb(palette.hexes[palette.index(background)] ?? '#000000');
  const grey = hexToRgb(palette.hexes[palette.index('base.ash_500')] ?? '#808080');
  for (let i = 0; i < width * height; i++) {
    const silhouetteRow = Math.floor(i / width / (cell * scale)) % 2 === 1;
    const bg = silhouetteRow ? grey : floor;
    rgba.set([bg.r, bg.g, bg.b, 255], i * 4);
  }
  frames.forEach(([, f], n) => {
    const ox = (n % columns) * cell * scale + scale;
    const oy = Math.floor(n / columns) * cell * scale * 2 + scale;
    for (let y = 0; y < f.frame.h; y++) {
      for (let x = 0; x < f.frame.w; x++) {
        const src = ((f.frame.y + y) * atlas.width + f.frame.x + x) * 4;
        if ((atlas.rgba[src + 3] ?? 0) === 0) continue;
        const r = atlas.rgba[src] ?? 0;
        const g = atlas.rgba[src + 1] ?? 0;
        const b = atlas.rgba[src + 2] ?? 0;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const top = ((oy + y * scale + sy) * width + ox + x * scale + sx) * 4;
            rgba.set([r, g, b, 255], top);
            const bottom = top + cell * scale * width * 4;
            rgba.set([0, 0, 0, 255], bottom);
          }
        }
      }
    }
  });
  return { width, height, rgba };
}
