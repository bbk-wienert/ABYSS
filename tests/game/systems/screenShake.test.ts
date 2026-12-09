import { describe, expect, it } from 'vitest';
import { screenShakeRules } from '@/data/player';
import { ScreenShake } from '@/game/systems/screenShake';

describe('ScreenShake', () => {
  it('adds trauma by source and class and ignores none', () => {
    const shake = new ScreenShake(screenShakeRules, 1);
    shake.screenShake({ source: 'player_weapon', shakeClass: 'light' });
    expect(shake.trauma).toBe(0);
    shake.screenShake({ source: 'enemy_attack', shakeClass: 'heavy' });
    expect(shake.trauma).toBeCloseTo(0.6);
    shake.screenShake({ source: 'enemy_attack', shakeClass: 'none' });
    expect(shake.trauma).toBeCloseTo(0.6);
    shake.screenShake({ source: 'enemy_attack', shakeClass: 'heavy' });
    expect(shake.trauma).toBe(1);
  });

  it('scales the player hit by the lost health share and caps it', () => {
    const shake = new ScreenShake(screenShakeRules, 1);
    shake.screenShake({ source: 'player_hit', lostHealthShare: 0.1 });
    expect(shake.trauma).toBeCloseTo(0.25);
    shake.reset();
    shake.screenShake({ source: 'player_hit', lostHealthShare: 0.9 });
    expect(shake.trauma).toBeCloseTo(0.5);
  });

  it('throttles requests with the same key in game time', () => {
    const shake = new ScreenShake(screenShakeRules, 1);
    shake.screenShake({ source: 'player_weapon', shakeClass: 'heavy', key: 'w' });
    shake.screenShake({ source: 'player_weapon', shakeClass: 'heavy', key: 'w' });
    expect(shake.trauma).toBeCloseTo(0.1);
    shake.update(0.31);
    const before = shake.trauma;
    shake.screenShake({ source: 'player_weapon', shakeClass: 'heavy', key: 'w' });
    expect(shake.trauma).toBeCloseTo(before + 0.1);
  });

  it('decays, offsets within maxOffset × strength and freezes at dt = 0', () => {
    const shake = new ScreenShake(screenShakeRules, 0.5);
    shake.screenShake({ source: 'enemy_attack', shakeClass: 'heavy' });
    let maxOffset = 0;
    for (let frame = 0; frame < 30; frame += 1) {
      shake.update(1 / 60);
      maxOffset = Math.max(maxOffset, Math.abs(shake.offsetX), Math.abs(shake.offsetY));
    }
    expect(maxOffset).toBeGreaterThan(0);
    expect(maxOffset).toBeLessThanOrEqual(screenShakeRules.maxOffset * 0.5);
    const frozen = shake.trauma;
    shake.update(0);
    expect(shake.trauma).toBe(frozen);
    shake.update(10);
    expect(shake.trauma).toBe(0);
    expect(shake.offsetX).toBe(0);
  });

  it('strength 0 disables all shake', () => {
    const shake = new ScreenShake(screenShakeRules, 0);
    shake.screenShake({ source: 'enemy_attack', shakeClass: 'heavy' });
    shake.update(1 / 60);
    expect(shake.trauma).toBe(0);
    expect(shake.offsetX).toBe(0);
  });
});
