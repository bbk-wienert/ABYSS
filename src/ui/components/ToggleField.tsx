import { useId } from 'react';
import { uiText } from '../text/uiText';

export interface ToggleFieldProps {
  readonly label: string;
  readonly isOn: boolean;
  onToggle(nextIsOn: boolean): void;
  /** Short explanation shown below the label and linked as description. */
  readonly help?: string;
}

/**
 * On/off switch (`role="switch"`). Enter and Space toggle (native button).
 * State is shown as text "An"/"Aus" plus position, never by colour alone.
 */
export function ToggleField({ label, isOn, onToggle, help }: ToggleFieldProps) {
  const labelId = useId();
  const helpId = useId();
  const stateText = isOn ? uiText.settings.on : uiText.settings.off;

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
      <button
        type="button"
        role="switch"
        data-nav-item=""
        className="toggle"
        aria-checked={isOn}
        aria-labelledby={labelId}
        aria-describedby={help === undefined ? undefined : helpId}
        onClick={() => onToggle(!isOn)}
        onMouseEnter={(event) => event.currentTarget.focus({ preventScroll: true })}
      >
        <span className="toggle__track" aria-hidden="true">
          <span className="toggle__thumb" />
        </span>
        <span className="toggle__state">{stateText}</span>
      </button>
    </div>
  );
}
