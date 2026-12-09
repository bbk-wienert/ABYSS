import { describe, expect, it } from 'vitest';
import type { SoundRef } from '@/shared/content';
import { SOUND_CAPTION_MAX_PER_SECOND, type SoundCaption, type SoundCueBatch } from '@/shared/events';
import { SoundCaptionGate } from '@/game/systems/soundCaptions';

const index = new Map<SoundRef, string>();
for (let n = 0; n < 20; n += 1) {
  index.set(`sound:s${n}`, `caption.s${n}`);
}

function batch(...ids: number[]): SoundCueBatch {
  return { cues: ids.map((id) => ({ sound: `sound:s${id}` as SoundRef, count: 1, pan: 0.5 })) };
}

describe('SoundCaptionGate', () => {
  it('emits captioned cues with pan and skips unknown sounds', () => {
    const gate = new SoundCaptionGate(index);
    const out: SoundCaption[] = [];
    gate.process({ cues: [{ sound: 'sound:none', count: 1 }, ...batch(1).cues] }, 0, (caption) => out.push(caption));
    expect(out).toEqual([{ captionKey: 'caption.s1', sound: 'sound:s1', pan: 0.5 }]);
  });

  it('sends a key at most once per second', () => {
    const gate = new SoundCaptionGate(index);
    const out: SoundCaption[] = [];
    gate.process(batch(1), 0, (caption) => out.push(caption));
    gate.process(batch(1), 0.5, (caption) => out.push(caption));
    gate.process(batch(1), 1.01, (caption) => out.push(caption));
    expect(out).toHaveLength(2);
  });

  it('sends at most 10 captions per second in total', () => {
    const gate = new SoundCaptionGate(index);
    const out: SoundCaption[] = [];
    gate.process(batch(...Array.from({ length: 15 }, (_, n) => n)), 0, (caption) => out.push(caption));
    expect(out).toHaveLength(SOUND_CAPTION_MAX_PER_SECOND);
    gate.process(batch(15), 0.5, (caption) => out.push(caption));
    expect(out).toHaveLength(SOUND_CAPTION_MAX_PER_SECOND);
    gate.process(batch(15), 1, (caption) => out.push(caption));
    expect(out).toHaveLength(SOUND_CAPTION_MAX_PER_SECOND + 1);
  });
});
