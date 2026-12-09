import { useEffect, useId, useRef, useState } from 'react';
import { DAMAGE_NUMBER_MODES, RENDER_QUALITY_LEVELS, SCREEN_SHAKE_LEVELS } from '@/shared/state';
import type {
  AudioSettings,
  AudioVolumeKey,
  DamageNumbersMode,
  GameplaySettings,
  RenderQuality,
  Settings,
} from '@/shared/state';
import { Button } from '../components/Button';
import { ChoiceField } from '../components/ChoiceField';
import type { ChoiceOption } from '../components/ChoiceField';
import { KeyHint } from '../components/KeyHint';
import { SliderField } from '../components/SliderField';
import { ToggleField } from '../components/ToggleField';
import { useArrowNavigation, useInitialFocus, useWindowKeyDown } from '../components/keyboard';
import { Tabs } from '../components/Tabs';
import { cycleTab, tabHotkeyDelta, tabPanelId, type TabItem } from '../components/tabKeys';
import { resetSettingsTab, type SettingsTab } from './settingsReset';
import { toPercent } from '../text/format';
import { formatText, uiText } from '../text/uiText';

export interface SettingsScreenProps {
  readonly settings: Settings;
  onChange(next: Settings): void;
  onBack(): void;
}

const text = uiText.settings;

/** Order of UI_UX_GUIDELINES.md 12.3 (`volume_master` … `volume_ambience`). */
const VOLUME_FIELDS: readonly { readonly key: AudioVolumeKey; readonly label: string }[] = [
  { key: 'masterVolume', label: text.masterVolume },
  { key: 'musicVolume', label: text.musicVolume },
  { key: 'sfxVolume', label: text.sfxVolume },
  { key: 'uiVolume', label: text.uiVolume },
  { key: 'ambienceVolume', label: text.ambienceVolume },
];

const RENDER_QUALITY_OPTIONS: readonly ChoiceOption<RenderQuality>[] = RENDER_QUALITY_LEVELS.map(
  (level) => ({
    value: level,
    label:
      level === 'auto'
        ? text.renderQualityAuto
        : formatText(text.renderQualityFactor, { factor: level }),
  }),
);

const SCREEN_SHAKE_OPTIONS: readonly ChoiceOption<number>[] = SCREEN_SHAKE_LEVELS.map((level) => ({
  value: level,
  label:
    level === 0
      ? text.screenShakeOff
      : formatText(uiText.common.percentValue, { value: toPercent(level) }),
}));

const DAMAGE_NUMBER_LABELS: Readonly<Record<DamageNumbersMode, string>> = {
  on: text.damageNumbersOn,
  reduced: text.damageNumbersReduced,
  off: text.damageNumbersOff,
};

const DAMAGE_NUMBER_OPTIONS: readonly ChoiceOption<DamageNumbersMode>[] = DAMAGE_NUMBER_MODES.map((mode) => ({
  value: mode,
  label: DAMAGE_NUMBER_LABELS[mode],
}));

const BLOOD_DISPLAY_OPTIONS: readonly ChoiceOption<boolean>[] = [
  { value: true, label: text.bloodDisplayStylized },
  { value: false, label: text.bloodDisplayOff },
];

const TABS: readonly TabItem<SettingsTab>[] = [
  { id: 'game', label: text.sectionGame },
  { id: 'graphics', label: text.sectionGraphics },
  { id: 'audio', label: text.sectionAudio },
  { id: 'accessibility', label: text.sectionAccessibility },
];

const ID_PREFIX = 'settings';

/**
 * Settings (`screen.settings`, UI_UX_GUIDELINES.md 8.18 / 12) with the tabs
 * Spiel · Grafik · Audio · Barrierefreiheit ("Steuerung" follows with key
 * bindings). Q/E switch tabs, "Reiter zurücksetzen" puts the tab back on its
 * defaults after a confirmation (8.15). Every change is reported immediately
 * via `onChange` with a new immutable object; there is no "apply" button.
 * Esc and Backspace go back (or cancel the confirmation).
 */
