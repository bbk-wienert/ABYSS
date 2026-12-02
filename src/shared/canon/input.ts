/** Canon 2.3 – logical input actions. Key bindings are settings, not code. */
export const INPUT_ACTION_IDS = [
  'move',
  'aim',
  'dash',
  'class_ability',
  'ultimate',
  'build_overview',
  'pause',
  'interact',
] as const;
export type InputActionId = (typeof INPUT_ACTION_IDS)[number];
