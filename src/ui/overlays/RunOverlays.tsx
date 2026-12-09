import { useState } from 'react';
import { useGameCommands, useGameEvent, useLatestGameEvent } from '@/bridge';
import type { LevelUpChoice, LevelUpOffer, PauseReason, SpecializationOffer } from '@/shared/events';
import { LevelUpDialog } from '../dialogs/LevelUpDialog';
import { SpecializationDialog } from '../dialogs/SpecializationDialog';
import { PauseMenu } from './PauseMenu';

/** UI 6.3: input lock of the first dialog after combat and of the next offer in a chain. */
const DIALOG_LOCK_MS = 400;
const DIALOG_CHAIN_LOCK_MS = 250;

export interface RunOverlaysProps {
  /** From `gamePaused`; `null` while the run is running. */
  readonly pauseReason: PauseReason | null;
}

/** Pause reasons that come with a mandatory dialog instead of the pause menu. */
const DIALOG_REASONS: ReadonlySet<PauseReason> = new Set<PauseReason>(['level_up', 'specialization', 'chest']);

/**
 * Dialogs of a running run (UI 6.5, 7.2, 10.1): specialization before level-up
 * before chest, never two at once. For the pause reasons `level_up`,
 * `specialization` and `chest` the dialog replaces the pause menu; after the
 * choice the game resumes by itself, so the UI sends no `resumeGame`. Esc in a
 * dialog opens the pause menu over it (local only, the game is paused anyway);
 * "Fortsetzen" returns to the dialog.
 *
 * Always mounted during a run, so no offer is missed.
 */
export function RunOverlays({ pauseReason }: RunOverlaysProps) {
  const commands = useGameCommands();
  const loadout = useLatestGameEvent('loadoutUpdated');
  const [levelUpOffer, setLevelUpOffer] = useState<LevelUpOffer | null>(null);
  const [specializationOffer, setSpecializationOffer] = useState<SpecializationOffer | null>(null);
  const [answeredInPause, setAnsweredInPause] = useState(0);
  const [isPauseOverDialog, setIsPauseOverDialog] = useState(false);

  useGameEvent('levelUpOffered', (offer) => {
    setLevelUpOffer(offer);
  });
  useGameEvent('specializationOffered', (offer) => {
    setSpecializationOffer(offer);
  });
  useGameEvent('gameResumed', () => {
    setLevelUpOffer(null);
    setSpecializationOffer(null);
    setAnsweredInPause(0);
    setIsPauseOverDialog(false);
  });

  const lockMs = answeredInPause > 0 ? DIALOG_CHAIN_LOCK_MS : DIALOG_LOCK_MS;
  const isInteractive = !isPauseOverDialog;
  const openPause = (): void => {
    setIsPauseOverDialog(true);
  };

  // Clear the offer before answering: the game may send the next one synchronously.
  const chooseLevelUp = (offer: LevelUpOffer, choice: LevelUpChoice): void => {
    setLevelUpOffer(null);
    setAnsweredInPause((count) => count + 1);
    commands.emit('levelUpChosen', { offerId: offer.offerId, choice });
  };

  let dialog = null;
  if (specializationOffer !== null) {
    const offer = specializationOffer;
    dialog = (
      <SpecializationDialog
        key={`spec-${String(offer.offerId)}`}
        offer={offer}
        lockMs={lockMs}
        isInteractive={isInteractive}
        onPause={openPause}
        onChoose={(specializationId) => {
          setSpecializationOffer(null);
          setAnsweredInPause((count) => count + 1);
          commands.emit('specializationChosen', { offerId: offer.offerId, specializationId });
        }}
      />
    );
  } else if (levelUpOffer !== null) {
    const offer = levelUpOffer;
    dialog = (
      <LevelUpDialog
        key={`offer-${String(offer.offerId)}`}
        offer={offer}
        loadout={loadout}
        lockMs={lockMs}
        isInteractive={isInteractive}
        onPause={openPause}
        onChoose={(choice) => chooseLevelUp(offer, choice)}
      />
    );
  }

  const isDialogPause = pauseReason !== null && DIALOG_REASONS.has(pauseReason);
  const showPauseMenu = isPauseOverDialog || (pauseReason !== null && !isDialogPause && dialog === null);

  return (
    <>
      {dialog}
      {showPauseMenu ? (
        <PauseMenu
          isOverDialog={isPauseOverDialog}
          onResume={() => {
            if (isPauseOverDialog) {
              setIsPauseOverDialog(false);
            } else {
              commands.emit('resumeGame');
            }
          }}
          onAbandonRun={() => {
            commands.emit('abandonRun');
          }}
        />
      ) : null}
    </>
  );
}