export function SettingsScreen({ settings, onChange, onBack }: SettingsScreenProps) {
  const backRef = useRef<HTMLButtonElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const confirmNoRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [tab, setTab] = useState<SettingsTab>('game');
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [resetDoneTab, setResetDoneTab] = useState<SettingsTab | null>(null);
  const handleNavigation = useArrowNavigation();
  useInitialFocus(backRef);

  useEffect(() => {
    if (isConfirmingReset) {
      confirmNoRef.current?.focus();
    }
  }, [isConfirmingReset]);

  const selectTab = (next: SettingsTab): void => {
    setTab(next);
    setIsConfirmingReset(false);
    setResetDoneTab(null);
  };

  const cancelReset = (): void => {
    setIsConfirmingReset(false);
    resetRef.current?.focus();
  };

  useWindowKeyDown((event) => {
    if (event.repeat) {
      return;
    }
    const delta = tabHotkeyDelta(event);
    if (delta !== 0) {
      event.preventDefault();
      selectTab(cycleTab(TABS, tab, delta));
      return;
    }
    if (event.key !== 'Escape' && event.key !== 'Backspace') {
      return;
    }
    event.preventDefault();
    if (isConfirmingReset) {
      cancelReset();
    } else {
      onBack();
    }
  });

  const setAudio = (patch: Partial<AudioSettings>): void => {
    onChange({ ...settings, audio: { ...settings.audio, ...patch } });
  };

  const setGameplay = (patch: Partial<GameplaySettings>): void => {
    onChange({ ...settings, gameplay: { ...settings.gameplay, ...patch } });
  };

  const setShowFps = (showFps: boolean): void => {
    onChange({ ...settings, display: { ...settings.display, showFps } });
  };

  const setRenderQuality = (renderQuality: RenderQuality): void => {
    onChange({ ...settings, graphics: { ...settings.graphics, renderQuality } });
  };

  const confirmReset = (): void => {
    onChange(resetSettingsTab(settings, tab));
    setIsConfirmingReset(false);
    setResetDoneTab(tab);
    resetRef.current?.focus();
  };

  return (
    <main className="screen" aria-labelledby={titleId}>
      <div className="page" onKeyDown={handleNavigation}>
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

        <Tabs label={text.tabsLabel} items={TABS} selected={tab} onSelect={selectTab} idPrefix={ID_PREFIX} />

        <div
          id={tabPanelId(ID_PREFIX)}
          role="tabpanel"
          aria-labelledby={`${ID_PREFIX}-tab-${tab}`}
          className="settings-group"
        >
          {tab === 'game' ? (
            <>
              <ChoiceField
                label={text.damageNumbers}
                help={text.damageNumbersHelp}
                options={DAMAGE_NUMBER_OPTIONS}
                value={settings.gameplay.damageNumbers}
                onChange={(damageNumbers) => setGameplay({ damageNumbers })}
              />
              <ToggleField
                label={text.showFps}
                help={text.showFpsHelp}
                isOn={settings.display.showFps}
                onToggle={setShowFps}
              />
            </>
          ) : null}
          {tab === 'graphics' ? (
            <>
              <ChoiceField
                label={text.renderQuality}
                help={text.renderQualityHelp}
                options={RENDER_QUALITY_OPTIONS}
                value={settings.graphics.renderQuality}
                onChange={setRenderQuality}
              />
              <ChoiceField
                label={text.screenShake}
                help={text.screenShakeHelp}
                options={SCREEN_SHAKE_OPTIONS}
                value={nearestScreenShakeLevel(settings.gameplay.screenShake)}
                onChange={(screenShake) => setGameplay({ screenShake })}
              />
              <ChoiceField
                label={text.bloodDisplay}
                help={text.bloodDisplayHelp}
                options={BLOOD_DISPLAY_OPTIONS}
                value={settings.gameplay.bloodDisplay}
                onChange={(bloodDisplay) => setGameplay({ bloodDisplay })}
              />
            </>
          ) : null}
          {tab === 'audio' ? (
            <>
              <ToggleField
                label={text.muted}
                help={text.mutedHelp}
                isOn={settings.audio.muted}
                onToggle={(muted) => setAudio({ muted })}
              />
              {VOLUME_FIELDS.map((field) => (
                <SliderField
                  key={field.key}
                  label={field.label}
                  percent={toPercent(settings.audio[field.key])}
                  onChangePercent={(percent) => setAudio({ [field.key]: percent / 100 })}
                />
              ))}
              <ToggleField
                label={text.dashReadyCue}
                help={text.dashReadyCueHelp}
                isOn={settings.audio.dashReadyCue}
                onToggle={(dashReadyCue) => setAudio({ dashReadyCue })}
              />
            </>
          ) : null}
          {tab === 'accessibility' ? (
            <>
              <ToggleField
                label={text.soundCaptions}
                help={text.soundCaptionsHelp}
                isOn={settings.audio.soundCaptions}
                onToggle={(soundCaptions) => setAudio({ soundCaptions })}
              />
              <ToggleField
                label={text.hitStop}
                help={text.hitStopHelp}
                isOn={settings.gameplay.hitStop}
                onToggle={(hitStop) => setGameplay({ hitStop })}
              />
            </>
          ) : null}
        </div>

        <footer className="screen-footer">
          {isConfirmingReset ? (
            <div className="row" role="group" aria-label={text.resetConfirm}>
              <span>{text.resetConfirm}</span>
              <Button ref={confirmNoRef} data-nav-item="" variant="secondary" onPress={cancelReset}>
                {text.resetConfirmNo}
              </Button>
              <Button data-nav-item="" variant="danger" onPress={confirmReset}>
                {text.resetConfirmYes}
              </Button>
            </div>
          ) : (
            <Button
              ref={resetRef}
              data-nav-item=""
              variant="secondary"
              onPress={() => {
                setIsConfirmingReset(true);
                setResetDoneTab(null);
              }}
            >
              {text.resetTab}
            </Button>
          )}
          <p className="settings__saved" role="status">
            {resetDoneTab === tab ? text.resetDone : text.savedHint}
          </p>
          <p className="key-hints">{text.keyHints}</p>
        </footer>
      </div>
    </main>
  );
}

/**
 * Stored values may lie between the offered levels (normalisation only clamps to
 * 0–1); the closest level is shown as selected.
 */
function nearestScreenShakeLevel(value: number): number {
  return SCREEN_SHAKE_LEVELS.reduce<number>(
    (best, level) => (Math.abs(level - value) < Math.abs(best - value) ? level : best),
    SCREEN_SHAKE_LEVELS[0],
  );
}
