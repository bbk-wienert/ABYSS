import { describe, expect, it } from 'vitest';
import { ENEMY_IDS, enemyRules } from '@/data/enemies';
import { ENEMY_STATE, MAX_ATTACKS_PER_ENEMY, MARKER_SHAPE, type EnemyAllyPort, type EnemyKillEvent } from '@/game/systems/enemies';
import type { SoundRef } from '@/shared/content';
import { createHarness, FRAME } from './enemyTestKit';

/** One stationary ally of the player (summon/companion) for the target model. */
class TestAllies implements EnemyAllyPort {
  readonly capacity = 4;
  x0 = 0;
  y0 = 0;
  targetable = true;
  aggro = 1;
  damage = 0;
  activeCount(): number {
    return 1;
  }
  activeIdAt(): number {
    return 0;
  }
  isTargetable(): boolean {
    return this.targetable;
  }
  generation(): number {
    return 1;
  }
  x(): number {
    return this.x0;
  }
  y(): number {
    return this.y0;
  }
  radius(): number {
    return 14;
  }
  aggroWeight(): number {
    return this.aggro;
  }
  applyEnemyHit(_id: number, damage: number): void {
    this.damage += damage;
  }
}

describe('enemy state machine (ENEMY 9.2)', () => {
  it('spawns with an appear phase and spawn protection, then moves towards the player', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const id = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 200, player.y);
    expect(system.pool.state[id]).toBe(ENEMY_STATE.spawning);
    harness.run(enemyRules.timing.spawnAppear + 2 * FRAME);
    expect(system.pool.state[id]).toBe(ENEMY_STATE.moving);
    const before = system.pool.posX[id] ?? 0;
    harness.run(0.5);
    expect(system.pool.posX[id] ?? 0).toBeLessThan(before - 30);
  });

  it('no contact damage during spawn protection', () => {
    const harness = createHarness();
    const { system, player } = harness;
    system.spawnEnemy(ENEMY_IDS.rootling, player.x + 5, player.y);
    harness.run(enemyRules.timing.spawnProtection - 2 * FRAME);
    expect(harness.defense.queued).toEqual([]);
    harness.run(0.1);
    expect(harness.defense.queued.length).toBeGreaterThan(0);
  });

  it('TELEGRAPH → ATTACKING → RECOVERING → MOVING', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const id = system.spawnEnemy(ENEMY_IDS.hollowWoodsman, player.x + 100, player.y);
    system.pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY] = 0;
    const seen: number[] = [];
    for (let frame = 0; frame < 240; frame += 1) {
      harness.step();
      const state = system.pool.state[id] ?? 0;
      if (seen[seen.length - 1] !== state) {
        seen.push(state);
      }
    }
    expect(seen).toEqual([
      ENEMY_STATE.spawning,
      ENEMY_STATE.moving,
      ENEMY_STATE.telegraph,
      ENEMY_STATE.attacking,
      ENEMY_STATE.recovering,
      ENEMY_STATE.moving,
    ]);
  });

  it('fear makes enemies flee from the player', () => {
    const harness = createHarness();
    const { system, player, combat } = harness;
    const id = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 200, player.y);
    harness.run(0.5);
    combat.feared.add(id);
    const before = system.pool.posX[id] ?? 0;
    harness.run(0.5);
    expect(system.pool.posX[id] ?? 0).toBeGreaterThan(before + 20);
  });

  it('elites rest 1.5 s after every 3rd attack (ENEMY 9.3)', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const id = system.spawnEnemy(ENEMY_IDS.wispMatron, player.x + 400, player.y);
    system.pool.summonTimer[id] = 1e9;
    const recoveries: number[] = [];
    let previous = 0;
    for (let frame = 0; frame < 60 * 20; frame += 1) {
      harness.step();
      const state = system.pool.state[id] ?? 0;
      if (state === ENEMY_STATE.recovering && previous !== ENEMY_STATE.recovering) {
        recoveries.push(system.pool.timer[id] ?? 0);
      }
      previous = state;
    }
    expect(recoveries.length).toBeGreaterThanOrEqual(3);
    expect(recoveries[2]).toBeCloseTo(0.4 + enemyRules.timing.eliteBreather - FRAME, 1);
    expect(recoveries[0]).toBeLessThan(0.5);
  });
});

