import { describe, expect, it } from 'vitest';
import { playerConstants } from '@/data';
import {
  createDashState,
  dashSpeed,
  isDashInvulnerable,
  isDashing,
  pressDash,
  updateDash,
  writeFrameVelocity,
  type DashConfig,
} from '@/game/systems/dash';
import { DASH_RULES } from '@/shared/canon';

const config: DashConfig = playerConstants.dash;
const FRAME = 1 / 60;

/** Advances in 60 Hz frames; returns the dash movement seconds summed up. */
function run(state: ReturnType<typeof createDashState>, seconds: number, dashConfig = config): number {
  let moved = 0;
  const frames = Math.round(seconds / FRAME);
  for (let index = 0; index < frames; index += 1) {
    moved += updateDash(state, dashConfig, FRAME, 0, 0, 1, 0);
  }
  return moved;
}

describe('dash rules (COMBAT 8.3)', () => {
  it('uses the canon charges and cooldown and the documented start values', () => {
    expect(config.charges).toBe(DASH_RULES.charges);
    expect(config.cooldownSeconds).toBe(DASH_RULES.cooldown);
    expect(config.durationSeconds).toBe(0.2);
    expect(config.distance).toBe(160);
    expect(dashSpeed(config)).toBeCloseTo(800, 10);
    expect(config.invulnerableSeconds).toBe(0.25);
    expect(config.inputBufferSeconds).toBe(0.15);
  });

  it('starts immediately, lasts 0.2 s and covers exactly 160 u', () => {
    const state = createDashState(config);
    expect(pressDash(state, config, 1, 0, 1, 0)).toBe('started');
    expect(isDashing(state)).toBe(true);
    expect(state.charges).toBe(0);
    const moved = run(state, 0.25);
    expect(moved).toBeCloseTo(0.2, 10);
    expect(moved * dashSpeed(config)).toBeCloseTo(160, 6);
    expect(isDashing(state)).toBe(false);
  });

  it('caps the dash time inside a long frame', () => {
    const state = createDashState(config);
    pressDash(state, config, 0, 1, 1, 0);
    expect(updateDash(state, config, 0.1, 0, 0, 1, 0)).toBeCloseTo(0.1, 10);
    expect(updateDash(state, config, 0.1, 0, 0, 1, 0)).toBeCloseTo(0.1, 10);
    expect(updateDash(state, config, 0.1, 0, 0, 1, 0)).toBe(0);
  });

  it('grants 0.25 s invulnerability from the start', () => {
    const state = createDashState(config);
    pressDash(state, config, 1, 0, 1, 0);
    run(state, 0.2);
    expect(isDashInvulnerable(state)).toBe(true);
    run(state, 0.0667);
    expect(isDashInvulnerable(state)).toBe(false);
  });

  it('has one charge with a 3 s cooldown that starts with the dash', () => {
    const state = createDashState(config);
    pressDash(state, config, 1, 0, 1, 0);
    run(state, 1);
    expect(pressDash(state, config, 1, 0, 1, 0)).toBe('rejected');
    run(state, 1.95);
    expect(state.charges).toBe(0);
    run(state, 0.05);
    expect(state.charges).toBe(1);
    expect(pressDash(state, config, 1, 0, 1, 0)).toBe('started');
  });

  it('buffers a press up to 0.15 s before the cooldown ends and starts it at once', () => {
    const state = createDashState(config);
    pressDash(state, config, 1, 0, 1, 0);
    run(state, 2.9);
    expect(pressDash(state, config, 0, -1, 1, 0)).toBe('buffered');
    let started = false;
    for (let index = 0; index < 10 && !started; index += 1) {
      updateDash(state, config, FRAME, 0, -1, 1, 0);
      started = isDashing(state);
    }
    expect(started).toBe(true);
    expect(state.directionY).toBe(-1);
  });

  it('drops a press that comes earlier than the buffer window', () => {
    const state = createDashState(config);
    pressDash(state, config, 1, 0, 1, 0);
    run(state, 2.8);
    expect(pressDash(state, config, 1, 0, 1, 0)).toBe('rejected');
    run(state, 0.3);
    expect(isDashing(state)).toBe(false);
  });

  it('dashes in the movement direction, otherwise in the facing direction', () => {
    const moving = createDashState(config);
    pressDash(moving, config, 0, 1, 1, 0);
    expect([moving.directionX, moving.directionY]).toEqual([0, 1]);
    const idle = createDashState(config);
    pressDash(idle, config, 0, 0, -1, 0);
    expect([idle.directionX, idle.directionY]).toEqual([-1, 0]);
  });

  it('supports more charges from data (one recharging at a time)', () => {
    const twoCharges: DashConfig = { ...config, charges: 2 };
    const state = createDashState(twoCharges);
    pressDash(state, twoCharges, 1, 0, 1, 0);
    run(state, 0.25, twoCharges);
    expect(pressDash(state, twoCharges, 1, 0, 1, 0)).toBe('started');
    expect(state.charges).toBe(0);
    run(state, 2.75 + FRAME, twoCharges);
    expect(state.charges).toBe(1);
    run(state, 3, twoCharges);
    expect(state.charges).toBe(2);
  });

  it('blends dash and walk velocity so the frame covers the exact distance', () => {
    const state = createDashState(config);
    pressDash(state, config, 1, 0, 1, 0);
    const out = { x: 0, y: 0 };
    writeFrameVelocity(out, state, 800, 0.05, 0.1, 0, 1, 200);
    expect(out.x * 0.1).toBeCloseTo(40, 10);
    expect(out.y * 0.1).toBeCloseTo(10, 10);
    writeFrameVelocity(out, state, 800, 0, 0, 1, 0, 200);
    expect(out).toEqual({ x: 0, y: 0 });
  });
});

describe('dash event counters', () => {
  it('counts immediate and buffered starts and every returned charge', () => {
    const state = createDashState(config);
    expect([state.startCount, state.rechargeCount]).toEqual([0, 0]);
    expect(pressDash(state, config, 1, 0, 1, 0)).toBe('started');
    expect(state.startCount).toBe(1);
    run(state, config.cooldownSeconds - 0.1);
    expect(state.rechargeCount).toBe(0);
    // Pressed within the input buffer: starts when the charge returns.
    expect(pressDash(state, config, 1, 0, 1, 0)).toBe('buffered');
    run(state, 0.2);
    expect(state.rechargeCount).toBe(1);
    expect(state.startCount).toBe(2);
  });
});
