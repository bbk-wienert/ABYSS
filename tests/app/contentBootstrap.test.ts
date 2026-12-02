import { describe, expect, it, vi } from 'vitest';
import { bootstrapContent } from '@/app/contentBootstrap';
import { createValidBundle, shambler, withKind } from '../shared/content/fixtures';

describe('bootstrapContent', () => {
  it('returns a registry for valid content', () => {
    const result = bootstrapContent(createValidBundle(), true);

    expect(result.ok).toBe(true);
    expect(result.ok && result.value.has('enemy', 'shambler')).toBe(true);
  });

  it('returns a fatal content report with all issues in development', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const bundle = withKind('enemy', [{ ...shambler, baseHealth: 0 }]);

    const result = bootstrapContent(bundle, true);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatchObject({ source: 'content', isFatal: true });
      expect(result.error.details).toEqual(['[error] out_of_range at enemy[shambler].baseHealth: must be > 0, got 0']);
    }
  });

  it('hides the issue list in production', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const bundle = withKind('enemy', [{ ...shambler, baseHealth: 0 }]);

    const result = bootstrapContent(bundle, false);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.details?.join('\n')).not.toContain('enemy[shambler]');
    }
  });

  it('logs warnings in development only', () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const bundle = withKind('enemy', [{ ...shambler, tags: ['melee', 'melee'] }]);

    expect(bootstrapContent(bundle, false).ok).toBe(true);
    expect(consoleWarn).not.toHaveBeenCalled();
    expect(bootstrapContent(bundle, true).ok).toBe(true);
    expect(consoleWarn).toHaveBeenCalledTimes(1);
  });
});
