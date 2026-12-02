/**
 * Central list of every asset the PreloadScene loads (docs/TECHNICAL_ARCHITECTURE.md 6.3).
 * Paths are relative to `public/` without a leading slash (Vite `base: './'`).
 * M1 ships no external assets; placeholder textures are generated at runtime
 * (see placeholderTextures.ts), so the manifest is empty.
 */

interface AssetEntryBase {
  readonly key: string;
  /** Required assets are fatal on load errors; optional ones fall back to a placeholder. */
  readonly isRequired: boolean;
}

export interface ImageAssetEntry extends AssetEntryBase {
  readonly type: 'image';
  readonly url: string;
}

export interface AtlasAssetEntry extends AssetEntryBase {
  readonly type: 'atlas';
  readonly textureUrl: string;
  readonly atlasUrl: string;
}

export interface AudioAssetEntry extends AssetEntryBase {
  readonly type: 'audio';
  /** Alternative encodings, the browser picks the first it supports. */
  readonly urls: readonly string[];
}

export type AssetManifestEntry = ImageAssetEntry | AtlasAssetEntry | AudioAssetEntry;

/**
 * Every entry gets its key from a constant in this file (e.g. `ASSET_KEYS`),
 * never a scattered string literal. M1: no entries.
 */
export const ASSET_MANIFEST: readonly AssetManifestEntry[] = [];

export function findManifestEntry(key: string): AssetManifestEntry | undefined {
  return ASSET_MANIFEST.find((entry) => entry.key === key);
}
