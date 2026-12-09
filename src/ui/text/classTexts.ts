/**
 * Class names and descriptions (content keys `class.<id>.*`). Kept apart from
 * contentTexts.ts because the main menu needs them ("Erneut aufbrechen – Mit
 * ‹Klasse›") and this file is part of the entry bundle via `uiText`; all other
 * content texts load with the run screens (TA 13.2 entry budget).
 */
export const classTexts = {
  class: {
    warrior: {
      name: 'Warrior',
      description: 'Robuster Allrounder, der mit weiten Schwerthieben Raum schafft. Die Einstiegsklasse.',
    },
    elementalist: {
      name: 'Elementalist',
      description:
        'Flächenmagier, der Feuer, Frost und Blitz zu Reaktionen verbindet. Die Einstiegsklasse für Magie.',
    },
    magic_swordsman: {
      name: 'Magic Swordsman',
      description: 'Hält Klinge und Zauber im Gleichgewicht. Die Einstiegsklasse für Union.',
    },
  },
} as const;
