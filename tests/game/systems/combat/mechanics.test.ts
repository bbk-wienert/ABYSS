import { describe, expect, it } from 'vitest';
import { statusEffects, statusEffectTuning } from '@/data/statusEffects';
import {
  buildStatusTable,
  circleIntersectsShape,
  damageTypeIndex,
  enemyPullSpeed,
  HitRegistry,
  ImbueState,
  KnockbackBudget,
  NO_OBSTACLES,
  PlayerPullAccumulator,
  ProjectilePool,
  ProjectileSpawn,
  RectObstacleField,
  ShapeQuery,
  StaggerMeter,
  staggerPointsOfHit,
  statusIndex,
  StatusRuntime,
  type ProjectileHandler,
  type StatusHost,
} from '@/game/systems/combat';
import { SpatialGrid } from '@/game/systems/spatialGrid';
import type { EffectDefOf } from '@/shared/content';

describe('hit registry (7.3)', () => {
  it('a one-shot instance never hits a target twice; rehit after the interval', () => {
    const registry = new HitRegistry(8, 16);
    const once = registry.acquire();
    expect(registry.tryHit(once, 3, 0, null)).toBe(true);
    expect(registry.tryHit(once, 3, 100, null)).toBe(false);
    const zone = registry.acquire();
    expect(registry.tryHit(zone, 3, 0, 0.5)).toBe(true);
    expect(registry.tryHit(zone, 3, 0.4, 0.5)).toBe(false);
    expect(registry.tryHit(zone, 3, 0.5, 0.5)).toBe(true);
  });
  it('a released registry is reused clean; refcount keeps shared registries alive', () => {
    const registry = new HitRegistry(2, 4);
    const id = registry.acquire();
    registry.tryHit(id, 1, 0, null);
    registry.retain(id);
    registry.release(id);
    expect(registry.isActive(id)).toBe(true);
    registry.release(id);
    expect(registry.isActive(id)).toBe(false);
    const again = registry.acquire();
    expect(registry.canHit(again, 1, 0)).toBe(true);
  });
});

function statusRuntime(): StatusRuntime {
  return new StatusRuntime(buildStatusTable(statusEffects, statusEffectTuning), 16);
}

const NO_HOST: StatusHost = { resolveDot: (_t, _i, potency) => potency, applyDot: () => undefined };
const PHYSICAL = damageTypeIndex('physical');

describe('status effects (6)', () => {
  it('refresh keeps one stack, stack adds up to the maximum and replaces the weakest', () => {
    const runtime = statusRuntime();
    const burn = statusIndex('burn');
    runtime.apply(0, burn, 'normal', 2, PHYSICAL, 0);
    runtime.apply(0, burn, 'normal', 3, PHYSICAL, 0);
    expect(runtime.stackCount(0, burn)).toBe(1);
    expect(runtime.stackPotency(0, burn, 0)).toBe(3);
    const bleed = statusIndex('bleed');
    for (let index = 0; index < 10; index += 1) {
      runtime.apply(0, bleed, 'normal', 1 + index, PHYSICAL, 0);
    }
    expect(runtime.stackCount(0, bleed)).toBe(10);
    runtime.apply(0, bleed, 'normal', 50, PHYSICAL, 0);
    expect(runtime.stackCount(0, bleed)).toBe(10);
    expect(runtime.remainingDotPotency(0, bleed)).toBeGreaterThan(0);
    let sum = 0;
    for (let stack = 0; stack < 10; stack += 1) {
      sum += runtime.stackPotency(0, bleed, stack);
    }
    expect(sum).toBe(55 - 1 + 50);
  });
  it('chill 5 stacks → freeze with immunity window; bosses get −30 % instead', () => {
    const runtime = statusRuntime();
    const chill = statusIndex('chill');
    const freeze = statusIndex('freeze');
    for (let index = 0; index < 5; index += 1) {
      runtime.apply(1, chill, 'normal', 0, PHYSICAL, 0);
    }
    expect(runtime.stackCount(1, freeze)).toBe(1);
    expect(runtime.isIncapacitated(1)).toBe(true);
    runtime.update(10, NO_HOST);
    expect(runtime.immunityTime(1, freeze) >= 0).toBe(true);
    for (let index = 0; index < 5; index += 1) {
      runtime.apply(2, chill, 'boss', 0, PHYSICAL, 0);
    }
    expect(runtime.isIncapacitated(2)).toBe(false);
    expect(runtime.speedMultiplier(2)).toBeLessThan(1);
  });
  it('control by role: elite slow −22.5 %, boss slow −15 %, boss stun → stagger, boss fear immune', () => {
    const runtime = statusRuntime();
    const slow = statusIndex('slow');
    runtime.apply(3, slow, 'elite', 0, PHYSICAL, 0);
    runtime.apply(4, slow, 'boss', 0, PHYSICAL, 0);
    expect(runtime.speedMultiplier(3)).toBeCloseTo(1 - 0.225, 6);
    expect(runtime.speedMultiplier(4)).toBeCloseTo(1 - 0.15, 6);
    expect(runtime.apply(4, statusIndex('stun'), 'boss', 0, PHYSICAL, 0)).toBe('stagger');
    expect(runtime.apply(4, statusIndex('fear'), 'boss', 0, PHYSICAL, 0)).toBe('immune');
    const stun = statusIndex('stun');
    runtime.apply(5, stun, 'elite', 0, PHYSICAL, 0);
    runtime.apply(6, stun, 'normal', 0, PHYSICAL, 0);
    expect(runtime.remainingTime(5, stun)).toBeCloseTo(runtime.remainingTime(6, stun) / 2, 6);
  });
  it('enemy slows are capped at −70 %', () => {
    const runtime = statusRuntime();
    runtime.apply(7, statusIndex('slow'), 'normal', 0, PHYSICAL, 0);
    for (let index = 0; index < 4; index += 1) {
      runtime.apply(7, statusIndex('chill'), 'normal', 0, PHYSICAL, 0);
    }
    expect(runtime.speedMultiplier(7)).toBeGreaterThanOrEqual(0.3 - 1e-9);
  });
  it('first DoT tick after one interval, ticks over the duration', () => {
    const runtime = statusRuntime();
    const ticks: number[] = [];
    const host: StatusHost = { resolveDot: (_t, _i, potency) => potency, applyDot: (_t, _s, amount) => ticks.push(amount) };
    runtime.apply(8, statusIndex('bleed'), 'normal', 2, PHYSICAL, 0);
    runtime.update(0.49, host);
    expect(ticks).toHaveLength(0);
    for (let frame = 0; frame < 300; frame += 1) {
      runtime.update(1 / 60, host);
    }
    expect(ticks.length).toBe(4);
    expect(ticks.reduce((a, b) => a + b, 0)).toBe(8);
  });
});

