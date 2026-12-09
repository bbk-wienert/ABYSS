// Shelf packer and Phaser JSON-hash writer (ART 9.2: padding 2, extrude 1, no rotation,
// pivot in the frame data, max 2048 × 2048). Pure, no Node APIs.

import { Canvas } from './canvas.ts';
import { hexToRgb, type Palette } from './palette.ts';
import { sha256Hex } from './sha256.ts';

export interface Pivot {
  readonly x: number;
  readonly y: number;
}

export interface FrameSpec {
  readonly name: string;
  readonly canvas: Canvas;
  readonly pivot: Pivot;
}

export interface AtlasSpec {
  readonly key: string;
  /** Recipe source files (provenance, ART 9.5). */
  readonly recipes: readonly string[];
  readonly frames: readonly FrameSpec[];
  /** Frame name rule; default: animation frames `<name>_NN` (ART 9.1). */
  readonly namePattern?: RegExp;
}

export interface PhaserFrame {
  frame: { x: number; y: number; w: number; h: number };
  rotated: false;
  trimmed: false;
  spriteSourceSize: { x: 0; y: 0; w: number; h: number };
  sourceSize: { w: number; h: number };
  pivot: Pivot;
}

export interface AtlasJson {
  frames: Record<string, PhaserFrame>;
  meta: {
    app: string;
    version: string;
    image: string;
    format: 'RGBA8888';
    size: { w: number; h: number };
    scale: '1';
    rgbaSha256: string;
    paletteSha256: string;
    provenance: {
      origin: 'procedural';
      generator: string;
      recipes: readonly string[];
      author: string;
      license: 'proprietary-own';
    };
  };
}

export interface GeneratedAtlas {
  readonly key: string;
  readonly width: number;
  readonly height: number;
  /** Palette indices of the whole page (0 = transparent). */
  readonly indices: Uint8Array;
  readonly rgba: Uint8Array;
  readonly json: AtlasJson;
}

export const GENERATOR_VERSION = '1.0.0';
const PADDING = 2;
const MAX_SIZE = 2048;
const FRAME_NAME = /^[a-z0-9]+(_[a-z0-9]+)*_\d{2}$/;

interface Placement {
  readonly spec: FrameSpec;
  readonly x: number;
  readonly y: number;
}

function shelfPack(frames: readonly FrameSpec[], width: number): { placements: Placement[]; height: number } {
  const sorted = [...frames].sort(
    (a, b) =>
      b.canvas.height - a.canvas.height || b.canvas.width - a.canvas.width || (a.name < b.name ? -1 : 1),
  );
  const placements: Placement[] = [];
  let x = 0;
  let y = 0;
  let shelf = 0;
  for (const spec of sorted) {
    const w = spec.canvas.width + PADDING * 2;
    const h = spec.canvas.height + PADDING * 2;
    if (w > width) return { placements, height: Number.POSITIVE_INFINITY };
    if (x + w > width) {
      x = 0;
      y += shelf;
      shelf = 0;
    }
    placements.push({ spec, x: x + PADDING, y: y + PADDING });
    x += w;
    shelf = Math.max(shelf, h);
  }
  return { placements, height: y + shelf };
}

/** Copies a frame and extrudes its edge pixels by 1 px into the padding. */
function place(page: Canvas, frame: Canvas, px: number, py: number): void {
  for (let y = -1; y <= frame.height; y++) {
    for (let x = -1; x <= frame.width; x++) {
      const sx = Math.min(Math.max(x, 0), frame.width - 1);
      const sy = Math.min(Math.max(y, 0), frame.height - 1);
      const color = frame.get(sx, sy);
      if (color !== 0) page.set(px + x, py + y, color);
    }
  }
}

export function toRgba(indices: Uint8Array, palette: Palette): Uint8Array {
  const table = palette.hexes.map((hex) => (hex === '' ? null : hexToRgb(hex)));
  const rgba = new Uint8Array(indices.length * 4);
  indices.forEach((index, i) => {
    const rgb = table[index];
    if (!rgb) return;
    rgba[i * 4] = rgb.r;
    rgba[i * 4 + 1] = rgb.g;
    rgba[i * 4 + 2] = rgb.b;
    rgba[i * 4 + 3] = 255;
  });
  return rgba;
}

/** Canonical palette hash: independent of whitespace and line endings of palette.json. */
export function paletteHash(palette: Palette): string {
  return sha256Hex(JSON.stringify(palette.source));
}

export function buildAtlas(spec: AtlasSpec, palette: Palette): GeneratedAtlas {
  const names = new Set<string>();
  for (const frame of spec.frames) {
    if (!(spec.namePattern ?? FRAME_NAME).test(frame.name)) throw new Error(`atlas ${spec.key}: bad frame name "${frame.name}"`);
    if (names.has(frame.name)) throw new Error(`atlas ${spec.key}: duplicate frame "${frame.name}"`);
    names.add(frame.name);
  }

  let packed: { placements: Placement[]; height: number } | undefined;
  let width = 64;
  let height = 64;
  for (;;) {
    const attempt = shelfPack(spec.frames, width);
    if (attempt.height <= height) {
      packed = attempt;
      break;
    }
    if (width === height) width *= 2;
    else height *= 2;
    if (width > MAX_SIZE || height > MAX_SIZE) throw new Error(`atlas ${spec.key}: exceeds ${MAX_SIZE}²`);
  }
  // Shrink the height to the next power of two that still fits.
  while (height / 2 >= packed.height && height / 2 >= 16) height /= 2;

  const page = new Canvas(width, height);
  const frames: Record<string, PhaserFrame> = {};
  const byName = [...packed.placements].sort((a, b) => (a.spec.name < b.spec.name ? -1 : 1));
  for (const { spec: frame, x, y } of byName) {
    place(page, frame.canvas, x, y);
    const w = frame.canvas.width;
    const h = frame.canvas.height;
    frames[frame.name] = {
      frame: { x, y, w, h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w, h },
      sourceSize: { w, h },
      pivot: frame.pivot,
    };
  }

  const rgba = toRgba(page.data, palette);
  return {
    key: spec.key,
    width,
    height,
    indices: page.data,
    rgba,
    json: {
      frames,
      meta: {
        app: 'ABYSS tools/art',
        version: GENERATOR_VERSION,
        image: `${spec.key}.png`,
        format: 'RGBA8888',
        size: { w: width, h: height },
        scale: '1',
        rgbaSha256: sha256Hex(rgba),
        paletteSha256: paletteHash(palette),
        provenance: {
          origin: 'procedural',
          generator: `tools/art/build.ts@${GENERATOR_VERSION}`,
          recipes: spec.recipes,
          author: 'Claude Code (art-director)',
          license: 'proprietary-own',
        },
      },
    },
  };
}
