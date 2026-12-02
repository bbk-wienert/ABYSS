import { useId, useRef } from 'react';
import type { AudioSettings, Settings } from '@/shared/state';
import { Button } from '../components/Button';
import { KeyHint } from '../components/KeyHint';
import { SliderField } from '../components/SliderField';
import { ToggleField } from '../components/ToggleField';
import { useArrowNavigation, useInitialFocus, useWindowKeyDown } from '../components/keyboard';
import { toPercent } from '../text/format';
import { uiText } from '../text/uiText';

export interface SettingsScreenProps {
  readonly settings: Settings;
  onChange(next: Settings): void;
  onBack(): void;
}

const text = uiText.settings;

const VOLUME_FIELDS: readonly { readonly key: keyof AudioSettings; readonly label: string }[] = [
  { key: 'masterVolume', label: text.masterVolume },
  { key: 'musicVolume', label: text.musicVolume },
  { key: 'sfxVolume', label: text.sfxVolume },
];

/**
 * Settings (`screen.settings`, UI_UX_GUIDELINES.md 8.18 / 12), M1 subset of the
 * `Settings` type. Every change is reported immediately via `onChange` with a new
 * immutable object; there is no "apply" button. Esc and Backspace go back.
 */
export function SettingsScreen({ settings, onChange, onBack }: SettingsScreenProps) {
  const backRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const handleNavigation = useArrowNavigation();
  useInitialFocus(backRef);

  useWindowKeyDown((event) => {
    if (event.repeat || (event.key !== 'Escape' && event.key !== 'Backspace')) {
      return;
    }
    event.preventDefault();
    onBack();
  });

  const setVolume = (key: keyof AudioSettings, percent: number): void => {
    onChange({ ...settings, audio: { ...settings.audio, [key]: percent / 100 } });
  };

  const setShowFps = (showFps: boolean): void => {
    onChange({ ...settings, display: { ...settings.display, showFps } });
  };

  const setReduceScreenShake = (reduceScreenShake: boolean): void => {
    onChange({
      ...settings,
      accessibility: { ...settings.accessibility, reduceScreenShake },
    });
  };

  return (
    <main className="screen screen--settings" aria-labelledby={titleId}>
      <div className="settings" onKeyDown={handleNavigation}>
        <header className="screen-header">
          <Button
            ref={backRef}
            data-nav-item=""
            variant="secondary"
            aria-keyshortcuts="Escape"
            trailing={<KeyHint label={uiText.common.backKeyHint} />}
            onPress={onBack}
          >
            {uiText.common.back}
          </Button>
          <h1 id={titleId} className="screen-header__title">
            {text.title}
          </h1>
        </header>

        <div className="settings__body">
          <fieldset className="settings-group">
            <legend className="settings-group__title">{text.sectionAudio}</legend>
            {VOLUME_FIELDS.map((field) => (
              <SliderField
                key={field.key}
                label={field.label}
                percent={toPercent(settings.audio[field.key])}
                onChangePercent={(percent) => setVolume(field.key, percent)}
              />
            ))}
          </fieldset>

          <fieldset className="settings-group">
            <legend className="settings-group__title">{text.sectionDisplay}</legend>
            <ToggleField
              label={text.showFps}
              help={text.showFpsHelp}
              isOn={settings.display.showFps}
              onToggle={setShowFps}
            />
          </fieldset>

          <fieldset className="settings-group">
            <legend className="settings-group__title">{text.sectionAccessibility}</legend>
            <ToggleField
              label={text.reduceScreenShake}
              help={text.reduceScreenShakeHelp}
              isOn={settings.accessibility.reduceScreenShake}
              onToggle={setReduceScreenShake}
            />
          </fieldset>
        </div>

        <footer className="screen-footer">
          <p className="settings__saved">{text.savedHint}</p>
          <p className="key-hints">{text.keyHints}</p>
        </footer>
      </div>
    </main>
  );
}
