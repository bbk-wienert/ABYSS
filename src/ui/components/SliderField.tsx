import { useId } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { formatText, uiText } from '../text/uiText';

export interface SliderFieldProps {
  readonly label: string;
  /** Whole percent 0–100. */
  readonly percent: number;
  onChangePercent(nextPercent: number): void;
  /** Step for ←/→ (UI_UX_GUIDELINES.md 8.18: 5 or 10); Shift+←/→ always uses 1. */
  readonly step?: number;
}

const MIN = 0;
const MAX = 100;

/** Percentage slider: native range input with label and visible value. */
export function SliderField({ label, percent, onChangePercent, step = 5 }: SliderFieldProps) {
  const inputId = useId();
  const valueText = formatText(uiText.common.percentValue, { value: percent });

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const next = Number(event.currentTarget.value);
    if (Number.isFinite(next)) {
      onChangePercent(clampPercent(next));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (!event.shiftKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) {
      return;
    }
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    onChangePercent(clampPercent(percent + delta));
  };

  return (
    <div className="settings-row">
      <label className="settings-row__label" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        data-nav-item=""
        className="slider"
        type="range"
        min={MIN}
        max={MAX}
        step={step}
        value={percent}
        aria-valuetext={valueText}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      />
      <output className="settings-row__value" htmlFor={inputId}>
        {valueText}
      </output>
    </div>
  );
}

function clampPercent(value: number): number {
  return Math.min(MAX, Math.max(MIN, Math.round(value)));
}
