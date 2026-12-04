import type Phaser from 'phaser';
import { ART_FRAME_GROUPS, type ArtFrameGroup } from './artAtlases';

/**
 * Frames of an art frame group that are actually loaded (atlas present and
 * frame in it). Empty when the atlases are not built or failed to load –
 * callers then use a placeholder. Called at run start only (not per frame).
 */
export function loadedFrames(textures: Phaser.Textures.TextureManager, group: ArtFrameGroup | undefined): string[] {
  if (group === undefined || !textures.exists(group.atlas)) {
    return [];
  }
  const texture = textures.get(group.atlas);
  return group.frames.filter((frame) => texture.has(frame));
}

/** Like `loadedFrames` for a group name of `ART_FRAMES`. */
export function loadedGroupFrames(textures: Phaser.Textures.TextureManager, groupName: string): string[] {
  return loadedFrames(textures, ART_FRAME_GROUPS.get(groupName));
}

export interface LoadedFrameGroup {
  readonly atlas: string;
  readonly frames: readonly string[];
}

/** Atlas key and loaded frames of a group of `ART_FRAMES`, or undefined when none is loaded. */
export function loadedGroup(textures: Phaser.Textures.TextureManager, groupName: string): LoadedFrameGroup | undefined {
  const group = ART_FRAME_GROUPS.get(groupName);
  const frames = loadedFrames(textures, group);
  return group === undefined || frames.length === 0 ? undefined : { atlas: group.atlas, frames };
}
