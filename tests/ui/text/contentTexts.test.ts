import { describe, expect, it } from 'vitest';
import { contentBundle } from '@/data';
import { lookupContentText } from '@/ui/content/contentLabels';

/** Text keys of the content data shown by the UI (names, descriptions, boss subtitles). */
const TEXT_KEY_FIELDS = ['nameKey', 'descriptionKey', 'subtitleKey'] as const;

function collectTextKeys(): string[] {
  const keys: string[] = [];
  for (const [kind, definitions] of Object.entries(contentBundle)) {
    if (kind === 'sound' || kind === 'music') {
      continue;
    }
    for (const definition of definitions as readonly Record<string, unknown>[]) {
      for (const field of TEXT_KEY_FIELDS) {
        const value = definition[field];
        if (typeof value === 'string') {
          keys.push(value);
        }
      }
    }
  }
  return keys;
}

describe('content texts', () => {
  it('has a German text for every name and description key of the content data', () => {
    const keys = collectTextKeys();
    expect(keys.length).toBeGreaterThan(50);

    const missing = keys.filter((key) => lookupContentText(key) === undefined);
    expect(missing).toEqual([]);
  });
});
