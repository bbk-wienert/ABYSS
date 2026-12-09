import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRegistry, specializationId, type SpecializationId } from '@/shared/content';
import type { SpecializationOffer } from '@/shared/events';
import { HOLD_CONFIRM_MS } from '@/ui/components/HoldButton';
import { ContentContext } from '@/ui/content/contentContext';
import { SpecializationDialog } from '@/ui/dialogs/SpecializationDialog';
import { uiText } from '@/ui/text/uiText';
import { berserker, createValidBundle, spellblade } from '../../shared/content/fixtures';

const text = uiText.specialization;
const registry = createRegistry(createValidBundle());
const LOCK_MS = 400;

const offer: SpecializationOffer = { offerId: 3, classId: 'warrior', options: [berserker.id, spellblade.id] };

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ContentContext value={registry}>{children}</ContentContext>;
}

function renderDialog(next: SpecializationOffer = offer) {
  const onChoose = vi.fn<(id: SpecializationId) => void>();
  const onPause = vi.fn();
  render(<SpecializationDialog offer={next} lockMs={LOCK_MS} isInteractive onChoose={onChoose} onPause={onPause} />, {
    wrapper: Wrapper,
  });
  return { onChoose, onPause };
}

function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function cards(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.card--specialization'));
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SpecializationDialog', () => {
  it('shows one card per specialization and focuses the first', () => {
    renderDialog();

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(cards()).toHaveLength(2);
    expect(document.activeElement).toBe(cards()[0]);
  });

  it('chooses only after holding Enter for the hold duration', () => {
    const { onChoose } = renderDialog();
    advance(LOCK_MS + 10);
    const first = cards()[0] as HTMLElement;

    fireEvent.keyDown(first, { key: 'Enter', code: 'Enter' });
    advance(HOLD_CONFIRM_MS - 100);
    fireEvent.keyUp(first, { key: 'Enter', code: 'Enter' });
    advance(HOLD_CONFIRM_MS);
    expect(onChoose).not.toHaveBeenCalled();

    fireEvent.keyDown(first, { key: 'Enter', code: 'Enter' });
    advance(HOLD_CONFIRM_MS + 10);
    expect(onChoose).toHaveBeenCalledWith(berserker.id);
  });

  it('ignores holds during the input lock and held (repeating) keys', () => {
    const { onChoose } = renderDialog();
    const first = cards()[0] as HTMLElement;

    fireEvent.keyDown(first, { key: 'Enter', code: 'Enter' });
    advance(HOLD_CONFIRM_MS + 10);
    fireEvent.keyUp(first, { key: 'Enter', code: 'Enter' });
    fireEvent.keyDown(first, { key: 'Enter', code: 'Enter', repeat: true });
    advance(HOLD_CONFIRM_MS + 10);

    expect(onChoose).not.toHaveBeenCalled();
  });

  it('moves the focus with digits and arrows and pauses with Escape', () => {
    const { onPause, onChoose } = renderDialog();

    fireEvent.keyDown(window, { key: '2', code: 'Digit2' });
    expect(document.activeElement).toBe(cards()[1]);
    fireEvent.keyDown(window, { key: 'ArrowRight', code: 'ArrowRight' });
    expect(document.activeElement).toBe(cards()[0]);
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onChoose).not.toHaveBeenCalled();
  });

  it('copes with an empty list', () => {
    renderDialog({ ...offer, options: [] });
    expect(screen.getByText(text.empty)).toBeTruthy();
    expect(cards()).toHaveLength(0);
  });

  it('shows the name key and "Werte nicht verfügbar" for an unknown specialization', () => {
    renderDialog({ ...offer, options: [specializationId('unknown_way')] });
    expect(cards()[0]?.textContent).toContain(text.missing);
  });
});
