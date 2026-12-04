/**
 * User settings. Owned by the React/app layer, stored separately from the save
 * game, pushed to Phaser and the audio layer with the `settingsChanged` command.
 * The UI/UX designer proposes further options (accessibility, key bindings) to
 * the architect. Stored settings pass `normalizeSettings` (missing or invalid
 * fields fall back to their defaults), so new fields never break old data.
 */
export interface Settings {
  readonly audio: AudioSettings;
  readonly display: DisplaySettings;
  readonly accessibility: AccessibilitySettings;
  readonly gameplay: GameplaySettings;
}

/** Volumes 0–1 per user bus (AUDIO 7.1). */
export interface AudioSettings {
  readonly masterVolume: number;
  readonly musicVolume: number;
  readonly sfxVolume: number;
  readonly ambienceVolume: number;
  readonly uiVolume: number;
  /** Mute toggle (`mute`, Z5); keeps the volumes (TA 17.3). */
  readonly muted: boolean;
}

/** Keys of the numeric volume fields (for sliders). */
export type AudioVolumeKey = Exclude<keyof AudioSettings, 'muted'>;

export interface DisplaySettings {
  readonly showFps: boolean;
}

export interface AccessibilitySettings {
  /**
   * M1 switch; superseded by `gameplay.screenShake`. Kept until the settings
   * screen moves to the levels (`true` maps to 0.5 when migrating).
   */
  readonly reduceScreenShake: boolean;
}

/** Canon 2.3 gameplay settings with feedback options (COMBAT 11, ART 7.8). */
export interface GameplaySettings {
  /** `hit_stop` (COMBAT C5). */
  readonly hitStop: boolean;
  /** Screen shake strength 0–1, one of SCREEN_SHAKE_LEVELS (COMBAT 11.3). */
  readonly screenShake: number;
  readonly damageNumbers: boolean;
  /** `blood_display`: false = black ichor instead of blood (DECISIONS Q10). */
  readonly bloodDisplay: boolean;
}

/** ART 7.8 – offered screen shake levels (100 / 70 / 50 / 0 %). */
export const SCREEN_SHAKE_LEVELS = [1, 0.7, 0.5, 0] as const;

export const DEFAULT_SETTINGS: Settings = {
  audio: {
    masterVolume: 0.8,
    musicVolume: 0.7,
    sfxVolume: 0.8,
    ambienceVolume: 0.7,
    uiVolume: 0.7,
    muted: false,
  },
  display: { showFps: false },
  accessibility: { reduceScreenShake: false },
  gameplay: { hitStop: true, screenShake: 0.7, damageNumbers: true, bloodDisplay: true },
};

type Group = Readonly<Record<string, unknown>>;

function groupOf(raw: unknown, key: string): Group {
  const group = (raw as Group | null | undefined)?.[key];
  return typeof group === 'object' && group !== null ? (group as Group) : {};
}

function flag(group: Group, key: string, fallback: boolean): boolean {
  const value = group[key];
  return typeof value === 'boolean' ? value : fallback;
}

function share(group: Group, key: string, fallback: number): number {
  const value = group[key];
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
}

/** Parses stored or older settings: unknown fields are dropped, missing ones defaulted. */
export function normalizeSettings(raw: unknown): Settings {
  const defaults = DEFAULT_SETTINGS;
  const audio = groupOf(raw, 'audio');
  const display = groupOf(raw, 'display');
  const accessibility = groupOf(raw, 'accessibility');
  const gameplay = groupOf(raw, 'gameplay');
  const reduceScreenShake = flag(accessibility, 'reduceScreenShake', defaults.accessibility.reduceScreenShake);
  const shakeFallback = reduceScreenShake ? 0.5 : defaults.gameplay.screenShake;
  return {
    audio: {
      masterVolume: share(audio, 'masterVolume', defaults.audio.masterVolume),
      musicVolume: share(audio, 'musicVolume', defaults.audio.musicVolume),
      sfxVolume: share(audio, 'sfxVolume', defaults.audio.sfxVolume),
      ambienceVolume: share(audio, 'ambienceVolume', defaults.audio.ambienceVolume),
      uiVolume: share(audio, 'uiVolume', defaults.audio.uiVolume),
      muted: flag(audio, 'muted', defaults.audio.muted),
    },
    display: { showFps: flag(display, 'showFps', defaults.display.showFps) },
    accessibility: { reduceScreenShake },
    gameplay: {
      hitStop: flag(gameplay, 'hitStop', defaults.gameplay.hitStop),
      screenShake: share(gameplay, 'screenShake', shakeFallback),
      damageNumbers: flag(gameplay, 'damageNumbers', defaults.gameplay.damageNumbers),
      bloodDisplay: flag(gameplay, 'bloodDisplay', defaults.gameplay.bloodDisplay),
    },
  };
}
