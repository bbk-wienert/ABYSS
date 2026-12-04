import { describe, expect, it } from 'vitest';
import { CONTENT_KINDS, createRegistry, definitionsOf, weaponId, type ContentBundle } from '@/shared/content';
import { createValidBundle, rustedSword, shambler, warrior, withKind } from './fixtures';

describe('createRegistry', () => {
  it('returns definitions by kind and id', () => {
    const registry = createRegistry(createValidBundle());

    expect(registry.get('weapon', rustedSword.id)).toBe(rustedSword);
    expect(registry.get('class', 'warrior')).toBe(warrior);
    expect(registry.get('attribute', 'luck').id).toBe('luck');
  });

  it('throws on unknown ids in get', () => {
    const registry = createRegistry(createValidBundle());

    expect(() => registry.get('weapon', weaponId('missing_blade'))).toThrow('Unknown weapon id "missing_blade"');
    expect(() => registry.get('class', 'knight')).toThrow('Unknown class id "knight"');
  });

  it('finds untrusted ids without throwing', () => {
    const registry = createRegistry(createValidBundle());

    expect(registry.find('enemy', 'shambler')).toBe(shambler);
    expect(registry.find('enemy', 'nobody')).toBeUndefined();
    expect(registry.find('enemy', '')).toBeUndefined();
  });

  it('keeps kinds separate', () => {
    const registry = createRegistry(createValidBundle());

    expect(registry.has('weapon', 'rusted_sword')).toBe(true);
    expect(registry.has('enemy', 'rusted_sword')).toBe(false);
    expect(registry.find('enemy', 'rusted_sword')).toBeUndefined();
  });

  it('lists all definitions of a kind in bundle order', () => {
    const bundle = createValidBundle();
    const registry = createRegistry(bundle);

    for (const kind of CONTENT_KINDS) {
      expect(registry.all(kind), kind).toEqual(definitionsOf(bundle, kind));
      expect(registry.all(kind).length, kind).toBeGreaterThan(0);
    }
  });

  it('accepts a bundle with every kind empty', () => {
    const empty = Object.fromEntries(CONTENT_KINDS.map((kind) => [kind, []])) as unknown as ContentBundle;
    const registry = createRegistry(empty);

    for (const kind of CONTENT_KINDS) {
      expect(registry.all(kind), kind).toEqual([]);
    }
  });

  it('throws on duplicate ids', () => {
    const bundle = withKind('enemy', [shambler, { ...shambler }]);

    expect(() => createRegistry(bundle)).toThrow('Duplicate enemy id "shambler"');
  });

  it('accepts empty kinds', () => {
    const registry = createRegistry(withKind('enemy', []));

    expect(registry.all('enemy')).toEqual([]);
    expect(registry.has('enemy', 'shambler')).toBe(false);
  });
});
