import type { PathResourceId } from '../canon/resources';
import type { RarityId } from '../canon/progression';
import type { SoundPatchDef } from '../content/audioDefinitions';
import {
  toSoundRef,
  type AbilityId,
  type SoundRef,
  type SpecializationId,
  type TextKey,
  type WeaponId,
} from '../content/ids';
import type { RunBuildEntry } from '../state/runState';

/*
 * Run HUD payloads (UI 9, TA 17.8, MILESTONE_2_PLAN A5a). Three channels so that
 * every HUD element only subscribes to its own data (UI 9.8):
 * - `hudUpdated` (HudSnapshot): fast values, ≤ 10 Hz, only on change, flat numbers.
 * - `actionsUpdated` (ActionBarSnapshot): dash, class ability, ultimate, weapon
 *   auto-attack timers; on change only (≤ `ACTIONS_UPDATED_MAX_PER_SECOND`).
 * - `loadoutUpdated` (LoadoutSnapshot): slots, levels, relics; on change only.
 * Plain data, a new object per emit, never mutated afterwards.
 */

/**
 * Throttled fast HUD values (TA 9.2: max. 10 Hz, only when a rounded value
 * changed). All numbers are display integers (health rounded up, the rest
 * rounded down) so decimals never trigger an emit. Flat on purpose: the sender
 * allocates only the snapshot object itself.
 *
 * Fields marked "C3" are optional until the gameplay-developer sends them;
 * from C3 on they are always set during a run.
 */
export interface HudSnapshot {
  readonly health: number;
  readonly maxHealth: number;
  readonly level: number;
  readonly xp: number;
  readonly xpToNextLevel: number;
  /** Active run time in whole seconds (GameClock, without pauses). */
  readonly elapsedSeconds: number;
  readonly kills: number;
  /**
   * C3. The one path resource of the class (canon 8.4, `PATH_RESOURCE[path]`):
   * `resolve` (steel), `mana` (arcane), `resonance` (union). Mana therefore
   * only appears for arcane classes. Constant within a run.
   */
  readonly pathResourceId?: PathResourceId;
  /** C3. Current value of `pathResourceId`. */
  readonly pathResource?: number;
  /** C3. Maximum of `pathResourceId` (100 in M2). */
  readonly pathResourceMax?: number;
  /** C3. `resolve`/`resonance` only: the resource is decaying right now (UI 9.5.1 „Verfall“). */
  readonly pathResourceDecaying?: boolean;
  /** C3. `resonance` only: kind of the last hit, for the two seals (UI 9.5.1). */
  readonly resonanceLastHit?: ResonanceHitKind;
  /** C3. Spark, the ultimate resource (canon 8.4). Ultimate ready at `spark >= sparkMax`. */
  readonly spark?: number;
  readonly sparkMax?: number;
  /**
   * C3. Bit i set = the ability in `LoadoutSnapshot.abilities[i]` waits for
   * mana (canon 8.4, UI 9.5.1 hourglass). 0 = none. A number instead of an
   * array keeps the 10 Hz path allocation-free.
   */
  readonly manaWaitingMask?: number;
  /** C3. Lightshards gained in this run so far (UI 9.4 F, `RunSummary.lightshardsEarned`). */
  readonly lightshards?: number;
}

export type ResonanceHitKind = 'physical' | 'magical';

/**
 * A running timer for a CSS wipe (UI 9.5.4, 9.8). Values are **real seconds at
 * the moment of the emit** (game seconds ÷ time scale), so the UI anchors the
 * animation at receipt (`remaining` left of `duration`) and needs no game
 * clock. The UI holds the animation while the run is paused (`gamePaused` …
 * `gameResumed`). The game re-sends when a timer changes otherwise (cooldown
 * reduction, time scale) and always when it ends, so drift (hit-stop) never
 * outlives a state change.
 */
export interface TimerSnapshot {
  readonly remaining: number;
  readonly duration: number;
}

/** Dash (DECISIONS Q6: base 1 charge, 3 s cooldown; more only from data). */
export interface DashSnapshot {
  readonly charges: number;
  readonly maxCharges: number;
  /** Recharge of the next charge; missing when all charges are full. */
  readonly recharge?: TimerSnapshot;
  /** `dash_lock` (buff modifier, e.g. Black Covenant, leaden limbs); missing when not locked. */
  readonly lock?: TimerSnapshot;
}

/** Class ability or ultimate (UI 9.5.4). Icon and texts come from `AbilityDef` via `abilityId`. */
export interface ActiveSkillSnapshot {
  /** Changes with the specialization (the UI swaps the icon). */
  readonly abilityId: AbilityId;
  /** Stage 1–`maxLevel` (class ability and ultimate: 3). */
  readonly level: number;
  readonly maxLevel: number;
  /**
   * Cost per use: class ability in the path resource (`HudSnapshot.pathResource`),
   * ultimate in spark. Missing = free. „Too little resource“ = current value < cost.
   */
  readonly cost?: number;
  /** Missing = ready (no cooldown running). */
  readonly cooldown?: TimerSnapshot;
  /** Ultimate (and timed class abilities): active duration; the spark ring empties over it. */
  readonly active?: TimerSnapshot;
}

