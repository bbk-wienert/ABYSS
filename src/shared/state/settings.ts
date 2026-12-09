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
  readonly gameplay: GameplaySettings;
  readonly graphics: GraphicsSettings;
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
  /**
   * `audio_dash_ready_cue` (AUDIO 6.4, UI 9): quiet sound when a dash charge
   * returns. Default off. The game only emits `sfx_player_dash_ready` when on;
   * the visual rim is always shown.
   */
  readonly dashReadyCue: boolean;
  /**
   * `sound_captions` (AUDIO 9.2, UI 12): short texts for P0/P1 sounds and
   * region events (`SoundPatchDef.captionKey`). Default off.
   */
  readonly soundCaptions: boolean;
}

/** Keys of the numeric volume fields (for sliders). */
export type AudioVolumeKey = Exclude<keyof AudioSettings, 'muted' | 'dashReadyCue' | 'soundCaptions'>;

export interface DisplaySettings {
  readonly showFps: boolean;
}

/**
 * `damage_numbers` (UI 12.2, DECISIONS Z4): `on` = all, `reduced` = only crits
 * and large hits (player damage stays visible), `off` = none. Default `on`.
 */
export const DAMAGE_NUMBER_MODES = ['on', 'reduced', 'off'] as const;
export type DamageNumbersMode = (typeof DAMAGE_NUMBER_MODES)[number];

/** Canon 2.3 gameplay settings with feedback options (COMBAT 11, ART 7.8). */
export interface GameplaySettings {
  /** `hit_stop` (COMBAT C5). */
  readonly hitStop: boolean;
  /** Screen shake strength 0–1, one of SCREEN_SHAKE_LEVELS (COMBAT 11.3). */
  readonly screenShake: number;
  readonly damageNumbers: DamageNumbersMode;
  /** `blood_display`: false = black ichor instead of blood (DECISIONS Q10). */
  readonly bloodDisplay: boolean;
}

/**
 * `render_quality` (PERF O7, TA 17.1): cap for the backbuffer factor k.
 * `'auto'` = k ≤ `AUTO_RENDER_SCALE_CAP`; a number caps k lower. The rest of
 * the magnification is integer CSS scaling, so the visible area never changes.
 */
export const RENDER_QUALITY_LEVELS = ['auto', 1, 2, 3, 4] as const;
export type RenderQuality = (typeof RENDER_QUALITY_LEVELS)[number];

/** TA 17.1 "Leistungsgrenze": k cap of `render_quality: 'auto'`. */
export const AUTO_RENDER_SCALE_CAP = 4;

/** Upper bound for k from the setting (the game also applies k ≥ 1 and the viewport). */
export function renderScaleCap(quality: RenderQuality): number {
  return quality === 'auto' ? AUTO_RENDER_SCALE_CAP : quality;
}

export interface GraphicsSettings {
  readonly renderQuality: RenderQuality;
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
    dashReadyCue: false,
    soundCaptions: false,
  },
  display: { showFps: false },
  gameplay: { hitStop: true, screenShake: 0.7, damageNumbers: 'on', bloodDisplay: true },
  graphics: { renderQuality: 'auto' },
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

/** Mode value, or the M1/A1 boolean (`true` → `on`, `false` → `off`). */
function damageNumbers(group: Group, fallback: DamageNumbersMode): DamageNumbersMode {
  const value = group.damageNumbers;
  if (typeof value === 'boolean') {
    return value ? 'on' : 'off';
  }
  return DAMAGE_NUMBER_MODES.find((mode) => mode === value) ?? fallback;
}

function renderQuality(group: Group, fallback: RenderQuality): RenderQuality {
  const value = group.renderQuality;
  return RENDER_QUALITY_LEVELS.find((level) => level === value) ?? fallback;
}

/** Migration value of the removed M1 switch `accessibility.reduceScreenShake: true`. */
export const REDUCED_SCREEN_SHAKE_MIGRATION = 0.5;

/**
 * Parses stored or older settings: unknown fields are dropped, missing ones
 * defaulted. Migrations: M1 `accessibility.reduceScreenShake: true` →
 * `gameplay.screenShake` 0.5 (if no strength is stored; the group is dropped);
 * boolean `gameplay.damageNumbers` → `'on'`/`'off'`.
 */
export function normalizeSettings(raw: unknown): Settings {
  const defaults = DEFAULT_SETTINGS;
  const audio = groupOf(raw, 'audio');
  const display = groupOf(raw, 'display');
  const gameplay = groupOf(raw, 'gameplay');
  const graphics = groupOf(raw, 'graphics');
  const reduceScreenShake = flag(groupOf(raw, 'accessibility'), 'reduceScreenShake', false);
  const shakeFallback = reduceScreenShake ? REDUCED_SCREEN_SHAKE_MIGRATION : defaults.gameplay.screenShake;
  return {
    audio: {
      masterVolume: share(audio, 'masterVolume', defaults.audio.masterVolume),
      musicVolume: share(audio, 'musicVolume', defaults.audio.musicVolume),
      sfxVolume: share(audio, 'sfxVolume', defaults.audio.sfxVolume),
      ambienceVolume: share(audio, 'ambienceVolume', defaults.audio.ambienceVolume),
      uiVolume: share(audio, 'uiVolume', defaults.audio.uiVolume),
      muted: flag(audio, 'muted', defaults.audio.muted),
      dashReadyCue: flag(audio, 'dashReadyCue', defaults.audio.dashReadyCue),
      soundCaptions: flag(audio, 'soundCaptions', defaults.audio.soundCaptions),
    },
    display: { showFps: flag(display, 'showFps', defaults.display.showFps) },
    gameplay: {
      hitStop: flag(gameplay, 'hitStop', defaults.gameplay.hitStop),
      screenShake: share(gameplay, 'screenShake', shakeFallback),
      damageNumbers: damageNumbers(gameplay, defaults.gameplay.damageNumbers),
      bloodDisplay: flag(gameplay, 'bloodDisplay', defaults.gameplay.bloodDisplay),
    },
    graphics: { renderQuality: renderQuality(graphics, defaults.graphics.renderQuality) },
  };
}
