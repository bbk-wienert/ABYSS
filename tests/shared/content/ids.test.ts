import { describe, expect, it } from 'vitest';
import { isTag, toStatusTag } from '@/shared/canon';
import { enemyId, isSnakeCaseId, toContentRef, weaponId } from '@/shared/content';

describe('isSnakeCaseId', () => {
  it.each(['warrior', 'rusted_sword', 'soul_mage', 'tier2', 'a1_b2'])('accepts %s', (id) => {
    expect(isSnakeCaseId(id)).toBe(true);
  });

  it.each(['', 'Warrior', 'rusted-sword', '_hidden', 'trailing_', 'double__underscore', '2nd_blade', 'rusted sword'])(
    'rejects "%s"',
    (id) => {
      expect(isSnakeCaseId(id)).toBe(false);
    },
  );
});

describe('toContentRef', () => {
  it('prefixes the id with its kind', () => {
    expect(toContentRef('weapon', weaponId('rusted_sword'))).toBe('weapon:rusted_sword');
    expect(toContentRef('enemy', enemyId('shambler'))).toBe('enemy:shambler');
    expect(toContentRef('class', 'warrior')).toBe('class:warrior');
  });
});

describe('isTag', () => {
  it.each(['steel', 'sword', 'physical', 'elemental', 'necromancy', 'melee', 'on_hit', 'crit', 'status_burn'])(
    'accepts %s',
    (tag) => {
      expect(isTag(tag)).toBe(true);
    },
  );

  it.each(['', 'status_', 'status_sparkle', 'Sword', 'slimy'])('rejects "%s"', (tag) => {
    expect(isTag(tag)).toBe(false);
  });

  it('builds status tags from status effect ids', () => {
    expect(toStatusTag('armor_break')).toBe('status_armor_break');
    expect(isTag(toStatusTag('armor_break'))).toBe(true);
  });
});
