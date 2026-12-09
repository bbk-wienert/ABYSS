import { vi } from 'vitest';
import { contentBundle } from '@/data';
import { createRegistry, type ContentRegistry, type SoundRef } from '@/shared/content';
import type { ScreenShakeRequest } from '@/shared/contracts';
import type { ClassId, RegionId } from '@/shared/canon';
import type { RunSetup } from '@/shared/state';
import { RunSystems, type RunFeedbackPort, type RunSoundPort, type RunSystemsOptions } from '@/game/core/runSystems';

/*
 * Test harness for the run systems without Phaser: real content, fake sound
 * and feedback ports, the player standing still at the world centre.
 */

let registry: ContentRegistry | null = null;

export function content(): ContentRegistry {
  registry ??= createRegistry(contentBundle);
  return registry;
}

export class FakeSound implements RunSoundPort {
  readonly played: SoundRef[] = [];
  play(sound: SoundRef): void {
    this.played.push(sound);
  }
  playAt(sound: SoundRef): void {
    this.played.push(sound);
  }
  panAt(): number {
    return 0;
  }
}

export class FakeFeedback implements RunFeedbackPort {
  readonly shakes: ScreenShakeRequest[] = [];
  readonly hitStop = vi.fn<(seconds: number) => void>();
  screenShake(request: ScreenShakeRequest): void {
    this.shakes.push({ ...request });
  }
}

export interface Harness {
  readonly systems: RunSystems;
  readonly sound: FakeSound;
  readonly feedback: FakeFeedback;
}

export function createHarness(classId: ClassId, options: Partial<RunSystemsOptions> = {}, seed = 1234): Harness {
  const registryValue = content();
  const region = registryValue.get('region', 'lost_forest');
  const setup: RunSetup = { classId, regionId: 'lost_forest' satisfies RegionId, seed };
  const sound = new FakeSound();
  const feedback = new FakeFeedback();
  const systems = new RunSystems({
    setup,
    content: registryValue,
    obstacles: [],
    startX: region.worldWidth / 2,
    startY: region.worldHeight / 2,
    sound,
    feedback,
    ...options,
  });
  return { systems, sound, feedback };
}

export const FRAME = 1 / 30;

/** Steps until `until` is true or `maxSeconds` passed; returns the seconds stepped. */
export function stepUntil(systems: RunSystems, until: () => boolean, maxSeconds: number, dt = FRAME): number {
  let seconds = 0;
  while (seconds < maxSeconds && !until()) {
    systems.step(dt);
    seconds += dt;
  }
  return seconds;
}