/**
 * Auto-attack timer of one equipped weapon (playtest 2026-12-09, A5b): the HUD
 * shows a wipe per weapon slot like the class ability does.
 */
export interface WeaponCooldownSnapshot {
  /** Same id as the weapon's `LoadoutSnapshot.weapons[i].ref` (`weapon:<id>`). */
  readonly weaponId: WeaponId;
  /**
   * Time until the next automatic attack, started by the attack that just
   * fired; `duration` = the current effective attack interval (after attack
   * speed) in real seconds. Missing = ready (e.g. waiting for a target).
   */
  readonly cooldown?: TimerSnapshot;
}

/**
 * `actionsUpdated`: the action cluster (UI 9.5.4). Sent at run start and on
 * every change: use, cooldown start/end, charge change, lock start/end, stage
 * change, specialization, changed durations, every weapon attack (each attack
 * starts a new weapon cooldown). Never per frame: changes within one window
 * are merged into one emit (at most `ACTIONS_UPDATED_MAX_PER_SECOND`), timers
 * computed at the moment of the emit.
 */
export interface ActionBarSnapshot {
  readonly dash: DashSnapshot;
  /** Missing only before the class data has one (M1 placeholders). */
  readonly classAbility?: ActiveSkillSnapshot;
  readonly ultimate?: ActiveSkillSnapshot;
  /**
   * C4. One entry per equipped weapon, in the slot order (and length) of
   * `LoadoutSnapshot.weapons`. The UI animates each wipe locally from
   * `remaining`/`duration` and holds it during pauses (see `TimerSnapshot`).
   * Missing = the game does not send weapon timers yet (no wipes shown).
   */
  readonly weapons?: readonly WeaponCooldownSnapshot[];
}

/**
 * Upper bound of `actionsUpdated` events per real second (TA 9.2). Weapon
 * attacks (min. cooldown 0.15 s, up to 3 weapons) are the fast source.
 */
export const ACTIONS_UPDATED_MAX_PER_SECOND = 10;

/** One slot of the build. `level` 1-based; relics always 1. */
export interface LoadoutSlot extends RunBuildEntry {
  readonly maxLevel: number;
  /** An evolution with this item is ready (flame crown in K, UI 9.6). */
  readonly evolutionReady?: boolean;
  /** Passives and relics only (canon 8.9). */
  readonly rarity?: RarityId;
}

/**
 * `loadoutUpdated`: equipped items in slot order (UI 9.4 K and N, build bar in
 * 10.3). Sent at run start and after every change (pick, evolution, relic
 * swap, specialization). Slot counts: canon `SLOT_COUNTS`.
 */
export interface LoadoutSnapshot {
  readonly weapons: readonly LoadoutSlot[];
  /** Spells and techniques; the index is the bit in `HudSnapshot.manaWaitingMask`. */
  readonly abilities: readonly LoadoutSlot[];
  readonly passives: readonly LoadoutSlot[];
  readonly relics: readonly LoadoutSlot[];
  readonly specializationId?: SpecializationId;
}

/**
 * `soundCaptioned` (AUDIO 9.2, `sound_captions`): a sound with a `captionKey`
 * was triggered. Sent by the game only while `settings.audio.soundCaptions`
 * is on, at most once per `captionKey` within `SOUND_CAPTION_MIN_INTERVAL`
 * seconds and at most `SOUND_CAPTION_MAX_PER_SECOND` in total.
 */
export interface SoundCaption {
  readonly captionKey: TextKey;
  readonly sound: SoundRef;
  /** Direction −1 (left) … 1 (right) relative to the camera; missing = not spatial (centre). */
  readonly pan?: number;
}

/** Minimum real seconds between two captions with the same key. */
export const SOUND_CAPTION_MIN_INTERVAL = 1;
/** Upper bound of `soundCaptioned` events per real second (TA 9.2). */
export const SOUND_CAPTION_MAX_PER_SECOND = 10;

/**
 * Sound → caption lookup for the sender, built once per game instance from the
 * patch data (`patches` = `contentBundle.sound`). Patches with `captionKey: null`
 * are left out, so `get(cue.sound)` answers "needs a caption?" in O(1).
 */
export function createSoundCaptionIndex(patches: readonly SoundPatchDef[]): ReadonlyMap<SoundRef, TextKey> {
  const index = new Map<SoundRef, TextKey>();
  for (const patch of patches) {
    if (patch.captionKey !== null) {
      index.set(toSoundRef(patch.id), patch.captionKey);
    }
  }
  return index;
}
