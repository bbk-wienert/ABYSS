import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PauseMenu } from '@/ui/overlays/PauseMenu';
import { uiText } from '@/ui/text/uiText';

const text = uiText.pause;

function renderPause() {
  const onResume = vi.fn();
  const onAbandonRun = vi.fn();
  render(<PauseMenu onResume={onResume} onAbandonRun={onAbandonRun} />);
  return { onResume, onAbandonRun };
}

const button = (name: string) => screen.getByRole('button', { name });

describe('PauseMenu', () => {
  it('is a modal dialog with the focus on "Fortsetzen"', () => {
    renderPause();
    const dialog = screen.getByRole('dialog', { name: text.title });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(button(text.resume));
  });

  it('resumes via button and via Escape', () => {
    const { onResume } = renderPause();
    fireEvent.click(button(text.resume));
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(onResume).toHaveBeenCalledTimes(2);
  });

  it('ignores a repeating Escape from a key that is still held', () => {
    const { onResume } = renderPause();
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape', repeat: true });
    expect(onResume).not.toHaveBeenCalled();
  });

  it('asks for confirmation before abandoning the run', () => {
    const { onAbandonRun } = renderPause();

    fireEvent.click(button(text.abandon));
    expect(onAbandonRun).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog', { name: text.confirmTitle })).toBeTruthy();
    expect(document.activeElement).toBe(button(text.confirmCancel));

    fireEvent.click(button(text.confirmAbandon));
    expect(onAbandonRun).toHaveBeenCalledTimes(1);
  });

  it('cancels the confirmation with Escape without resuming, and returns the focus', () => {
    const { onResume, onAbandonRun } = renderPause();

    fireEvent.click(button(text.abandon));
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

    expect(onResume).not.toHaveBeenCalled();
    expect(onAbandonRun).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: text.title })).toBeTruthy();
    expect(document.activeElement).toBe(button(text.abandon));
  });

  it('cancels the confirmation with the cancel button', () => {
    const { onAbandonRun } = renderPause();
    fireEvent.click(button(text.abandon));
    fireEvent.click(button(text.confirmCancel));
    expect(onAbandonRun).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: text.title })).toBeTruthy();
  });

  it('keeps Tab inside the dialog and supports arrow navigation', () => {
    renderPause();
    const resume = button(text.resume);
    const abandon = button(text.abandon);

    fireEvent.keyDown(resume, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(document.activeElement).toBe(abandon);

    fireEvent.keyDown(abandon, { key: 'Tab', code: 'Tab' });
    expect(document.activeElement).toBe(resume);

    fireEvent.keyDown(resume, { key: 'Tab', code: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(abandon);
  });
});
