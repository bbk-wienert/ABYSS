import { describe, expect, it } from 'vitest';
import { ART_ANIMATION_FPS, ENEMY_ANIMATIONS, ENEMY_ATTACK_WINDUP_FRAMES } from '@/data/art';
import { ENEMY_IDS, enemyRules } from '@/data/enemies';
import {
  DeathFxRing,
  ENEMY_ANIM,
  RIM_PULSE_HZ,
  RIM_PULSE_MIN,
  deathFps,
  enemyAnimFor,
  enemyAnimationGroups,
  fogEdgeRotation,
  fogEdgeSegmentCount,
  loopFrame,
  oneShotFrame,
  rimPulse,
  strikeFrame,
  windupFrame,
} from '@/game/objects/enemies/enemyAnimation';
import { ENEMY_STATE, EnemyDeathFeed } from '@/game/systems/enemies';
import { createHarness } from './enemyTestKit';

/*
 * G1b – rules of the enemy view that need no Phaser: attack wind-up and
 * strike frames, death playback, the 2 Hz rim pulse, the fog-wall edge
 * layout, the death-effect ring and the kill feed of `EnemySystem`.
 */

describe('enemy animation groups (ENEMY_ANIMATIONS)', () => {
  it('resolves all Region 1 enemies with a death group; swarm deaths are the shared ash', () => {
    for (const [id, groups] of Object.entries(ENEMY_ANIMATIONS)) {
      const resolved = enemyAnimationGroups(id, `enemy_lost_forest_${id}`);
      expect(resolved).toEqual(groups);
      expect(resolved.death, id).toBeDefined();
    }
    expect(enemyAnimationGroups(ENEMY_IDS.rootling, 'x').death).toBe('fx_enemy_ash_death');
  });

  it('falls back to the `<artKey>_*` convention without a death group for unknown enemies', () => {
    expect(enemyAnimationGroups('placeholder_enemy', 'enemy_x')).toEqual({ idle: 'enemy_x_idle', run: 'enemy_x_run', attack: 'enemy_x_attack' });
  });

  it('plays shared effects at effect speed and own deaths at figure speed (ART 2.5)', () => {
    expect(deathFps('fx_enemy_ash_death')).toBe(ART_ANIMATION_FPS.effect);
    expect(deathFps('enemy_lost_forest_antler_hound_death')).toBe(ART_ANIMATION_FPS.run);
  });
});

describe('attack frames', () => {
  it('maps the states to run, idle, wind-up and strike', () => {
    expect(enemyAnimFor(ENEMY_STATE.moving)).toBe(ENEMY_ANIM.run);
    expect(enemyAnimFor(ENEMY_STATE.spawning)).toBe(ENEMY_ANIM.run);
    expect(enemyAnimFor(ENEMY_STATE.targetLost)).toBe(ENEMY_ANIM.run);
    expect(enemyAnimFor(ENEMY_STATE.recovering)).toBe(ENEMY_ANIM.idle);
    expect(enemyAnimFor(ENEMY_STATE.disabled)).toBe(ENEMY_ANIM.idle);
    expect(enemyAnimFor(ENEMY_STATE.telegraph)).toBe(ENEMY_ANIM.windup);
    expect(enemyAnimFor(ENEMY_STATE.attacking)).toBe(ENEMY_ANIM.strike);
  });

  it('plays frames 00–02 while telegraphing and holds 02, never reaching the strike frame', () => {
    const fps = ART_ANIMATION_FPS.idle;
    expect(windupFrame(0, 4)).toBe(0);
    expect(windupFrame(1.01 / fps, 4)).toBe(1);
    expect(windupFrame(2.01 / fps, 4)).toBe(2);
    // Held until the end of the shortest telegraph (0.6 s) and beyond.
    expect(windupFrame(0.6, 4)).toBe(ENEMY_ATTACK_WINDUP_FRAMES - 1);
    expect(windupFrame(5, 4)).toBe(2);
    // The wind-up completes within the minimum telegraph (0.6 s).
    expect((ENEMY_ATTACK_WINDUP_FRAMES - 1) / fps).toBeLessThan(0.6);
    expect(windupFrame(-1, 4)).toBe(0);
  });

  it('shows frame 03 while attacking and clamps short groups', () => {
    expect(strikeFrame(4)).toBe(ENEMY_ATTACK_WINDUP_FRAMES);
    expect(strikeFrame(2)).toBe(1);
    expect(windupFrame(5, 2)).toBe(1);
    expect(strikeFrame(1)).toBe(0);
    expect(windupFrame(5, 1)).toBe(0);
  });

  it('loops run/idle frames within the group, desynchronised by slot', () => {
    for (let step = 0; step < 50; step += 1) {
      const frame = loopFrame(step * 0.037, 12, step, 6);
      expect(frame).toBeGreaterThanOrEqual(0);
      expect(frame).toBeLessThan(6);
    }
    expect(loopFrame(0, 12, 1, 6)).not.toBe(loopFrame(0, 12, 0, 6));
    expect(loopFrame(-3, 12, 0, 4)).toBeGreaterThanOrEqual(0);
    expect(loopFrame(10, 12, 0, 1)).toBe(0);
  });

  it('plays a death once and reports the end', () => {
    expect(oneShotFrame(0, 15, 4)).toBe(0);
    expect(oneShotFrame(3.5 / 15, 15, 4)).toBe(3);
    expect(oneShotFrame(4.01 / 15, 15, 4)).toBe(-1);
  });
});

