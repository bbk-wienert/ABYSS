import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MainMenuScreen } from '@/ui/screens/MainMenuScreen';
import { uiText } from '@/ui/text/uiText';

const text = uiText.mainMenu;

function renderMenu(overrides: { isGameReady?: boolean; loadProgress?: number } = {}) {
  const onStartRun = vi.fn();
  const onOpenSettings = vi.fn();
  render(
    <MainMenuScreen
      isGameReady={overrides.isGameReady ?? true}
      loadProgress={overrides.loadProgress ?? 1}
      onStartRun={onStartRun}
      onOpenSettings={onOpenSettings}
    />,
  );
  return { onStartRun, onOpenSettings };
}

const startButton = () => screen.getByRole('button', { name: text.embark });

describe('MainMenuScreen', () => {
  it('renders the game title as the main heading', () => {
    renderMenu();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('ABYSS – THE LAST SPARK');
  });

  it('focuses the start action on open', () => {
    renderMenu();
    expect(document.activeElement).toBe(startButton());
  });

  it('keeps start disabled but focusable while the game is loading', () => {
    const { onStartRun } = renderMenu({ isGameReady: false, loadProgress: 0.42 });
    const button = startButton();

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(button);
    expect(screen.getByText('Die Welt erwacht … 42 %')).toBeTruthy();

    fireEvent.click(button);
    fireEvent.keyDown(button, { key: 'Enter', code: 'Enter' });
    expect(onStartRun).not.toHaveBeenCalled();
  });

  it('starts a run when ready', () => {
    const { onStartRun } = renderMenu({ isGameReady: true });
    const button = startButton();

    expect(button.getAttribute('aria-disabled')).toBeNull();
    fireEvent.click(button);
    expect(onStartRun).toHaveBeenCalledTimes(1);
  });

  it('opens the settings', () => {
    const { onOpenSettings } = renderMenu();
    fireEvent.click(screen.getByRole('button', { name: text.settings }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('shows locked areas as focusable entries that do nothing', () => {
    const { onStartRun, onOpenSettings } = renderMenu();
    const sanctum = screen.getByRole('button', { name: text.sanctum });

    expect(sanctum.getAttribute('aria-disabled')).toBe('true');
    expect(sanctum.getAttribute('aria-describedby')).toBeTruthy();
    fireEvent.click(sanctum);
    expect(onStartRun).not.toHaveBeenCalled();
    expect(onOpenSettings).not.toHaveBeenCalled();
  });

  it('moves the focus with arrow keys and W/S, wrapping at the ends', () => {
    renderMenu();
    const items = screen.getAllByRole('button');
    const first = items[0];
    const second = items[1];
    const last = items[items.length - 1];
    if (first === undefined || second === undefined || last === undefined) {
      throw new Error('menu entries missing');
    }

    fireEvent.keyDown(first, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(document.activeElement).toBe(second);

    fireEvent.keyDown(second, { key: 'w', code: 'KeyW' });
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: 'ArrowUp', code: 'ArrowUp' });
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(last, { key: 's', code: 'KeyS' });
    expect(document.activeElement).toBe(first);
  });

  it('moves the focus to an entry on hover so only one entry is highlighted', () => {
    renderMenu();
    const settings = screen.getByRole('button', { name: text.settings });
    fireEvent.mouseEnter(settings);
    expect(document.activeElement).toBe(settings);
  });
});
