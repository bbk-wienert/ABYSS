import { describe, expect, it } from 'vitest';
import { toErrorReport } from '@/shared/errors';

describe('toErrorReport', () => {
  it('keeps message and stack of an Error', () => {
    const error = new Error('broken');

    const report = toErrorReport(error, 'react', true);

    expect(report).toEqual({ source: 'react', message: 'broken', isFatal: true, stack: error.stack });
  });

  it('omits the stack property when an Error has none', () => {
    const error = new Error('no stack');
    Object.defineProperty(error, 'stack', { value: undefined });

    const report = toErrorReport(error, 'game', false);

    expect(report).toEqual({ source: 'game', message: 'no stack', isFatal: false });
    expect('stack' in report).toBe(false);
  });

  it('keeps the message of Error subclasses', () => {
    expect(toErrorReport(new TypeError('bad type'), 'window', true).message).toBe('bad type');
  });

  it('uses a thrown string as the message', () => {
    expect(toErrorReport('plain text', 'promise', true)).toEqual({
      source: 'promise',
      message: 'plain text',
      isFatal: true,
    });
  });

  it('serialises other thrown values', () => {
    expect(toErrorReport({ code: 42 }, 'bridge', true).message).toBe('Non-error value thrown: {"code":42}');
    expect(toErrorReport(null, 'bridge', true).message).toBe('Non-error value thrown: null');
    expect(toErrorReport(undefined, 'bridge', true).message).toBe('Non-error value thrown: undefined');
  });

  it('does not throw for values JSON cannot serialise', () => {
    const circular: Record<string, unknown> = {};
    circular['self'] = circular;

    expect(toErrorReport(circular, 'event_bus', true).message).toBe(
      'Non-error value thrown: [object Object]',
    );
    expect(toErrorReport(10n, 'event_bus', true).message).toBe('Non-error value thrown: 10');
  });
});
