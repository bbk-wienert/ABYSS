import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'menu';

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'disabled' | 'type' | 'children'> {
  readonly children: ReactNode;
  /** Called on click, Enter or Space – but never while `isDisabled`. */
  readonly onPress: () => void;
  readonly variant?: ButtonVariant;
  /**
   * Disabled but still focusable (aria-disabled), so locked entries stay readable
   * by keyboard (UI_UX_GUIDELINES.md 6.2). Pressing shows a short "denied" feedback.
   */
  readonly isDisabled?: boolean;
  /** Hover moves the focus, so there is only ever one highlighted element (6.2). */
  readonly focusOnHover?: boolean;
  /** Extra content on the right side (e.g. key hint, status). */
  readonly trailing?: ReactNode;
  readonly ref?: Ref<HTMLButtonElement>;
}

const DENIED_CLASS = 'is-denied';

/** Base button of the ABYSS UI. Native <button>, so Enter/Space work out of the box. */
export function Button({
  children,
  onPress,
  variant = 'secondary',
  isDisabled = false,
  focusOnHover = true,
  trailing,
  className,
  onMouseEnter,
  ref,
  ...rest
}: ButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (isDisabled) {
      playDeniedFeedback(event.currentTarget);
      return;
    }
    onPress();
  };

  const handleMouseEnter = (event: MouseEvent<HTMLButtonElement>): void => {
    if (focusOnHover) {
      event.currentTarget.focus({ preventScroll: true });
    }
    onMouseEnter?.(event);
  };

  const classes = ['ui-button', `ui-button--${variant}`, className].filter(Boolean).join(' ');

  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      className={classes}
      aria-disabled={isDisabled ? true : undefined}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onAnimationEnd={(event) => event.currentTarget.classList.remove(DENIED_CLASS)}
    >
      <span className="ui-button__label">{children}</span>
      {trailing === undefined ? null : <span className="ui-button__trailing">{trailing}</span>}
    </button>
  );
}

/** Restarts the CSS "denied" animation (shake, or a single border flash with reduced motion). */
function playDeniedFeedback(element: HTMLButtonElement): void {
  element.classList.remove(DENIED_CLASS);
  // Reading layout forces a reflow so the animation restarts on repeated presses.
  void element.offsetWidth;
  element.classList.add(DENIED_CLASS);
}
