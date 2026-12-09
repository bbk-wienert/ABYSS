import { useEffect, useRef, useState } from 'react';
import { useGameEvent } from '@/bridge';
import { uiText } from '../text/uiText';
import { captionText } from './hudText';

const text = uiText.hud;
/** How long one caption stays (real ms). */
const CAPTION_VISIBLE_MS = 3000;
/** At most this many captions at once; the oldest goes first. */
const CAPTION_LIMIT = 3;
interface ShownCaption {
  readonly key: string;
  readonly text: string;
  readonly serial: number;
}

/**
 * Sound captions (`sound_captions`, AUDIO 9.2, UI 12.3): the game sends
 * `soundCaptioned` only while the setting is on and rate-limits it; the UI
 * shows up to three lines in the lower band, each for 3 s. A repeated caption
 * moves to the end and restarts its time. Not a live region (no screen-reader
 * flood in combat, UI 12.4).
 */
export function CaptionDisplay() {
  const [captions, setCaptions] = useState<readonly ShownCaption[]>([]);
  const timers = useRef(new Map<string, number>());
  const serial = useRef(0);

  useEffect(() => {
    const handles = timers.current;
    return () => {
      handles.forEach((handle) => window.clearTimeout(handle));
      handles.clear();
    };
  }, []);

  useGameEvent('soundCaptioned', (caption) => {
    const shown = captionText(caption);
    if (shown === undefined) {
      return;
    }
    const key = caption.captionKey;
    serial.current += 1;
    const entry: ShownCaption = { key, text: shown, serial: serial.current };
    setCaptions((current) => [...current.filter((item) => item.key !== key), entry].slice(-CAPTION_LIMIT));
    const previous = timers.current.get(key);
    if (previous !== undefined) {
      window.clearTimeout(previous);
    }
    timers.current.set(
      key,
      window.setTimeout(() => {
        timers.current.delete(key);
        setCaptions((current) => current.filter((item) => item.key !== key));
      }, CAPTION_VISIBLE_MS),
    );
  });

  if (captions.length === 0) {
    return null;
  }
  return (
    <ul className="captions" aria-label={text.captionsLabel}>
      {captions.map((caption) => (
        <li key={caption.serial}>{caption.text}</li>
      ))}
    </ul>
  );
}