describe('stagger (7.6)', () => {
  it('points = stagger_power × stun chance; sources without stun give 0', () => {
    expect(staggerPointsOfHit(200, 0.25)).toBe(50);
    expect(staggerPointsOfHit(200, 0)).toBe(0);
  });
  it('escalates ×1.5, no lockout, +15 % vulnerability, 2 s', () => {
    const meter = new StaggerMeter({ threshold: 100 });
    meter.addPoints(100);
    expect(meter.update(0.01, true)).toBe(true);
    expect(meter.isStaggered).toBe(true);
    expect(meter.vulnerability).toBeCloseTo(0.15, 10);
    meter.addPoints(50);
    expect(meter.points).toBe(0);
    meter.update(2, true);
    expect(meter.isStaggered).toBe(false);
    expect(meter.threshold).toBe(150);
    meter.addPoints(150);
    expect(meter.update(0.01, true)).toBe(true);
  });
  it('decays only after 4 s without points; waits for a staggerable moment', () => {
    const meter = new StaggerMeter({ threshold: 100 });
    meter.addPoints(50);
    meter.update(4, true);
    expect(meter.points).toBe(50);
    meter.update(1, true);
    expect(meter.points).toBeCloseTo(45, 6);
    meter.addPoints(100);
    expect(meter.update(0.1, false)).toBe(false);
    expect(meter.isPending).toBe(true);
    expect(meter.update(0.1, true)).toBe(true);
  });
});

describe('knockback and pull (7.5)', () => {
  it('one impulse per 0.25 s, the strongest wins; bosses (resist 1) immune', () => {
    const budget = new KnockbackBudget(4);
    const impulses: number[] = [];
    const sink = (_t: number, vx: number): void => {
      impulses.push(vx);
    };
    budget.push(0, 30, 0, 1, 0);
    budget.push(0, 90, 0, 1, 0);
    budget.flush(0, sink);
    budget.push(0, 90, 0, 1, 0);
    budget.flush(0.1, sink);
    budget.push(0, 60, 0, 1, 0);
    budget.flush(0.25, sink);
    budget.push(1, 90, 1, 1, 0);
    budget.flush(1, sink);
    expect(impulses).toHaveLength(2);
    expect(impulses[0]).toBeCloseTo(90 / 0.12, 6);
    expect(impulses[1]).toBeCloseTo(60 / 0.12, 6);
    expect(enemyPullSpeed(200, 1)).toBe(0);
  });
  it('pulls on the player: ≤ 120 u/s per source and in sum, ≤ 60 % of the current speed while slowed', () => {
    const pull = new PlayerPullAccumulator();
    pull.add(1, 0, 300);
    pull.add(0, 1, 300);
    pull.resolve(200, false);
    expect(Math.hypot(pull.velocityX, pull.velocityY)).toBeCloseTo(120, 6);
    pull.add(1, 0, 100);
    pull.resolve(100, true);
    expect(pull.velocityX).toBeCloseTo(60, 6);
  });
});

