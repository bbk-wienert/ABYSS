import { describe, expect, it } from 'vitest';
import { abilities } from '@/data/abilities';
import type { AbilityDef } from '@/shared/content';
import { ActionBarTracker, PlayerStateTracker, type ActionBarSource, type FixedSkillView } from '@/game/systems/hudChannels';
import { HudExtras, HudReporter } from '@/game/systems/hudReporter';
import { createRunState } from '@/game/systems/runLifecycle';
import type { RunSetup } from '@/shared/state';

function firstAbility(): AbilityDef {
  const def = abilities[0];
  if (def === undefined) {
    throw new Error('no ability data');
  }
  return def;
}

class FakeSource implements ActionBarSource {
  charges = 2;
  recharge = 0;
  skill: { def: AbilityDef | null; level: number; cooldownLeft: number } = { def: firstAbility(), level: 1, cooldownLeft: 0 };
  ult: FixedSkillView = { def: null, level: 1, cooldownLeft: 0 };
  dashCharges(): number {
    return this.charges;
  }
  dashMaxCharges(): number {
    return 2;
  }
  dashRechargeRemaining(): number {
    return this.recharge;
  }
  dashCooldown(): number {
    return 2;
  }
  classAbility(): FixedSkillView {
    return this.skill;
  }
  ultimate(): FixedSkillView {
    return this.ult;
  }
}

describe('ActionBarTracker', () => {
  it('sends at start, on dash use, cooldown start and end, and not in between', () => {
    const source = new FakeSource();
    const tracker = new ActionBarTracker();
    const first = tracker.update(source, 1);
    expect(first?.dash).toEqual({ charges: 2, maxCharges: 2 });
    expect(first?.classAbility?.abilityId).toBe(firstAbility().id);
    expect(first?.ultimate).toBeUndefined();
    expect(tracker.update(source, 1)).toBeNull();

    source.charges = 1;
    source.recharge = 2;
    expect(tracker.update(source, 1)?.dash.recharge).toEqual({ remaining: 2, duration: 2 });
    source.recharge = 1.5;
    expect(tracker.update(source, 1)).toBeNull();

    source.skill.cooldownLeft = 8;
    expect(tracker.update(source, 1)?.classAbility?.cooldown).toEqual({ remaining: 8, duration: 8 });
    source.skill.cooldownLeft = 4;
    expect(tracker.update(source, 1)).toBeNull();
    source.skill.cooldownLeft = 0;
    expect(tracker.update(source, 1)?.classAbility?.cooldown).toBeUndefined();
  });

  it('timers are real seconds (game seconds ÷ time scale)', () => {
    const source = new FakeSource();
    source.charges = 1;
    source.recharge = 2;
    const snapshot = new ActionBarTracker().update(source, 0.5);
    expect(snapshot?.dash.recharge).toEqual({ remaining: 4, duration: 4 });
  });
});

describe('PlayerStateTracker', () => {
  it('reports modes, flags and timed buffs only on change', () => {
    const states = new PlayerStateTracker();
    expect(states.take()).toEqual({ states: [] });
    expect(states.take()).toBeNull();
    states.setMode('lead_element', 'fire');
    states.setFlag('concealed', true);
    states.setTimed('attunement', 6, 6);
    expect(states.take()).toEqual({
      states: [{ id: 'lead_element', value: 'fire' }, { id: 'concealed' }, { id: 'attunement', remaining: 6, duration: 6 }],
    });
    states.setTimed('attunement', 5, 6);
    states.setMode('lead_element', 'fire');
    expect(states.take()).toBeNull();
    states.setTimed('attunement', 0, 6);
    expect(states.take()).toEqual({ states: [{ id: 'lead_element', value: 'fire' }, { id: 'concealed' }] });
  });
});

describe('HudReporter with C3 extras', () => {
  const setup: RunSetup = { classId: 'warrior', regionId: 'lost_forest', seed: 1 } as RunSetup;

  it('includes the path resource fields and sends on rounded changes only', () => {
    const reporter = new HudReporter();
    const state = createRunState(setup, 100);
    const extras = new HudExtras();
    extras.pathResourceId = 'resonance';
    extras.pathResource = 12.4;
    extras.resonanceLastHit = 'magical';
    const first = reporter.update(0, state, 10, extras);
    expect(first).toMatchObject({ pathResourceId: 'resonance', pathResource: 12, resonanceLastHit: 'magical', lightshards: 0 });
    extras.pathResource = 12.9;
    expect(reporter.update(1, state, 10, extras)).toBeNull();
    extras.lightshards = 3;
    expect(reporter.update(1, state, 10, extras)?.lightshards).toBe(3);
  });

  it('omits resonanceLastHit outside the union path', () => {
    const reporter = new HudReporter();
    const extras = new HudExtras();
    extras.resonanceLastHit = 'physical';
    const snapshot = reporter.update(0, createRunState(setup, 100), 10, extras);
    expect(snapshot?.resonanceLastHit).toBeUndefined();
  });
});
