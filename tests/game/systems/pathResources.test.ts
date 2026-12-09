import { describe, expect, it } from 'vitest';
import { pathResourceRules } from '@/data/player';
import { PathResources } from '@/game/systems/pathResources';

describe('PathResources', () => {
  it('steel: resolve from weapon hits within the per-second cap, hits taken and kills', () => {
    const resources = new PathResources('steel', pathResourceRules);
    for (let hit = 0; hit < 20; hit += 1) {
      resources.onHitDealt('physical', true, false);
    }
    expect(resources.resolve).toBe(pathResourceRules.resolve.hitGainCapPerSecond);
    resources.onHitDealt('physical', true, true);
    resources.onHitDealt('magical', true, false);
    expect(resources.resolve).toBe(8);
    resources.onHitTaken();
    resources.onKill('swarm');
    expect(resources.resolve).toBe(12);
  });

  it('steel: resolve decays after the delay without dealt hits', () => {
    const resources = new PathResources('steel', pathResourceRules);
    resources.onHitTaken();
    resources.onHitDealt('physical', true, false);
    expect(resources.isDecaying).toBe(false);
    resources.update(3);
    expect(resources.resolve).toBe(4);
    resources.update(0.1);
    expect(resources.isDecaying).toBe(true);
    expect(resources.resolve).toBeCloseTo(3);
    resources.update(1);
    expect(resources.resolve).toBe(0);
  });

  it('union: switching hit kinds builds resonance; full resonance starts attunement', () => {
    const resources = new PathResources('union', pathResourceRules);
    resources.attunementBonusSeconds = 1;
    let physical = true;
    for (let step = 0; step < 400 && !resources.isAttuned; step += 1) {
      resources.onHitDealt(physical ? 'physical' : 'magical', true, false);
      physical = !physical;
      resources.update(0.2);
    }
    expect(resources.isAttuned).toBe(true);
    expect(resources.resonance).toBe(0);
    expect(resources.attunementDuration).toBe(pathResourceRules.attunement.duration + 1);
    expect(resources.lastHitKind).not.toBeNull();
    const revision = resources.revision;
    resources.update(10);
    expect(resources.isAttuned).toBe(false);
    expect(resources.revision).toBe(revision + 1);
  });

  it('union: the same kind twice gives no resonance', () => {
    const resources = new PathResources('union', pathResourceRules);
    resources.onHitDealt('physical', true, false);
    resources.onHitDealt('physical', true, false);
    expect(resources.resonance).toBe(0);
    resources.onHitDealt('hybrid', false, false);
    expect(resources.resonance).toBe(pathResourceRules.resonance.hybridGain);
  });

  it('spark from kills by role, spend and add are clamped', () => {
    const resources = new PathResources('arcane', pathResourceRules);
    resources.onKill('swarm');
    resources.onKill('elite');
    expect(resources.spark).toBeCloseTo(10.5);
    resources.spend('spark', 50);
    expect(resources.spark).toBe(0);
    resources.add('spark', 500);
    expect(resources.spark).toBe(pathResourceRules.max);
    expect(resources.value('spark')).toBe(pathResourceRules.max);
  });
});
