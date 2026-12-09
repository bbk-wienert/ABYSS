import { describe, expect, it } from 'vitest';
import { enemies, enemyProfiles, enemyRules, ENEMY_IDS } from '@/data/enemies';
import { ENEMY_STATE, EnemyPool, EnemyTypeTable, TelegraphPool, MARKER_SHAPE, FogWall } from '@/game/systems/enemies';
import { lostForestWaveTuning } from '@/data/waves';

const types = new EnemyTypeTable(enemies, enemyProfiles, enemyRules);

describe('EnemyPool (SoA, CombatTargetAdapter)', () => {
  it('allocates, counts by type/role and frees with generation bump', () => {
    const pool = new EnemyPool(4, types);
    const woodsman = types.get(ENEMY_IDS.hollowWoodsman);
    const elite = types.get(ENEMY_IDS.rotbarkColossus);
    const a = pool.allocate(woodsman);
    const b = pool.allocate(elite);
    expect(pool.state[a]).toBe(ENEMY_STATE.pending);
    expect(pool.isAlive(a)).toBe(false);
    pool.state[a] = ENEMY_STATE.moving;
    expect(pool.isAlive(a)).toBe(true);
    expect(pool.normalCount).toBe(1);
    expect(pool.eliteCount).toBe(1);
    expect(pool.countByType[woodsman.index]).toBe(1);
    expect(pool.countByRole[woodsman.roleIndex]).toBe(1);
    const generation = pool.generation[a] ?? 0;
    pool.free(a);
    expect(pool.usedCount).toBe(1);
    expect(pool.activeIdAt(0)).toBe(b);
    const c = pool.allocate(woodsman);
    expect(c).toBe(a);
    expect(pool.generation[c]).toBe(generation + 1);
    expect(pool.isSameAlive(c, generation)).toBe(false);
  });

  it('returns −1 when full', () => {
    const pool = new EnemyPool(1, types);
    expect(pool.allocate(types.get(ENEMY_IDS.rootling))).toBe(0);
    expect(pool.allocate(types.get(ENEMY_IDS.rootling))).toBe(-1);
  });

  it('applyDamage marks dying; adapter reads armour, resistances and the veil', () => {
    const pool = new EnemyPool(2, types);
    const id = pool.allocate(types.get(ENEMY_IDS.hollowWoodsman));
    pool.state[id] = ENEMY_STATE.moving;
    pool.hp[id] = 10;
    expect(pool.applyDamage(id, 4)).toBe(6);
    expect(pool.isAlive(id)).toBe(true);
    expect(pool.armor(id)).toBe(10);
    expect(pool.resistance(id, 'radiant')).toBeCloseTo(-0.1);
    pool.veil[id] = 0.5;
    pool.veilReduction[id] = 0.25;
    expect(pool.resistance(id, 'radiant')).toBeCloseTo(0.15);
    pool.applyDamage(id, 6);
    expect(pool.state[id]).toBe(ENEMY_STATE.dying);
    expect(pool.isAlive(id)).toBe(false);
    expect(pool.role(id)).toBe('brute');
    expect(pool.knockbackResist(id)).toBe(0.6);
    expect(pool.staggerProfile()).toBeNull();
    pool.applyImpulse(id, 100, 0, 0.2);
    expect(pool.impulseTime[id]).toBe(0.2);
  });
});

describe('TelegraphPool', () => {
  it('budget, progress, cancel fade and release', () => {
    const markers = new TelegraphPool(2);
    markers.setFadeDuration(0.2);
    const a = markers.acquire(0, MARKER_SHAPE.circle, 1, 0, 0, 1, 0, 100, 0, 1);
    const b = markers.acquire(1, MARKER_SHAPE.line, 1, 0, 0, 1, 0, 100, 20, 1);
    expect(markers.acquire(2, MARKER_SHAPE.cone, 0, 0, 0, 1, 0, 10, 10, 1)).toBe(-1);
    markers.update(0.5);
    expect(markers.progress(a)).toBeCloseTo(0.5);
    markers.cancel(a);
    markers.update(0.1);
    expect(markers.state[a]).toBe(2);
    markers.update(0.15);
    expect(markers.state[a]).toBe(0);
    markers.release(b);
    expect(markers.freeSlots).toBe(2);
  });
});

describe('FogWall', () => {
  it('telegraph, shrink and dissolve', () => {
    const def = lostForestWaveTuning.fogWall;
    const fog = new FogWall(def);
    fog.start(100, 0, 0);
    expect(fog.isActive(101)).toBe(true);
    expect(fog.isEffective(101)).toBe(false);
    expect(fog.radius(100 + def.telegraph + def.shrinkTime / 2)).toBeCloseTo((def.startRadius + def.endRadius) / 2);
    expect(fog.contains(100 + def.telegraph + def.shrinkTime, def.endRadius + 10, 0)).toBe(true);
    expect(fog.contains(100 + def.telegraph + def.shrinkTime, def.endRadius - 10, 0)).toBe(false);
    expect(fog.isActive(100 + fog.totalDuration + 0.1)).toBe(false);
  });
});
