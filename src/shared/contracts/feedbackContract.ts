import type { ShakeClass } from '../content/effects';

/*
 * Game-feel contract inside src/game (COMBAT 11.3, TA 17.4): gameplay systems
 * (combat, enemies, bosses) request screen shake from the game core
 * (`GameContext.feedback`, owner gameplay-developer). Callers never read
 * settings; the core applies `Settings.gameplay.screenShake` (0 = no shake at
 * all) and the trauma model of `ScreenShakeRules`.
 */

/** Effect sources that shake by `shakeClass` (COMBAT 11.3; never crits, kills, DoT ticks, statuses). */
export type ScreenShakeEffectSource = 'player_weapon' | 'enemy_attack';

export type ScreenShakeRequest =
  /**
   * An effect with `shakeClass` hit at least one target (player weapons) or a
   * telegraphed enemy/boss attack landed. `none` is ignored.
   */
  | {
      readonly source: ScreenShakeEffectSource;
      readonly shakeClass: ShakeClass;
      /**
       * Throttle key, e.g. `weapon:<slot>`: requests with the same key within
       * `minIntervalPerKey` game seconds are ignored (player weapons: at most
       * every 0.3 s per weapon). Missing = never throttled.
       */
      readonly key?: string;
    }
  /** The player lost this share (0–1) of max health in one hit. */
  | { readonly source: 'player_hit'; readonly lostHealthShare: number };

/**
 * COMBAT 11.3 trauma model (values are data, gameplay-developer): trauma 0–1,
 * shake = trauma², trauma decays by `decayPerSecond`, camera offset at most
 * `maxOffset` u × `Settings.gameplay.screenShake`. Start values: player_weapon
 * light 0 / medium 0 / heavy 0.1; enemy_attack light 0.1 / medium 0.3 / heavy
 * 0.6; player hit `min(maxTrauma 0.5, trauma 0.25 × lostHealthShare ÷
 * referenceShare 0.1)` (reference share: proposal); decay 1.5/s; offset 8 u;
 * interval 0.3 s.
 */
export interface ScreenShakeRules {
  readonly traumaByClass: Readonly<
    Record<ScreenShakeEffectSource, Readonly<Record<Exclude<ShakeClass, 'none'>, number>>>
  >;
  readonly playerHit: {
    readonly trauma: number;
    readonly referenceShare: number;
    readonly maxTrauma: number;
  };
  readonly decayPerSecond: number;
  /** Maximum camera offset in u at strength 1 (< 3 art pixels). */
  readonly maxOffset: number;
  readonly minIntervalPerKey: number;
}

/** What the game core offers gameplay systems (to be part of `GameContext.feedback`). */
export interface ScreenShakePort {
  /** Runs in game time: pause and hit-stop freeze the shake (COMBAT 12.4). */
  screenShake(request: ScreenShakeRequest): void;
}
