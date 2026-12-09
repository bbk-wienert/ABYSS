import type { AbilityDef, AbilityLevelDef } from '@/shared/content';
import type { AbilityCastProfile } from '@/data/abilities';
import type { WaitReason } from './magicTypes';

/** Runtime state of one ability slot (automatic spells and techniques, canon 8.8). */
export class AbilitySlotState {
  readonly index: number;
  def: AbilityDef | null = null;
  profile: AbilityCastProfile | null = null;
  level = 1;
  /** Seconds until ready; counts only while not ready. */
  cooldownLeft = 0;
  ready = false;
  /** Order in which slots became ready (FIFO of waiting spells, MAGIC 1.3 rule 3). */
  readySeq = 0;
  /** Re-check timer while holding without target or condition (rule 4). */
  recheckLeft = 0;
  waitReason: WaitReason = 'none';
  processedStamp = 0;

  constructor(index: number) {
    this.index = index;
  }

  get isEquipped(): boolean {
    return this.def !== null && this.profile !== null;
  }

  levelData(): AbilityLevelDef | undefined {
    return this.def?.levels[this.level - 1];
  }

  clear(): void {
    this.def = null;
    this.profile = null;
    this.level = 1;
    this.cooldownLeft = 0;
    this.ready = false;
    this.readySeq = 0;
    this.recheckLeft = 0;
    this.waitReason = 'none';
  }
}

/** Class ability or ultimate (fixed per class, levels 1–3). */
export class FixedAbilityState {
  def: AbilityDef | null = null;
  profile: AbilityCastProfile | null = null;
  level = 1;
  cooldownLeft = 0;
  /** Input buffer of the class ability (MAGIC 1.3 rule 5). */
  bufferLeft = 0;

  levelData(): AbilityLevelDef | undefined {
    return this.def?.levels[this.level - 1];
  }
}
