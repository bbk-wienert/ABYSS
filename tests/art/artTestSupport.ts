/*
 * Support for tests/art (owner: art-director).
 *
 * tools/art is a Node project with `.ts` import extensions (TA 17.2), which tsconfig.app.json
 * (that also checks tests/) does not allow. The generator is therefore loaded through a
 * non-literal specifier and typed by the interfaces below; Vitest resolves it at runtime.
 * Same for `node:fs` (no @types/node in the app project).
 */

export interface AtlasFrameJson {
  frame: { x: number; y: number; w: number; h: number };
  pivot: { x: number; y: number };
}

export interface AtlasJson {
  frames: Record<string, AtlasFrameJson>;
  meta: { image: string; size: { w: number; h: number }; rgbaSha256: string; paletteSha256: string };
}

export interface GeneratedAtlas {
  readonly key: string;
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
  readonly json: AtlasJson;
}

export interface PaletteSource {
  readonly version: number;
  readonly colors: Readonly<Record<string, string>>;
}

export interface ArtGenerator {
  generateAtlases(source: PaletteSource): GeneratedAtlas[];
  renderManifestModule(atlases: readonly GeneratedAtlas[]): string;
  sha256Hex(input: Uint8Array | string): string;
  resolveColor(source: PaletteSource, key: string): string;
  // UI atlas (D3): icons and portraits for React.
  UI_ATLAS_KEY: string;
  generateUiAtlas(source: PaletteSource): GeneratedAtlas;
  renderUiAtlasModule(atlas: GeneratedAtlas): string;
  uiIconIds(): string[];
  WEAPON_ICON_ALIASES: Readonly<Record<string, string>>;
  ULTIMATE_ICON_IDS: readonly string[];
  relicIconRarity(id: string): string | undefined;
}

const GENERATOR_MODULE = '../../tools/art/generate.ts';
const FS_MODULE = 'node:fs';

export async function loadGenerator(): Promise<ArtGenerator> {
  return (await import(/* @vite-ignore */ GENERATOR_MODULE)) as ArtGenerator;
}

interface NodeFs {
  readFileSync(path: string): Uint8Array;
  readFileSync(path: string, encoding: 'utf8'): string;
}

/** Reads a file relative to the repository root (Vitest runs with the root as cwd). */
export async function readRepoBytes(path: string): Promise<Uint8Array> {
  const fs = (await import(/* @vite-ignore */ FS_MODULE)) as NodeFs;
  return new Uint8Array(fs.readFileSync(path));
}

export async function readRepoText(path: string): Promise<string> {
  const fs = (await import(/* @vite-ignore */ FS_MODULE)) as NodeFs;
  return fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Decodes the PNG-32 files written by tools/art/core/png.ts (RGBA8, filter 0 only). */
export async function decodePng(bytes: Uint8Array): Promise<{ width: number; height: number; rgba: Uint8Array }> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8;
  let width = 0;
  let height = 0;
  const idat: Uint8Array[] = [];
  while (offset < bytes.length) {
    const length = view.getUint32(offset, false);
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = view.getUint32(offset + 8, false);
      height = view.getUint32(offset + 12, false);
      if (data[8] !== 8 || data[9] !== 6) throw new Error('decodePng: expected RGBA8');
    } else if (type === 'IDAT') idat.push(data);
    offset += 12 + length;
  }
  const compressed = new Uint8Array(idat.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of idat) {
    compressed.set(part, at);
    at += part.length;
  }
  const raw = await inflate(compressed);
  const stride = width * 4;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    if (raw[y * (stride + 1)] !== 0) throw new Error('decodePng: only filter 0 is supported');
    rgba.set(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), y * stride);
  }
  return { width, height, rgba };
}

/** WCAG 2.x relative luminance of `#RRGGBB`. */
export function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (v: number): number => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export const toHex = (r: number, g: number, b: number): string =>
  `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0').toUpperCase()}`;
