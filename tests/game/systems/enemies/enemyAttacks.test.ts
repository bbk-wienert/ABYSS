import { describe, expect, it } from 'vitest';
import { ENEMY_IDS, enemyRules } from '@/data/enemies';
import { ENEMY_STATE, MAX_ATTACKS_PER_ENEMY, TelegraphEvent } from '@/game/systems/enemies';
import { createHarness, FRAME, type Harness } from './enemyTestKit';

/*
 * ENEMY 1.4 acceptance: every attack pattern of Region 1 can be avoided
 * (a) by walking at the escape speed of 126 u/s without a dash and
 * (b) standing still with a single dash (0.25 s i-frames): all hits of one
 *     attack fall into one i-frame window.
 */

const ESCAPE = enemyRules.fairness.escapeSpeed;
const DASH_IFRAMES = 0.25;

interface TelegraphInfo {
  time: number;
  duration: number;
  aimX: number;
  aimY: number;
}

type Strategy = (harness: Harness, sinceTelegraph: number, info: TelegraphInfo) => void;

interface PatternCase {
  readonly name: string;
  readonly enemyId: string;
  readonly distance: number;
  /** Attack index the enemy must use (other attacks stay on cooldown). */
  readonly attack: number;
  /** Seconds observed after the telegraph started. */
  readonly observe: number;
  readonly walk: Strategy;
}

/** Moves the player with the escape speed in a direction. */
function walk(harness: Harness, dirX: number, dirY: number): void {
  const length = Math.hypot(dirX, dirY) || 1;
  const vx = (dirX / length) * ESCAPE;
  const vy = (dirY / length) * ESCAPE;
  harness.player.x += vx * FRAME;
  harness.player.y += vy * FRAME;
  harness.player.vx = vx;
  harness.player.vy = vy;
}

const awayFromEnemy: Strategy = (harness, _since, info) => walk(harness, info.aimX, info.aimY);
const sidestepFor =
  (seconds: number): Strategy =>
  (harness, since, info) => {
    if (since < seconds) {
      walk(harness, -info.aimY, info.aimX);
    }
  };

const CASES: readonly PatternCase[] = [
  { name: 'axe_chop (cone, minor)', enemyId: ENEMY_IDS.hollowWoodsman, distance: 100, attack: 0, observe: 1.8, walk: awayFromEnemy },
  { name: 'thorn_shot (projectile, minor)', enemyId: ENEMY_IDS.thornSpitter, distance: 400, attack: 0, observe: 2.9, walk: sidestepFor(10) },
  { name: 'antler_charge (charge line, minor)', enemyId: ENEMY_IDS.antlerHound, distance: 300, attack: 0, observe: 2.4, walk: sidestepFor(0.5) },
  { name: 'root_slam (circle, major, worst case 60 u)', enemyId: ENEMY_IDS.rotbarkColossus, distance: 60, attack: 0, observe: 2.3, walk: awayFromEnemy },
  { name: 'root_lines (3 lines, major)', enemyId: ENEMY_IDS.rotbarkColossus, distance: 300, attack: 1, observe: 2.2, walk: sidestepFor(0.5) },
  { name: 'cold_lantern (5-projectile fan, minor)', enemyId: ENEMY_IDS.wispMatron, distance: 400, attack: 0, observe: 3.3, walk: sidestepFor(10) },
];

interface RunResult {
  readonly harness: Harness;
  readonly info: TelegraphInfo;
  readonly hitTimes: readonly number[];
}

/**
 * Spawns the enemy `distance` u right of the player, forces the chosen attack
 * and observes `observe` s from the telegraph start. `dashAt` triggers the
 * dash i-frames at that game time; `strategy` moves the player.
 */
