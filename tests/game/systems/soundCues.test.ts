import { describe, expect, it } from 'vitest';
import { playerSounds } from '@/data/player';
import { soundPatches } from '@/data/audio/soundPatches';
import { screenPan, SoundCueCollector } from '@/game/systems/soundCues';
import type { SoundRef } from '@/shared/content';
import type { SoundCueBatch } from '@/shared/events';

const HIT: SoundRef = 'sound:sfx_impact_physical';
const DASH: SoundRef = 'sound:sfx_player_dash';
const LOOP: SoundRef = 'sound:inst_lost_forest_drone';

function setup(): { cues: SoundCueCollector; batches: SoundCueBatch[] } {
  const batches: SoundCueBatch[] = [];
  return { cues: new SoundCueCollector((batch) => batches.push(batch)), batches };
}

describe('SoundCueCollector', () => {
  it('sends nothing in a frame without cues', () => {
    const { cues, batches } = setup();
    expect(cues.flush()).toBe(false);
    expect(batches).toEqual([]);
  });

  it('sends at most one batch per frame and bundles equal cues via count', () => {
    const { cues, batches } = setup();
    cues.play(HIT, -0.5);
    cues.play(DASH);
    cues.play(HIT, 0.5);
    cues.play(HIT);
    expect(cues.flush()).toBe(true);
    expect(batches).toEqual([{ cues: [{ sound: HIT, count: 3, pan: 0 }, { sound: DASH, count: 1 }] }]);
    // The next frame starts empty; slots are reused.
    expect(cues.flush()).toBe(false);
    cues.play(DASH);
    cues.flush();
    expect(batches[1]).toEqual({ cues: [{ sound: DASH, count: 1 }] });
  });

  it('keeps the longest duration of a bundled cue and clamps pan', () => {
    const { cues, batches } = setup();
    cues.play('sound:sfx_telegraph_major', 3, 0.8);
    cues.play('sound:sfx_telegraph_major', undefined, 1.2);
    cues.flush();
    expect(batches[0]?.cues).toEqual([{ sound: 'sound:sfx_telegraph_major', count: 2, pan: 1, duration: 1.2 }]);
  });

  it('pans world sounds from their screen position', () => {
    const { cues, batches } = setup();
    cues.setListener(1000, 960);
    cues.playAt(HIT, 1480);
    cues.flush();
    expect(batches[0]?.cues[0]?.pan).toBeCloseTo(0.5, 10);
    expect(screenPan(0, 1000, 960)).toBe(-1);
    expect(screenPan(500, 1000, 0)).toBe(0);
  });

  it('hands out unique loop ids and sends loop commands in order with the frame batch', () => {
    const { cues, batches } = setup();
    const first = cues.startLoop(LOOP, 0.2, { intensity: 1 });
    const second = cues.startLoop(LOOP);
    expect(second).not.toBe(first);
    cues.updateLoop(first, undefined, { intensity: 0.5 });
    cues.stopLoop(second, 0.3);
    cues.stopLoop(second); // already stopped: ignored
    cues.updateLoop(99, 0); // unknown: ignored
    cues.flush();
    expect(batches).toEqual([
      {
        cues: [],
        loops: [
          { action: 'start', loopId: first, sound: LOOP, pan: 0.2, params: { intensity: 1 } },
          { action: 'start', loopId: second, sound: LOOP },
          { action: 'update', loopId: first, params: { intensity: 0.5 } },
          { action: 'stop', loopId: second, fadeOut: 0.3 },
        ],
      },
    ]);
    expect(cues.activeLoopCount).toBe(1);
  });

  it('stops every running loop at the run end and never reuses ids', () => {
    const { cues, batches } = setup();
    const a = cues.startLoop(LOOP);
    const b = cues.startLoop(LOOP);
    cues.flush();
    cues.stopAllLoops();
    cues.flush();
    expect(batches[1]?.loops).toEqual([
      { action: 'stop', loopId: a },
      { action: 'stop', loopId: b },
    ]);
    expect(cues.activeLoopCount).toBe(0);
    expect(cues.startLoop(LOOP)).toBeGreaterThan(b);
  });

  it('drops pending one-shots on clearCues but keeps loop commands', () => {
    const { cues, batches } = setup();
    cues.play(HIT);
    const loop = cues.startLoop(LOOP);
    cues.clearCues();
    cues.flush();
    expect(batches).toEqual([{ cues: [], loops: [{ action: 'start', loopId: loop, sound: LOOP }] }]);
  });

  it('does not mutate an emitted batch afterwards', () => {
    const { cues, batches } = setup();
    cues.play(HIT);
    cues.flush();
    const snapshot = JSON.stringify(batches[0]);
    cues.play(HIT);
    cues.play(HIT);
    cues.flush();
    expect(JSON.stringify(batches[0])).toBe(snapshot);
  });

  it('player sounds point at existing sound patches', () => {
    const ids = new Set(soundPatches.map((patch) => `sound:${patch.id}`));
    expect(ids.has(playerSounds.dash)).toBe(true);
    expect(ids.has(playerSounds.dashReady)).toBe(true);
  });
});
