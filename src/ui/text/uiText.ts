/**
 * All visible UI texts (German), collected in one place (UI_UX_GUIDELINES.md 15).
 * Key schema follows `ui.<area>.<element>`; this object is the M1 form of that
 * catalogue and can later be swapped for per-language files without touching JSX.
 *
 * Placeholders are named (`{percent}`) and filled with `formatText`.
 * Never concatenate sentence fragments in components.
 */
export const uiText = {
  common: {
    back: 'Zurück',
    backKeyHint: 'Esc',
    loading: 'Lädt …',
    percentValue: '{value} %',
  },
  title: {
    main: 'ABYSS',
    separator: ' – ',
    sub: 'THE LAST SPARK',
  },
  mainMenu: {
    menuLabel: 'Hauptmenü',
    embark: 'Aufbrechen',
    sanctum: 'Refugium',
    codex: 'Kodex',
    achievements: 'Achievements',
    settings: 'Einstellungen',
    locked: 'Noch nicht verfügbar',
    loadingProgress: 'Die Welt erwacht … {percent} %',
    ready: 'Bereit zum Aufbruch',
    keyHints: 'Pfeiltasten: Auswahl · Enter: Bestätigen',
  },
  settings: {
    title: 'Einstellungen',
    savedHint: 'Änderungen wirken sofort.',
    keyHints: 'Pfeiltasten ↑/↓: Auswahl · ←/→: Wert ändern · Umschalt+←/→: feiner · Esc: Zurück',
    sectionAudio: 'Audio',
    sectionDisplay: 'Anzeige',
    sectionAccessibility: 'Barrierefreiheit',
    masterVolume: 'Gesamtlautstärke',
    musicVolume: 'Musik',
    sfxVolume: 'Soundeffekte',
    showFps: 'FPS anzeigen',
    showFpsHelp: 'Zeigt Bildrate und Leistungsdaten oben rechts im Run.',
    reduceScreenShake: 'Bildschirmwackeln reduzieren',
    reduceScreenShakeHelp: 'Schwächt Kamerastöße bei Treffern und Explosionen ab.',
    on: 'An',
    off: 'Aus',
  },
  pause: {
    title: 'Pause',
    resume: 'Fortsetzen',
    abandon: 'Aufgeben',
    resumeKeyHint: 'Esc',
    confirmTitle: 'Run aufgeben?',
    confirmBody: 'Der Funke erlischt. Der Fortschritt dieses Runs geht verloren.',
    confirmCancel: 'Abbrechen',
    confirmAbandon: 'Run aufgeben',
  },
  hud: {
    regionLabel: 'Spielstatus',
    health: 'Leben',
    healthValue: '{current} / {max}',
    healthLow: 'Wenig Leben',
    levelValue: 'Lvl {level}',
    xp: 'Erfahrung',
    xpValue: '{percent} %',
    time: 'Zeit',
    kills: 'Kills',
    perfLabel: 'Leistungsdaten',
    perfFps: 'FPS',
    perfFrameTime: 'Frame',
    perfFrameTimeValue: '{value} ms',
    perfEnemies: 'Gegner',
    perfProjectiles: 'Projektile',
    perfParticles: 'Partikel',
  },
  error: {
    title: 'Ein Fehler ist aufgetreten',
    reload: 'Neu laden',
    hint: 'Lade die Seite neu, um es erneut zu versuchen.',
    detailsSummary: 'Technische Details',
    detailsSource: 'Quelle: {source}',
    detailsMessage: 'Meldung: {message}',
    messageContent: 'Spieldaten konnten nicht geladen werden.',
    messageAsset: 'Grafik- oder Audiodateien konnten nicht geladen werden.',
    messageGame: 'Die Spielwelt konnte nicht dargestellt werden.',
    messageSave: 'Der Spielstand konnte nicht gelesen werden.',
    messageGeneric: 'ABYSS ist auf einen unerwarteten Fehler gestoßen.',
  },
} as const;

export type TextParams = Readonly<Record<string, string | number>>;

/**
 * Replaces `{name}` placeholders in a template. Unknown placeholders stay visible
 * (so a missing value is noticed instead of silently disappearing).
 */
export function formatText(template: string, params: TextParams): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}
