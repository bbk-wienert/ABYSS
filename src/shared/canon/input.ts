/** Canon 2.3 – logical gameplay input actions. Key bindings are settings, not code. */
export const GAMEPLAY_ACTION_IDS = [
  'move',
  'aim',
  'dash',
  'class_ability',
  'ultimate',
  'build_overview',
  'pause',
  'interact',
] as const;
export type GameplayActionId = (typeof GAMEPLAY_ACTION_IDS)[number];

/** Canon 2.3 – menu and helper actions (freely bindable; `mute` defaults to M, Z5). */
export const UI_ACTION_IDS = [
  'ui_confirm',
  'ui_back',
  'ui_tab_prev',
  'ui_tab_next',
  'ui_compare',
  'reroll',
  'banish',
  'skip',
  'mute',
] as const;
export type UiActionId = (typeof UI_ACTION_IDS)[number];

/** Every logical input action (canon 2.3). */
export const INPUT_ACTION_IDS = [...GAMEPLAY_ACTION_IDS, ...UI_ACTION_IDS] as const;
export type InputActionId = (typeof INPUT_ACTION_IDS)[number];

/**
 * Canon 2.3 – setting IDs that affect game logic. Defaults are data
 * (`hit_stop` on, DECISIONS COMBAT C5).
 */
export const GAMEPLAY_SETTING_IDS = [
  'facing_mode',
  'auto_aim',
  'madness_no_mirror',
  'corruption_vfx_reduced',
  'high_contrast_outlines',
  'blood_display',
  'auto_pause_on_blur',
  'hit_stop',
] as const;
export type GameplaySettingId = (typeof GAMEPLAY_SETTING_IDS)[number];

/** Canon 2.3 – values of the setting `facing_mode`. */
export const FACING_MODES = ['cursor', 'movement'] as const;
export type FacingMode = (typeof FACING_MODES)[number];