function runPattern(pattern: PatternCase, strategy: Strategy | null, dashAt = Number.NaN): RunResult {
  let info: TelegraphInfo | null = null;
  const harness = createHarness(
    {},
    {
      onTelegraphStarted: (event: TelegraphEvent) => {
        if (info === null) {
          const pool = harness.system.pool;
          info = { time: harness.system.now, duration: event.duration, aimX: pool.aimX[event.enemy] ?? 0, aimY: pool.aimY[event.enemy] ?? 0 };
        }
      },
    },
  );
  const { system, player } = harness;
  const id = system.spawnEnemy(pattern.enemyId, player.x + pattern.distance, player.y);
  const pool = system.pool;
  const type = pool.typeOf(id);
  for (let index = 0; index < type.attacks.length; index += 1) {
    pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY + index] = index === pattern.attack ? 0 : 1e9;
  }
  pool.summonTimer[id] = 1e9;
  let dashed = false;
  for (let frame = 0; frame < 600 && info === null; frame += 1) {
    harness.step();
  }
  if (info === null) {
    throw new Error(`${pattern.name}: no telegraph`);
  }
  const telegraph: TelegraphInfo = info;
  expect(pool.attack[id]).toBe(pattern.attack);
  const startQueued = harness.defense.queued.length;
  const frames = Math.round(pattern.observe / FRAME);
  for (let frame = 0; frame < frames; frame += 1) {
    const since = system.now - telegraph.time;
    strategy?.(harness, since, telegraph);
    if (!dashed && system.now + FRAME >= dashAt - 1e-9) {
      harness.defense.inner.onDash(DASH_IFRAMES);
      dashed = true;
    }
    harness.step();
  }
  const hitTimes = harness.defense.queued.slice(startQueued).map((hit) => hit.time);
  return { harness, info: telegraph, hitTimes };
}

describe('enemy attack patterns are avoidable (ENEMY 1.4)', () => {
  for (const pattern of CASES) {
    it(`${pattern.name}: hits a standing player (control)`, () => {
      const { hitTimes, harness } = runPattern(pattern, null);
      expect(hitTimes.length).toBeGreaterThan(0);
      expect(harness.defense.damaged.length).toBeGreaterThan(0);
    });

    it(`${pattern.name}: walking at 126 u/s escapes without a dash`, () => {
      const { hitTimes, harness, info } = runPattern(pattern, pattern.walk);
      expect(info.duration).toBeGreaterThanOrEqual(0.6);
      expect(hitTimes).toEqual([]);
      expect(harness.defense.damaged).toEqual([]);
    });

    it(`${pattern.name}: one dash (0.25 s i-frames) negates the whole attack`, () => {
      const control = runPattern(pattern, null);
      const first = control.hitTimes[0] ?? 0;
      const last = control.hitTimes[control.hitTimes.length - 1] ?? 0;
      // All hits of the attack fall into one i-frame window (two frames reserve).
      expect(last - first).toBeLessThanOrEqual(DASH_IFRAMES - 2 * FRAME);
      const dashed = runPattern(pattern, null, first);
      expect(dashed.harness.defense.damaged).toEqual([]);
      expect(dashed.harness.defense.negated.length).toBeGreaterThan(0);
    });
  }
});