describe('target model (ENEMY 9.5)', () => {
  it('target_lost: normal enemies circle the last known position, elites keep hunting', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const rootling = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 300, player.y);
    const elite = system.spawnEnemy(ENEMY_IDS.rotbarkColossus, player.x - 400, player.y);
    harness.run(0.6);
    player.isUntargetable = true;
    const lostX = player.x;
    const lostY = player.y;
    harness.step();
    player.x += 600; // the player moves away while untargetable
    harness.run(4);
    const pool = system.pool;
    expect(pool.state[rootling]).toBe(ENEMY_STATE.targetLost);
    const distance = Math.hypot((pool.posX[rootling] ?? 0) - lostX, (pool.posY[rootling] ?? 0) - lostY);
    expect(distance).toBeLessThan(enemyRules.targetLost.circleRadius + 40);
    expect(pool.state[elite]).not.toBe(ENEMY_STATE.targetLost);
    player.isUntargetable = false;
    harness.run(0.2);
    expect(pool.state[rootling]).toBe(ENEMY_STATE.moving);
  });

  it('enemies switch to a nearer ally by aggro ÷ distance and hit it', () => {
    const allies = new TestAllies();
    const harness = createHarness({ allies });
    const { system, player } = harness;
    allies.x0 = player.x + 400;
    allies.y0 = player.y;
    const id = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 500, player.y);
    harness.run(3);
    expect(system.pool.targetAlly[id]).toBe(0);
    expect(allies.damage).toBeGreaterThan(0);
  });

  it('at most 6 attackers per ally', () => {
    const allies = new TestAllies();
    const harness = createHarness({ allies });
    const { system, player } = harness;
    allies.x0 = player.x + 700;
    allies.y0 = player.y;
    const ids: number[] = [];
    for (let index = 0; index < 10; index += 1) {
      ids.push(system.spawnEnemy(ENEMY_IDS.barrowSkeleton, allies.x0 + 100 + index * 3, allies.y0 + (index - 5) * 30));
    }
    harness.run(2.5);
    const attackers = ids.filter((id) => system.pool.targetAlly[id] === 0).length;
    expect(attackers).toBe(enemyRules.targeting.maxAttackersPerAlly);
  });

  it('an ally that becomes untargetable is dropped', () => {
    const allies = new TestAllies();
    const harness = createHarness({ allies });
    const { system, player } = harness;
    allies.x0 = player.x + 400;
    allies.y0 = player.y;
    const id = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 500, player.y);
    harness.run(1.5);
    expect(system.pool.targetAlly[id]).toBe(0);
    allies.targetable = false;
    harness.run(1.5);
    expect(system.pool.targetAlly[id]).toBe(-1);
  });
});

describe('kills, essence and summons', () => {
  it('a combat kill emits onKill with essence on the next update and frees the slot', () => {
    const kills: EnemyKillEvent[] = [];
    const harness = createHarness({}, { onKill: (event) => kills.push({ ...event, essence: [...event.essence] } as EnemyKillEvent) });
    const { system, player, combat } = harness;
    const a = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 300, player.y);
    const b = system.spawnEnemy(ENEMY_IDS.hollowWoodsman, player.x - 300, player.y);
    harness.run(0.5);
    system.pool.applyDamage(a, 1e6);
    system.pool.applyDamage(b, 1e6);
    system.onCombatKill({ target: b, creditedToPlayer: false });
    expect(system.pool.isAlive(a)).toBe(false);
    harness.step();
    expect(kills.map((kill) => kill.enemyId).sort()).toEqual([ENEMY_IDS.hollowWoodsman, ENEMY_IDS.rootling].sort());
    const rootling = kills.find((kill) => kill.enemyId === ENEMY_IDS.rootling);
    const woodsman = kills.find((kill) => kill.enemyId === ENEMY_IDS.hollowWoodsman);
    expect(rootling?.essence).toEqual([1]);
    expect(woodsman?.creditedToPlayer).toBe(false);
    expect(woodsman?.essence).toEqual([]);
    expect(combat.released.sort()).toEqual([a, b].sort());
    expect(system.pool.usedCount).toBe(0);
  });

  it('the wisp matron summons bog wisps behind a ring marker, at most 12 owned', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const matron = system.spawnEnemy(ENEMY_IDS.wispMatron, player.x + 420, player.y);
    // Initial delay counts from the end of the appear phase.
    harness.run(3 + enemyRules.timing.spawnAppear + 0.2);
    const pool = system.pool;
    const markers = Array.from({ length: system.telegraphs.capacity }, (_, slot) => slot).filter(
      (slot) => system.telegraphs.state[slot] === 1 && system.telegraphs.shape[slot] === MARKER_SHAPE.ring,
    );
    expect(markers.length).toBe(1);
    const wisps = () => pool.list.slice(0, pool.usedCount).filter((id) => pool.typeOf(id).def.id === ENEMY_IDS.bogWisp);
    expect(wisps().length).toBe(6);
    for (const id of wisps()) {
      expect(pool.state[id]).toBe(ENEMY_STATE.pending);
      expect(Math.hypot((pool.posX[id] ?? 0) - player.x, (pool.posY[id] ?? 0) - player.y)).toBeGreaterThanOrEqual(
        enemyRules.fairness.minInSightSpawnDistance,
      );
    }
    harness.run(1);
    expect(wisps().every((id) => pool.isAlive(id))).toBe(true);
    harness.run(20);
    expect(pool.ownedCount[matron]).toBeLessThanOrEqual(12);
  });

  it('the fog weaver veils nearby enemies (+25 % resistance)', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const weaver = system.spawnEnemy(ENEMY_IDS.fogWeaver, player.x + 600, player.y);
    const rootling = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 650, player.y);
    harness.run(0.6);
    expect(system.pool.resistance(rootling, 'physical')).toBeCloseTo(0.25, 5);
    expect(system.pool.resistance(weaver, 'physical')).toBeCloseTo(0, 5);
  });

  it('thorn spitters keep at most 3 own projectiles alive', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const id = system.spawnEnemy(ENEMY_IDS.thornSpitter, player.x + 400, player.y);
    let max = 0;
    for (let frame = 0; frame < 60 * 20; frame += 1) {
      player.y += 2; // keep moving so shots miss and stay in flight
      harness.step();
      max = Math.max(max, system.pool.ownProjectiles[id] ?? 0);
    }
    expect(max).toBeGreaterThan(0);
    expect(max).toBeLessThanOrEqual(3);
  });
});

