import { toContentRef, type AbilityDef, type ContentRef, type RelicDef } from '@/shared/content';
import type { PlayerStateId, RarityId } from '@/shared/canon';
import type {
  ActionBarSnapshot,
  ActiveSkillSnapshot,
  DashSnapshot,
  LoadoutSlot,
  LoadoutSnapshot,
  PlayerStateEntry,
  PlayerStatesSnapshot,
  TimerSnapshot,
} from '@/shared/events';
import { readyEvolutions } from './progression/candidates';
import type { RunBuild } from './progression/runBuild';
import type { OwnedItem, PoolEntry } from './progression/types';

/*
 * The two event-driven HUD channels of TA 17.8 (`actionsUpdated`,
 * `loadoutUpdated`) and the player states (`playerStatesUpdated`). Change
 * detection runs per frame on plain numbers (no allocation); a snapshot
 * object is created only when something changed. Timers are real seconds at
 * the moment of the emit (game seconds ÷ time scale).
 */

const EPSILON = 1e-6;

/** What the action bar reads (implemented by the run systems). */
export interface ActionBarSource {
  dashCharges(): number;
  dashMaxCharges(): number;
  /** Game seconds until the next charge returns (0 = full). */
  dashRechargeRemaining(): number;
  dashCooldown(): number;
  classAbility(): FixedSkillView;
  ultimate(): FixedSkillView;
}

/** Class ability or ultimate as seen by the HUD. */
export interface FixedSkillView {
  readonly def: AbilityDef | null;
  readonly level: number;
  readonly cooldownLeft: number;
}

/**
 * Detects changes of the action cluster: charges, recharge start, cooldown
 * start and end, stage or ability change, time scale change.
 */
export class ActionBarTracker {
  private forced = true;
  private charges = -1;
  private maxCharges = -1;
  private recharging = false;
  private rechargeLast = 0;
  private classId: string | null = null;
  private classLevel = 0;
  private classCooldown = 0;
  private classCooldownTotal = 0;
  private ultimateId: string | null = null;
  private ultimateLevel = 0;
  private timeScale = 1;

  reset(): void {
    this.forced = true;
  }

  /** Returns a new snapshot when the action bar changed this frame, otherwise null. */
  update(source: ActionBarSource, timeScale: number): ActionBarSnapshot | null {
    let changed = this.forced || timeScale !== this.timeScale;
    const charges = source.dashCharges();
    const maxCharges = source.dashMaxCharges();
    const recharge = source.dashRechargeRemaining();
    const recharging = charges < maxCharges && recharge > 0;
    // A new recharge starts when the remaining time jumps up.
    if (charges !== this.charges || maxCharges !== this.maxCharges || recharging !== this.recharging || recharge > this.rechargeLast + EPSILON) {
      changed = true;
    }
    this.rechargeLast = recharge;
    const skill = source.classAbility();
    const classId = skill.def?.id ?? null;
    const cooldown = skill.cooldownLeft;
    const cooldownStarted = cooldown > this.classCooldown + EPSILON;
    if (cooldownStarted) {
      this.classCooldownTotal = cooldown;
    }
    if (classId !== this.classId || skill.level !== this.classLevel || cooldownStarted || (cooldown <= 0) !== (this.classCooldown <= 0)) {
      changed = true;
    }
    this.classCooldown = cooldown;
    const ultimate = source.ultimate();
    const ultimateId = ultimate.def?.id ?? null;
    if (ultimateId !== this.ultimateId || ultimate.level !== this.ultimateLevel) {
      changed = true;
    }
    if (!changed) {
      return null;
    }
    this.forced = false;
    this.charges = charges;
    this.maxCharges = maxCharges;
    this.recharging = recharging;
    this.classId = classId;
    this.classLevel = skill.level;
    this.ultimateId = ultimateId;
    this.ultimateLevel = ultimate.level;
    this.timeScale = timeScale;
    const dash: DashSnapshot = recharging
      ? { charges, maxCharges, recharge: timer(recharge, source.dashCooldown(), timeScale) }
      : { charges, maxCharges };
    const classAbility = skillSnapshot(skill, cooldown > 0 ? timer(cooldown, Math.max(cooldown, this.classCooldownTotal), timeScale) : undefined);
    const ultimateSkill = skillSnapshot(ultimate, undefined);
    return {
      dash,
      ...(classAbility === undefined ? {} : { classAbility }),
      ...(ultimateSkill === undefined ? {} : { ultimate: ultimateSkill }),
    };
  }
}

