/**
 * Optional binding to the art pipeline (TA 17.2). The art-director's build
 * writes `src/data/art/atlases.ts` with `ATLAS_MANIFEST: { key, png, json }[]`
 * and the atlases to `public/assets/atlases/`. Until that module exists the
 * glob below matches nothing and the game keeps its placeholder textures.
 * `import.meta.glob` (Vite) is used instead of a static import so a missing
 * module is not a compile error.
 */

export interface ArtAtlasEntry {
  readonly key: string;
  /** PNG path relative to `public/` (no leading slash, Vite `base: './'`). */
  readonly png: string;
  /** Phaser JSON-hash path relative to `public/`. */
  readonly json: string;
}

const MANIFEST_MODULES = import.meta.glob<Record<string, unknown>>('/src/data/art/atlases.ts', { eager: true });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Turns `public/assets/x.png`, `/assets/x.png` or `assets/x.png` into `assets/x.png`. */
function toPublicRelative(path: string): string {
  return path.replace(/^\/+/, '').replace(/^public\//, '');
}

/**
 * Reads `ATLAS_MANIFEST` from an (unknown) module namespace. Invalid entries
 * are skipped with a warning; anything unusable yields an empty list.
 */
export function readAtlasManifest(module: unknown, warn: (message: string) => void = () => undefined): ArtAtlasEntry[] {
  if (!isRecord(module)) {
    return [];
  }
  const manifest = module.ATLAS_MANIFEST;
  if (!Array.isArray(manifest)) {
    if (manifest !== undefined) {
      warn('[game] ATLAS_MANIFEST is not an array; using placeholder textures');
    }
    return [];
  }
  const entries: ArtAtlasEntry[] = [];
  const seen = new Set<string>();
  for (const item of manifest as unknown[]) {
    if (
      !isRecord(item) ||
      typeof item.key !== 'string' ||
      typeof item.png !== 'string' ||
      typeof item.json !== 'string' ||
      item.key.length === 0
    ) {
      warn('[game] Skipping invalid ATLAS_MANIFEST entry');
      continue;
    }
    if (seen.has(item.key)) {
      warn(`[game] Skipping duplicate atlas key "${item.key}"`);
      continue;
    }
    seen.add(item.key);
    entries.push({ key: item.key, png: toPublicRelative(item.png), json: toPublicRelative(item.json) });
  }
  return entries;
}

/** A frame group of the art pipeline (animation frames or tile/prop variants). */
export interface ArtFrameGroup {
  readonly atlas: string;
  readonly frames: readonly string[];
}

export interface ArtFootprint {
  readonly width: number;
  readonly height: number;
}

/** Reads `ART_FRAMES` (`{ [group]: { atlas, frames[] } }`); invalid groups are skipped. */
export function readFrameGroups(module: unknown): ReadonlyMap<string, ArtFrameGroup> {
  const groups = new Map<string, ArtFrameGroup>();
  const raw = isRecord(module) ? module.ART_FRAMES : undefined;
  if (!isRecord(raw)) {
    return groups;
  }
  for (const [name, value] of Object.entries(raw)) {
    if (!isRecord(value) || typeof value.atlas !== 'string' || !Array.isArray(value.frames)) {
      continue;
    }
    const frames = (value.frames as unknown[]).filter((frame): frame is string => typeof frame === 'string');
    if (frames.length > 0) {
      groups.set(name, { atlas: value.atlas, frames });
    }
  }
  return groups;
}

/** Reads a record of `{ width, height }` (art pixels), e.g. `PROP_FOOTPRINTS`. */
export function readFootprints(module: unknown, exportName: string): ReadonlyMap<string, ArtFootprint> {
  const footprints = new Map<string, ArtFootprint>();
  const raw = isRecord(module) ? module[exportName] : undefined;
  if (!isRecord(raw)) {
    return footprints;
  }
  for (const [name, value] of Object.entries(raw)) {
    if (isRecord(value) && isPositive(value.width) && isPositive(value.height)) {
      footprints.set(name, { width: value.width, height: value.height });
    }
  }
  return footprints;
}

/** Reads a record of positive numbers, e.g. `ART_ANIMATION_FPS`. */
export function readNumberRecord(module: unknown, exportName: string): ReadonlyMap<string, number> {
  const values = new Map<string, number>();
  const raw = isRecord(module) ? module[exportName] : undefined;
  if (!isRecord(raw)) {
    return values;
  }
  for (const [name, value] of Object.entries(raw)) {
    if (isPositive(value)) {
      values.set(name, value);
    }
  }
  return values;
}

/**
 * Frame group of a character animation: `CHARACTER_ANIMATIONS[classId][action]`
 * when exported, otherwise the convention `char_<classId>_<action>`.
 */
export function readCharacterGroupName(module: unknown, classId: string, action: CharacterAction): string {
  const animations = isRecord(module) ? module.CHARACTER_ANIMATIONS : undefined;
  const perClass = isRecord(animations) ? animations[classId] : undefined;
  const name = isRecord(perClass) ? perClass[action] : undefined;
  return typeof name === 'string' ? name : `char_${classId}_${action}`;
}

function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export type CharacterAction = 'idle' | 'run' | 'dodge';

const ART_MODULE: unknown = Object.values(MANIFEST_MODULES)[0];

/** Atlases to load in the PreloadScene (empty until the art build ran). */
export const ART_ATLASES: readonly ArtAtlasEntry[] = readAtlasManifest(ART_MODULE, (message) => {
  console.warn(message);
});

/** Frame groups of all atlases (empty without the art module). */
export const ART_FRAME_GROUPS: ReadonlyMap<string, ArtFrameGroup> = readFrameGroups(ART_MODULE);

/** Collision footprints of obstacle props in art pixels, centred on the pivot. */
export const ART_PROP_FOOTPRINTS: ReadonlyMap<string, ArtFootprint> = readFootprints(ART_MODULE, 'PROP_FOOTPRINTS');

/** Recommended animation rates (visual only). */
export const ART_ANIMATION_FPS: ReadonlyMap<string, number> = readNumberRecord(ART_MODULE, 'ART_ANIMATION_FPS');

/** Frame group of a character animation for `classId`, or undefined. */
export function characterAnimationGroup(classId: string, action: CharacterAction): ArtFrameGroup | undefined {
  return ART_FRAME_GROUPS.get(readCharacterGroupName(ART_MODULE, classId, action));
}
