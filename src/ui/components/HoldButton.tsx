import { useEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, CSSProperties, KeyboardEvent, PointerEvent, ReactNode, Ref } from 'react';

/** UI 6.4: default hold duration (setting `hold_confirm_duration` follows later). */
export const HOLD_CONFIRM_MS = 600;

export interface HoldButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onClick' | 'type' | 'children' | 'onKeyDown' | 'onKeyUp' | 'onPointerDown' | 'onPointerUp'
  > {
  readonly children: ReactNode;
  /** Fires once the button was held for `durationMs`. */
  onConfirm(): void;
  readonly durationMs?: number;
  /** Ignores holds (e.g. dialog input lock, UI 6.3); still focusable. */
  readonly isDisabled?: boolean;
  readonly ref?: Ref<HTMLButtonElement>;
}

const isConfirmKey = (key: string): boolean => key === 'Enter' || key === ' ';

/**
 * Hold to confirm (UI_UX_GUIDELINES.md 6.4) for irreversible choices: Enter,
 * Space or the left mouse button must be held; a fill bar shows the progress,
 * releasing cancels. Key repeats never start a hold, so a key that was already
 * down when the button appeared does nothing (loslassen rule, 6.3).
 */
export function HoldButton({
  children,
  onConfirm,
  durationMs = HOLD_CONFIRM_MS,
  isDisabled = false,
  className,
  style,
  ref,
  onBlur,
  onPointerLeave,
  ...rest
}: HoldButtonProps) {
  const [isHolding, setIsHolding] = useState(false);
  const timerRef = useRef<number | null>(null);

  const clear = (): void => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clear, []);

  const start = (): void => {
    if (isDisabled || timerRef.current !== null) {
      return;
    }
    setIsHolding(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setIsHolding(false);
      onConfirm();
    }, durationMs);
  };

  const cancel = (): void => {
    clear();
    setIsHolding(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (!isConfirmKey(event.key)) {
      return;
    }
    // No native click: confirming needs the full hold.
    event.preventDefault();
    if (!event.repeat) {
      start();
    }
  };

  const handleKeyUp = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (isConfirmKey(event.key)) {
      event.preventDefault();
      cancel();
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>): void => {
    if (event.button === 0) {
      start();
    }
  };

  // A custom class replaces the default primary button look (e.g. specialization cards).
  const classes = [className ?? 'ui-button ui-button--primary', 'hold', isHolding ? 'is-holding' : '']
    .filter(Boolean)
    .join(' ');
  const holdStyle = { ...style, '--hold-duration': `${String(durationMs)}ms` } as CSSProperties;

  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      className={classes}
      style={holdStyle}
      aria-disabled={isDisabled ? true : undefined}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onPointerDown={handlePointerDown}
      onPointerUp={cancel}
      onPointerLeave={(event) => {
        cancel();
        onPointerLeave?.(event);
      }}
      onBlur={(event) => {
        cancel();
        onBlur?.(event);
      }}
    >
      <span className="hold__fill" aria-hidden="true" />
      <span className="ui-button__label">{children}</span>
    </button>
  );
}
