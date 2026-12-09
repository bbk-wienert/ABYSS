import { describe, expect, it } from 'vitest';
import type { EffectDef } from '@/shared/content';
import type { HitEventData } from '@/game/systems/combat';
import { createHarness, FRAME, ORIGIN, run } from './harness';

function testBlock(kind: string, fields: Record<string, unknown>): EffectDef {
  return {
    kind,
    effectId: `test_${kind}`,
    tags: [],
    synergyTags: [],
    hitClass: 'magical',
    statuses: [],
    children: [],
    scaling: [],
    targeting: 'facing',
    ...fields,
  } as unknown as EffectDef;
}

interface HitRecord {
  readonly target: number;
  readonly amount: number;
  readonly crit: boolean;
  readonly type: string;
  readonly hitClass: string;
}

function recordHits(into: HitRecord[]): { onHit: (event: HitEventData) => void } {
  return {
    onHit: (event) => {
      into.push({ target: event.target, amount: event.amount, crit: event.isCrit, type: event.primaryType, hitClass: event.hitClass });
    },
  };
}

const MIXED = ['woodcutters_grief', 'cinder_staff', 'chaos_shard_focus', 'tristorm_blade'] as const;
/** Weapons whose hits only depend on timers (orbits and traps sample positions per frame). */
const TIMER_BASED = ['woodcutters_grief', 'cinder_staff', 'tristorm_blade', 'rimefrost_staff', 'pyrrhen_forgehammer'] as const;

function crowdRun(seed: number, seconds: number, dt: number, weaponIds: readonly string[] = MIXED): HitRecord[] {
  const hits: HitRecord[] = [];
  const { combat, targets } = createHarness({
    seed,
    events: {
      ...recordHits(hits),
      onDotTick: (event) => {
        hits.push({ target: event.target, amount: event.amount, crit: false, type: event.status, hitClass: 'dot' });
      },
    },
  });
  for (let index = 0; index < 20; index += 1) {
    targets.add(ORIGIN + 60 + (index % 5) * 30, ORIGIN - 60 + Math.floor(index / 5) * 30, { health: 400 });
  }
  weaponIds.forEach((id, slot) => {
    combat.equipWeapon(slot, id, 5);
  });
  run(combat, seconds, dt);
  return hits;
}

describe('CombatSystem – determinism and time (13)', () => {
  it('the same seed gives identical results', () => {
    expect(crowdRun(5, 20, FRAME)).toEqual(crowdRun(5, 20, FRAME));
    expect(crowdRun(5, 20, FRAME)).not.toEqual(crowdRun(6, 20, FRAME));
  });
  it('time_scale 0.5 over double the frames gives the same combat events', () => {
    const normal = crowdRun(3, 6, 1 / 60, TIMER_BASED);
    const slow = crowdRun(3, 6, 1 / 120, TIMER_BASED);
    expect(normal.length).toBeGreaterThan(100);
    expect(slow).toEqual(normal);
  });
  it('dt = 0 (pause, hit-stop) stops every combat timer', () => {
    const hits: HitRecord[] = [];
    const { combat, targets } = createHarness({ events: recordHits(hits) });
    targets.add(ORIGIN + 95, ORIGIN);
    combat.equipWeapon(0, 'ashen_longsword', 1);
    for (let frame = 0; frame < 600; frame += 1) {
      combat.update(0);
    }
    expect(hits).toHaveLength(0);
    expect(combat.now).toBe(0);
  });
});

