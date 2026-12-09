import { describe, expect, it } from 'vitest';
import { createHarness, FRAME, ORIGIN } from './harness';

/*
 * COMBAT 7.6 / 15: `pyrrhen_forgehammer` level 3 staggers `bone_king`
 * (threshold 600, escalation ×1.5) after 27 s ± 2 s. The boss data is not in
 * src/data yet, so the doc values are used. "80 % of the attacks hit": the
 * boss stands in the slam for 3.6 s and outside for 0.9 s (period 4.5 s), so
 * 4 of 5 slams (every 1.8 s) hit.
 */

const NEAR = ORIGIN + 120;
const FAR = ORIGIN + 600;

function firstStaggers(count: number, inside = 3.6, period = 4.5): number[] {
  const times: number[] = [];
  let time = 0;
  const { combat, targets } = createHarness({
    seed: 11,
    events: {
      onBossStaggered: () => {
        times.push(time);
      },
    },
  });
  targets.immortal = true;
  const boss = targets.add(NEAR, ORIGIN, { radius: 40, health: 1e12, role: 'boss', knockbackResist: 1, stagger: { threshold: 600, escalation: 1.5, duration: 2 } });
  combat.equipWeapon(0, 'pyrrhen_forgehammer', 3);
  while (times.length < count && time < 300) {
    targets.xs[boss] = time % period < inside ? NEAR : FAR;
    combat.update(FRAME);
    time += FRAME;
  }
  return times;
}

describe('stagger proof (7.6)', () => {
  it('pyrrhen_forgehammer level 3 staggers bone_king (600) after 27 s ± 2 s', () => {
    const [first, second] = firstStaggers(2);
    expect(first).toBeDefined();
    expect(first ?? 0).toBeGreaterThanOrEqual(25);
    expect(first ?? 0).toBeLessThanOrEqual(29);
    // Escalation: the second meter (900) needs 18 more hits.
    expect((second ?? 0) - (first ?? 0)).toBeGreaterThan(35);
  });
  it('a build without stun never staggers', () => {
    const times: number[] = [];
    const { combat, targets } = createHarness({ events: { onBossStaggered: () => times.push(1) } });
    targets.immortal = true;
    targets.add(ORIGIN + 95, ORIGIN, { radius: 40, role: 'boss', knockbackResist: 1, stagger: { threshold: 600 } });
    combat.equipWeapon(0, 'ashen_longsword', 5);
    for (let frame = 0; frame < 60 * 120; frame += 1) {
      combat.update(FRAME);
    }
    expect(times).toHaveLength(0);
  });
});
