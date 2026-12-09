import { useId, useRef } from 'react';
import type { FocusEvent, KeyboardEvent } from 'react';

export interface ChoiceOption<T> {
  readonly value: T;
  readonly label: string;
}

export interface ChoiceFieldProps<T> {
  readonly label: string;
  readonly options: readonly ChoiceOption<T>[];
  /** Currently selected value; must match one option (otherwise the first is shown as selected). */
  readonly value: T;
  onChange(nextValue: T): void;
  /** Short explanation shown below the label and linked as description. */
  readonly help?: string;
}

/**
 * Choice list without a drop-down (UI_UX_GUIDELINES.md 8.18): a segmented
 * `radiogroup` with all options visible. ←/→ switch the value (wrapping, as in
 * the WAI-ARIA radio pattern), mouse click selects. ↑/↓ are left to the
 * screen's row navigation: the group itself is the `[data-nav-item]` and passes
 * its focus on to the selected option (roving tabindex). The selection is shown
 * by frame and text weight, never by colour alone.
 */
export function ChoiceField<T>({ label, options, value, onChange, help }: ChoiceFieldProps<T>) {
  const labelId = useId();
  const helpId = useId();
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const foundIndex = options.findIndex((option) => Object.is(option.value, value));
  const selectedIndex = foundIndex < 0 ? 0 : foundIndex;

  const select = (index: number): void => {
    const option = options[index];
    if (option === undefined) {
      return;
    }
    optionRefs.current[index]?.focus();
    if (!Object.is(option.value, value)) {
      onChange(option.value);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    select((selectedIndex + delta + options.length) % options.length);
  };

  const handleGroupFocus = (event: FocusEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      optionRefs.current[selectedIndex]?.focus();
    }
  };

  return (
    <div className="settings-row">
      <div className="settings-row__text">
        <span id={labelId} className="settings-row__label">
          {label}
        </span>
        {help === undefined ? null : (
          <span id={helpId} className="settings-row__help">
            {help}
          </span>
        )}
      </div>
      <div
        role="radiogroup"
        data-nav-item=""
        tabIndex={-1}
        className="choice"
        aria-labelledby={labelId}
        aria-describedby={help === undefined ? undefined : helpId}
        onKeyDown={handleKeyDown}
        onFocus={handleGroupFocus}
        onMouseEnter={() => optionRefs.current[selectedIndex]?.focus({ preventScroll: true })}
      >
        {options.map((option, index) => {
          const isSelected = index === selectedIndex;
          return (
            <button
              key={option.label}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              type="button"
              role="radio"
              className="choice__option"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => select(index)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
