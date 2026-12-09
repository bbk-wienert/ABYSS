import { magicPassiveRules, type MagicPassiveId } from '@/data/magicPassives';

/*
 * Stages of the magic passives (MAGIC 13) and the values derived from them.
 * Every stage adds its increment × the rolled rarity multiplier (canon 8.9),
 * like the attribute passives of the progression system.
 */

export type MagicPassiveRules = typeof magicPassiveRules;

const IDS: readonly MagicPassiveId[] = ['spell_weave', 'mana_overflow', 'resonant_edge', 'prism_heart'];

export class MagicPassiveState {
  readonly rules: MagicPassiveRules;
  private readonly stages: Record<MagicPassiveId, number> = { spell_weave: 0, mana_overflow: 0, resonant_edge: 0, prism_heart: 0 };
  private weaveBonus = 0;
  private overflowBonus = 0;
  private attunementSeconds = 0;
  private reactionBonusValue = 0;
  private quenchReliefValue = 0;

  constructor(rules: MagicPassiveRules = magicPassiveRules) {
    this.rules = rules;
  }

  static isMagicPassive(id: string): id is MagicPassiveId {
    return (IDS as readonly string[]).includes(id);
  }

  stageCount(id: MagicPassiveId): number {
    return this.stages[id];
  }

  /** One more stage (level-up pick) with the rolled rarity multiplier (×1.0 / 1.3 / 1.6 / 2.0). */
  addStage(id: MagicPassiveId, rarityMultiplier = 1): void {
    const stage = this.stages[id];
    if (stage >= 5) {
      return;
    }
    const mul = Math.max(0, rarityMultiplier);
    const rules = this.rules;
    switch (id) {
      case 'spell_weave':
        this.weaveBonus += (rules.spell_weave.bonusPerStage[stage] ?? 0) * mul;
        break;
      case 'mana_overflow':
        this.overflowBonus += (rules.mana_overflow.bonusPerStage[stage] ?? 0) * mul;
        break;
      case 'resonant_edge':
        this.attunementSeconds += (rules.resonant_edge.attunementSecondsPerStage[stage] ?? 0) * mul;
        break;
      case 'prism_heart':
        this.reactionBonusValue += (rules.prism_heart.reactionBonusPerStage[stage] ?? 0) * mul;
        this.quenchReliefValue += (rules.prism_heart.quenchReliefPerStage[stage] ?? 0) * mul;
        break;
    }
    this.stages[id] = stage + 1;
  }

  /** `spell_weave`: extra spell damage taken by a woven target. */
  get spellWeaveBonus(): number {
    return this.weaveBonus;
  }

  /** `mana_overflow`: spell damage bonus while mana ≥ threshold (0 below). */
  manaOverflowBonus(mana: number): number {
    return mana >= this.rules.mana_overflow.manaThreshold - 1e-9 ? this.overflowBonus : 0;
  }

  /** `resonant_edge`: extra attunement seconds (applied by the resonance owner). */
  get attunementBonusSeconds(): number {
    return this.attunementSeconds;
  }

  /** `resonant_edge` from stage 3: cooldown speed factor during attunement. */
  cooldownSpeed(attuned: boolean): number {
    const rules = this.rules.resonant_edge;
    return attuned && this.stages.resonant_edge >= rules.cooldownSpeedFromStage ? 1 + rules.cooldownSpeedBonus : 1;
  }

  /** `prism_heart`: reaction damage bonus. */
  get reactionBonus(): number {
    return this.reactionBonusValue;
  }

  /** `prism_heart`: relief of the quench malus, never more than the malus (MAGIC 13 limits). */
  quenchRelief(malus: number): number {
    return Math.min(Math.max(0, malus), this.quenchReliefValue);
  }

  reset(): void {
    for (const id of IDS) {
      this.stages[id] = 0;
    }
    this.weaveBonus = 0;
    this.overflowBonus = 0;
    this.attunementSeconds = 0;
    this.reactionBonusValue = 0;
    this.quenchReliefValue = 0;
  }
}

/**
 * `spell_weave` (MAGIC 13): spells of two different schools hit the same
 * target within the window → the target takes more spell damage for the
 * duration. Per-target typed arrays, no allocation.
 */
export class SpellWeaveTracker {
  private readonly lastSchool: Int8Array;
  private readonly lastTime: Float64Array;
  private readonly wovenUntil: Float64Array;

  constructor(capacity: number) {
    this.lastSchool = new Int8Array(capacity).fill(-1);
    this.lastTime = new Float64Array(capacity).fill(Number.NEGATIVE_INFINITY);
    this.wovenUntil = new Float64Array(capacity).fill(Number.NEGATIVE_INFINITY);
  }

  isWoven(target: number, now: number): boolean {
    return (this.wovenUntil[target] ?? Number.NEGATIVE_INFINITY) > now;
  }

  /** Records a spell hit of school index `school`; returns true when the target becomes woven. */
  onSpellHit(target: number, school: number, now: number, window: number, duration: number): boolean {
    if (target < 0 || target >= this.lastSchool.length) {
      return false;
    }
    const previous = this.lastSchool[target] ?? -1;
    const woven = previous >= 0 && previous !== school && now - (this.lastTime[target] ?? 0) <= window + 1e-9;
    if (woven) {
      this.wovenUntil[target] = now + duration;
    }
    this.lastSchool[target] = school;
    this.lastTime[target] = now;
    return woven;
  }

  release(target: number): void {
    if (target >= 0 && target < this.lastSchool.length) {
      this.lastSchool[target] = -1;
      this.lastTime[target] = Number.NEGATIVE_INFINITY;
      this.wovenUntil[target] = Number.NEGATIVE_INFINITY;
    }
  }

  clear(): void {
    this.lastSchool.fill(-1);
    this.lastTime.fill(Number.NEGATIVE_INFINITY);
    this.wovenUntil.fill(Number.NEGATIVE_INFINITY);
  }
}
