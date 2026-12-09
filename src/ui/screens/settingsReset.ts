import { DEFAULT_SETTINGS, type Settings } from '@/shared/state';

/** Tabs of the settings screen (UI 8.18; "Steuerung" follows with key bindings). */
export type SettingsTab = 'game' | 'graphics' | 'audio' | 'accessibility';

/** The settings of one tab back on their defaults (UI 8.18 "Reiter zurücksetzen"). */
export function resetSettingsTab(settings: Settings, tab: SettingsTab): Settings {
  const defaults = DEFAULT_SETTINGS;
  switch (tab) {
    case 'game':
      return {
        ...settings,
        gameplay: { ...settings.gameplay, damageNumbers: defaults.gameplay.damageNumbers },
        display: { ...settings.display, showFps: defaults.display.showFps },
      };
    case 'graphics':
      return {
        ...settings,
        graphics: defaults.graphics,
        gameplay: {
          ...settings.gameplay,
          screenShake: defaults.gameplay.screenShake,
          bloodDisplay: defaults.gameplay.bloodDisplay,
        },
      };
    case 'audio':
      return { ...settings, audio: { ...defaults.audio, soundCaptions: settings.audio.soundCaptions } };
    case 'accessibility':
      return {
        ...settings,
        gameplay: { ...settings.gameplay, hitStop: defaults.gameplay.hitStop },
        audio: { ...settings.audio, soundCaptions: defaults.audio.soundCaptions },
      };
  }
}

