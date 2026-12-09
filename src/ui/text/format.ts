/**
 * Number and time formatting for the UI (UI_UX_GUIDELINES.md 4.2, 15.2).
 * German notation: decimal comma, thousands separator from 1.000, times as m:ss.
 * Formatters are created once (Intl objects are expensive to construct).
 */
const LOCALE = 'de-DE';

const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const oneDecimalFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** 1482 → "1.482" (rounded to an integer). */
export function formatInteger(value: number): string {
  return integerFormat.format(Number.isFinite(value) ? Math.round(value) : 0);
}

/** 16.66 → "16,7" */
export function formatOneDecimal(value: number): string {
  return oneDecimalFormat.format(Number.isFinite(value) ? value : 0);
}

/** 402.7 → "6:42" (whole seconds, minutes are not capped). */
export function formatRunTime(totalSeconds: number): string {
  const safeSeconds = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** Ratio 0–1 → whole percent 0–100 (clamped). */
export function toPercent(ratio: number): number {
  if (!Number.isFinite(ratio)) {
    return 0;
  }
  return Math.round(Math.min(1, Math.max(0, ratio)) * 100);
}

/** Safe ratio for bars: 0 when the maximum is not positive, clamped to 0–1. */
export function toRatio(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, value / max));
}

const upToOneDecimalFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** 6 → "6", 1.25 → "1,3" (at most one decimal). */
export function formatDecimal(value: number): string {
  return upToOneDecimalFormat.format(Number.isFinite(value) ? value : 0);
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const;

/** 1 → "I" … 10 → "X" (boss phases, UI 9.7); larger values stay arabic. */
export function formatRoman(value: number): string {
  return ROMAN_NUMERALS[value - 1] ?? String(value);
}
