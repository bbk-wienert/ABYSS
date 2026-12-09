import { describe, expect, it } from 'vitest';
import { abilities } from '@/data/abilities';
import { DamageLedger } from '@/game/systems/damageLedger';

describe('DamageLedger', () => {
  it('sums weapons, abilities by effect and statuses, sorted descending and floored', () => {
    const ledger = new DamageLedger(abilities);
    const ability = abilities[0];
    const effectId = ability?.levels[0]?.effects[0]?.effectId ?? null;
    ledger.addHit(10.6, 'rusty_sword', null);
    ledger.addHit(5, 'rusty_sword', 'ignored_effect');
    ledger.addHit(40.9, null, effectId);
    ledger.addDot(3.2, 'burn');
    ledger.addHit(100, null, 'unknown_effect');
    ledger.addHit(-5, 'rusty_sword', null);
    const sources = ledger.toSources();
    expect(sources).toEqual([
      { ref: `ability:${ability?.id ?? ''}`, damage: 40 },
      { ref: 'weapon:rusty_sword', damage: 15 },
      { ref: 'status_effect:burn', damage: 3 },
    ]);
    ledger.clear();
    expect(ledger.toSources()).toEqual([]);
  });
});
