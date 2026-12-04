import { describe, expect, it, vi } from 'vitest';
import {
  readAtlasManifest,
  readCharacterGroupName,
  readFootprints,
  readFrameGroups,
  readNumberRecord,
} from '@/game/assets/artAtlases';

describe('readAtlasManifest', () => {
  it('returns nothing when the art module is missing or has no manifest', () => {
    expect(readAtlasManifest(undefined)).toEqual([]);
    expect(readAtlasManifest({})).toEqual([]);
  });

  it('reads valid entries and normalises paths relative to public/', () => {
    const entries = readAtlasManifest({
      ATLAS_MANIFEST: [
        { key: 'atlas_core', png: 'assets/atlases/atlas_core.png', json: 'assets/atlases/atlas_core.json' },
        { key: 'atlas_r1', png: '/assets/atlases/atlas_r1.png', json: 'public/assets/atlases/atlas_r1.json' },
      ],
    });
    expect(entries).toEqual([
      { key: 'atlas_core', png: 'assets/atlases/atlas_core.png', json: 'assets/atlases/atlas_core.json' },
      { key: 'atlas_r1', png: 'assets/atlases/atlas_r1.png', json: 'assets/atlases/atlas_r1.json' },
    ]);
  });

  it('skips invalid and duplicate entries with a warning', () => {
    const warn = vi.fn();
    const entries = readAtlasManifest(
      {
        ATLAS_MANIFEST: [
          { key: 'a', png: 'a.png', json: 'a.json' },
          { key: 'a', png: 'b.png', json: 'b.json' },
          { key: 'c', png: 3 },
          null,
        ],
      },
      warn,
    );
    expect(entries.map((entry) => entry.key)).toEqual(['a']);
    expect(warn).toHaveBeenCalledTimes(3);
    expect(readAtlasManifest({ ATLAS_MANIFEST: 'nope' }, warn)).toEqual([]);
  });

});

describe('art module readers', () => {
  const module = {
    ART_FRAMES: {
      char_warrior_run: { atlas: 'atlas_class_warrior', frames: ['char_warrior_run_00', 'char_warrior_run_01'] },
      broken: { atlas: 3, frames: [] },
      empty: { atlas: 'a', frames: [] },
    },
    PROP_FOOTPRINTS: { prop_tree: { width: 14, height: 6 }, bad: { width: 0, height: 2 } },
    ART_ANIMATION_FPS: { idle: 8, run: 12, bad: 'x' },
    CHARACTER_ANIMATIONS: { warrior: { idle: 'char_warrior_idle', run: 'char_warrior_run', dodge: 'char_warrior_dodge' } },
  };

  it('reads frame groups and skips invalid ones', () => {
    const groups = readFrameGroups(module);
    expect([...groups.keys()]).toEqual(['char_warrior_run']);
    expect(groups.get('char_warrior_run')?.frames).toHaveLength(2);
    expect(readFrameGroups(undefined).size).toBe(0);
  });

  it('reads footprints and number records', () => {
    expect([...readFootprints(module, 'PROP_FOOTPRINTS').entries()]).toEqual([['prop_tree', { width: 14, height: 6 }]]);
    expect([...readNumberRecord(module, 'ART_ANIMATION_FPS').entries()]).toEqual([
      ['idle', 8],
      ['run', 12],
    ]);
    expect(readFootprints({}, 'PROP_FOOTPRINTS').size).toBe(0);
  });

  it('resolves character animation groups with a naming fallback', () => {
    expect(readCharacterGroupName(module, 'warrior', 'run')).toBe('char_warrior_run');
    expect(readCharacterGroupName(module, 'elementalist', 'dodge')).toBe('char_elementalist_dodge');
  });
});
