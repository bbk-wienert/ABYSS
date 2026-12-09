import type { WeaponCategory } from '@/shared/canon';
import type { EffectDef, WeaponDef } from '@/shared/content';
import type { ElementalType, WeaponBlockExtras, WeaponCombatProfile } from '@/data/weapons';
import type { WeaponSlotParams } from './combatTypes';

/*
 * Pooled runtime objects of the combat system: attack instances (COMBAT 2
 * `attack_instance`), attack groups (one weapon activation with all its
 * additional and child instances) and weapon slots. Allocated once.
 */

export const NO_EXTRAS: WeaponBlockExtras = {};

/** One running effect block in the world. */
export class AttackInstance {
  readonly index: number;
  active = false;
  block: EffectDef | null = null;
  extras: WeaponBlockExtras = NO_EXTRAS;
  weaponSlot = -1;
  group = -1;
  /** Trigger depth (COMBAT 9). */
  depth = 0;
  /** Product of instance factors from amount, traits and parents (`I`). */
  instanceFactor = 1;
  /** L × Ev of the source (weapons) or the caster's factor (other sources). */
  damageFactor = 1;
  knockbackMul = 1;
  extraCount = 0;
  originX = 0;
  originY = 0;
  dirX = 1;
  dirY = 0;
  /** Lateral offset of parallel copies in u. */
  lateral = 0;
  targetId = -1;
  /** Seconds until the block starts. */
  delay = 0;
  started = false;
  /** Melee: remaining active time; zones/traps: remaining lifetime. */
  lifeLeft = 0;
  tickLeft = 0;
  armLeft = 0;
  registry = -1;
  /** Registry handed to children with `joinParentRegistry`. */
  parentRegistry = -1;
  firstTargetHit = false;
  /** Living projectiles of this instance. */
  projectiles = 0;
  /** Linear size factor from `area`. */
  sizeFactor = 1;
  /** B of the source hit, for status potency of blocks without damage. */
  statusBase = 0;
  orbitAngle = 0;
  spawnOrder = 0;

  constructor(index: number) {
    this.index = index;
  }

  reset(): void {
    this.active = false;
    this.block = null;
    this.extras = NO_EXTRAS;
    this.weaponSlot = -1;
    this.group = -1;
    this.depth = 0;
    this.instanceFactor = 1;
    this.damageFactor = 1;
    this.knockbackMul = 1;
    this.extraCount = 0;
    this.lateral = 0;
    this.targetId = -1;
    this.delay = 0;
    this.started = false;
    this.lifeLeft = 0;
    this.tickLeft = 0;
    this.armLeft = 0;
    this.registry = -1;
    this.parentRegistry = -1;
    this.firstTargetHit = false;
    this.projectiles = 0;
    this.sizeFactor = 1;
    this.statusBase = 0;
    this.orbitAngle = 0;
  }
}

/** Imbue decision of a group (12.4): undecided, imbued, not imbued. */
export type ImbueMark = 'undecided' | 'imbued' | 'plain';

/** One weapon activation: shared by its main, additional and child instances. */
export class AttackGroup {
  refs = 0;
  imbue: ImbueMark = 'undecided';
  critChildFired = false;
  element: ElementalType | null = null;
  weaponSlot = -1;
  category: WeaponCategory | null = null;
}

/** An equipped weapon. */
export class WeaponSlotState {
  def: WeaponDef | null = null;
  profile: WeaponCombatProfile | null = null;
  category: WeaponCategory = 'physical';
  /** 1-based level within `def.levels`. */
  level = 1;
  timer = 0;
  attackCount = 0;
  params: WeaponSlotParams = {};
  /** Elements of the cycle after `allowedElements`. */
  elements: readonly ElementalType[] = [];
  orbitInstance = -1;
  dischargeTimer = 0;
  /** Index of the slot (start offset 0.2 s per slot). */
  readonly index: number;

  constructor(index: number) {
    this.index = index;
  }

  get isEquipped(): boolean {
    return this.def !== null && this.profile !== null;
  }

  levelData(): WeaponDef['levels'][number] | undefined {
    return this.def?.levels[this.level - 1];
  }

  /** L × Ev of the current level. */
  damageFactor(): number {
    const profile = this.profile;
    if (profile === null) {
      return 1;
    }
    return (profile.levelFactors[this.level - 1] ?? profile.levelFactors[profile.levelFactors.length - 1] ?? 1) * profile.evolutionFactor;
  }
}