function timer(remainingGame: number, durationGame: number, timeScale: number): TimerSnapshot {
  const scale = timeScale > 0 ? timeScale : 1;
  return { remaining: remainingGame / scale, duration: durationGame / scale };
}

function skillSnapshot(skill: FixedSkillView, cooldown: TimerSnapshot | undefined): ActiveSkillSnapshot | undefined {
  const def = skill.def;
  if (def === null) {
    return undefined;
  }
  const cost = def.levels[skill.level - 1]?.cost?.amount;
  return {
    abilityId: def.id,
    level: skill.level,
    maxLevel: def.levels.length,
    ...(cost === undefined || cost <= 0 ? {} : { cost }),
    ...(cooldown === undefined ? {} : { cooldown }),
  };
}

/** Builds `loadoutUpdated` from the progression build (on change only). */
export class LoadoutBuilder {
  private readonly pool: ReadonlyMap<ContentRef, PoolEntry>;
  private readonly relicRarity = new Map<ContentRef, RarityId>();

  constructor(pool: ReadonlyMap<ContentRef, PoolEntry>, relics: readonly RelicDef[]) {
    this.pool = pool;
    for (const relic of relics) {
      this.relicRarity.set(toContentRef('relic', relic.id), relic.rarity);
    }
  }

  build(build: RunBuild): LoadoutSnapshot {
    const ready = new Set<ContentRef>();
    for (const option of readyEvolutions({ build, pool: this.pool })) {
      if (option.targetRef !== undefined) {
        ready.add(option.targetRef);
      }
    }
    const slots = (slot: OwnedItem['slot']): LoadoutSlot[] =>
      build.bySlot(slot).map((item) => {
        const rarity = item.slot === 'passive' ? item.stageRarities[item.stageRarities.length - 1] : undefined;
        return {
          ref: item.ref,
          level: item.level,
          maxLevel: item.maxLevel,
          ...(ready.has(item.ref) ? { evolutionReady: true } : {}),
          ...(rarity === undefined ? {} : { rarity }),
        };
      });
    const relics: LoadoutSlot[] = build.relics.map((ref) => {
      const rarity = this.relicRarity.get(ref);
      return { ref, level: 1, maxLevel: 1, ...(rarity === undefined ? {} : { rarity }) };
    });
    return {
      weapons: slots('weapon'),
      abilities: slots('ability'),
      passives: slots('passive'),
      relics,
      ...(build.specializationId === undefined ? {} : { specializationId: build.specializationId }),
    };
  }
}

/** Player states shown in the HUD (canon 8.7): mode values and timed buffs. */
export class PlayerStateTracker {
  private dirty = true;
  private readonly modes = new Map<PlayerStateId, string>();
  private readonly buffs = new Map<PlayerStateId, { remaining: number; duration: number }>();
  private readonly flags = new Set<PlayerStateId>();

  setMode(id: PlayerStateId, value: string | null): void {
    const current = this.modes.get(id) ?? null;
    if (current === value) {
      return;
    }
    if (value === null) {
      this.modes.delete(id);
    } else {
      this.modes.set(id, value);
    }
    this.dirty = true;
  }

  /** Untimed buff state (e.g. `concealed`, `exposed`). */
  setFlag(id: PlayerStateId, active: boolean): void {
    if (this.flags.has(id) === active) {
      return;
    }
    if (active) {
      this.flags.add(id);
    } else {
      this.flags.delete(id);
    }
    this.dirty = true;
  }

  /** Timed buff (game seconds); `remaining` 0 removes it. Re-sent only on start and end. */
  setTimed(id: PlayerStateId, remaining: number, duration: number): void {
    const current = this.buffs.get(id);
    if (remaining <= 0) {
      if (current !== undefined) {
        this.buffs.delete(id);
        this.dirty = true;
      }
      return;
    }
    if (current === undefined || remaining > current.remaining + EPSILON) {
      this.buffs.set(id, { remaining, duration });
      this.dirty = true;
      return;
    }
    current.remaining = remaining;
  }

  reset(): void {
    this.modes.clear();
    this.buffs.clear();
    this.flags.clear();
    this.dirty = true;
  }

  /** The full list when something changed, otherwise null (`remaining`/`duration` in game seconds). */
  take(): PlayerStatesSnapshot | null {
    if (!this.dirty) {
      return null;
    }
    this.dirty = false;
    const states: PlayerStateEntry[] = [];
    for (const [id, value] of this.modes) {
      states.push({ id, value });
    }
    for (const id of this.flags) {
      states.push({ id });
    }
    for (const [id, buff] of this.buffs) {
      states.push({ id, remaining: buff.remaining, duration: buff.duration });
    }
    return { states };
  }
}
