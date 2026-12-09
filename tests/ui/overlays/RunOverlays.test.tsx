import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameBus } from '@/bridge/gameBus';
import { createRegistry, toContentRef } from '@/shared/content';
import type { LevelUpChosenPayload, LevelUpOffer, PauseReason, SpecializationChosenPayload } from '@/shared/events';
import { ContentContext } from '@/ui/content/contentContext';
import { RunOverlays } from '@/ui/overlays/RunOverlays';
import { uiText } from '@/ui/text/uiText';
import { berserker, createValidBundle, rustedSword, stormBlade } from '../../shared/content/fixtures';

const registry = createRegistry(createValidBundle());

const offer: LevelUpOffer = {
  offerId: 11,
  source: 'level_up',
  level: 2,
  pendingCount: 0,
  rerollsLeft: 0,
  banishesLeft: 0,
  options: [
    { ref: toContentRef('weapon', rustedSword.id), kind: 'upgrade', level: 2 },
    { ref: toContentRef('weapon', stormBlade.id), kind: 'new', level: 1 },
  ],
};

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ContentContext value={registry}>{children}</ContentContext>;
}

function renderOverlays(pauseReason: PauseReason | null) {
  return render(<RunOverlays pauseReason={pauseReason} />, { wrapper: Wrapper });
}

function emit(action: () => void): void {
  act(action);
}

function unlock(): void {
  act(() => {
    vi.advanceTimersByTime(500);
  });
}

function pauseMenu(): HTMLElement | null {
  return screen.queryByRole('button', { name: new RegExp(uiText.pause.resume) });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  gameBus.clear();
});

describe('RunOverlays', () => {
  it('shows the pause menu for a menu pause and sends resumeGame', () => {
    const resume = vi.fn();
    gameBus.on('resumeGame', resume);
    renderOverlays('menu');

    fireEvent.click(pauseMenu() as HTMLElement);
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it('shows the level-up dialog instead of the pause menu and answers without resumeGame', () => {
    const resume = vi.fn();
    const chosen: LevelUpChosenPayload[] = [];
    gameBus.on('resumeGame', resume);
    gameBus.on('levelUpChosen', (payload) => chosen.push(payload));
    renderOverlays('level_up');
    emit(() => {
      gameBus.emit('levelUpOffered', offer);
    });

    expect(screen.getByRole('dialog', { name: 'Level 2' })).toBeTruthy();
    expect(pauseMenu()).toBeNull();

    unlock();
    fireEvent.keyDown(window, { key: '2', code: 'Digit2' });

    expect(chosen).toEqual([{ offerId: 11, choice: { action: 'pick', optionIndex: 1 } }]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(resume).not.toHaveBeenCalled();
  });

  it('opens the pause menu over the dialog with Escape and returns to it locally', () => {
    const resume = vi.fn();
    gameBus.on('resumeGame', resume);
    renderOverlays('level_up');
    emit(() => {
      gameBus.emit('levelUpOffered', offer);
    });

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(screen.getByText(uiText.pause.choiceWaiting)).toBeTruthy();

    fireEvent.click(pauseMenu() as HTMLElement);
    expect(resume).not.toHaveBeenCalled();
    expect(pauseMenu()).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Level 2' })).toBeTruthy();
  });

  it('shows the specialization before a level-up of the same level', () => {
    const chosen: SpecializationChosenPayload[] = [];
    gameBus.on('specializationChosen', (payload) => chosen.push(payload));
    renderOverlays('specialization');
    emit(() => {
      gameBus.emit('levelUpOffered', offer);
      gameBus.emit('specializationOffered', { offerId: 4, classId: 'warrior', options: [berserker.id] });
    });

    expect(document.querySelector('.card--specialization')).not.toBeNull();
    unlock();
    const card = document.querySelector<HTMLElement>('.card--specialization') as HTMLElement;
    fireEvent.keyDown(card, { key: 'Enter', code: 'Enter' });
    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(chosen).toEqual([{ offerId: 4, specializationId: berserker.id }]);
    expect(screen.getByRole('dialog', { name: 'Level 2' })).toBeTruthy();
  });

  it('clears open dialogs when the game resumes', () => {
    renderOverlays('level_up');
    emit(() => {
      gameBus.emit('levelUpOffered', offer);
    });
    emit(() => {
      gameBus.emit('gameResumed');
    });

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
