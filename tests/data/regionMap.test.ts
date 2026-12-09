import { describe, expect, it } from 'vitest';
import { contentBundle } from '@/data';
import { PROP_FOOTPRINTS } from '@/data/art';

/*
 * MILESTONE_2_PLAN A3: map and beat of the shipped regions match the art and
 * audio data (cross-checks the content validation cannot do).
 */

describe('region data (A3)', () => {
  it.each(contentBundle.region.map((region) => [region.id, region] as const))(
    '%s lists only props with an art footprint',
    (regionId, region) => {
      for (const kind of region.map.obstacles.kinds) {
        expect(Object.keys(PROP_FOOTPRINTS), kind.prop).toContain(`prop_${regionId}_${kind.prop}`);
      }
    },
  );

  it('lost_forest has a beat that matches the beat-coupled region music', () => {
    const region = contentBundle.region.find((entry) => entry.id === 'lost_forest');
    const music = contentBundle.music.find((piece) => piece.id === 'music_lost_forest');

    expect(region?.beat).toBeDefined();
    expect(music?.tempo).toEqual({ source: 'region_beat' });
    expect(region?.beat?.beatsPerBar).toBe(music?.meter[0]);
    expect(region?.beat?.bpm).toBe(music?.transitions?.freeRunBpm);
  });
});
