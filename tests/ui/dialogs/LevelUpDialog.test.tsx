import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { progressionRules } from '@/data';
import { createRegistry, toContentRef } from '@/shared/content';
import type { LevelUpChoice, LevelUpOffer, LoadoutSnapshot } from '@/shared/events';
import { HOLD_CONFIRM_MS } from '@/ui/components/HoldButton';
import { ContentContext } from '@/ui/content/contentContext';
import { LevelUpDialog } from '@/ui/dialogs/LevelUpDialog';
import { uiText } from '@/ui/text/uiText';
import { createValidBundle, emberHeart, ironSkin, rustedSword, stormBlade } from '../../shared/content/fixtures';

const text = uiText.levelUp;
const registry = createRegistry(createValidBundle());
const LOCK_MS = 400;

const sword = toContentRef('weapon', rustedSword.id);
const blade = toContentRef('weapon', stormBlade.id);
const skin = toContentRef('passive', ironSkin.id);
const heart = toContentRef('relic', emberHeart.id);

const loadout: LoadoutSnapshot = {
  weapons: [{ ref: sword, level: 2, maxLevel: 5 }],
  abilities: [],
  passives: [],
  relics: [],
};

const offer: LevelUpOffer = {
  offerId: 7,
  source: 'level_up',
  level: 4,
  pendingCount: 1,
  rerollsLeft: 0,
  banishesLeft: 0,
  options: [
    { ref: sword, kind: 'upgrade', level: 3 },
    { ref: blade, kind: 'new', level: 1 },
    { ref: skin, kind: 'new', level: 1, rarity: 'rare' },
  ],
};

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ContentContext value={registry}>{children}</ContentContext>;
}

function renderDialog(props: Partial<Parameters<typeof LevelUpDialog>[0]> = {}) {
  const onChoose = vi.fn<(choice: LevelUpChoice) => void>();
  const onPause = vi.fn();
  render(
    <LevelUpDialog
      offer={offer}
      loadout={loadout}
      lockMs={LOCK_MS}
      isInteractive
      onChoose={onChoose}
      onPause={onPause}
      {...props}
    />,
    { wrapper: Wrapper },
  );
  return { onChoose, onPause };
}

function unlock(): void {
  act(() => {
    vi.advanceTimersByTime(LOCK_MS + 10);
  });
}

function cards(): HTMLElement[] {
  return within(screen.getByRole('group', { name: text.optionsLabel })).getAllByRole('button');
}