describe('telegraph rules (ENEMY 1.3)', () => {
  it('root_slam lengthens its telegraph so the escape at 126 u/s fits (duration_by_distance)', () => {
    const slam = CASES[3];
    if (slam === undefined) {
      throw new Error('missing case');
    }
    const { info } = runPattern(slam, null);
    const escape = 200 * enemyRules.fairness.mercy + enemyRules.fairness.playerHurtRadius - 60;
    expect(info.duration).toBeGreaterThanOrEqual(escape / ESCAPE);
    expect(info.duration).toBeGreaterThan(1);
  });

  it('a stun during the telegraph cancels it: marker fades, cooldown × 0.5, no hit', () => {
    const harness = createHarness();
    const { system, player, combat } = harness;
    const id = system.spawnEnemy(ENEMY_IDS.hollowWoodsman, player.x + 100, player.y);
    const pool = system.pool;
    pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY] = 0;
    for (let frame = 0; frame < 120 && pool.state[id] !== ENEMY_STATE.telegraph; frame += 1) {
      harness.step();
    }
    expect(pool.state[id]).toBe(ENEMY_STATE.telegraph);
    const marker = pool.markers[id * 4] ?? -1;
    expect(system.telegraphs.state[marker]).toBe(1);
    combat.incapacitated.add(id);
    harness.step();
    expect(pool.state[id]).toBe(ENEMY_STATE.disabled);
    expect(system.telegraphs.state[marker]).toBe(2); // fading
    expect(pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY]).toBeCloseTo(3 * enemyRules.timing.cancelledCooldownFactor, 1);
    harness.run(0.3);
    expect(system.telegraphs.state[marker]).toBe(0); // gone after 0.2 s
    combat.incapacitated.delete(id);
    harness.run(0.5);
    expect(harness.defense.queued.filter((hit) => hit.damage >= 14)).toEqual([]);
    expect(pool.state[id]).not.toBe(ENEMY_STATE.disabled);
  });

  it('without a free marker the attack waits instead of hitting unannounced', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const telegraphs = system.telegraphs;
    // Fill the marker budget.
    for (let index = 0; index < telegraphs.capacity; index += 1) {
      telegraphs.acquire(-3, 0, 0, 0, 0, 1, 0, 10, 0, 1000);
    }
    const id = system.spawnEnemy(ENEMY_IDS.hollowWoodsman, player.x + 100, player.y);
    system.pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY] = 0;
    harness.run(1.5);
    expect(system.pool.state[id]).not.toBe(ENEMY_STATE.telegraph);
    expect(harness.defense.queued.filter((hit) => hit.damage >= 14)).toEqual([]);
    telegraphs.clear();
    harness.run(0.5);
    expect(system.pool.state[id]).toBe(ENEMY_STATE.telegraph);
  });

  it('at most 6 chargers telegraph at once (ENEMY 1.4.8)', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const ids: number[] = [];
    for (let index = 0; index < 10; index += 1) {
      const angle = (index / 10) * Math.PI * 2;
      const id = system.spawnEnemy(ENEMY_IDS.antlerHound, player.x + Math.cos(angle) * 300, player.y + Math.sin(angle) * 300);
      system.pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY] = 0;
      ids.push(id);
    }
    let max = 0;
    for (let frame = 0; frame < 120; frame += 1) {
      harness.step();
      max = Math.max(max, ids.filter((id) => system.pool.state[id] === ENEMY_STATE.telegraph).length);
    }
    expect(max).toBe(enemyRules.limits.chargersTelegraphing);
  });

  it('every attack repeats at most once per dash cooldown (cooldown + telegraph ≥ 3 s)', () => {
    const harness = createHarness();
    for (const type of harness.system.types.types) {
      for (const attack of type.attacks) {
        expect(attack.profile.cooldown + attack.duration, attack.effect.effectId).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe('fairness caps (ENEMY 2.4)', () => {
  it('late hits never exceed the cap share of the reference health', () => {
    const harness = createHarness();
    const { system, player } = harness;
    // Run the clock to minute 9 without enemies.
    harness.run(0.1);
    system.runtime.now = 540;
    const id = system.spawnEnemy(ENEMY_IDS.rotbarkColossus, player.x + 60, player.y);
    const pool = system.pool;
    pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY + 1] = 1e9;
    pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY] = 0;
    harness.run(3);
    const reference = (100 + 6.25 * 9) * 1;
    const slam = harness.defense.queued.filter((hit) => !hit.isProjectile);
    expect(slam.length).toBeGreaterThan(0);
    for (const hit of slam) {
      // Cap on E_base; PlayerDefense rounds half up.
      expect(hit.damage).toBeLessThanOrEqual(Math.round(0.4 * reference + 1e-9));
    }
  });
});
