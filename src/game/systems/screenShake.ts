import type { ScreenShakePort, ScreenShakeRequest, ScreenShakeRules } from '@/shared/contracts';

/*
 * Screen shake (COMBAT 11.3, TA 17.7): trauma model in game time. Requests
 * add trauma (capped at 1), trauma decays linearly, the camera offset is
 * `maxOffset × strength × trauma²` along a smooth pseudo-noise direction.
 * Strength is `Settings.gameplay.screenShake` (0 = nothing at all). Pause and
 * hit-stop freeze it because `update` only receives GameClock `dt`.
 * No allocation per request or frame (throttle keys are interned once).
 */

/** Frequencies of the two noise axes in Hz (smooth, non-repeating mix). */
const NOISE_X = [11.3, 17.9] as const;
const NOISE_Y = [13.7, 19.1] as const;

export class ScreenShake implements ScreenShakePort {
  private readonly rules: ScreenShakeRules;
  private readonly lastByKey = new Map<string, number>();
  private strengthValue = 1;
  private traumaValue = 0;
  private time = 0;
  /** Current camera offset in u (read after `update`). */
  offsetX = 0;
  offsetY = 0;

  constructor(rules: ScreenShakeRules, strength = 1) {
    this.rules = rules;
    this.setStrength(strength);
  }

  get trauma(): number {
    return this.traumaValue;
  }

  get strength(): number {
    return this.strengthValue;
  }

  /** `Settings.gameplay.screenShake` (0–1). 0 clears the current shake. */
  setStrength(strength: number): void {
    this.strengthValue = Number.isFinite(strength) ? Math.min(1, Math.max(0, strength)) : 0;
    if (this.strengthValue === 0) {
      this.traumaValue = 0;
      this.offsetX = 0;
      this.offsetY = 0;
    }
  }

  screenShake(request: ScreenShakeRequest): void {
    if (this.strengthValue <= 0) {
      return;
    }
    const rules = this.rules;
    let amount: number;
    if (request.source === 'player_hit') {
      const hit = rules.playerHit;
      const share = Math.max(0, request.lostHealthShare);
      amount = Math.min(hit.maxTrauma, (hit.trauma * share) / hit.referenceShare);
    } else {
      if (request.shakeClass === 'none') {
        return;
      }
      amount = rules.traumaByClass[request.source][request.shakeClass];
      const key = request.key;
      if (key !== undefined) {
        const last = this.lastByKey.get(key);
        if (last !== undefined && this.time - last < rules.minIntervalPerKey) {
          return;
        }
        this.lastByKey.set(key, this.time);
      }
    }
    if (amount > 0) {
      this.traumaValue = Math.min(1, this.traumaValue + amount);
    }
  }

  /** Advances by `dt` game seconds and recomputes the offset. */
  update(dt: number): void {
    if (dt <= 0) {
      return;
    }
    this.time += dt;
    if (this.traumaValue > 0) {
      this.traumaValue = Math.max(0, this.traumaValue - this.rules.decayPerSecond * dt);
    }
    if (this.traumaValue <= 0 || this.strengthValue <= 0) {
      this.offsetX = 0;
      this.offsetY = 0;
      return;
    }
    const magnitude = this.rules.maxOffset * this.strengthValue * this.traumaValue * this.traumaValue;
    const t = this.time * Math.PI * 2;
    this.offsetX = magnitude * 0.5 * (Math.sin(t * NOISE_X[0]) + Math.sin(t * NOISE_X[1] + 1.3));
    this.offsetY = magnitude * 0.5 * (Math.sin(t * NOISE_Y[0] + 0.7) + Math.sin(t * NOISE_Y[1] + 2.1));
  }

  /** Run start: no trauma, no throttles. */
  reset(): void {
    this.traumaValue = 0;
    this.time = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.lastByKey.clear();
  }
}