function key(code: string, init: Partial<KeyboardEventInit> = {}): void {
  fireEvent.keyDown(window, { code, key: code.replace(/^(Digit|Key)/, ''), ...init });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('LevelUpDialog', () => {
  it('shows a modal dialog with title, pending count, cards and the build bar', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: 'Level 4' })).toBeTruthy();
    expect(screen.getByText('Noch 1 weitere Auswahl')).toBeTruthy();
    expect(cards()).toHaveLength(3);
    expect(screen.getByRole('group', { name: text.buildLabel })).toBeTruthy();
    expect(document.activeElement).toBe(cards()[0]);
  });

  it('shows rarity only on passives and relics, never on weapons (Q14)', () => {
    renderDialog();
    const [upgrade, weapon, passive] = cards();

    expect(upgrade?.querySelector('.card__rarity')).toBeNull();
    expect(weapon?.querySelector('.card__rarity')).toBeNull();
    expect(passive?.querySelector('.card__rarity')).not.toBeNull();
    expect(upgrade?.textContent).toContain('Stufe 2 → 3');
    expect(upgrade?.textContent).toContain(text.slotNone);
    expect(weapon?.textContent).toContain('Waffen 1/3 → 2/3');
  });

  it('ignores clicks and digits during the input lock, then picks with a digit', () => {
    const { onChoose } = renderDialog();

    fireEvent.click(cards()[1] as HTMLElement);
    key('Digit2');
    expect(onChoose).not.toHaveBeenCalled();

    unlock();
    key('Digit2');
    expect(onChoose).toHaveBeenCalledWith({ action: 'pick', optionIndex: 1 });
  });

  it('ignores held (repeating) keys', () => {
    const { onChoose } = renderDialog();
    unlock();

    key('Digit1', { repeat: true });
    expect(onChoose).not.toHaveBeenCalled();
  });

  it('moves the focus with the arrow keys and A/D and picks the focused card with Enter', () => {
    const { onChoose } = renderDialog();
    unlock();

    key('ArrowRight');
    expect(document.activeElement).toBe(cards()[1]);
    key('KeyD');
    expect(document.activeElement).toBe(cards()[2]);
    key('ArrowRight');
    expect(document.activeElement).toBe(cards()[0]);
    key('ArrowLeft');
    expect(document.activeElement).toBe(cards()[2]);

    fireEvent.click(document.activeElement as HTMLElement);
    expect(onChoose).toHaveBeenCalledWith({ action: 'pick', optionIndex: 2 });
  });

  it('opens the pause with Escape instead of closing', () => {
    const { onChoose, onPause } = renderDialog();

    key('Escape');
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onChoose).not.toHaveBeenCalled();
  });

  it('handles no keys while the pause menu lies over it', () => {
    const { onChoose, onPause } = renderDialog({ isInteractive: false });
    unlock();

    key('Digit1');
    key('Escape');
    expect(onChoose).not.toHaveBeenCalled();
    expect(onPause).not.toHaveBeenCalled();
  });

  it('shows fallback rewards with their amounts and the completed-build subtitle', () => {
    const { onChoose } = renderDialog({
      offer: {
        ...offer,
        pendingCount: 0,
        options: [
          { kind: 'fallback', fallbackId: 'fallback_heal' },
          { kind: 'fallback', fallbackId: 'fallback_shards' },
        ],
      },
    });

    expect(screen.getByText(text.subtitleFallbackOnly)).toBeTruthy();
    const [heal, shards] = cards();
    expect(heal?.textContent).toContain(text.fallbackHealName);
    expect(heal?.textContent).toContain(`${String(Math.round(progressionRules.fallbacks.healShare * 100))} %`);
    expect(shards?.textContent).toContain(`+${String(progressionRules.fallbacks.lightshards)} Lichtscherben`);

    unlock();
    fireEvent.click(shards as HTMLElement);
    expect(onChoose).toHaveBeenCalledWith({ action: 'pick', optionIndex: 1 });
  });

  describe('relic chest with full relic slots', () => {
    const relics = Array.from({ length: 6 }, () => heart);
    const relicOffer: LevelUpOffer = {
      ...offer,
      source: 'chest_relic',
      pendingCount: 0,
      options: [{ ref: heart, kind: 'new', level: 1, rarity: 'epic' }],
      relics,
    };
    const fullLoadout: LoadoutSnapshot = { ...loadout, relics: relics.map((ref) => ({ ref, level: 1, maxLevel: 1 })) };

    it('asks which relic to replace and sends replaceRelicIndex', () => {
      const { onChoose } = renderDialog({ offer: relicOffer, loadout: fullLoadout });
      expect(screen.getByRole('dialog', { name: text.titleChestRelic })).toBeTruthy();
      unlock();

      key('Digit1');
      expect(onChoose).not.toHaveBeenCalled();
      const replace = screen.getByRole('group', { name: text.replaceTitle });
      expect(within(replace).getAllByRole('button')).toHaveLength(6 + 1);

      key('Digit3');
      expect(onChoose).toHaveBeenCalledWith({ action: 'pick', optionIndex: 0, replaceRelicIndex: 2 });
    });

    it('goes back to the cards with Escape from the replace step', () => {
      const { onPause } = renderDialog({ offer: relicOffer, loadout: fullLoadout });
      unlock();
      key('Digit1');

      key('Escape');
      expect(onPause).not.toHaveBeenCalled();
      expect(screen.getByRole('group', { name: text.optionsLabel })).toBeTruthy();
    });

    it('declines only after holding the decline button', () => {
      const { onChoose } = renderDialog({ offer: relicOffer, loadout: fullLoadout });
      unlock();
      const decline = screen.getByRole('button', { name: /Ablehnen/ });

      fireEvent.pointerDown(decline, { button: 0 });
      act(() => {
        vi.advanceTimersByTime(HOLD_CONFIRM_MS / 2);
      });
      fireEvent.pointerUp(decline);
      act(() => {
        vi.advanceTimersByTime(HOLD_CONFIRM_MS);
      });
      expect(onChoose).not.toHaveBeenCalled();

      fireEvent.pointerDown(decline, { button: 0 });
      act(() => {
        vi.advanceTimersByTime(HOLD_CONFIRM_MS + 10);
      });
      expect(onChoose).toHaveBeenCalledWith({ action: 'skip' });
    });
  });
});
