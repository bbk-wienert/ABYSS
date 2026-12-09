import { beforeAll, describe, expect, it } from 'vitest';
import { ENEMY_IDS, enemyRules } from '@/data/enemies';
import { lostForestSpawnProfile } from '@/data/waves';
import { ENEMY_STATE } from '@/game/systems/enemies';
import { createHarness, FRAME } from './enemyTestKit';

/*
 * Region 1 timeline in simulation (ENEMY 8.5): a player circles the map
 * centre at 126 u/s and kills what comes close (aura damage growing with
 * time); elites die after their fourth attack, the guardian (G2) is reported
 * dead at 5:00. Checked: budgets, events, reliefs, harbinger and boss stop.
 */

interface Sample {
  time: number;
  segment: string | null;
  normal: number;
  used: number;
  elites: number;
  ranged: number;
  markers: number;
  projectiles: number;
  multiplier: number;
}

const SIM_SECONDS = 540;
const samples: Sample[] = [];
const spawnTimes: { time: number; enemyId: string; elite: boolean; eventId: string | null; segment: string | null }[] = [];
const waveEvents: { id: string; phase: string; time: number }[] = [];
const killsByRole: Record<string, number> = {};
const fogChecks = { inside: 0, outside: 0 };
let maxNormal = 0;
let maxUsed = 0;
let maxMarkers = 0;
let maxProjectiles = 0;
let rangedShareViolations = 0;

beforeAll(() => {
  let segment: string | null = null;
  const harness = createHarness(
    { director: true, seed: 11 },
    {
      onSpawn: (event) => {
        spawnTimes.push({ time: harness.system.now, enemyId: String(event.enemyId), elite: event.isElite, eventId: event.eventId, segment });
        if (event.role === 'ranged') {
          // ENEMY 1.4.8: a ranged spawn only while ranged ≤ 20 % of the active enemies (basis ≥ alive_min).
          const pool = harness.system.pool;
          const ranged = pool.countByRole[pool.types.get(ENEMY_IDS.thornSpitter).roleIndex] ?? 0;
          const basis = Math.max(pool.normalCount, aliveMinAt(harness.system.now));
          if (ranged > Math.max(1, Math.floor(enemyRules.limits.rangedShare * basis)) + 1) {
            rangedShareViolations += 1;
          }
        }
      },
      onKill: (event) => {
        killsByRole[event.role] = (killsByRole[event.role] ?? 0) + 1;
      },
      onWaveEvent: (event) => waveEvents.push({ id: event.id, phase: event.phase, time: event.time }),
      onSegmentChanged: (id) => {
        segment = id;
      },
    },
  );
  const { system, player } = harness;
  const pool = system.pool;
  const rangedRole = pool.types.get(ENEMY_IDS.thornSpitter).roleIndex;
  let angle = 0;
  const frames = Math.round(SIM_SECONDS / FRAME);
  for (let frame = 0; frame < frames; frame += 1) {
    angle += (126 / 700) * FRAME;
    player.vx = -Math.sin(angle) * 126;
    player.vy = Math.cos(angle) * 126;
    player.x = 3000 + Math.cos(angle) * 700;
    player.y = 3000 + Math.sin(angle) * 700;
    const now = system.now;
    const dps = 40 * (1 + now / 45);
    for (let index = 0; index < pool.usedCount; index += 1) {
      const id = pool.list[index] ?? -1;
      if (!pool.isAlive(id)) {
        continue;
      }
      const type = pool.typeOf(id);
      if (type.isElite) {
        // Elites fall after their fourth attack.
        if ((pool.attackCount[id] ?? 0) >= 4) {
          pool.applyDamage(id, 1e9);
        }
        continue;
      }
      const distance = Math.hypot((pool.posX[id] ?? 0) - player.x, (pool.posY[id] ?? 0) - player.y);
      if (distance < 300) {
        pool.applyDamage(id, dps * FRAME);
      }
    }
    if (Math.abs(now - 300) < FRAME / 2) {
      system.notifyGuardianDefeated();
    }
    harness.step();
    maxNormal = Math.max(maxNormal, pool.normalCount);
    maxUsed = Math.max(maxUsed, pool.usedCount);
    maxMarkers = Math.max(maxMarkers, system.telegraphs.usedCount);
    maxProjectiles = Math.max(maxProjectiles, system.projectiles.activeCount);
    const ranged = pool.countByRole[rangedRole] ?? 0;
    if (system.fog.isEffective(system.now)) {
      if (system.isInFog(system.fog.centerX, system.fog.centerY)) {
        fogChecks.inside += 1;
      }
      if (system.isInFog(system.fog.centerX + 1200, system.fog.centerY)) {
        fogChecks.outside += 1;
      }
    }
    if (frame % 15 === 0) {
      samples.push({
        time: system.now,
        segment,
        normal: pool.normalCount,
        used: pool.usedCount,
        elites: pool.eliteCount,
        ranged,
        markers: system.telegraphs.usedCount,
        projectiles: system.projectiles.activeCount,
        multiplier: system.director.multiplier,
      });
    }
  }
}, 60_000);

function aliveMinAt(time: number): number {
  let value = 0;
  for (const segment of lostForestSpawnProfile.segments) {
    if (segment.startTime <= time) {
      const progress = Math.min(1, Math.max(0, (time - segment.startTime) / (segment.endTime - segment.startTime)));
      value = segment.aliveMinStart + (segment.aliveMinEnd - segment.aliveMinStart) * progress;
    }
  }
  return value;
}

