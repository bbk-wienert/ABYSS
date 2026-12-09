import { describe, expect, it } from 'vitest';
import { paletteHex, type PaletteToken } from '@/data/art/palette';
import paletteSource from '@/data/art/palette.json';
import { readRepoText } from './artTestSupport';

// tokens.css must match palette.json (TA 17.2 point 5, TA T1): token `color.<a>.<b_c>` is the
// CSS variable `--color-<a>-<b-c>`.

const cssName = (token: string): string => `--color-${token.replace(/[._]/g, '-')}`;
const tokenByCss = new Map(Object.keys(paletteSource.colors).map((token) => [cssName(token), token as PaletteToken]));

async function declarations(): Promise<Map<string, string>> {
  const css = await readRepoText('src/ui/styles/tokens.css');
  const map = new Map<string, string>();
  for (const match of css.matchAll(/(--color-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name && value) map.set(name, value.trim());
  }
  return map;
}

describe('tokens.css ↔ palette.json', () => {
  it('uses hex values only for palette tokens, with the palette value', async () => {
    const mismatches: string[] = [];
    for (const [name, value] of await declarations()) {
      if (!value.startsWith('#')) continue;
      const token = tokenByCss.get(name);
      if (!token) mismatches.push(`${name}: not a palette token`);
      else if (paletteHex(token).toLowerCase() !== value.toLowerCase()) mismatches.push(`${name}: ${value}`);
    }
    expect(mismatches).toEqual([]);
  });

  it('declares every base colour of the palette', async () => {
    const declared = await declarations();
    const missing = Object.keys(paletteSource.colors)
      .filter((token) => token.startsWith('base.'))
      .filter((token) => !declared.has(cssName(token)));
    expect(missing).toEqual([]);
  });

  it('resolves palette tokens declared via var() to the palette colour', async () => {
    const declared = await declarations();
    const resolve = (name: string, depth = 0): string | undefined => {
      const value = declared.get(name);
      if (value === undefined || depth > 8) return undefined;
      if (value.startsWith('#')) return value.toLowerCase();
      const ref = /^var\((--color-[a-z0-9-]+)\)$/.exec(value)?.[1];
      return ref ? resolve(ref, depth + 1) : undefined;
    };
    const mismatches: string[] = [];
    for (const name of declared.keys()) {
      const token = tokenByCss.get(name);
      const resolved = resolve(name);
      if (token && resolved && resolved !== paletteHex(token).toLowerCase()) mismatches.push(name);
    }
    expect(mismatches).toEqual([]);
  });

  it('declares the semantic tokens for cards, slots and icons (D3)', async () => {
    const declared = await declarations();
    const required = Object.keys(paletteSource.colors).filter((token) =>
      /^(rarity|category|path)\./.test(token) || /^ui\.cooldown_/.test(token),
    );
    required.push('resource.mana', 'resource.resonance', 'resource.resolve', 'pickup.heal', 'danger.text');
    expect(required.length).toBeGreaterThan(15);
    expect(required.filter((token) => !declared.has(cssName(token)))).toEqual([]);
  });
});
