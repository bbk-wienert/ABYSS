// Public interface of the bridge for src/ui and src/app: hooks only.
// The bus instance and the game host stay internal (docs/TECHNICAL_ARCHITECTURE.md, 5.4).
export { useGameEvent } from './useGameEvent';
export { useLatestGameEvent } from './useLatestGameEvent';
export { useGameCommands, type GameCommands } from './useGameCommands';
export { useAudioVoiceStats, AUDIO_VOICE_STATS_INTERVAL_MS } from './useAudioVoiceStats';
export type { AudioVoiceStats } from '@/shared/contracts';