describe('telegraph rim pulse (ART 7.5)', () => {
  it('starts at full brightness, never drops below the minimum and repeats at 2 Hz', () => {
    expect(RIM_PULSE_HZ).toBeLessThanOrEqual(2);
    expect(rimPulse(0)).toBeCloseTo(1);
    expect(rimPulse(1 / (2 * RIM_PULSE_HZ))).toBeCloseTo(RIM_PULSE_MIN);
    expect(rimPulse(1 / RIM_PULSE_HZ)).toBeCloseTo(1);
    for (let t = 0; t < 2; t += 0.013) {
      expect(rimPulse(t)).toBeGreaterThanOrEqual(RIM_PULSE_MIN - 1e-9);
      expect(rimPulse(t)).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
});

describe('fog wall edge layout', () => {
  it('closes the ring with segments no longer than the frame', () => {
    const segment = 16 * 3;
    for (const radius of [500, 800, 1100]) {
      const count = fogEdgeSegmentCount(radius, segment);
      expect((2 * Math.PI * radius) / count).toBeLessThanOrEqual(segment);
      expect((2 * Math.PI * radius) / (count - 1)).toBeGreaterThan(segment);
    }
    expect(fogEdgeSegmentCount(0, segment)).toBe(0);
  });

  it('turns the frame top (fog) outwards', () => {
    for (const angle of [0, 1, Math.PI / 2, Math.PI, 4]) {
      const rotation = fogEdgeRotation(angle);
      // Frame "up" (0, −1) rotated by `rotation`.
      const upX = Math.sin(rotation);
      const upY = -Math.cos(rotation);
      expect(upX).toBeCloseTo(Math.cos(angle));
      expect(upY).toBeCloseTo(Math.sin(angle));
    }
  });
});

describe('death effect ring', () => {
  it('hands out entries round-robin and replaces the oldest when full', () => {
    const ring = new DeathFxRing(3);
    expect(ring.acquire(0, 1, 1, 1, 0)).toBe(0);
    expect(ring.acquire(1, 2, 2, -1, 0.1)).toBe(1);
    expect(ring.acquire(2, 3, 3, 1, 0.2)).toBe(2);
    expect(ring.activeCount).toBe(3);
    // Full: the oldest (index 0) is reused, the count stays.
    expect(ring.acquire(4, 9, 9, -1, 0.3)).toBe(0);
    expect(ring.activeCount).toBe(3);
    expect(ring.visual[0]).toBe(4);
    expect(ring.facing[0]).toBe(-1);
    expect(ring.shownFrame[0]).toBe(-1);
    ring.release(1);
    ring.release(1);
    expect(ring.activeCount).toBe(2);
    ring.clear();
    expect(ring.activeCount).toBe(0);
  });
});

describe('kill feed of EnemySystem (death animation source)', () => {
  it('keeps the last `capacity` entries for readers with their own cursor', () => {
    const feed = new EnemyDeathFeed(2);
    feed.push(5, 1, 0, 10, 20, -1, 1);
    feed.push(6, 1, 1, 11, 21, 1, 1);
    feed.push(7, 2, 2, 12, 22, 1, 2);
    expect(feed.written).toBe(3);
    expect(feed.oldest).toBe(1);
    expect(feed.slot[feed.index(1)]).toBe(6);
    expect(feed.slot[feed.index(2)]).toBe(7);
    expect(feed.facing[feed.index(2)]).toBe(1);
  });

  it('records each kill with slot, generation, type, position and facing while the slot is freed at once', () => {
    const harness = createHarness();
    const { system, player } = harness;
    expect(system.deaths.capacity).toBe(enemyRules.limits.total);
    const rootling = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 300, player.y);
    harness.run(0.5);
    const generation = system.pool.generation[rootling] ?? 0;
    const x = system.pool.posX[rootling] ?? 0;
    const y = system.pool.posY[rootling] ?? 0;
    const before = system.deaths.written;
    system.pool.applyDamage(rootling, 1e6);
    harness.step();
    expect(system.deaths.written).toBe(before + 1);
    const index = system.deaths.index(before);
    expect(system.deaths.slot[index]).toBe(rootling);
    expect(system.deaths.generation[index]).toBe(generation);
    expect(system.deaths.type[index]).toBe(system.types.get(ENEMY_IDS.rootling).index);
    expect(system.deaths.x[index]).toBeCloseTo(x, 0);
    expect(system.deaths.y[index]).toBeCloseTo(y, 0);
    expect(Math.abs(system.deaths.facing[index] ?? 0)).toBe(1);
    // The logic slot is free again and can be reused immediately.
    expect(system.pool.state[rootling]).toBe(ENEMY_STATE.free);
    const next = system.spawnEnemy(ENEMY_IDS.rootling, player.x - 300, player.y);
    expect(next).toBe(rootling);
    expect(system.pool.generation[next]).not.toBe(generation);
  });

  it('writes nothing when the run is cleared (no deaths)', () => {
    const harness = createHarness();
    const { system, player } = harness;
    system.spawnEnemy(ENEMY_IDS.rootling, player.x + 300, player.y);
    harness.run(0.2);
    const before = system.deaths.written;
    system.clear();
    harness.step();
    expect(system.deaths.written).toBe(before);
  });
});