describe('imbue (12.4)', () => {
  const block = {
    kind: 'imbue', effectId: 'test_imbue', affects: ['physical_weapon'], charges: 3, duration: 3,
    addComponent: { type: 'fire', share: 0.2 }, statuses: [{ id: 'burn', chance: 0.35 }],
  } as unknown as EffectDefOf<'imbue'>;
  it('charges count hitting attacks; the imbue expires after its duration', () => {
    const imbue = new ImbueState();
    imbue.apply(block);
    expect(imbue.consumeForAttack('magical')).toBe(false);
    expect(imbue.consumeForAttack('physical')).toBe(true);
    expect(imbue.chargesLeft).toBe(2);
    imbue.update(3);
    expect(imbue.consumeForAttack('physical')).toBe(false);
  });
});

describe('shapes (7.2)', () => {
  it('arc respects angle and range; ring excludes the inner circle; line has width', () => {
    const shape = new ShapeQuery();
    shape.kind = 'arc';
    shape.radius = 100;
    shape.angle = 90;
    shape.dirX = 1;
    shape.dirY = 0;
    expect(circleIntersectsShape(shape, 80, 0, 5)).toBe(true);
    expect(circleIntersectsShape(shape, -80, 0, 5)).toBe(false);
    expect(circleIntersectsShape(shape, 0, 80, 5)).toBe(false);
    expect(circleIntersectsShape(shape, 120, 0, 5)).toBe(false);
    shape.kind = 'ring';
    shape.innerRadius = 50;
    expect(circleIntersectsShape(shape, 10, 0, 5)).toBe(false);
    expect(circleIntersectsShape(shape, 0, -80, 5)).toBe(true);
    shape.kind = 'line';
    shape.width = 20;
    expect(circleIntersectsShape(shape, 90, 12, 5)).toBe(true);
    expect(circleIntersectsShape(shape, 90, 30, 5)).toBe(false);
  });
});

describe('projectiles (7.7, Q20)', () => {
  function handler(log: string[]): ProjectileHandler {
    return {
      onEnemyContact: () => true,
      onPlayerContact: () => true,
      onEnd: (_slot, reason) => log.push(reason),
      targetPosition: () => false,
    };
  }
  const wall = new RectObstacleField([{ x: 100, y: -50, width: 20, height: 100, kind: -1 }], 1000, 1000);
  const spawn = new ProjectileSpawn();
  spawn.x = 0;
  spawn.y = 0;
  spawn.dirX = 1;
  spawn.dirY = 0;
  spawn.speed = 600;
  spawn.range = 300;
  spawn.radius = 5;

  it('player projectiles fly through obstacles, enemy projectiles end at them', () => {
    const playerLog: string[] = [];
    const players = new ProjectilePool(4, 'player');
    players.spawn(spawn, handler(playerLog));
    for (let frame = 0; frame < 60; frame += 1) {
      players.step(1 / 60, null, wall, handler(playerLog), 9999, 9999, 10);
    }
    expect(playerLog).toEqual(['range']);
    const enemyLog: string[] = [];
    const enemies = new ProjectilePool(4, 'enemy');
    enemies.spawn(spawn, handler(enemyLog));
    for (let frame = 0; frame < 60; frame += 1) {
      enemies.step(1 / 60, null, wall, handler(enemyLog), 9999, 9999, 10);
    }
    expect(enemyLog).toEqual(['obstacle']);
  });
  it('no tunnelling through a small target at high speed; pool full evicts the oldest player projectile', () => {
    const grid = new SpatialGrid({ worldWidth: 1000, worldHeight: 1000, cellSize: 64, capacity: 4 });
    grid.insert(0, 150, 0, 2);
    const log: string[] = [];
    const pool = new ProjectilePool(1, 'player');
    const fast = new ProjectileSpawn();
    Object.assign(fast, { x: 0, y: 0, dirX: 1, dirY: 0, speed: 6000, range: 300, radius: 2 });
    pool.spawn(fast, handler(log));
    pool.step(1 / 30, grid, NO_OBSTACLES, handler(log), 0, 0, 0);
    expect(log).toEqual(['consumed']);
    pool.spawn(fast, handler(log));
    pool.spawn(fast, handler(log));
    expect(log).toEqual(['consumed', 'evicted']);
    const enemies = new ProjectilePool(1, 'enemy');
    enemies.spawn(fast, handler(log));
    expect(enemies.spawn(fast, handler(log))).toBe(-1);
    expect(enemies.rejectedSpawns).toBe(1);
  });
});
