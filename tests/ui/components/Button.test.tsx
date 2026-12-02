import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/ui/components/Button';

describe('Button', () => {
  it('is a native button that calls onPress on click', () => {
    const onPress = vi.fn();
    render(<Button onPress={onPress}>Fortsetzen</Button>);
    const button = screen.getByRole('button', { name: 'Fortsetzen' });

    expect(button.getAttribute('type')).toBe('button');
    fireEvent.click(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('stays focusable when disabled, never calls onPress and shows denied feedback', () => {
    const onPress = vi.fn();
    render(
      <Button onPress={onPress} isDisabled>
        Aufbrechen
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Aufbrechen' });

    expect(button.hasAttribute('disabled')).toBe(false);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    button.focus();
    expect(document.activeElement).toBe(button);

    fireEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();
    // The class is removed again on `animationend`; jsdom has no AnimationEvent,
    // so only the start of the feedback is checked here.
    expect(button.classList.contains('is-denied')).toBe(true);
  });

  it('applies the variant class and renders trailing content', () => {
    render(
      <Button onPress={vi.fn()} variant="danger" trailing={<span>Esc</span>}>
        Aufgeben
      </Button>,
    );
    const button = screen.getByRole('button', { name: /Aufgeben/ });
    expect(button.classList.contains('ui-button--danger')).toBe(true);
    expect(screen.getByText('Esc')).toBeTruthy();
  });

  it('can opt out of focus-on-hover', () => {
    render(
      <Button onPress={vi.fn()} focusOnHover={false}>
        Kodex
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Kodex' });
    fireEvent.mouseEnter(button);
    expect(document.activeElement).not.toBe(button);
  });
});