describe('movement and leash', () => {
  it('flock followers stay near their leader', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const pool = system.pool;
    const leader = system.spawnEnemy(ENEMY_IDS.bogWisp, player.x + 800, player.y);
    const follower = system.spawnEnemy(ENEMY_IDS.bogWisp, player.x + 830, player.y);
    pool.leader[follower] = leader;
    pool.leaderGeneration[follower] = pool.generation[leader] ?? 0;
    pool.offsetX[follower] = 30;
    harness.run(2);
    const gap = Math.hypot((pool.posX[follower] ?? 0) - (pool.posX[leader] ?? 0), (pool.posY[follower] ?? 0) - (pool.posY[leader] ?? 0));
    expect(gap).toBeLessThan(80);
  });

  it('enemies walk around obstacles instead of through them', () => {
    const harness = createHarness({ obstacles: [{ x: 3100, y: 2950, width: 100, height: 100 }] as never });
    const { system, player } = harness;
    const id = system.spawnEnemy(ENEMY_IDS.rootling, player.x + 400, player.y);
    for (let frame = 0; frame < 60 * 6; frame += 1) {
      harness.step();
      const x = system.pool.posX[id] ?? 0;
      const y = system.pool.posY[id] ?? 0;
      const inside = x > 3100 && x < 3200 && y > 2950 && y < 3050;
      expect(inside).toBe(false);
    }
    expect(Math.hypot((system.pool.posX[id] ?? 0) - player.x, (system.pool.posY[id] ?? 0) - player.y)).toBeLessThan(60);
  });

  it('leash: enemies further than 1760 u for 3 s move to the edge ring ahead of the player', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const id = system.spawnEnemy(ENEMY_IDS.barrowSkeleton, player.x - 1900, player.y);
    player.vx = 126;
    harness.run(4, () => {
      player.x += 126 * FRAME;
    });
    const pool = system.pool;
    const dx = (pool.posX[id] ?? 0) - player.x;
    const dy = (pool.posY[id] ?? 0) - player.y;
    expect(Math.hypot(dx, dy)).toBeLessThan(1400);
    expect(dx).toBeGreaterThan(0);
    expect(Math.abs(dx) > player.viewWidth / 2 || Math.abs(dy) > player.viewHeight / 2).toBe(true);
  });
});

describe('sound cues (AUDIO 6.12)', () => {
  it('minor telegraphs: one cue per type and 0.25 s, at most 3 voices; tick before the release; hurt cue', () => {
    const played: SoundRef[] = [];
    const harness = createHarness({ sound: { play: (sound) => played.push(sound), panAt: () => 0 } });
    const { system, player } = harness;
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      const id = system.spawnEnemy(ENEMY_IDS.hollowWoodsman, player.x + Math.cos(angle) * 85, player.y + Math.sin(angle) * 85);
      system.pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY] = 0;
    }
    harness.run(0.6);
    const minor = played.filter((sound) => sound === 'sound:sfx_telegraph_minor').length;
    expect(minor).toBe(1);
    harness.run(1);
    expect(played).toContain(enemyRules.sounds.telegraphTick);
    expect(played.some((sound) => sound === enemyRules.sounds.playerHurtSmall || sound === enemyRules.sounds.playerHurtLarge)).toBe(true);
  });
});
