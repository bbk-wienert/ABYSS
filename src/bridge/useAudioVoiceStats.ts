import { useEffect, useState } from 'react';
import type { AudioVoiceStats } from '@/shared/contracts';
import { readAudioVoiceStats } from './audioHost';
import { readDebugOptions } from './debugOptions';

/** Perf panel rate (TA 13.2): at most 2 Hz. */
export const AUDIO_VOICE_STATS_INTERVAL_MS = 500;

/**
 * Active audio voices per pool for the perf panel. Polls `voiceStats()` at ≤ 2 Hz,
 * only while debug is on (`?debug=1` in development builds); otherwise `null`.
 * Also `null` until the first sample (≤ 500 ms after mount) and without an audio host.
 */
export function useAudioVoiceStats(): AudioVoiceStats | null {
  const [isEnabled] = useState(() => readDebugOptions().isEnabled);
  const [stats, setStats] = useState<AudioVoiceStats | null>(null);

  useEffect(() => {
    if (!isEnabled) {
      return undefined;
    }
    const timer = setInterval(() => {
      const next = readAudioVoiceStats();
      setStats((previous) => (sameStats(previous, next) ? previous : next));
    }, AUDIO_VOICE_STATS_INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [isEnabled]);

  return isEnabled ? stats : null;
}

function sameStats(a: AudioVoiceStats | null, b: AudioVoiceStats | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return (
    a.sfx === b.sfx && a.music === b.music && a.ambience === b.ambience && a.ui === b.ui && a.dropped === b.dropped
  );
}
