import { describe, expect, it } from 'vitest';
import { assertNever, err, ok, type Result } from '@/shared/utils';

function parsePositive(value: number): Result<number, string> {
  return value > 0 ? ok(value) : err('not positive');
}

describe('Result', () => {
  it('wraps a success value', () => {
    expect(ok(5)).toEqual({ ok: true, value: 5 });
  });

  it('wraps an expected error', () => {
    expect(err('nope')).toEqual({ ok: false, error: 'nope' });
  });

  it('narrows to value or error via the ok flag', () => {
    const success = parsePositive(2);
    const failure = parsePositive(-1);

    expect(success.ok ? success.value : null).toBe(2);
    expect(failure.ok ? null : failure.error).toBe('not positive');
  });
});

describe('assertNever', () => {
  type Shape = 'circle' | 'square';

  function describeShape(shape: Shape): string {
    switch (shape) {
      case 'circle':
        return 'round';
      case 'square':
        return 'angular';
      default:
        return assertNever(shape, 'shape');
    }
  }

  it('is unreachable for exhaustively handled unions', () => {
    expect(describeShape('circle')).toBe('round');
    expect(describeShape('square')).toBe('angular');
  });

  it('throws with context when an unexpected value reaches it at runtime', () => {
    const unexpected = 'triangle' as unknown as Shape;

    expect(() => describeShape(unexpected)).toThrow('Unexpected shape: triangle');
  });

  it('uses a generic context by default', () => {
    expect(() => assertNever('x' as never)).toThrow('Unexpected value: x');
  });
});
