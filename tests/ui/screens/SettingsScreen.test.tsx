import { fireEvent, render, screen, within } from '@testing-library/react';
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

/** Opens a tab by click and returns its panel. */
function openTab(label: string): HTMLElement {
  fireEvent.click(screen.getByRole('tab', { name: label }));
  return screen.getByRole('tabpanel');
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
    expect(screen.getByRole('switch', { name: text.showFps }).getAttribute('aria-checked')).toBe('false');
    openTab(text.sectionAudio);
    const master = screen.getByRole('slider', { name: text.masterVolume }) as HTMLInputElement;
    expect(master.value).toBe('80');
    expect(master.getAttribute('aria-valuetext')).toBe('80 %');
  });

  it('focuses the back button on open', () => {
    renderSettings();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: uiText.common.back }));
  });

  it('reports a volume change immediately as a new settings object', () => {
    const { onChange } = renderSettings();
    openTab(text.sectionAudio);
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
    openTab(text.sectionAudio);
    fireEvent.keyDown(screen.getByRole('slider', { name: text.sfxVolume }), {
      key: 'ArrowRight',
      code: 'ArrowRight',
      shiftKey: true,
    });
    expect(lastChange(onChange).audio.sfxVolume).toBeCloseTo(0.81);
  });

  it('toggles the FPS display and chooses one of three damage number levels', () => {
    const { onChange } = renderSettings();

    fireEvent.click(screen.getByRole('switch', { name: text.showFps }));
    expect(lastChange(onChange).display.showFps).toBe(true);

    const damageNumbers = screen.getByRole('radiogroup', { name: text.damageNumbers });
    const radios = within(damageNumbers).getAllByRole('radio');
    expect(radios.map((radio) => radio.textContent)).toEqual([
      text.damageNumbersOn,
      text.damageNumbersReduced,
      text.damageNumbersOff,
    ]);
    expect(within(damageNumbers).getByRole('radio', { checked: true }).textContent).toBe(text.damageNumbersOn);

    fireEvent.click(within(damageNumbers).getByRole('radio', { name: text.damageNumbersReduced }));
    const next = lastChange(onChange);
    expect(next.gameplay.damageNumbers).toBe('reduced');
    expect(next.gameplay.hitStop).toBe(DEFAULT_SETTINGS.gameplay.hitStop);
    expect(next.audio).toEqual(DEFAULT_SETTINGS.audio);
  });

  it('offers all five volumes, mute and the dash-ready cue in the audio group', () => {
    const { onChange } = renderSettings();
    const audio = openTab(text.sectionAudio);
    expect(within(audio).getAllByRole('slider')).toHaveLength(5);

    fireEvent.change(within(audio).getByRole('slider', { name: text.ambienceVolume }), {
      target: { value: '20' },
    });
    expect(lastChange(onChange).audio.ambienceVolume).toBeCloseTo(0.2);

    fireEvent.change(within(audio).getByRole('slider', { name: text.uiVolume }), {
      target: { value: '55' },
    });
    expect(lastChange(onChange).audio.uiVolume).toBeCloseTo(0.55);

    const mute = within(audio).getByRole('switch', { name: text.muted });
    expect(mute.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(mute);
    const muted = lastChange(onChange);
    expect(muted.audio.muted).toBe(true);
    expect(muted.audio.masterVolume).toBe(DEFAULT_SETTINGS.audio.masterVolume);

    const cue = within(audio).getByRole('switch', { name: text.dashReadyCue });
    expect(cue.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(cue);
    expect(lastChange(onChange).audio.dashReadyCue).toBe(true);
  });

  it('switches the hit stop in the accessibility group', () => {
    const { onChange } = renderSettings();
    const group = openTab(text.sectionAccessibility);
    const hitStop = within(group).getByRole('switch', { name: text.hitStop });
    expect(hitStop.getAttribute('aria-checked')).toBe('true');

    fireEvent.click(hitStop);
    expect(lastChange(onChange).gameplay.hitStop).toBe(false);
  });

  it('offers the render quality levels Automatisch and 1× to 4×', () => {
    const { onChange } = renderSettings();
    openTab(text.sectionGraphics);
    const quality = screen.getByRole('radiogroup', { name: text.renderQuality });
    const options = within(quality).getAllByRole('radio');
    expect(options.map((option) => option.textContent)).toEqual([
      'Automatisch',
      '1×',
      '2×',
      '3×',
      '4×',
    ]);
    expect(within(quality).getByRole('radio', { checked: true }).textContent).toBe('Automatisch');

    fireEvent.click(within(quality).getByRole('radio', { name: '2×' }));
    expect(lastChange(onChange).graphics.renderQuality).toBe(2);
  });

  it('changes the render quality with ArrowLeft/ArrowRight and wraps around', () => {
    const settings: Settings = { ...DEFAULT_SETTINGS, graphics: { renderQuality: 4 } };
    const { onChange } = renderSettings(settings);
    openTab(text.sectionGraphics);
    const quality = screen.getByRole('radiogroup', { name: text.renderQuality });
    const selected = within(quality).getByRole('radio', { checked: true });

    fireEvent.keyDown(selected, { key: 'ArrowRight', code: 'ArrowRight' });
    expect(lastChange(onChange).graphics.renderQuality).toBe('auto');

    fireEvent.keyDown(selected, { key: 'ArrowLeft', code: 'ArrowLeft' });
    expect(lastChange(onChange).graphics.renderQuality).toBe(3);
    expect(document.activeElement).toBe(within(quality).getByRole('radio', { name: '3×' }));
  });

  it('offers the screen shake levels and shows the closest level for other values', () => {
    const { onChange } = renderSettings({
      ...DEFAULT_SETTINGS,
      gameplay: { ...DEFAULT_SETTINGS.gameplay, screenShake: 0.45 },
    });
    openTab(text.sectionGraphics);
    const shake = screen.getByRole('radiogroup', { name: text.screenShake });
    expect(within(shake).getAllByRole('radio').map((option) => option.textContent)).toEqual([
      '100 %',
      '70 %',
      '50 %',
      'Aus',
    ]);
    expect(within(shake).getByRole('radio', { checked: true }).textContent).toBe('50 %');

    fireEvent.click(within(shake).getByRole('radio', { name: 'Aus' }));
    expect(lastChange(onChange).gameplay.screenShake).toBe(0);
  });

  it('switches the blood display between stylised and off (ichor)', () => {
    const { onChange } = renderSettings();
    openTab(text.sectionGraphics);
    const blood = screen.getByRole('radiogroup', { name: text.bloodDisplay });
    expect(within(blood).getByRole('radio', { checked: true }).textContent).toBe(
      text.bloodDisplayStylized,
    );

    fireEvent.click(within(blood).getByRole('radio', { name: text.bloodDisplayOff }));
    expect(lastChange(onChange).gameplay.bloodDisplay).toBe(false);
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
    const damageNumbers = within(screen.getByRole('radiogroup', { name: text.damageNumbers })).getByRole('radio', {
      checked: true,
    });
    const showFps = screen.getByRole('switch', { name: text.showFps });

    fireEvent.keyDown(back, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(document.activeElement).toBe(damageNumbers);

    fireEvent.keyDown(damageNumbers, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(document.activeElement).toBe(showFps);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reaches every option by keyboard, choice lists on their selected option', () => {
    const { onChange } = renderSettings();
    openTab(text.sectionGraphics);
    const quality = screen.getByRole('radiogroup', { name: text.renderQuality });
    const shake = screen.getByRole('radiogroup', { name: text.screenShake });
    const blood = screen.getByRole('radiogroup', { name: text.bloodDisplay });

    const selectedQuality = within(quality).getByRole('radio', { checked: true });
    selectedQuality.focus();
    fireEvent.keyDown(selectedQuality, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(document.activeElement).toBe(within(shake).getByRole('radio', { checked: true }));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(document.activeElement).toBe(within(blood).getByRole('radio', { checked: true }));

    openTab(text.sectionAudio);
    const master = screen.getByRole('slider', { name: text.masterVolume });
    master.focus();
    fireEvent.keyDown(master, { key: 'ArrowUp', code: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByRole('switch', { name: text.muted }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('switches tabs with Q and E, wrapping around, and ignores held keys', () => {
    renderSettings();
    const selected = () => screen.getByRole('tab', { selected: true }).textContent;
    expect(selected()).toContain(text.sectionGame);

    fireEvent.keyDown(window, { key: 'e', code: 'KeyE' });
    expect(selected()).toContain(text.sectionGraphics);
    fireEvent.keyDown(window, { key: 'e', code: 'KeyE', repeat: true });
    expect(selected()).toContain(text.sectionGraphics);

    fireEvent.keyDown(window, { key: 'q', code: 'KeyQ' });
    fireEvent.keyDown(window, { key: 'q', code: 'KeyQ' });
    expect(selected()).toContain(text.sectionAccessibility);
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(
      screen.getByRole('tab', { selected: true }).id,
    );
  });

  it('switches the sound captions in the accessibility tab', () => {
    const { onChange } = renderSettings();
    const panel = openTab(text.sectionAccessibility);

    fireEvent.click(within(panel).getByRole('switch', { name: text.soundCaptions }));
    expect(lastChange(onChange).audio.soundCaptions).toBe(!DEFAULT_SETTINGS.audio.soundCaptions);
  });

  it('resets only the current tab after a confirmation', () => {
    const changed: Settings = {
      ...DEFAULT_SETTINGS,
      audio: { ...DEFAULT_SETTINGS.audio, musicVolume: 0.1, soundCaptions: !DEFAULT_SETTINGS.audio.soundCaptions },
      display: { ...DEFAULT_SETTINGS.display, showFps: true },
    };
    const { onChange, onBack } = renderSettings(changed);
    openTab(text.sectionAudio);

    fireEvent.click(screen.getByRole('button', { name: text.resetTab }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: text.resetConfirmNo }));
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(onBack).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: text.resetTab }));
    fireEvent.click(screen.getByRole('button', { name: text.resetConfirmYes }));
    const next = lastChange(onChange);
    expect(next.audio.musicVolume).toBe(DEFAULT_SETTINGS.audio.musicVolume);
    expect(next.audio.soundCaptions).toBe(changed.audio.soundCaptions);
    expect(next.display.showFps).toBe(true);
    expect(screen.getByText(text.resetDone).getAttribute('role')).toBe('status');
  });
});