describe('CombatSystem – hits (7)', () => {
  it('pierce 0 hits exactly one target', () => {
    const hits: HitRecord[] = [];
    const { combat, targets } = createHarness({ events: recordHits(hits) });
    targets.immortal = true;
    targets.add(ORIGIN + 100, ORIGIN);
    targets.add(ORIGIN + 140, ORIGIN);
    combat.equipWeapon(0, 'yew_huntbow', 1);
    run(combat, 0.9);
    expect(hits.map((hit) => hit.target)).toEqual([0]);
  });
  it('max_targets is respected, nearest targets first (default 40)', () => {
    const hits: HitRecord[] = [];
    const { combat, targets } = createHarness({ events: recordHits(hits) });
    targets.immortal = true;
    for (let index = 0; index < 50; index += 1) {
      targets.add(ORIGIN + 10 + index * 3, ORIGIN, { radius: 2 });
    }
    combat.castEffect(testBlock('aoe', { shape: 'circle', radius: 400, damage: { base: 10, components: [{ type: 'fire', share: 1 }] } }), {
      originX: ORIGIN, originY: ORIGIN, dirX: 1, dirY: 0,
    });
    run(combat, 0.1);
    expect(hits).toHaveLength(40);
    expect(Math.max(...hits.map((hit) => hit.target))).toBe(39);
  });
  it('equal zones do not stack', () => {
    const hits: HitRecord[] = [];
    const { combat, targets } = createHarness({ events: recordHits(hits) });
    targets.immortal = true;
    targets.add(ORIGIN, ORIGIN);
    const zone = testBlock('zone', { radius: 60, lifetime: 2, tickInterval: 0.5, damage: { base: 5, components: [{ type: 'fire', share: 1 }] } });
    combat.castEffect(zone, { originX: ORIGIN, originY: ORIGIN, dirX: 1, dirY: 0 });
    combat.castEffect(zone, { originX: ORIGIN, originY: ORIGIN, dirX: 1, dirY: 0 });
    run(combat, 2);
    expect(hits).toHaveLength(4);
  });
  it('trigger depth ≥ 2 triggers nothing; at most 64 triggers per frame', () => {
    const { combat } = createHarness();
    combat.hits.beginFrame();
    expect(combat.hits.reserveTrigger(2)).toBe(false);
    let granted = 0;
    for (let index = 0; index < 100; index += 1) {
      granted += combat.hits.reserveTrigger(0) ? 1 : 0;
    }
    expect(granted).toBe(64);
  });
  it('knockback: bosses are immune, others get one impulse per 0.25 s', () => {
    const { combat, targets } = createHarness();
    targets.immortal = true;
    targets.add(ORIGIN + 100, ORIGIN, { radius: 30 });
    targets.add(ORIGIN + 100, ORIGIN + 40, { radius: 30, role: 'boss', knockbackResist: 1 });
    combat.equipWeapon(0, 'pyrrhen_forgehammer', 1);
    run(combat, 0.7);
    expect(targets.impulses.map((impulse) => impulse.id)).toEqual([0]);
  });
});

describe('CombatSystem – imbue and hit classes (10, 12.4)', () => {
  it('imbued physical hits stay physical, gain the component and use one charge per attack', () => {
    const hits: HitRecord[] = [];
    const { combat, targets } = createHarness({ events: recordHits(hits), applyStatuses: false });
    targets.immortal = true;
    targets.add(ORIGIN + 95, ORIGIN);
    combat.player.stats.critChance = 0;
    const imbue = testBlock('imbue', {
      affects: ['physical_weapon'], charges: 2, duration: 30, addComponent: { type: 'fire', share: 0.2 }, replace: true,
      statuses: [{ id: 'burn', chance: 0.35 }],
    });
    combat.castEffect(imbue, { originX: ORIGIN, originY: ORIGIN, dirX: 1, dirY: 0 });
    combat.equipWeapon(0, 'ashen_longsword', 1);
    run(combat, 3.5);
    expect(hits.map((hit) => hit.amount)).toEqual([19, 19, 16, 16]);
    expect(hits.every((hit) => hit.hitClass === 'physical' && hit.type === 'physical')).toBe(true);
    expect(combat.imbue.chargesLeft).toBe(0);
  });
});

