/**
 * User settings. Owned by the React/app layer, stored separately from the save
 * game, pushed to Phaser with the `settingsChanged` command. M1 subset; the UI/UX
 * designer proposes further options (accessibility, key bindings) to the architect.
 */
export interface Settings {
  readonly audio: AudioSettings;
  readonly display: DisplaySettings;
  readonly accessibility: AccessibilitySettings;
}

export interface AudioSettings {
  /** 0–1 */
  readonly masterVolume: number;
  /** 0–1 */
  readonly musicVolume: number;
  /** 0–1 */
  readonly sfxVolume: number;
}

export interface DisplaySettings {
  readonly showFps: boolean;
}

export interface AccessibilitySettings {
  readonly reduceScreenShake: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  audio: { masterVolume: 0.8, musicVolume: 0.7, sfxVolume: 0.8 },
  display: { showFps: false },
  accessibility: { reduceScreenShake: false },
};
