import { describe, expect, it } from 'vitest';
import { progressionRules } from '@/data/progression';
import { PickupField, type PickupKind, type PickupSink } from '@/game/systems/pickupField';

function collector(): PickupSink & { readonly got: { kind: PickupKind; value: number }[] } {
  const got: { kind: PickupKind; value: number }[] = [];
  return {
    got,
    collect(kind, value) {
      got.push({ kind, value });
    },
  };
}

const { essence, magnet } = progressionRules;

describe('PickupField', () => {
  it('drops scattered orbs and collects them inside the magnet radius', () => {
    const field = new PickupField(64, essence, magnet, 18);
    field.dropEssence([1, 2], 500, 500);
    expect(field.essenceCount).toBe(2);
    expect(field.essenceOnGround).toBe(3);
    const sink = collector();
    field.step(1 / 60, 1000, 1000, 60, sink);
    expect(sink.got).toHaveLength(0);
    for (let frame = 0; frame < 120; frame += 1) {
      field.step(1 / 60, 520, 500, 60, sink);
    }
    expect(sink.got.reduce((sum, item) => sum + item.value, 0)).toBe(3);
    expect(field.activeCount).toBe(0);
  });

  it('merges orbs above the threshold and never loses essence when full', () => {
    const field = new PickupField(4, essence, magnet, 0);
    for (let index = 0; index < 10; index += 1) {
      field.spawnEssence(1, 100 + index * 1000, 100);
    }
    expect(field.activeCount).toBe(4);
    expect(field.essenceOnGround).toBe(10);
  });

  it('spark lure attracts all essence; other pickups are dropped when full', () => {
    const field = new PickupField(3, essence, magnet, 0);
    field.spawnEssence(1, 0, 0);
    field.spawnEssence(1, 3000, 3000);
    field.spawnPickup('spark_lure', 1, 100, 100);
    field.spawnPickup('heal_vial', 1, 100, 100);
    expect(field.activeCount).toBe(3);
    field.attractAllEssence();
    const sink = collector();
    for (let frame = 0; frame < 600; frame += 1) {
      field.step(1 / 60, 1500, 1500, 0, sink);
    }
    expect(field.essenceCount).toBe(0);
    expect(sink.got.filter((item) => item.kind === 'essence')).toHaveLength(2);
    expect(field.activeCount).toBe(1);
  });

  it('bumps the generation on every change and frees slots on clear', () => {
    const field = new PickupField(8, essence, magnet, 0);
    field.spawnPickup('lightshard', 2, 10, 10);
    const slot = field.slots.find((candidate) => candidate.active);
    const generation = slot?.generation ?? -1;
    field.clear();
    expect(field.activeCount).toBe(0);
    expect(slot?.generation).toBe(generation + 1);
  });
});