describe('CombatSystem – kills, death jumps and feedback (6.4, 11)', () => {
  it('hit-stop 40 ms on elite kills, at most once per 0.5 s', () => {
    const stops: number[] = [];
    const { combat, targets } = createHarness({ events: { onHitStop: (seconds) => stops.push(seconds) } });
    targets.add(ORIGIN + 40, ORIGIN, { health: 1, role: 'elite' });
    targets.add(ORIGIN + 50, ORIGIN, { health: 1, role: 'elite' });
    targets.add(ORIGIN + 60, ORIGIN, { health: 1, role: 'swarm' });
    combat.castEffect(testBlock('aoe', { shape: 'circle', radius: 100, damage: { base: 10, components: [{ type: 'fire', share: 1 }] } }), {
      originX: ORIGIN, originY: ORIGIN, dirX: 1, dirY: 0,
    });
    run(combat, 0.1);
    expect(stops).toEqual([0.04]);
  });
  it('shock jumps exactly once on death to the nearest target within 220 u', () => {
    const { combat, targets } = createHarness();
    const dying = targets.add(ORIGIN, ORIGIN, { health: 5 });
    const near = targets.add(ORIGIN + 200, ORIGIN, { health: 1000 });
    const far = targets.add(ORIGIN + 500, ORIGIN, { health: 1000 });
    const shock = 4; // index in STATUS_EFFECT_IDS
    combat.statuses.apply(dying, shock, 'normal', 0, 0, 0);
    combat.castEffect(testBlock('aoe', { shape: 'circle', radius: 10, damage: { base: 50, components: [{ type: 'fire', share: 1 }] } }), {
      originX: ORIGIN, originY: ORIGIN, dirX: 1, dirY: 0,
    });
    run(combat, 0.05);
    expect(targets.isAlive(dying)).toBe(false);
    expect(combat.statuses.stackCount(near, shock)).toBe(1);
    expect(combat.statuses.stackCount(far, shock)).toBe(0);
  });
  it('burn caused by a chaos hit ticks as chaos (6.1 rule 8)', () => {
    const dots: number[] = [];
    const { combat, targets } = createHarness({ events: { onDotTick: (event) => dots.push(event.target * 1000 + event.amount) } });
    targets.add(ORIGIN, ORIGIN, { health: 10_000, resist: { chaos: 0.5 } });
    targets.add(ORIGIN + 1000, ORIGIN, { health: 10_000 });
    const burnHit = (type: string, x: number): void => {
      combat.castEffect(
        testBlock('aoe', { shape: 'circle', radius: 10, damage: { base: 100, components: [{ type, share: 1 }] }, statuses: [{ id: 'burn', chance: 1 }] }),
        { originX: x, originY: ORIGIN, dirX: 1, dirY: 0 },
      );
    };
    burnHit('chaos', ORIGIN);
    run(combat, 0.6);
    burnHit('fire', ORIGIN + 1000);
    run(combat, 0.6);
    const chaosTick = dots.find((value) => value < 1000) ?? 0;
    const fireTick = (dots.find((value) => value >= 1000) ?? 1000) - 1000;
    expect(fireTick).toBe(10);
    expect(chaosTick).toBe(5);
  });
  it('hits_enemies: enemy effects hit enemies without crit; kill credit only after a recent player hit', () => {
    const credits: boolean[] = [];
    const { combat, targets } = createHarness({ events: { onKill: (event) => credits.push(event.creditedToPlayer) } });
    const a = targets.add(ORIGIN, ORIGIN, { health: 30, armor: 100 });
    const hazard = testBlock('aoe', { hitsEnemies: true, shape: 'circle', radius: 10, damage: { base: 0, components: [{ type: 'fire', share: 1 }] } });
    expect(combat.hits.resolveEnemySourceHit(hazard, a, 20, 0, 1, 0)).toBe(10);
    expect(combat.hits.resolveEnemySourceHit(testBlock('aoe', { damage: { base: 0, components: [{ type: 'fire', share: 1 }] } }), a, 20, 0, 1, 0)).toBe(0);
    combat.hits.resolveEnemySourceHit(hazard, a, 100, 0, 1, 0);
    expect(credits).toEqual([false]);
  });
});
