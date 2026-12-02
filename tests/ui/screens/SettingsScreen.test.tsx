import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '@/shared/state';
import type { Settings } from '@/shared/state';
import { SettingsScreen } from '@/ui/screens/SettingsScreen';
import { uiText } from '@/ui/text/uiText';

const text = uiText.settings;

function renderSettings(settings: Settings = DEFAULT_SETTINGS) {
  const onChange = vi.fn<(next: Settings) => void>();
  const onBack = vi.fn();
  render(<SettingsScreen settings={settings} onChange={onChange} onBack={onBack} />);
  return { onChange, onBack };
}

function lastChange(onChange: ReturnType<typeof renderSettings>['onChange']): Settings {
  const call = onChange.mock.calls.at(-1);
  if (call === undefined) {
    throw new Error('onChange was not called');
  }
  return call[0];
}

describe('SettingsScreen', () => {
  it('shows the current values', () => {
    renderSettings();
    const master = screen.getByRole('slider', { name: text.masterVolume }) as HTMLInputElement;
    expect(master.value).toBe('80');
    expect(master.getAttribute('aria-valuetext')).toBe('80 %');
    expect(screen.getByRole('switch', { name: text.showFps }).getAttribute('aria-checked')).toBe(
      'false',
    );
  });

  it('focuses the back button on open', () => {
    renderSettings();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: uiText.common.back }));
  });

  it('reports a volume change immediately as a new settings object', () => {
    const { onChange } = renderSettings();
    fireEvent.change(screen.getByRole('slider', { name: text.musicVolume }), {
      target: { value: '35' },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    const next = lastChange(onChange);
    expect(next.audio.musicVolume).toBeCloseTo(0.35);
    expect(next.audio.masterVolume).toBe(DEFAULT_SETTINGS.audio.masterVolume);
    expect(next.display).toEqual(DEFAULT_SETTINGS.display);
    expect(next).not.toBe(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.audio.musicVolume).toBe(0.7);
  });

  it('changes a slider in steps of 1 with Shift+Arrow', () => {
    const { onChange } = renderSettings();
    fireEvent.keyDown(screen.getByRole('slider', { name: text.sfxVolume }), {
      key: 'ArrowRight',
      code: 'ArrowRight',
      shiftKey: true,
    });
    expect(lastChange(onChange).audio.sfxVolume).toBeCloseTo(0.81);
  });

  it('toggles the FPS display and reduced screen shake', () => {
    const { onChange } = renderSettings();

    fireEvent.click(screen.getByRole('switch', { name: text.showFps }));
    expect(lastChange(onChange).display.showFps).toBe(true);

    fireEvent.click(screen.getByRole('switch', { name: text.reduceScreenShake }));
    const next = lastChange(onChange);
    expect(next.accessibility.reduceScreenShake).toBe(true);
    expect(next.audio).toEqual(DEFAULT_SETTINGS.audio);
  });

  it('goes back with the back button, Escape and Backspace', () => {
    const { onBack } = renderSettings();

    fireEvent.click(screen.getByRole('button', { name: uiText.common.back }));
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    fireEvent.keyDown(window, { key: 'Backspace', code: 'Backspace' });
    expect(onBack).toHaveBeenCalledTimes(3);
  });

  it('ignores a held (repeating) Escape key', () => {
    const { onBack } = renderSettings();
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape', repeat: true });
    expect(onBack).not.toHaveBeenCalled();
  });

  it('moves the focus between options with ArrowUp/ArrowDown instead of changing values', () => {
    const { onChange } = renderSettings();
    const back = screen.getByRole('button', { name: uiText.common.back });
    const master = screen.getByRole('slider', { name: text.masterVolume });
    const music = screen.getByRole('slider', { name: text.musicVolume });

    fireEvent.keyDown(back, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(document.activeElement).toBe(master);

    fireEvent.keyDown(master, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(document.activeElement).toBe(music);
    expect(onChange).not.toHaveBeenCalled();
  });
});
