import { describe, expect, it } from 'vitest';
import {
  formatInteger,
  formatOneDecimal,
  formatRunTime,
  toPercent,
  toRatio,
} from '@/ui/text/format';
import { formatText } from '@/ui/text/uiText';

describe('format', () => {
  it('formats integers with German thousands separators', () => {
    expect(formatInteger(1482)).toBe('1.482');
    expect(formatInteger(999.6)).toBe('1.000');
    expect(formatInteger(Number.NaN)).toBe('0');
  });

  it('formats one decimal with a decimal comma', () => {
    expect(formatOneDecimal(16.66)).toBe('16,7');
  });

  it('formats run time as m:ss', () => {
    expect(formatRunTime(0)).toBe('0:00');
    expect(formatRunTime(402.9)).toBe('6:42');
    expect(formatRunTime(3725)).toBe('62:05');
    expect(formatRunTime(-5)).toBe('0:00');
  });

  it('clamps ratios and percents', () => {
    expect(toRatio(50, 100)).toBe(0.5);
    expect(toRatio(150, 100)).toBe(1);
    expect(toRatio(5, 0)).toBe(0);
    expect(toPercent(0.424)).toBe(42);
    expect(toPercent(2)).toBe(100);
    expect(toPercent(Number.NaN)).toBe(0);
  });
});

describe('formatText', () => {
  it('fills named placeholders and keeps unknown ones visible', () => {
    expect(formatText('{current} / {max}', { current: 3, max: '10' })).toBe('3 / 10');
    expect(formatText('Lvl {level}', {})).toBe('Lvl {level}');
  });
});
