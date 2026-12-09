import type {
  LevelUpChosenPayload,
  LevelUpOffer,
  PauseReason,
  SpecializationChosenPayload,
  SpecializationOffer,
} from '@/shared/events';
import type { AppliedReward } from '../systems/progression/applyOption';
import type { PendingChoice, ProgressionSystem } from '../systems/progression/ProgressionSystem';

/*
 * Level-up, chest and specialization dialogs (PROGRESSION 2.4, TA 17.7):
 * when the progression has a choice, the run pauses with `level_up`,
 * `chest` or `specialization` and the offer goes out. Answers are applied
 * and the next offer is sent; with none left the run resumes itself (the
 * UI never resumes these pauses). Rejected answers re-send the open offer.
 */

export interface ChoiceFlowPort {
  /** Pauses the running run (sends `gamePaused`). */
  pause(reason: PauseReason): void;
  /** Resumes the run (sends `gameResumed`). */
  resume(): void;
  emitLevelUp(offer: LevelUpOffer): void;
  emitSpecialization(offer: SpecializationOffer): void;
  applyReward(reward: AppliedReward): void;
  warn(message: string): void;
}

export type ChoiceAnswer = LevelUpChosenPayload | SpecializationChosenPayload;

export function pauseReasonOf(choice: PendingChoice): PauseReason {
  if (choice.type === 'specialization') {
    return 'specialization';
  }
  return choice.source === 'level_up' ? 'level_up' : 'chest';
}

export class ChoiceFlow {
  private readonly progression: ProgressionSystem;
  private readonly port: ChoiceFlowPort;
  /** Debug (`?stress=`): answer every offer with its first option, no dialog. */
  private readonly autoPick: boolean;
  private open: PendingChoice | null = null;

  constructor(progression: ProgressionSystem, port: ChoiceFlowPort, autoPick = false) {
    this.progression = progression;
    this.port = port;
    this.autoPick = autoPick;
  }

  /** A dialog is open; `resumeGame` from the UI must be ignored. */
  get isOpen(): boolean {
    return this.open !== null;
  }

  get openChoice(): PendingChoice | null {
    return this.open;
  }

  /**
   * Call once per running frame after the systems stepped. Applies rewards
   * without dialog and opens the next dialog (pausing the run). Returns true
   * when the run was paused.
   */
  update(): boolean {
    this.applyAutoRewards();
    if (this.open !== null) {
      return false;
    }
    const choice = this.progression.currentChoice();
    if (choice === undefined) {
      return false;
    }
    if (this.autoPick) {
      this.resolveAutomatically(choice);
      return false;
    }
    this.open = choice;
    this.port.pause(pauseReasonOf(choice));
    this.emit(choice);
    return true;
  }

  /** `levelUpChosen` / `specializationChosen` from the UI. */
  answer(answer: ChoiceAnswer): void {
    if (this.open === null) {
      this.port.warn('[game] Ignored a choice answer without an open offer');
      return;
    }
    const result = this.progression.choose(answer);
    if (!result.accepted) {
      this.port.warn(`[game] Choice rejected (${result.reason ?? 'unknown'})`);
      this.open = result.next ?? this.open;
      this.emit(this.open);
      return;
    }
    if (result.reward !== undefined) {
      this.port.applyReward(result.reward);
    }
    this.applyAutoRewards();
    const next = result.next;
    if (next !== undefined) {
      this.open = next;
      this.emit(next);
      return;
    }
    this.open = null;
    this.port.resume();
  }

  /** Run end or abandon: forget the open dialog. */
  clear(): void {
    this.open = null;
  }

  private emit(choice: PendingChoice): void {
    if (choice.type === 'specialization') {
      this.port.emitSpecialization(choice.offer);
    } else {
      this.port.emitLevelUp(choice.payload);
    }
  }

  private applyAutoRewards(): void {
    for (const reward of this.progression.takeAutoRewards()) {
      this.port.applyReward(reward);
    }
  }

  private resolveAutomatically(first: PendingChoice): void {
    let choice: PendingChoice | undefined = first;
    // Bounded: every accepted answer completes a queue entry or the specialization.
    for (let guard = 0; choice !== undefined && guard < 64; guard += 1) {
      let result = this.progression.choose(this.firstOption(choice));
      if (!result.accepted && choice.type === 'upgrade') {
        // e.g. full relic slots: decline instead.
        result = this.progression.choose({ offerId: choice.payload.offerId, choice: { action: 'skip' } });
      }
      if (!result.accepted) {
        this.port.warn(`[game] Auto-pick rejected (${result.reason ?? 'unknown'})`);
        return;
      }
      if (result.reward !== undefined) {
        this.port.applyReward(result.reward);
      }
      this.applyAutoRewards();
      choice = result.next;
    }
  }

  private firstOption(choice: PendingChoice): ChoiceAnswer {
    if (choice.type === 'specialization') {
      const [specializationId] = choice.offer.options;
      if (specializationId !== undefined) {
        return { offerId: choice.offer.offerId, specializationId };
      }
    }
    const offerId = choice.type === 'specialization' ? choice.offer.offerId : choice.payload.offerId;
    return { offerId, choice: { action: 'pick', optionIndex: 0 } };
  }
}
