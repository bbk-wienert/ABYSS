import type { GameSceneKey } from '@/shared/events';

/** Scene keys as constants (docs/TECHNICAL_ARCHITECTURE.md 6.3). */
export const SCENE_KEYS = {
  boot: 'boot',
  preload: 'preload',
  game: 'game',
} as const satisfies Record<GameSceneKey, GameSceneKey>;