function aliveMaxAt(time: number): number {
  let value = 0;
  for (const segment of lostForestSpawnProfile.segments) {
    if (segment.startTime <= time) {
      const progress = Math.min(1, Math.max(0, (time - segment.startTime) / (segment.endTime - segment.startTime)));
      value = segment.aliveMaxStart + (segment.aliveMaxEnd - segment.aliveMaxStart) * progress;
    }
  }
  return value;
}

describe('Region 1 timeline (ENEMY 8.5) in simulation', () => {
  it('runs every segment and spawns in each of them', () => {
    for (const segment of lostForestSpawnProfile.segments) {
      const spawned = spawnTimes.filter((spawn) => spawn.segment === segment.id && !spawn.elite).length;
      expect(spawned, segment.id).toBeGreaterThan(0);
    }
    expect(spawnTimes.filter((spawn) => !spawn.elite).length).toBeGreaterThan(400);
  });

  it('holds the budgets: 300 enemies, 280 normal, 64 markers, 250 enemy projectiles', () => {
    expect(maxUsed).toBeLessThanOrEqual(enemyRules.limits.total);
    expect(maxNormal).toBeLessThanOrEqual(enemyRules.limits.normal);
    expect(maxMarkers).toBeLessThanOrEqual(enemyRules.limits.telegraphMarkers);
    expect(maxProjectiles).toBeLessThanOrEqual(enemyRules.limits.enemyProjectiles);
    expect(rangedShareViolations).toBe(0);
  });

  it('keeps the active normal enemies at or below alive_max (horde on top)', () => {
    for (const sample of samples) {
      const horde = sample.time >= 225 ? 42 : 0;
      expect(sample.normal, `t=${sample.time.toFixed(1)}`).toBeLessThanOrEqual(Math.ceil(aliveMaxAt(sample.time)) + horde + 8);
    }
    const beforeHorde = samples.filter((sample) => sample.time < 225);
    for (const sample of beforeHorde) {
      expect(sample.normal, `t=${sample.time.toFixed(1)}`).toBeLessThanOrEqual(Math.ceil(aliveMaxAt(sample.time)) + 8);
    }
  });

  it('reaches the segment density (alive_min) under kill pressure', () => {
    for (const segment of lostForestSpawnProfile.segments.slice(0, 5)) {
      const late = samples.filter((sample) => sample.time > segment.endTime - 8 && sample.time < segment.endTime);
      const best = Math.max(...late.map((sample) => sample.normal));
      expect(best, segment.id).toBeGreaterThanOrEqual(segment.aliveMinEnd * 0.8);
    }
  });

  it('fires all events in order and spawns the elites', () => {
    const started = waveEvents.filter((event) => event.phase === 'started').map((event) => event.id);
    expect(started).toEqual(lostForestSpawnProfile.events.map((event) => event.id));
    for (const event of lostForestSpawnProfile.events) {
      const start = waveEvents.find((entry) => entry.id === event.id && entry.phase === 'started');
      expect(start?.time ?? 0).toBeGreaterThanOrEqual(event.time);
      expect(start?.time ?? 0).toBeLessThan(event.time + 0.3);
    }
    const elites = spawnTimes.filter((spawn) => spawn.elite);
    expect(elites.map((spawn) => spawn.enemyId)).toEqual([
      ENEMY_IDS.rotbarkColossus,
      ENEMY_IDS.wispMatron,
      ENEMY_IDS.rotbarkColossus,
      ENEMY_IDS.wispMatron,
    ]);
    expect(killsByRole['elite']).toBe(4);
  });

  it('the horde comes as an encircle of 42 behind one ring marker', () => {
    const horde = spawnTimes.filter((spawn) => spawn.eventId === 'lost_forest_horde');
    expect(horde.length).toBe(42);
    for (const spawn of horde) {
      expect(spawn.time).toBeGreaterThanOrEqual(225 + 0.9);
    }
  });

  it('scales the spawn rate: elite ×0.8, horde ×0.5, guardian ×0.3, reliefs, harbinger and boss ×0', () => {
    const at = (time: number) => samples.reduce((best, sample) => (Math.abs(sample.time - time) < Math.abs(best.time - time) ? sample : best));
    expect(at(152).multiplier).toBeCloseTo(0.8, 5);
    expect(at(230).multiplier).toBeCloseTo(0.5, 5);
    expect(at(240).multiplier).toBeCloseTo(0.5, 5); // relief after the horde
    expect(at(280).multiplier).toBeCloseTo(0.3, 5);
    expect(at(310).multiplier).toBeCloseTo(0.6, 5); // relief after the guardian
    expect(at(330).multiplier).toBeCloseTo(1, 5);
    expect(at(500).multiplier).toBe(0);
    expect(at(530).multiplier).toBe(0);
  });

  it('no normal spawns during the harbinger and the boss', () => {
    const late = spawnTimes.filter((spawn) => spawn.time > 495.3 && !spawn.elite && spawn.eventId === null);
    // In-sight spawns that were already behind their marker may still appear for ≤ 1 s.
    expect(late.every((spawn) => spawn.time < 496.5)).toBe(true);
  });

  it('the fog wall slows outside the ring only', () => {
    expect(fogChecks.outside).toBeGreaterThan(0);
    expect(fogChecks.inside).toBe(0);
  });

  it('enemies die and leave the pool (no leaks)', () => {
    expect((killsByRole['swarm'] ?? 0) + (killsByRole['brute'] ?? 0)).toBeGreaterThan(200);
    const last = samples[samples.length - 1];
    expect(last?.used).toBeLessThanOrEqual(enemyRules.limits.total);
    expect(ENEMY_STATE.free).toBe(0);
  });
});
