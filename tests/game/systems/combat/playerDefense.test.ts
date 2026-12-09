import { describe, expect, it } from 'vitest';
import { EnemyHitRequest, PlayerDefense, type PlayerNegateReason } from '@/game/systems/combat';

function request(baseDamage: number, setup: Partial<EnemyHitRequest> = {}): EnemyHitRequest {
  const hit = new EnemyHitRequest();
  hit.baseDamage = baseDamage;
  Object.assign(hit, setup);
  return hit;
}

function defense(maxHealth = 100, revives = 0): { player: PlayerDefense; negated: PlayerNegateReason[]; damaged: number[] } {
  const negated: PlayerNegateReason[] = [];
  const damaged: number[] = [];
  const player = new PlayerDefense({
    maxHealth,
    revives,
    events: { onNegated: (reason) => negated.push(reason), onDamaged: (amount) => damaged.push(amount) },
  });
  return { player, negated, damaged };
}

describe('player defense (8, 12.4)', () => {
  it('simultaneous hits in one frame: only the strongest applies', () => {
    const { player } = defense();
    player.queueHit(request(5, { token: 1 }));
    player.queueHit(request(12, { token: 2 }));
    player.queueHit(request(8, { token: 3 }));
    expect(player.resolveFrame()).toBe('damaged');
    expect(player.health).toBe(88);
    expect(player.appliedToken).toBe(2);
  });
  it('i-frames: 0.5 s after a hit, 0.25 s on dash, 2.0 s after revive; DoT ignores i-frames', () => {
    const { player, negated } = defense(100, 1);
    player.queueHit(request(10));
    player.resolveFrame();
    expect(player.invulnerableTime).toBe(0.5);
    player.update(0.4);
    player.queueHit(request(10));
    expect(player.resolveFrame()).toBe('negated');
    expect(negated).toEqual(['iframes']);
    player.update(0.2);
    player.onDash();
    expect(player.invulnerableTime).toBe(0.25);
    player.applyStatus('burn', 3, 2);
    player.update(0.5);
    expect(player.health).toBe(87);
    player.update(1);
    player.queueHit(request(500));
    expect(player.resolveFrame()).toBe('revived');
    expect(player.health).toBe(50);
    expect(player.invulnerableTime).toBe(2);
    expect(player.statusActive('burn')).toBe(false);
  });
  it('death without revives ends the run; life costs never kill', () => {
    const { player } = defense(20);
    expect(player.payLifeCost(50)).toBe(19);
    expect(player.health).toBe(1);
    player.queueHit(request(5));
    expect(player.resolveFrame()).toBe('died');
    expect(player.isDead).toBe(true);
  });
  it('heal multiplier never below 25 % unless healing is disabled; no overheal', () => {
    const { player } = defense();
    player.health = 10;
    player.healReductionFactor = 0.5 * 0.7;
    player.applyStatus('rot', 0, 5);
    expect(player.heal(40)).toBeCloseTo(10, 6);
    player.healingDisabled = true;
    expect(player.heal(40)).toBe(0);
    player.healingDisabled = false;
    player.healReductionFactor = 1;
    player.update(6);
    expect(player.heal(1000)).toBeCloseTo(80, 6);
  });
  it('life steal at most 4 % max_health per sliding second', () => {
    const { player } = defense(200);
    player.health = 100;
    let healed = 0;
    for (let frame = 0; frame < 60; frame += 1) {
      healed += player.lifeSteal(1);
      player.update(1 / 60);
    }
    expect(healed).toBeLessThanOrEqual(8 + 1e-9);
    expect(healed).toBeGreaterThan(7);
  });
  it('barrier absorbs only hits, after armour, pool ≤ 50 % max_health; full absorb starts i-frames without on_damaged', () => {
    const { player, negated, damaged } = defense(100);
    player.armor = 100;
    player.addBarrier(80, 10, 'add');
    expect(player.barrier).toBe(50);
    player.queueHit(request(40));
    expect(player.resolveFrame()).toBe('absorbed');
    expect(player.barrier).toBe(30);
    expect(negated).toEqual(['barrier']);
    expect(damaged).toEqual([]);
    expect(player.isInvulnerable).toBe(true);
    player.applyStatus('bleed', 4, 2);
    player.update(0.5);
    expect(player.barrier).toBe(30);
    expect(player.health).toBe(96);
  });
  it('block_cone: DR only for hits from the cone, total DR never above 40 %', () => {
    const { player } = defense();
    player.damageReduction = 0.3;
    player.setBlockCone(90, 0.3, false, 5);
    const front = request(100, { sourceX: 50, sourceY: 0 });
    const back = request(100, { sourceX: -50, sourceY: 0 });
    expect(player.hitDamage(front)).toBe(60);
    expect(player.hitDamage(back)).toBe(70);
  });
  it('major attacks are only reduced by 50 % through charges, parry and block', () => {
    const { player, negated } = defense(100);
    player.addNegateCharges(2, 10);
    player.queueHit(request(10));
    expect(player.resolveFrame()).toBe('negated');
    player.update(0.6);
    player.queueHit(request(40, { critical: true }));
    expect(player.resolveFrame()).toBe('damaged');
    expect(player.health).toBe(80);
    expect(negated).toEqual(['negate']);
  });
  it('life_floor keeps health above min_health; untargetable drops hits, DoT ticks continue', () => {
    const { player } = defense(100);
    player.setLifeFloor(1, 3);
    player.queueHit(request(500));
    player.resolveFrame();
    expect(player.health).toBe(1);
    const other = defense(100).player;
    other.setUntargetable(1);
    expect(other.queueHit(request(30))).toBe(-1);
    other.applyStatus('burn', 5, 2);
    other.update(0.5);
    expect(other.health).toBe(95);
  });
  it('player statuses: never stun/freeze/fear; chill ≤ −40 %; total slow ≤ −50 %; curse +10 %', () => {
    const { player } = defense();
    expect(player.applyStatus('stun', 0, 2)).toBe(false);
    expect(player.applyStatus('freeze', 0, 2)).toBe(false);
    expect(player.applyStatus('fear', 0, 2)).toBe(false);
    for (let index = 0; index < 6; index += 1) {
      player.applyStatus('chill', 0, 3);
    }
    expect(player.speedMultiplier()).toBeCloseTo(0.6, 6);
    player.applyStatus('slow', 0, 3);
    expect(player.speedMultiplier()).toBeCloseTo(0.5, 6);
    player.applyStatus('curse', 0, 3);
    expect(player.hitDamage(request(100))).toBe(110);
  });
});
