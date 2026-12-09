# Technische Architektur

> Status: Milestone 1 abgeschlossen; Vorgaben für Milestone 2 eingearbeitet (Stand 2026-12-04, Entscheidungen aus `DECISIONS.md`, Abschnitt 17)

Aufbau der Codebasis, Schichten, Schnittstellen zwischen React und Phaser, Datenarchitektur, Fehlerbehandlung, Tests, Performance und Build. Besitzer: **software-architect**.

Dieses Dokument ist für den Code verbindlich. Änderungen an Ordnerstruktur, Schichtregeln, Event-Map, Kerntypen oder erlaubten Paketen werden **zuerst hier** dokumentiert (über den Software Architect) und dann umgesetzt. Begriffe und IDs stammen aus dem Kanon (`GAME_DESIGN.md`, Abschnitt 8).

---

## Inhalt

1. Grundprinzipien
2. Technologie-Stack und erlaubte Pakete
3. Ordnerstruktur
4. Schichtregeln und Importrichtungen
5. React-Schicht (App-Shell, Bildschirme)
6. Phaser-Schicht (Szenen, Game Loop, Eingabe)
7. Game-Container und Lebenszyklus der Phaser-Instanz
8. Szenen- und Bildschirmverwaltung
9. Event-Bus
10. Datenarchitektur
11. Fehlerbehandlung
12. Teststrategie
13. Performance-Grundregeln und Budgets
14. Build, Skripte, Konfiguration, Browserziele
15. Milestone-1-Dateizuständigkeiten
16. Änderungsprozess und offene Punkte
17. Milestone-2-Architektur: Rendering, Grafik, Audio, Spielzeit, Schemas, Verträge A4, A5a

Änderungsprotokoll

---

## 1. Grundprinzipien

1. **Zwei Welten, eine Leitung.** React (Menüs, HUD, Einstellungen, später Charakterauswahl, Inventar und Skilltrees) und Phaser (Spielwelt, Bewegung, Gegner, Kampf, Projektile, Effekte, Kollisionen, Game Loop) importieren sich nie gegenseitig. Sie sprechen ausschließlich über den typisierten Event-Bus (Abschnitt 9). Die einzige Ausnahme ist der Startvertrag `createGame` (Abschnitt 7), über den die Bridge die Phaser-Instanz erzeugt und zerstört.
2. **Drei Ebenen:** Daten (`src/data`, typisiert und validiert), Logik (reine Funktionen in `src/shared` und `src/game/systems`, ohne Phaser und React testbar) und Darstellung (Phaser-Objekte, React-Komponenten).
3. **Datengetrieben.** Spielwerte stehen in `src/data`, nicht im Code. Neue Inhalte brauchen im Idealfall nur neue Daten und Assets.
4. **Ein Schreiber pro Zustand.** RunState gehört Phaser, MetaState und Settings gehören der React-App (Abschnitt 10.6).
5. **Keine verschluckten Fehler.** Jeder Fehler wird behandelt, sichtbar gemeldet oder weitergeworfen (Abschnitt 11).
6. **Performance von Anfang an.** Keine Allokationen pro Frame in heißen Pfaden, Pooling, gedrosselte HUD-Daten (Abschnitt 13).
7. **Minimale Abhängigkeiten.** Nur die Pakete aus Abschnitt 2.2. Jede weitere Abhängigkeit braucht eine Begründung, die Abstimmung mit dem Web & Platform Engineer und die Zustimmung des Projektinhabers.

---

## 2. Technologie-Stack und erlaubte Pakete

### 2.1 Stack und Begründung

Versionsstand: Abfrage der npm-Registry am 2026-12-01.

| Baustein | Version | Begründung |
|---|---|---|
| **Phaser** | **3.90.x** (letzte 3er-Version) | Vom Projektinhaber vorgegeben. Phaser 4 (aktuell 4.2) ist ausdrücklich **nicht** erlaubt. 3.90 ist stabil, bringt eigene Typdefinitionen mit und enthält Arcade Physics, Kamera, Tweens, Partikel, Loader und Web Audio. Der Bereich `~3.90.0` verhindert ein versehentliches Update auf 4.x. |
| **React** + **react-dom** | 19.3.x | Aktuelle stabile Hauptversion, Funktionskomponenten und Hooks, StrictMode. Keine Router- oder State-Bibliothek: Für die wenigen Bildschirme reichen `useReducer` und Context. |
| **TypeScript** | **6.0.x** | Strict Mode. TypeScript 7 ist veröffentlicht, wird von `typescript-eslint` aber noch nicht unterstützt (Peer-Bereich `<6.1.0`). Deshalb 6.0. Der Code der Schnittstellen wurde zusätzlich mit `tsc` 7.0.2 geprüft, ein späterer Wechsel ist also vorbereitet. Ein Wechsel auf 7 ist eine eigene Entscheidung, sobald das Linting ihn unterstützt. |
| **Vite** | 8.x | Dev-Server mit HMR, Production-Build und Code-Splitting. Die Konfiguration bleibt minimal. |
| **@vitejs/plugin-react** | 6.x | React Fast Refresh und JSX für Vite 8 (Peer `vite ^8`). |
| **Vitest** | 5.x | Nutzt dieselbe Vite-Pipeline (Alias, TS) wie der Build und braucht keine eigene Babel- oder ts-jest-Konfiguration. |
| **jsdom** | **29.1.x** | DOM-Umgebung für Komponententests. jsdom 30 und 31 verlangen Node ≥ 22.22.2. Lokal läuft Node 22.14, deshalb 29.1 (Node ≥ 22.13). Nach einem Node-Update (z. B. auf 24 LTS) kann jsdom angehoben werden. |
| **React Testing Library** | 16.x (+ `@testing-library/dom` 10.x als Pflicht-Peer) | Komponententests aus Sicht des Nutzers. |
| **ESLint** | 10.x, Flat Config | Minimal nach dem Vorbild der Vite-React-TS-Vorlage: `@eslint/js` (recommended), `typescript-eslint` (recommended), `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`. Dazu kommen die **Schichtregeln** über die eingebaute Regel `no-restricted-imports` (Abschnitt 4), ganz ohne zusätzliches Plugin. Begründung: Typprüfung erledigt `tsc`, das Linting ergänzt nur Hook-Regeln, HMR-Sicherheit und Importgrenzen. Die typbasierten Regelsätze (`recommendedTypeChecked`) sind bewusst nicht aktiv, damit Lint schnell bleibt. |
| **Formatierung** | kein Formatierer in M1 | Keine zusätzliche Abhängigkeit (Prettier). Grundformat über `.editorconfig` (2 Leerzeichen, LF, UTF-8, abschließender Zeilenumbruch). Prettier kann später mit Zustimmung des Projektinhabers ergänzt werden. |
| **Node.js** | ≥ 22.13 (lokal 22.14) | Vite 8, Vitest 5 und ESLint 10 verlangen ≥ 22.12 bzw. ≥ 22.13. `package.json` → `"engines": { "node": "^22.13.0 \|\| >=24.0.0" }`. |
| **E2E (Playwright)** | **nicht in M1** | Kommt in einem späteren Milestone als eigene Entscheidung. |

### 2.2 Erlaubte npm-Pakete für Milestone 1 (abschließend)

Der Web & Platform Engineer installiert genau diese Pakete, keine weiteren. Die Bereiche gelten. Die exakten Versionen hält das Lockfile fest. Ist eine Version bei der Installation nicht verfügbar oder passen die Peers nicht zusammen, meldet der Web & Platform Engineer das, statt auszuweichen.

**dependencies**

| Paket | Bereich |
|---|---|
| `phaser` | `~3.90.0` |
| `react` | `^19.3.1` |
| `react-dom` | `^19.3.1` |

**devDependencies**

| Paket | Bereich | Zweck |
|---|---|---|
| `typescript` | `~6.0.3` | Compiler, Typprüfung |
| `vite` | `^8.4.0` | Dev-Server, Build |
| `@vitejs/plugin-react` | `^6.3.0` | React-Integration in Vite |
| `@types/react` | `^19.3.3` | Typen |
| `@types/react-dom` | `^19.3.0` | Typen |
| `vitest` | `^5.1.2` | Testrunner |
| `jsdom` | `~29.1.1` | DOM für Tests |
| `@testing-library/react` | `^16.3.3` | Komponententests |
| `@testing-library/dom` | `^10.4.2` | Peer von RTL |
| `eslint` | `^10.16.0` | Linting |
| `@eslint/js` | `^10.0.1` | Basisregeln |
| `typescript-eslint` | `^8.74.0` | TS-Regeln |
| `eslint-plugin-react-hooks` | `^7.1.1` | Hook-Regeln |
| `eslint-plugin-react-refresh` | `^0.5.8` | HMR-sichere Exporte |
| `globals` | `^17.15.0` | Browser-Globals für ESLint |

**Ausdrücklich nicht erlaubt in M1** (Beispiele): `@types/node`, Prettier, `@testing-library/jest-dom`, `@testing-library/user-event`, Coverage-Pakete, Playwright, Router, State-Bibliotheken (Redux, Zustand …), CSS-Frameworks, UI-Bibliotheken, Lodash, Event-Emitter-Bibliotheken, `vite-tsconfig-paths`.

---

## 3. Ordnerstruktur

```
index.html                 Einstieg für Vite (enthält #root)
public/
  assets/                  statische Spiel-Assets, von Phaser geladen; atlases/ = erzeugte Atlanten (17.2), kein Audio
tools/
  art/                     Grafik-Generator (Build-Zeit, wird nicht ausgeliefert, 17.2)
src/
  main.tsx                 Einstieg: StrictMode, globale Fehlerhandler, Inhalte laden, <App/> rendern
  vite-env.d.ts            Vite-Client-Typen (import.meta.env, import.meta.glob)
  app/                     App-Shell: Bildschirmzustand, ErrorBoundary, globale Fehler, Inhalts-Bootstrap
  ui/                      React-Bildschirme und -Komponenten, UI-Texte, Styles und Tokens
    screens/               Vollbild-Bildschirme (Hauptmenü, Einstellungen, Fehler)
    hud/                   HUD während des Runs
    overlays/              Dialoge über dem Spiel (Pause; später Level-up, Altar)
    components/            wiederverwendbare Bausteine (Button …)
    text/                  gesammelte UI-Texte (Lokalisierung vorbereitet)
    styles/                tokens.css (Design-Tokens), global.css
  bridge/                  einzige Stelle, an der React und das Spiel zusammenkommen:
                           Bus-Instanz, Game-Host, Audio-Host, Game-Container, React-Hooks für den Bus
  audio/                   prozedurale Audio-Schicht ab M2: AudioDirector, Sequencer, Synth (17.3)
  game/                    Phaser-Schicht
    index.ts               öffentlicher Einstieg: export { createGame }
    createGame.ts          baut Phaser.Game, Szenen, Command-Router; liefert GameHandle
    config.ts              Phaser-Konfiguration
    core/                  GameContext, Command-Router (Bus-Befehle → Szenen), Run-Steuerung,
                           Szenen-Keys, Fehlermeldungen an den Bus
    scenes/                BootScene, PreloadScene, GameScene sowie szenennahe Phaser-Hilfen
                           (z. B. gameInput.ts: Tastenobjekte → reiner MoveInput)
    objects/               Phaser-GameObjects und Pools (Hintergrund, Stresstest-Gegner,
                           später Spieler, Gegner, Projektile)
    systems/               reine Spiellogik OHNE Phaser-Import (testbar in der Node-Umgebung)
    assets/                Asset-Manifest, Asset-Keys als Konstanten, Platzhalter-Texturen
  shared/                  frei von React UND Phaser; von allen Schichten nutzbar
    canon/                 Kanon-IDs als Literal-Unions und Kanon-Regeltabellen
    content/               Definitions-Interfaces, ID-Typen, Registry, Validierung
    events/                generischer EventBus, Event-Map React ↔ Phaser
    state/                 RunState, MetaState, Settings, Speicherstand-Schnittstelle
    contracts/             Startvertrag Bridge ↔ Game (createGame, GameHandle)
    errors/                ErrorReport und Normalisierung
    utils/                 Result, assertNever, deterministischer Zufall (Rng)
  data/                    Inhaltsdaten (ContentBundle): Attribute, Klassen, Waffen, Fähigkeiten,
                           Gegner, Regionen; ab M2 auch audio/ (Klangrezepte, Musik) und art/ (Palette).
                           Nur Daten, keine Logik.
tests/                     alle Tests, spiegeln die Struktur von src/ (Abschnitt 12)
```

**Gemeinsame Regeln:**
- Eine Datei hat eine Aufgabe und bleibt klein (Richtwert < 200 Zeilen).
- `index.ts` je Ordner von `shared/` (und `bridge/`, `game/`) bildet die öffentliche Schnittstelle. Andere Schichten importieren nur über diese Indizes.
- Dateinamen: React-Komponenten `PascalCase.tsx`; Dateien, deren Hauptexport eine Klasse ist (Phaser-Szenen, GameObject-Klassen, Pools wie `StressEnemyPool.ts`), `PascalCase.ts`; alles andere (Funktionen, Typen, Konstanten) `camelCase.ts`. Hilfsdateien dürfen neben PascalCase-Dateien im selben Ordner liegen, z. B. `scenes/gameInput.ts` neben `scenes/GameScene.ts`.
- Keine Standard-Exporte außer dort, wo ein Werkzeug sie verlangt (Konfigurationsdateien). Benannte Exporte erleichtern Suche und Refactoring.

---

## 4. Schichtregeln und Importrichtungen

### 4.1 Erlaubte Importe

| Schicht ↓ darf importieren → | `shared` | `data` | `bridge` | `game` | `ui` | `app` | `react` | `phaser` |
|---|---|---|---|---|---|---|---|---|
| **shared** | ✓ (intern) | – | – | – | – | – | – | – |
| **data** | ✓ | ✓ (intern) | – | – | – | – | – | – |
| **game** | ✓ | ✓ | – | ✓ (intern) | – | – | – | ✓ |
| **game/systems** | ✓ | ✓ | – | nur `systems` | – | – | – | **–** |
| **bridge** | ✓ | – | ✓ (intern) | **nur `@/game` per dynamischem `import()`** | – | – | ✓ | – |
| **ui** | ✓ | ✓ | nur `@/bridge` (Index: Hooks) | – | ✓ (intern) | – | ✓ | – |
| **app** | ✓ | ✓ | nur `@/bridge` (Hooks), `@/bridge/GameContainer`, `@/bridge/debugOptions` | – | ✓ | ✓ (intern) | ✓ | – |
| `main.tsx` | ✓ | ✓ | – | – | `ui/styles` | ✓ | ✓ | – |

**audio** (ab M2, 17.3): importiert nur `shared` und `data`, weder React noch Phaser noch andere Schichten. Einziger Importeur von `@/audio` ist `bridge` (statisch, `bridge/audioHost.ts`). ESLint-Regel und Architekturtest werden beim Anlegen des Ordners ergänzt (web-platform-engineer, qa-test-engineer). `tools/art` importiert nichts aus `src/` außer JSON-Daten (17.2).

Kurz:
- **ui ↛ game**, **game ↛ ui**, **game ↛ bridge/app**, **ui ↛ app** (keine Zyklen).
- **shared** importiert weder React noch Phaser noch eine andere Schicht. **data** importiert nur `shared`.
- **Phaser** wird nur in `src/game` importiert (nicht in `game/systems`). **React** nur in `app`, `ui`, `bridge`.
- Die Bridge kennt das Spiel nur über den Vertrag `CreateGame` aus `shared/contracts` und lädt `@/game` dynamisch. Sie sieht nie einen Phaser-Typ.
- `ui` greift nie direkt auf die Bus-Instanz zu, sondern nur über die Hooks aus `@/bridge`.
- `app` importiert aus der Bridge genau drei Module: `@/bridge` (Hooks), `@/bridge/GameContainer` und `@/bridge/debugOptions`. `gameBus` und `gameHost` bleiben bridge-intern.

### 4.2 Pfad-Alias

- Genau ein Alias: `@/` → `src/`. Er wird in `tsconfig.app.json` (`"paths": { "@/*": ["./src/*"] }`, ohne das in TS 6 veraltete `baseUrl`) und in `vite.config.ts` (`resolve.alias`) identisch definiert. Vitest erbt ihn aus der Vite-Konfiguration. Die Konfiguration darf kein `@types/node` erfordern (z. B. `{ find: '@', replacement: '/src' }`). Der Web & Platform Engineer prüft, dass dev, build und test gleich auflösen.
- **Schichtübergreifende Importe nutzen immer `@/…`**, Importe innerhalb einer Schicht sind relativ. `shared/` verwendet ausschließlich relative Importe.

### 4.3 Durchsetzung

1. **ESLint** (`eslint.config.js`, Web & Platform Engineer): `no-restricted-imports` pro Ordner nach der Tabelle in 4.1, nämlich verbotene Pakete (`react`, `react-dom`, `phaser`) und verbotene Alias-Muster (z. B. in `src/ui/**`: `@/game`, `@/game/*`, `@/app`, `@/app/*`, `@/bridge/*`; in `src/app/**`: jedes `@/bridge/…` außer `GameContainer` und `debugOptions`). Dazu `no-console` mit Ausnahme von `warn` und `error`.
2. **Architekturtest** `tests/architecture/importBoundaries.test.ts` (QA): Er liest alle Quelltexte per `import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', eager: true })`, löst relative und Alias-Importe auf und prüft die Tabelle 4.1. So fallen auch relative Pfade auf, die eine Schicht verlassen. Ohne `@types/node`.
3. Review durch den Software Architect bei neuen Ordnern oder Ausnahmen.

---

## 5. React-Schicht

### 5.1 App-Shell

- `main.tsx` (Reihenfolge): globale Fehlerhandler installieren → Inhalte validieren und Registry bauen (`app/contentBootstrap.ts`) → `createRoot(...).render(<StrictMode><App …/></StrictMode>)`. Schlägt die Inhaltsvalidierung fehl, rendert die App direkt den Fehlerbildschirm.
- `App.tsx` hält den App-Zustand über `useReducer` (`app/appState.ts`) und rendert ein **Stage-Layout**:

```
.app-stage   (16:9-Box, maximal so groß wie das Fenster, zentriert, position: relative)
  ├─ GameContainer   (position: absolute; inset: 0; z-index: 0)  ← Phaser-Canvas
  └─ .ui-layer       (position: absolute; inset: 0; z-index: 1; pointer-events: none)
       └─ aktiver Bildschirm / HUD / Overlay (interaktive Elemente: pointer-events: auto)
```

- Der `GameContainer` bleibt während der gesamten App-Lebensdauer gemountet (außer auf dem Fehlerbildschirm). So existiert genau eine Phaser-Instanz, und die Assets werden nur einmal geladen.
- Phaser skaliert per `Scale.FIT` auf die Stage-Box. Canvas und UI-Ebene liegen deshalb deckungsgleich übereinander.

### 5.2 App-Zustand (Bildschirm-Zustand)

`app/appState.ts` (Web & Platform Engineer). Der Bildschirm-Typ ist React-intern und gehört nicht nach `shared`.

```ts
type AppScreen = 'mainMenu' | 'settings' | 'game' | 'error';

interface AppState {
  screen: AppScreen;
  isGameReady: boolean;        // gameReady empfangen
  loadProgress: number;        // 0–1
  isPaused: boolean;           // gamePaused / gameResumed
  settings: Settings;          // shared/state
  meta: MetaState;             // shared/state (M1: nur im Speicher)
  error: ErrorReport | null;   // shared/errors
}
```

Spätere Bildschirme (`characterSelect`, `regionSelect`, `runSummary`, `sanctum`) werden hier ergänzt.

### 5.3 Bildschirm-Komponenten (Vertrag App ↔ UI)

Die UI-Komponenten sind „dumm“. Sie bekommen Daten und Callbacks per Props, nur das HUD liest Spieldaten selbst über Bridge-Hooks. Die App verdrahtet die Callbacks mit Zustand und Bus-Befehlen.

| Komponente (Datei) | Props |
|---|---|
| `MainMenuScreen` (`ui/screens/MainMenuScreen.tsx`) | `isGameReady: boolean; loadProgress: number; onStartRun(): void; onOpenSettings(): void` |
| `SettingsScreen` (`ui/screens/SettingsScreen.tsx`) | `settings: Settings; onChange(next: Settings): void; onBack(): void` |
| `ErrorScreen` (`ui/screens/ErrorScreen.tsx`) | `report: ErrorReport; showDetails: boolean; onReload(): void` |
| `Hud` (`ui/hud/Hud.tsx`) | `showPerfStats: boolean` – liest `hudUpdated` und `perfStatsUpdated` über `useLatestGameEvent` |
| `PauseMenu` (`ui/overlays/PauseMenu.tsx`) | `onResume(): void; onAbandonRun(): void` |
| `Button` (`ui/components/Button.tsx`) | eigener Entwurf des UI/UX Designers |

- UI-Texte stehen gesammelt in `ui/text/uiText.ts` (Deutsch, als Schlüssel-Objekt), nie verstreut im JSX.
- Farben, Abstände und Typografie kommen ausschließlich aus `ui/styles/tokens.css` (CSS Custom Properties).

### 5.4 Bridge-Hooks (Vertrag Bridge ↔ UI/App)

`src/bridge/index.ts` exportiert nur diese Hooks und Typen, nicht die Bus-Instanz und nicht den Game-Host:

```ts
/** Abonniert ein Phaser→React-Event; meldet im Cleanup ab. Der Handler darf sich ändern, ohne neu zu abonnieren. */
function useGameEvent<K extends GameToUiEventName>(eventName: K, handler: EventHandler<GameToUiEvents[K]>): void;

/** Letzter Payload eines Phaser→React-Events als React-State (für das HUD); undefined bis zum ersten Event. */
function useLatestGameEvent<K extends GameToUiEventName>(eventName: K): GameToUiEvents[K] | undefined;

/** Stabile Referenz zum Senden von React→Phaser-Befehlen. */
function useGameCommands(): EventEmitter<UiToGameEvents>;
```

Die App-Schicht (`app/`) darf zusätzlich `GameContainer` aus `@/bridge/GameContainer` und `readDebugOptions`/Typen aus `@/bridge/debugOptions` importieren (Abschnitt 7), sonst nichts aus der Bridge.

---

## 6. Phaser-Schicht

### 6.1 Einstieg und Kontext

- `src/game/index.ts` exportiert ausschließlich `createGame: CreateGame` (Vertrag in `shared/contracts/gameContract.ts`).
- `createGame(options)`:
  1. baut einen `GameContext` (`game/core/gameContext.ts`) mit `bus: GameSideBus`, `content: ContentRegistry`, `settings`, `debug`;
  2. erzeugt die Szenen als **Instanzen mit Kontext** (`new GameScene(context)`), damit Szenen keine Singletons importieren und testbar bleiben;
  3. erzeugt `new Phaser.Game(config)` mit `parent: options.parent`;
  4. startet den **Command-Router** (`game/core/commandRouter.ts`), der die React→Phaser-Befehle abonniert und an den Scene-Manager weitergibt;
  5. liefert ein `GameHandle`, dessen `destroy()` den Command-Router abmeldet, `game.destroy(true)` aufruft (entfernt das Canvas) und idempotent ist.
- Fehler in `createGame` werden geworfen (die Bridge fängt sie, Abschnitt 11).

### 6.2 Konfiguration (Vorgaben für `game/config.ts`)

| Option | Wert | Grund |
|---|---|---|
| `type` | `Phaser.AUTO` | WebGL, Canvas als Rückfallebene |
| Sichtfläche / Zeichenfläche | Welt 1920 × 1080 u über Kamera-Zoom `k/3`; Zeichenfläche 640·k × 360·k (ab M2, 17.1) | gleiche sichtbare Weltfläche für alle Spieler (Fairness), ganzzahlige Art-Pixel; Mindestauflösung 1280 × 720 laut GDD |
| `scale` | M1: `mode: FIT`, `autoCenter: CENTER_BOTH`; ab M2: `mode: NONE` mit eigenem Resize-Handler (17.1) | passt in die 16:9-Stage, ganzzahlig skaliert |
| `physics` | Arcade, Schwerkraft 0, `debug` nur bei `debug.isEnabled` | Survivors-like, Top-down |
| `disableContextMenu` | `true` | Rechte Maustaste = Klassenfähigkeit |
| `banner` | `false` | keine Konsolenausgabe |
| `render.powerPreference` | `'high-performance'` | |
| `render.pixelArt` / `roundPixels` | `true` / `true` (17.1) | Nearest-Neighbor, Rundung auf Bildschirmpixel (ART 2.3) |
| `audio` | `{ noAudio: true }` (ab M2) | eigene Audio-Schicht (17.3) |
| `input.gamepad` | `false` in M1 | Gamepad erst nach dem MVP |
| `backgroundColor` | aus Art-Tokens (als Konstante in `game/`) | |

### 6.3 Szenen (M1)

| Key (`GameSceneKey`) | Klasse | Aufgabe | Emittiert |
|---|---|---|---|
| `boot` | `BootScene` | erste Szene; erzeugt Platzhalter-Texturen (`generateTexture`) und registriert die WebGL-`contextlost`-Behandlung; startet `preload` | `sceneReady` |
| `preload` | `PreloadScene` | lädt alle Assets aus `game/assets/assetManifest.ts`; meldet den Fortschritt; beendet sich danach selbst | `loadProgress` (≤ 10 Hz), `gameError` (Ladefehler), `gameReady`, `sceneReady` |
| `game` | `GameScene` | Platzhalter-Spielwelt: Weltgrenzen aus `RegionDef` (`worldWidth`/`worldHeight`), Spieler-Platzhalter mit WASD/Pfeiltasten, Bewegungstempo aus Attributdaten, Kamera folgt dem Spieler, Run-Timer, HUD-Reporter; optional Stresstest-Gegner (`debug.stressEnemyCount`) | `runStarted`, `hudUpdated`, `perfStatsUpdated`, `gamePaused`, `gameResumed`, `runEnded`, `sceneReady` |

- Szenen halten `update()` schlank und delegieren an Systeme. Logik, die keine Phaser-API braucht (Bewegungsvektor, HUD-Drosselung, FPS-Mittelung, Timer), liegt in `game/systems/` als reine Funktionen oder Klassen **ohne Phaser-Import**.
- Asset-Keys stehen als Konstanten im Manifest, nie als verstreute Strings. Jeder Manifest-Eintrag hat `isRequired: boolean`.
- **Aufräumen:** Jede Szene meldet ihre Bus-Handler, Timer und Tweens bei `Phaser.Scenes.Events.SHUTDOWN` ab. Der Command-Router meldet sich in `GameHandle.destroy()` ab. Nach `destroy()` hat das Spiel **keinen** Handler mehr am Bus (wird getestet).

### 6.4 Game Loop in Menüs

Solange kein Run läuft (Hauptmenü, Einstellungen), läuft keine Spielszene. Der Command-Router schickt den Loop schlafen (`game.loop.sleep()`) und weckt ihn bei `startRun` (`game.loop.wake()`). So verbrauchen Menüs keine CPU- und GPU-Zeit.

### 6.5 Eingabe-Hoheit

| Zustand | Tastatur/Maus geht an | Umsetzung |
|---|---|---|
| Menü (kein Run) | React | Loop schläft; Phaser hat keine aktive Eingabe |
| Run läuft | Phaser | `GameScene` liest Tasten; die UI-Ebene hat `pointer-events: none` |
| Run pausiert (Pausenmenü, später Dialoge) | React | `GameScene` pausiert; `input.keyboard.enabled = false` und `disableGlobalCapture()`, damit React-Eingaben (Esc, Tab, Leertaste) nicht abgefangen werden |

- **Esc im Run:** Phaser erkennt die Taste, pausiert sich selbst und sendet `gamePaused { reason: 'menu' }`. React zeigt das Pausenmenü.
- **Esc im Pausenmenü:** React behandelt die Taste und sendet `resumeGame`.
- **Fokusverlust** (`blur`, `visibilitychange`): Phaser pausiert einen laufenden Run und sendet `gamePaused { reason: 'focus_lost' }`. Fortgesetzt wird nur durch den Spieler.

---

## 7. Game-Container und Lebenszyklus der Phaser-Instanz

### 7.1 Bausteine (alle in `src/bridge/`, Besitzer: Web & Platform Engineer)

| Datei | Aufgabe |
|---|---|
| `gameBus.ts` | erzeugt die **eine** Bus-Instanz `createEventBus<GameEventMap>()` (Modul-Singleton der Bridge) |
| `gameHost.ts` | verwaltet die **eine** Phaser-Instanz: `acquireGame(parent, options)`, `releaseGame()`, interner Referenzzähler, verzögerte Zerstörung, HMR-Aufräumen |
| `debugOptions.ts` | liest `?debug=1` und `?stress=N`, **nur** wenn `import.meta.env.DEV`; sonst `{ isEnabled: false, stressEnemyCount: 0 }` |
| `GameContainer.tsx` | rendert `<div ref>` als Canvas-Host; ruft im `useEffect` `acquireGame` und im Cleanup `releaseGame` auf. Props: `content: ContentRegistry; settings: Settings; onError(report: ErrorReport): void` |
| `useGameEvent.ts`, `useLatestGameEvent.ts`, `useGameCommands.ts` | Hooks aus 5.4 |
| `index.ts` | exportiert nur die Hooks (und ihre Typen) |

### 7.2 Ablauf

1. **Erstes `acquireGame`:** Der Referenzzähler wird 1, eine eventuell geplante Zerstörung wird abgebrochen. Ist noch keine Instanz vorhanden, lädt die Bridge `import('@/game')` (eigener Chunk für Phaser, das Menü erscheint vor dem Phaser-Download) und ruft `createGame({ parent, bus: gameBus, content, settings, debug })` auf. Ein laufender Ladevorgang wird nicht doppelt gestartet.
2. **`releaseGame`:** Der Referenzzähler sinkt. Erreicht er 0, wird die Zerstörung per `setTimeout(…, 0)` **geplant**, nicht sofort ausgeführt.
3. **Schutz gegen den StrictMode-Doppelmount:** React führt in der Entwicklung Effekt → Cleanup → Effekt synchron hintereinander aus. Das zweite `acquireGame` bricht die geplante Zerstörung ab. Ergebnis: **genau eine** `createGame`-Ausführung, keine zweite Instanz und kein unnötiger WebGL-Kontext.
4. **Echtes Unmount** (Fehlerbildschirm, Seitenwechsel): Die geplante Zerstörung läuft und ruft `GameHandle.destroy()` auf. Ist der Ladevorgang noch nicht fertig, wird die Instanz nach dem Laden sofort wieder zerstört und keine Instanz „verwaist“.
5. **Invariante:** Ein `acquireGame` mit einem **anderen** `parent`, während eine Instanz lebt, ist ein Programmierfehler und wirft einen Fehler.
6. **Einstellungen:** Spätere Änderungen gehen als `settingsChanged` über den Bus, **nicht** über neue Props an `createGame`.
7. **HMR:** `gameHost.ts` registriert `import.meta.hot?.dispose(() => destroyNow())`. Bei einem Hot-Update im Spielcode wird die alte Instanz sicher zerstört und neu erzeugt.
8. **Fehler** beim dynamischen Import oder in `createGame` → `onError(toErrorReport(error, 'bridge', true))` → Fehlerbildschirm.

### 7.3 Test-Abnahmekriterien

- Mount → Unmount → Mount (StrictMode) ruft `createGame` genau **einmal** auf (`@/game` gemockt, Fake-Timer).
- Unmount + Timer-Durchlauf ruft `destroy` genau einmal auf.
- Nach dem Unmount aller Komponenten ist `gameBus.listenerCount() === 0`.

---

## 8. Szenen- und Bildschirmverwaltung

React besitzt den **Bildschirm-Zustand**, Phaser den **Szenen-Zustand**. Wechsel laufen in eine Richtung als Befehl und kommen als Bestätigung zurück.

### 8.1 Übergänge (M1)

| Von | Auslöser | Aktion | Nach |
|---|---|---|---|
| (Start) | App gerendert | `GameContainer` lädt Phaser im Hintergrund; `boot` → `preload` | `mainMenu` (Start-Knopf deaktiviert, Fortschritt sichtbar) |
| `mainMenu` | `loadProgress` / `gameReady` | `loadProgress` bzw. `isGameReady = true` setzen | `mainMenu` (Start aktiv) |
| `mainMenu` | Klick „Start“ | App sendet `startRun { classId: 'warrior', regionId: 'lost_forest', seed }` (M1 fest, ab der Charakterauswahl gewählt; Seed aus `crypto.getRandomValues`) | `game` |
| `game` | `runStarted` | HUD einblenden | `game` |
| `game` | Esc (Phaser) oder Fokusverlust | Phaser pausiert und sendet `gamePaused` | `game` + Pausenmenü (`isPaused = true`) |
| `game` + Pause | „Fortsetzen“ / Esc | App sendet `resumeGame` → Phaser sendet `gameResumed` | `game` (`isPaused = false`) |
| `game` + Pause | „Run aufgeben“ | App sendet `abandonRun` → Phaser stoppt `game`, der Loop schläft, Phaser sendet `runEnded { outcome: 'abandoned' }` | `mainMenu` |
| `game` | `runEnded` (Sieg/Niederlage, ab M2) | später `runSummary`; in M1 → `mainMenu` | `mainMenu` |
| `mainMenu` ↔ `settings` | Klick | nur React; jede Änderung → `settingsChanged` | `settings` / `mainMenu` |
| beliebig | fataler Fehler (Abschnitt 11) | `error` setzen | `error` (`GameContainer` ausgehängt → Instanz zerstört) |

### 8.2 Regeln

- Befehle im falschen Zustand (z. B. `startRun` während eines Runs, `resumeGame` ohne Pause) ignoriert Phaser mit `console.warn` (nur in der Entwicklung). Es entsteht kein Fehler und kein Event.
- Die App wechselt bei `startRun` sofort auf `game`. Das HUD zeigt Werte erst nach `runStarted` bzw. dem ersten `hudUpdated`.
- Pausen-Bestätigung: React setzt `isPaused` nur auf Grund von `gamePaused`/`gameResumed`, nie auf Grund eigener Befehle. Damit bleibt Phaser die einzige Quelle der Wahrheit für den Pausenzustand.

---

## 9. Event-Bus

### 9.1 Design

- **Implementierung:** `src/shared/events/eventBus.ts`. Sie ist generisch, abhängigkeitsfrei und kennt weder React noch Phaser.
- **API:** `on(name, handler) → Unsubscribe`, `once(name, handler) → Unsubscribe`, `off(name, handler)`, `emit(name, payload?)`, `listenerCount(name?)`, `clear()` (nur für Tests und den vollständigen Abbau).
- **Typisierung:** Eine zentrale Event-Map (`shared/events/gameEvents.ts`) bildet Event-Namen auf Payload-Typen ab. Events mit Payload `void` werden ohne Argument gesendet (`emit('gameReady')`). Ein fehlender, falscher oder überzähliger Payload ist ein Compilerfehler.
- **Richtungen sind getrennt und typgeprüft:**
  - `GameToUiEvents` (Phaser → React, Benachrichtigungen, Partizip/Zustand: `runStarted`)
  - `UiToGameEvents` (React → Phaser, Befehle, Imperativ: `startRun`)
  - `GameSideBus` = darf `GameToUiEvents` senden und `UiToGameEvents` abonnieren. Phaser bekommt nur diesen Typ (`CreateGameOptions.bus`).
  - `UiSideBus` = umgekehrt. Die Bridge-Hooks nutzen nur diese Richtung.
  - Ein Compile-Zeit-Check stellt sicher, dass kein Event-Name in beiden Richtungen vorkommt.
- **Semantik:** Handler laufen synchron in Registrierungsreihenfolge. Ein während `emit` entfernter Handler wird nicht mehr aufgerufen. Ein während `emit` hinzugefügter Handler läuft erst beim nächsten `emit`. `once`-Handler werden vor ihrem Aufruf entfernt (sicher auch bei verschachteltem `emit`).
- **Fehler in Handlern:** Ein werfender Handler stoppt die anderen nicht. Der Fehler geht an `onListenerError`. Der Standard wirft ihn asynchron per `queueMicrotask` erneut, damit er die globale Fehlerbehandlung erreicht. Er wird nie verschluckt.
- **Keine Allokationen pro `emit`:** Handler-Listen werden copy-on-write ersetzt, `emit` iteriert ohne Kopie und ohne Rest-Parameter.
- **Abmelden:** Jede Seite meldet ihre Handler selbst ab, React im `useEffect`-Cleanup (die Hooks erledigen das), Phaser bei Scene-`SHUTDOWN` und in `GameHandle.destroy()`. Die zurückgegebene `Unsubscribe`-Funktion ist der bevorzugte Weg.
- **Payloads sind unveränderliche Schnappschüsse** (`readonly`). Sender erzeugen pro Emit ein neues Objekt, Empfänger verändern Payloads nie. Wegen der Ratenbegrenzung (9.2) ist das unkritisch.

### 9.2 Raten und Drosselung

- **Kein Event wird pro Frame gesendet.**
- `hudUpdated`: höchstens **10 Hz** und nur, wenn sich mindestens ein Wert geändert hat. Ganzzahlige Anzeige-Werte (Sekunden, Leben gerundet) werden vor dem Vergleich gerundet, damit nicht jede Nachkommastelle ein Update auslöst.
- `perfStatsUpdated`: höchstens **2 Hz** und nur bei `debug.isEnabled` oder `settings.display.showFps`.
- `loadProgress`: höchstens **10 Hz**, der Abschluss (1,0) wird immer gesendet.
- Jedes neue Event mit mehr als 1 Hz braucht eine dokumentierte Höchstrate in 9.3.

### 9.3 Event-Liste Milestone 1 (vollständig)

**Phaser → React (`GameToUiEvents`)**

| Event | Payload | Sender | Empfänger | Rate | Bedeutung |
|---|---|---|---|---|---|
| `loadProgress` | `{ progress: number }` (0–1) | PreloadScene | App | ≤ 10 Hz | Ladefortschritt |
| `gameReady` | – | PreloadScene | App | 1× pro Instanz | Assets geladen; `startRun` ist jetzt möglich |
| `sceneReady` | `{ sceneKey: 'boot' \| 'preload' \| 'game' }` | jede Szene in `create()` | Debug, Tests | selten | Szene ist aufgebaut |
| `runStarted` | `{ setup: RunSetup }` | GameScene | App, HUD | 1× pro Run | Run läuft |
| `gamePaused` | `{ reason: 'menu' \| 'focus_lost' }` | GameScene / Command-Router | App | selten | Run pausiert (Bestätigung oder eigener Auslöser) |
| `gameResumed` | – | GameScene / Command-Router | App | selten | Run läuft weiter |
| `hudUpdated` | `HudSnapshot { health, maxHealth, level, xp, xpToNextLevel, elapsedSeconds, kills }` | GameScene (HUD-Reporter) | HUD | ≤ 10 Hz, nur bei Änderung | HUD-Werte |
| `perfStatsUpdated` | `PerfStats { fps, frameTimeMs, activeEnemies, activeProjectiles, activeParticles }` | GameScene | HUD (Debug-Anzeige) | ≤ 2 Hz, nur Debug/`showFps` | Leistungsdaten |
| `runEnded` | `RunSummary { setup, outcome, elapsedSeconds, levelReached, kills }` | GameScene / Command-Router | App | 1× pro Run | Run beendet (`victory` \| `defeat` \| `abandoned`) |
| `gameError` | `GameErrorPayload { kind, message, isFatal, sceneKey?, assetKey?, stack? }` | alle Szenen | App | bei Fehler | Fehler in der Spielschicht (Abschnitt 11) |

**React → Phaser (`UiToGameEvents`)**

| Event | Payload | Sender | Empfänger | Wirkung | Bestätigung |
|---|---|---|---|---|---|
| `startRun` | `RunSetup { classId, regionId, seed }` | App | Command-Router | Loop wecken, `scene.start('game', setup)` | `runStarted` |
| `pauseGame` | `{ reason: PauseReason }` | App (z. B. Pause-Knopf, später) | Command-Router | `scene.pause('game')`, Eingabe aus | `gamePaused` |
| `resumeGame` | – | App (Pausenmenü) | Command-Router | `scene.resume('game')`, Eingabe an | `gameResumed` |
| `abandonRun` | – | App (Pausenmenü) | Command-Router | Run beenden, `game` stoppen, Loop schlafen | `runEnded { outcome: 'abandoned' }` |
| `settingsChanged` | `Settings` | App | Command-Router | Lautstärken, FPS-Anzeige, Bildschirmwackeln anwenden | – |

### 9.4 Reservierte Event-Namen (spätere Milestones, noch nicht in der Map)

Diese Namen sind vorgemerkt, damit die Systemdokumente darauf verweisen können. Payloads legt der Software Architect fest, wenn das System gebaut wird.

| Richtung | Namen |
|---|---|
| Phaser → React | `levelUpOffered`, `specializationOffered`, `chestOpened`, `altarOffered`, `corruptionChanged` (dauerhaft, temporär, gesamt), `corruptionTierChanged`, `bossSpawned`, `bossPhaseChanged`, `bossDefeated`, `playerDied`, `playerRevived`, `hudWarning` (z. B. Abgrundbote naht) |
| Phaser → Audio, React | `regionBeat`, `bossBeat` (Payload in 17.5), `muteToggleRequested` (Taste M im Run, 17.3) |
| React → Phaser | `upgradeChosen`, `upgradeRerolled`, `upgradeBanished`, `upgradeSkipped`, `specializationChosen`, `altarChoiceMade`, `chestChoiceMade` |

Pausierende Dialoge folgen immer demselben Muster: Phaser pausiert und sendet `…Offered`. React zeigt den Dialog und sendet `…Chosen`/`…Made`. Phaser wendet die Wahl an und setzt fort (`gameResumed`).

---

## 10. Datenarchitektur

### 10.1 Ebenen

| Ebene | Ort | Inhalt |
|---|---|---|
| Kanon | `src/shared/canon/` | Kanon-IDs als `as const`-Listen plus abgeleitete Literal-Unions; Kanon-Regeltabellen (Waffenfamilien → Kategorie und Pfade, Schulen → Schadensarten, Pfad → Schulen und Ressource, Region → Boss, maximale Stufen). Änderungen nur nach einer Kanon-Änderung durch den Game Designer. |
| Schema | `src/shared/content/` | Definitions-Interfaces, ID-Typen, `ContentBundle`, Registry, Validierung |
| Inhalte | `src/data/` | konkrete Definitionen (Zahlen, Texte als Schlüssel). Keine Logik. |
| Laufzeit-Zustand | `src/shared/state/` (Typen) | RunState, MetaState, Settings, Speicherstand |

### 10.2 ID-Typen

- **Kanon-feste Mengen** sind Literal-Unions aus `shared/canon`: `PathId`, `AttributeId`, `ResourceId`, `SchoolResourceId`, `CostResourceId`, `PathResourceId`, `DamageType`, `StatusEffectId`, `StackRule`, `SchoolId`, `WeaponCategory`, `WeaponFamilyId`, `TargetingMode`, `ClassId` (28), `RegionId`, `BossId`, `EnemyRoleId`, `RarityId`, `CurrencyId`, `PickupId`, `SlotKind`, `AbilityActivation`, `AbilityCategory`, `CorruptionTierId`, `CorruptionBoonId`, `InputActionId` (Spiel- und UI-Aktionen inkl. `mute`), `GameplaySettingId` (inkl. `hit_stop`), `FacingMode`, `AbilityTargetingMode`, `HitClass`, `EffectKind`, `BuffModifierId`, `CombatModifierId`, `PlayerStateKind`/`PlayerStateId`, `ChestId`, `MetaFeatureId`, `RegionMechanicId`, `RegionEventId`, `CorruptionBossModifierId`, `MadnessEpisodeVariant` sowie `Tag` (geschlossene Union aller Tag-Kategorien aus Kanon 8.11, inklusive `status_${StatusEffectId}` und `enemy_kind`). Kanon-Regeln mit festen Werten (Deckel, Ausweichen, Sichtfläche, Art-Pixel, Grundtempo, Standard-Zeitfaktor, Flag-Standards) stehen als `as const`-Objekte in `shared/canon` (`COMBAT_CANON_LIMITS`, `DASH_RULES`, `ATTRIBUTE_CANON_RULES`, `CANON_FLAG_DEFAULTS`, `MANA_COST_RULE`, `VISIBLE_WORLD_SIZE` …). Startwerte gehören dagegen in `src/data`.
- **Offene Mengen** (von Spezialisten frei erweiterbar) sind **gebrandete Strings**: `WeaponId`, `AbilityId`, `EnemyId`. Sie werden in Daten mit `weaponId('rusted_sword')`, `abilityId(…)` bzw. `enemyId(…)` erzeugt. Format (snake_case) und Eindeutigkeit prüft die Validierung. Ein `WeaponId` kann nie versehentlich als `EnemyId` übergeben werden. Weitere offene Mengen (Relikte, Passive, Upgrades, Spezialisierungen, Verderbnis-Verbesserungs-Definitionen) kommen nach demselben Muster hinzu, wenn ihr System gebaut wird (17.6). **Sound** ist ein eigener ID-Typ (`SoundId`, Referenz `SoundRef` = `sound:<id>`, Kanon 8.1).
- **Referenzform (Kanon 8.1):** Ein Feld, das genau eine Inhaltsart referenziert, nutzt den typisierten ID-Typ **ohne Präfix** (z. B. `startWeaponId: WeaponId`). Der Typ ersetzt das Präfix. Die Präfixform `kind:id` (`ContentRef`, z. B. `weapon:rusted_sword`, erzeugt mit `toContentRef`) wird **nur** dort verwendet, wo ein Feld verschiedene Arten referenzieren kann (Freischaltungen, Evolutionspartner, Speicherstand).
- **Feldnamen:** Im Code sind Felder `camelCase` (`corruptionValue`, `nameKey`). Designdokumente dürfen dieselben Felder in `snake_case` beschreiben (`corruption_value`). IDs (Werte) bleiben immer `snake_case`.
- **Einheiten:** Zeit in Sekunden (Spielzeit der `GameClock`, 17.4), Strecken in Welteinheiten `u` (Kanon 8.1; „px“ in älteren Texten = u), Prozente als Dezimalzahl (0,15 = 15 %), Geschwindigkeiten in u/s.
- **Texte:** Felder `nameKey`/`descriptionKey`/`flavorKey`/`subtitleKey` (`TextKey`) sind Lokalisierungsschlüssel, z. B. `class.warrior.name`. `subtitleKey` darf je Sprache leer sein. Anzeigenamen stehen nie im Code.

### 10.3 Definitionen (M1-Kern)

Datei: `src/shared/content/definitions.ts`.

| Typ | Kernfelder | Hinweise |
|---|---|---|
| `AttributeDef` | `id`, `base`, `cap \| null` | Für jedes Kanon-Attribut muss genau eine Definition existieren (Kanon 8.3). |
| `ClassDef` | `id`, `path`, `nameKey`, `descriptionKey`, `isStarter`, `startWeaponId`, `classAbilityId?`, `ultimateId?`, `primarySchool?`, `secondarySchool?`, `attributeModifiers`, `tags` | `classAbilityId`/`ultimateId` sind in M1 optional (Platzhalter), ab dem Klassen-Milestone Pflicht. |
| `WeaponDef` | `id`, `family`, `nameKey`, `descriptionKey`, `targeting`, `damageSplit: DamageShare[]`, `levels: WeaponLevelDef[]` (`damage`, `attackInterval`, `modifiers?`), `tags` | Die Kategorie wird aus der Familie (Kanon) abgeleitet, nicht doppelt gespeichert. |
| `AbilityDef` | Discriminated Union über `category`: `SpellDef` (`'spell'`, `school`), `TechniqueDef` (`'technique'`), `NeutralPassiveDef` (`'neutral'`, nur `activation: 'class_passive'`); gemeinsam: `id`, `nameKey`, `descriptionKey`, `activation`, `damageTypes`, `levels` (`damage`, `cooldown`, `cost?: { resource, amount }`), `tags` | Bildet die Kanon-Definition „aktive Magie“ direkt im Typ ab. |
| `EnemyDef` | `id`, `role`, `nameKey`, `baseHealth`, `contactDamage`, `moveSpeed`, `radius`, `essenceValue`, `resistances?`, `tags` | |
| `RegionDef` | `id`, `order`, `nameKey`, `descriptionKey`, `bossId`, `worldWidth`, `worldHeight`, `healthMultiplier`, `damageMultiplier`, `densityMultiplier`, `enemyIds` | |
| `AttributeModifier` | `attribute`, `mode: 'add' \| 'multiply'`, `value` | Die Verrechnungsformel legt `COMBAT_SYSTEM.md` fest. |

**Erweiterung:** Spezialisten (Waffen, Magie, Gegner, Klassen, Progression, Verderbnis) beantragen neue Felder und neue Definitionstypen (z. B. `EffectDef` als gemeinsame Effekt-Bausteine, `RelicDef`, `PassiveDef`, `CorruptionBoonDef` mit den Feldern aus `CORRUPTION_SYSTEM.md` 13, `StatusEffectDef`) beim Software Architect. Der legt sie in `shared/content` an, ergänzt die Validierung und dokumentiert sie hier. Schemas und Reihenfolge für M2/M3: **17.6**.

### 10.4 ContentBundle und Registry

- `src/data/index.ts` exportiert `contentBundle: ContentBundle` mit den Schlüsseln `attribute`, `class`, `weapon`, `ability`, `enemy`, `region` (je ein `readonly`-Array). Daten nutzen `satisfies`, damit sie geprüft werden und trotzdem genau typisiert bleiben.
- `createRegistry(bundle) → ContentRegistry` mit `get(kind, id)` (wirft bei unbekannter ID, nach der Validierung ein Programmierfehler), `find(kind, id)` (für unsichere IDs aus Speicherstand oder URL), `has`, `all(kind)`. Die Registry wird **einmal** beim Start gebaut und an React (Props/Context in der App) und Phaser (`CreateGameOptions.content`) übergeben. Es gibt kein globales Singleton.

### 10.5 Validierung beim Start

`validateContent(bundle) → ValidationReport` **wirft nie**, auch nicht bei Daten, die nicht durch den Compiler gingen (später z. B. JSON):

- Jeder Wert eines Union-Typs (Pfad, Waffenfamilie, Schule, Schadensart, Auslöseart, Kategorie, Gegnerrolle, Boss, Zielverhalten, Kostenressource, Attribut, Modifikator-Modus, Tag) wird zur Laufzeit gegen die Kanon-Liste geprüft, bevor er als Schlüssel einer Kanon-Tabelle dient (`isOneOf`, `lookupCanon`, `checkOneOf` in `content/validation.ts`). Unbekannte Werte ergeben den Fehler `invalid_value`. Regeln, die einen gültigen Wert voraussetzen (z. B. Pfadregeln bei unbekanntem Pfad), werden dann übersprungen, statt Folgefehler zu erzeugen.
- Jede Definition wird einzeln in `guardStructure` geprüft. Hat sie eine falsche Form (fehlendes Array, `null`-Eintrag), entsteht **ein** Fehler `invalid_structure` für diese Definition, und die übrigen Definitionen werden weiter geprüft. Ist eine Inhaltsart selbst kein Array, meldet die Validierung das als `invalid_structure` und bricht ab.
- Referenzsuchen (Startwaffe, Fähigkeiten, Gegner einer Region) sind null-sicher. Ein kaputter Eintrag erzeugt keine Fehler bei anderen Definitionen.

Geprüft wird außerdem, was der Compiler nicht prüfen kann:

- IDs im snake_case-Format, eindeutig pro Art; Kanon-Arten (Attribut, Klasse, Region) nur mit Kanon-IDs;
- jedes Kanon-Attribut definiert, `cap ≥ base`;
- Zahlenbereiche (endlich, ≥ 0 bzw. > 0, Stufenanzahl 1 … Kanon-Maximum);
- Waffen: Schadensanteile > 0, Summe = 1, keine doppelten Arten; magische Waffen ohne `physical`, Hybridwaffen mit `physical` plus mindestens einer weiteren Art;
- Fähigkeiten: Zauber mit Tags `spell` und Schul-Tag; Techniken mit `technique`, ohne Schul-Tag und nur mit `physical`/`radiant`; Beschwörungen nur als Zauber; Schadensarten passend zur Schule (Warnung);
- Gegner: keine Immunität gegen `radiant`;
- Klassen: Pfad laut Kanon, Startwaffe existiert und ihre Familie ist für den Pfad erlaubt, Klassenfähigkeit bzw. Ultimate existieren, haben die richtige Auslöseart und eine für den Pfad erlaubte Kategorie und Schule, Arcane/Union haben eine Primärschule, Beschwörungen nur Arcane, Gefährten nur Steel;
- Regionen: Boss und Reihenfolge laut Kanon, referenzierte Gegner existieren;
- alle Tags gültig (doppelte Tags: Warnung).

Ablauf: `app/contentBootstrap.ts` ruft `validateContent` auf. Bei Fehlern gibt es kein Spiel, sondern den Fehlerbildschirm (Abschnitt 11). Warnungen gehen in der Entwicklung an `console.warn`. Zusätzlich prüft der Test `tests/data/contentBundle.test.ts`, dass die echten Daten **0 Fehler** haben. Fehlerhafte Daten erreichen so nie einen Build.

### 10.6 Zustände und Besitz

| Zustand | Typ | Schreiber | Lebensdauer | Gespeichert | Weg zur anderen Seite |
|---|---|---|---|---|---|
| **RunState** | `RunState` (veränderlich, Hot Path) | nur Phaser | ein Run | nie | Schnappschüsse `hudUpdated`, `runEnded` |
| **MetaState** | `MetaState` (readonly) | nur React-App | dauerhaft | ja (Speicherstand) | Phaser erhält, was ein Run braucht, über `RunSetup` (ab M2 erweitert um aufgelöste Meta-Boni) |
| **Settings** | `Settings` (readonly) | nur React-App | dauerhaft | ja (eigener Schlüssel) | `CreateGameOptions.settings`, danach `settingsChanged` |
| **Bildschirm** | `AppState` | nur React-App | Sitzung | nein | Befehle |

Run-Ergebnisse (Lichtscherben usw.) verrechnet ab M2 die React-App aus `RunSummary` in den MetaState. Phaser schreibt nie in den MetaState.

### 10.7 Speicherstand (M1: nur Konzept und Schnittstelle)

Datei: `src/shared/state/saveGame.ts`.

- `localStorage`-Schlüssel: `abyss.save` (MetaState) und `abyss.settings` (Settings), getrennt, damit kaputte Einstellungen nie den Fortschritt gefährden.
- Jeder Wert steckt in einem **Umschlag** `SaveEnvelope<T> { version, savedAt, data }`. `CURRENT_SAVE_VERSION = 1`.
- **Laden:** JSON parsen → Version prüfen → Migrationen `SaveMigration { fromVersion, migrate(unknown) }` nacheinander anwenden (v1 → v2 → …) → Struktur validieren → erst danach typisiert. Fehler sind `SaveError` mit Code (`not_found`, `parse_failed`, `invalid_data`, `unsupported_version`, `storage_unavailable`, `quota_exceeded`). Laden wirft nie, sondern liefert `Result`.
- Ein unlesbarer Speicherstand wird **nie stillschweigend überschrieben**: Er wird unter `abyss.save.corrupt-<Zeitstempel>` gesichert, und der Spieler wird informiert.
- **Port:** `PersistentStore<T> { load(), save(value), clear() }`. Implementierungen: `localStorage` (Browser) und In-Memory (Tests). Umsetzung ab M2 durch den Roguelite & Progression Specialist (Inhalt des MetaState und Migrationen) und den Web & Platform Engineer (Storage-Adapter).
- In M1 leben MetaState und Settings nur im Speicher.

---

## 11. Fehlerbehandlung

### 11.1 Grundregeln

- **Keine verschluckten Fehler.** Jeder `catch` macht genau eines: behandeln mit sichtbarem Rückfallverhalten, als `ErrorReport` melden oder weiterwerfen. Leere `catch`-Blöcke sind verboten (ESLint `no-empty`).
- Erwartbare Fehler an Systemgrenzen (Speicherstand, Laden, Validierung) sind `Result`-Werte. Unerwartete Fehler sind Exceptions.
- Alle Fehler werden mit `toErrorReport(error, source, isFatal)` (`shared/errors`) in einen `ErrorReport` umgewandelt.
- Protokoll: `console.error` für Fehler, `console.warn` für Warnungen. Andere `console`-Aufrufe sind verboten.

### 11.2 Fehlerquellen und Behandlung

| Quelle | Erkennung | Fatal? | Ergebnis |
|---|---|---|---|
| React-Renderfehler | `app/ErrorBoundary.tsx` (Klassenkomponente, `componentDidCatch`) um den gesamten Bildschirm-Baum | ja | `ErrorScreen` |
| Inhaltsvalidierung | `contentBootstrap` → `ValidationReport.isValid === false` | ja | `ErrorScreen`; in der Entwicklung mit allen Meldungen (`formatValidationReport`), in Production nur Anzahl und Hinweis |
| Phaser-Startfehler (`import('@/game')`, `createGame`) | `gameHost` → `onError` | ja | `ErrorScreen` |
| Asset-Ladefehler | `PreloadScene` (`loaderror`) → `gameError { kind: 'asset_load', assetKey, isFatal }` | Pflicht-Asset: ja, optionales Asset (z. B. Audio): nein | fatal → `ErrorScreen`, sonst `console.warn` und Platzhalter |
| Fehler in Szenen-`create` | Szene fängt ihn → `gameError { kind: 'scene', sceneKey, isFatal: true }` | ja | `ErrorScreen` |
| WebGL-Kontextverlust (Entscheidung A4) | `BootScene` registriert `contextlost`: Run pausieren (`focus_lost`, `resumeGame` wird bis zur Wiederherstellung ignoriert), `gameError { kind: 'webgl_context_lost', isFatal: false }`, Zeitgeber `WEBGL_CONTEXT_RESTORE_TIMEOUT_MS` (5 s Echtzeit). Bei `contextrestored`: Laufzeit-Texturen und Boden-RenderTexture neu erzeugen (17.2 Punkt 6), Run bleibt pausiert. Ohne Wiederherstellung: gleicher Fehler mit `isFatal: true` | erst nach 5 s ohne Wiederherstellung | bis dahin Pausenmenü; danach `ErrorScreen` (Neu laden) |
| Fehler im Game Loop (`update`) | nicht abgefangen (kein try/catch im Hot Path) → `window` `error` | ja | `ErrorScreen` |
| Fehler in Bus-Handlern | Bus fängt ihn, ruft die übrigen Handler auf und wirft asynchron weiter → `window` `error` | ja | `ErrorScreen` |
| Unbehandelte Promises | `window` `unhandledrejection` | ja | `ErrorScreen` |
| Speicherstand (ab M2) | `Result` mit `SaveError` | nein | Hinweis in der UI, Sicherung der kaputten Daten |

- **Globale Handler** (`app/globalErrorHandlers.ts`): `window.addEventListener('error' | 'unhandledrejection')`, installiert in `main.tsx` vor dem ersten Render. Sie leiten an den App-Zustand weiter (Aktion „fatalError“) und protokollieren mit `console.error`. Sie geben eine Abmeldefunktion zurück (für Tests).
- **Fehlerbildschirm:** Er zeigt eine verständliche Meldung (Deutsch, aus `uiText`), einen Knopf „Neu laden“ (`window.location.reload()`) und in der Entwicklung die Details (Stack, Validierungsliste). Der `GameContainer` ist dann ausgehängt, die Phaser-Instanz ist zerstört.
- Mehrere Fehler nacheinander: Der erste fatale Fehler bleibt angezeigt, weitere werden nur protokolliert.
- **WebGL-Kontextverlust (A4):** Browser verwerfen den Kontext bei GPU-Reset, Treiberwechsel oder Speicherdruck und geben ihn meist nach kurzer Zeit zurück. Phaser lädt Atlas-Texturen danach selbst neu; nur Laufzeit-Texturen und RenderTextures sind leer. Ein sofortiger Fehlerbildschirm würde den Run grundlos beenden. Darum ist der Verlust erst nach 5 s ohne `contextrestored` fatal. Umsetzung in `BootScene`/`GameScene` (gameplay-developer).

---

## 12. Teststrategie

### 12.1 Konvention

- **Alle Tests liegen in `tests/`** und spiegeln die Struktur von `src/` (z. B. `src/shared/events/eventBus.ts` → `tests/shared/events/eventBus.test.ts`). Es gibt keine Tests neben dem Code.
- Endungen: `*.test.ts` (Logik) und `*.test.tsx` (Komponenten).
- Keine Vitest-Globals: `import { describe, it, expect, vi } from 'vitest'`.
- **Umgebung (Entscheidung, Korrekturrunde M1):** zwei Vitest-Projekte in `vitest.config.ts` (`test.projects`), statt Kommentaren in einzelnen Testdateien:
  - **`logic`** – `environment: 'node'`, ohne RTL-Setup, für `tests/shared/**`, `tests/game/**`, `tests/data/**` und `tests/architecture/**`. Diese Tests dürfen kein DOM (`document`, `window`, RTL) nutzen; was DOM braucht, gehört nach `tests/{app,bridge,ui}`.
  - **`dom`** – `environment: 'jsdom'`, `setupFiles: ['./tests/setup.ts']`, für `tests/app/**`, `tests/bridge/**` und `tests/ui/**`.
  - Begründung: Gemessen liefen alle 214 Logiktests (18 Dateien) unverändert in der Node-Umgebung grün, in ~5 s. Die jsdom-Initialisierung pro Datei war der Hauptanteil der ~47 s Gesamtlaufzeit. Die Zuordnung per Ordner kann nicht vergessen werden, und Testdateien bleiben unverändert.
  - Es kommt kein `@types/node` hinzu: Die Logiktests importieren keine Node-Module, und die Typprüfung bleibt bei `lib: DOM` (die Typen gelten unabhängig von der Laufzeitumgebung). `queueMicrotask` und Timer gibt es in beiden Umgebungen.
  - Umsetzung: qa-test-engineer (nur `vitest.config.ts`, keine Änderung an Testdateien nötig).
- `tests/setup.ts`: `afterEach(cleanup)` von RTL (nötig ohne Globals) und das Zurücksetzen von Fake-Timern und Mocks.
- **Phaser wird in Tests nie importiert.** Bridge- und App-Tests mocken `@/game` (`vi.mock`). Phaser-Szenen werden in M1 manuell geprüft (E2E folgt später). Was testbar sein soll, gehört deshalb in `game/systems/` (ohne Phaser).
- **Determinismus:** Zufall nur über `createRng(seed)`, Zeit über Fake-Timer bzw. injizierte `delta`-Werte.
- Testnamen beschreiben Verhalten auf Englisch (`'calls createGame once under StrictMode'`).

### 12.2 Tests in Milestone 1

| Bereich | Testdatei(en) | Prüft | Besitzer |
|---|---|---|---|
| Event-Bus | `tests/shared/events/eventBus.test.ts` | on/emit/off/once, Unsubscribe idempotent, Entfernen während `emit`, verschachteltes `emit` mit `once`, Fehlerisolation mit `onListenerError`, `listenerCount`, `clear` | qa-test-engineer |
| Rng | `tests/shared/utils/rng.test.ts` | gleiche Sequenz bei gleichem Seed, Fortsetzen über `state`, Bereiche von `nextInt`, `pick` mit leerer Liste | qa-test-engineer |
| Validierung | `tests/shared/content/validateContent.test.ts` | gültiges Minimal-Bundle; je Regel aus 10.5 mindestens ein Negativfall | qa-test-engineer |
| Registry | `tests/shared/content/registry.test.ts` | get/find/has/all, Fehler bei unbekannter ID und bei Duplikaten | qa-test-engineer |
| Fehler-Normalisierung | `tests/shared/errors/errorReport.test.ts` | Error, String, beliebige Werte | qa-test-engineer |
| Echte Inhalte | `tests/data/contentBundle.test.ts` | `validateContent(contentBundle)` ohne Fehler | qa-test-engineer |
| Architektur | `tests/architecture/importBoundaries.test.ts` | Importtabelle 4.1 | qa-test-engineer |
| Game-Host / Container | `tests/bridge/GameContainer.test.tsx` | Kriterien aus 7.3, Fehler beim Laden → `onError` | qa-test-engineer |
| Bridge-Hooks | `tests/bridge/hooks.test.tsx` | Abonnieren, Aktualisieren, Abmelden beim Unmount, stabile Befehlsreferenz | qa-test-engineer |
| App | `tests/app/appState.test.ts`, `tests/app/App.test.tsx`, `tests/app/ErrorBoundary.test.tsx` | Übergänge aus 8.1 (Reducer), Start sendet `startRun`, `runEnded` → Hauptmenü, fataler `gameError` → Fehlerbildschirm, Renderfehler → Fehlerbildschirm | qa-test-engineer |
| UI-Komponenten | `tests/ui/**` | Hauptmenü (Start deaktiviert bis bereit), Pausenmenü (Callbacks, Esc), Einstellungen (onChange), HUD (zeigt Schnappschuss), Fehlerbildschirm | ui-ux-designer |
| Spiellogik | `tests/game/systems/**` | reine Systeme, z. B. HUD-Drosselung (≤ 10 Hz, nur bei Änderung), Bewegungsvektor (Diagonale normalisiert), FPS-Mittelung | gameplay-developer |

Abnahme (CLAUDE.md): `npm run typecheck`, `npm run lint`, `npm run test` und `npm run build` sind grün, bevor ein Arbeitspaket als fertig gilt.

---

## 13. Performance-Grundregeln und Budgets

### 13.1 Regeln (ab der ersten Zeile)

1. **Keine Allokationen pro Frame** in `update()` und in Systemen des Hot Paths: keine neuen Arrays, Objekte, Closures oder Vektoren. Arbeitsobjekte werden wiederverwendet (z. B. ein `Phaser.Math.Vector2` pro System). Kein `map`/`filter`/Spread im Hot Path.
2. **Pooling** für alles, was häufig entsteht und vergeht: Gegner, Projektile, Pickups, Schadenszahlen, Partikel (`group.get()`, `setActive(false).setVisible(false)`).
3. **Kollisionen** nur zwischen Gruppen (`physics.add.overlap(groupA, groupB)`), nie pro Objekt. Bei Bedarf ein Spatial Grid (Entscheidung des Performance Engineers).
4. **Zeit** für Spiellogik nur über die `GameClock` (17.4: Zeitfaktor, Hit-Stop, Pause), nie `setTimeout`/`setInterval` im Spiel. `this.time`/Tweens nur für rein visuelle Effekte. Ausnahme: der Planungs-Takt der Audio-Schicht (17.3).
5. **React rendert nicht im Spieltakt:** HUD höchstens 10 Hz (Abschnitt 9.2). Das HUD abonniert nur die Events, die es anzeigt.
6. **Menüs:** Der Loop schläft (6.4).
7. **Assets:** Texture-Atlanten, wenige Texturwechsel; Phaser liegt durch den dynamischen Import im eigenen Chunk.
8. **Erst messen, dann optimieren.** FPS-/Perf-Anzeige über `?debug=1` oder `showFps`; Stresstest über `?stress=N` (nur in der Entwicklung).

### 13.2 Budgets (M2, übernommen aus `PERFORMANCE_REVIEW_M1.md` 5, bereinigt nach PERF O1/P-L1)

Referenzgerät: Laptop mit integrierter GPU (Klasse Radeon Vega/680M bzw. Iris Xe), aktueller Chrome, 60 Hz. Zielszenario: Minute 8–10, 300 Gegner, Flächenbuild, Verderbnisstufe 4. Endgültige Werte legt der performance-engineer nach der Messung auf dem Referenz-Laptop fest (PERF O6). Bei Widerspruch zu anderen Dokumenten gilt diese Tabelle.

| Messgröße | Budget |
|---|---|
| Bildrate | 60 FPS; p95 Frame ≤ 17,5 ms, p99 ≤ 20 ms; höchstens 1 Frame > 33 ms pro Minute |
| Frame-Zeit | ≤ 16,7 ms gesamt; Simulation ≤ 4 ms + Arcade-Physik/Kollisionen ≤ 3 ms (zusammen ≤ 7 ms, ersetzt „Spiel-Logik ≤ 6 ms“); Render-Übergabe ≤ 3 ms, ≤ 40 Draw Calls, ≤ 8 Texturwechsel; React/DOM im Mittel ≤ 0,3 ms; Audio-Hauptthread im Mittel ≤ 0,5 ms (Spitze ≤ 1,0 ms); Reserve ≥ 5 ms |
| Menü / Pause | ≤ 2 ms CPU pro Sekunde im Menü (Loop schläft), ≤ 10 ms/s in Pause und Dialogen |
| Gegner | **300** hart (Kanon 2.2) = 280 normale + 20 reserviert (Elites, Wächter, Abgrundbote, Boss, Adds); Boss-Adds ≤ 16 |
| Projektile | gegnerische ≤ **200** (≤ 3 pro Gegner), Spieler inkl. Verbündete ≤ **250** (vorläufig); ersetzt „Projektile ≤ 400“ |
| Arcade-Bodies dynamisch | ≤ 800 |
| Pickups | ≤ 500; darüber verschmelzen Essenz-Kugeln |
| Telegraphs / Gegnerzonen / Todeseffekte | ≤ 64 / ≤ 40 / ≤ 40 |
| Partikel gesamt | **≤ 1200** (200 Gegner-Gefahren reserviert, 600 Spieler, 250 Treffer/Tode, 150 Umgebung); Emitter ≤ 40; ersetzt 1500 |
| Licht-Sprites / Vollbild-Ebenen | ≤ 48 / ≤ 3 |
| Schadenszahlen sichtbar | **≤ 50**, Zusammenfassen 150 ms; ersetzt 60 |
| Offscreen-Gegner | keine Animation, KI ≤ 10 Hz außerhalb 1,2 × Bildschirm |
| Audio (Synthese, AUDIO 8.9; ersetzt das Speicherbudget 120 MB) | Renderthread-Auslastung Mittel ≤ 35 %, Spitze ≤ 60 %, keine Aussetzer; Stimmen: Musik ≤ 24, Ambiente/Verderbnis ≤ 10, SFX ≤ 40 (davon ≤ 12 live, 4 P0 + 6 P1 reserviert), UI ≤ 4; neue SFX-Stimmen ≤ 12 pro Frame; Quellknoten ≤ 160; neue Knoten ≤ 60 pro Frame; Hall ≤ 2; Vorrendern ≤ 1,5 s und ≤ 2 ms pro Frame; vorgerenderte Puffer ≤ 32 MB |
| HUD / Events | `hudUpdated` ≤ 10 Hz nur bei Änderung; `perfStatsUpdated` ≤ 2 Hz nur Debug; React-Commits und Layouts je ≤ 10/s; `regionBeat`/`bossBeat` ≤ 2 Hz |
| Speicher | JS-Heap im Run ≤ 150 MB; GPU-Texturen ≤ 96 MB (≤ 6 Atlasseiten 2048²); Tab ≤ 600 MB; Heap nach GC über 5 Runs ±10 %, über 20 Runs ohne Anstieg; Bus-Handler, DOM-Knoten, Listener nach jedem Run gleich |
| GC | keine Pause > 5 ms; Allokationsrate im Run ≤ 200 KB/s |
| Bundle / Laden | Einstieg ≤ 120 KB gzip; CSS ≤ 20 KB; Spiel-Chunk ≤ 380 KB; erster Download ohne Atlanten ≤ 500 KB; Assets beim Start ≤ 5 MB, je Region ≤ 12 MB, je Boss ≤ 5 MB (Ton-Anteile entfallen durch Q16; der performance-engineer präzisiert die reinen Atlas-Werte); Hauptmenü ≤ 2 s, `gameReady` ≤ 4 s, Run-Start ≤ 1 s |

**Messbarkeit (PERF O2 / P-M2):** `PerfStats` erhält mit M2 das Feld `maxFrameTimeMs` (größte **ungeglättete** Frame-Zeit aus `game.loop.rawDelta` im Meldefenster). `frameTimeMs` wird ebenfalls aus `rawDelta` gemittelt. Event-Map-Änderung durch den software-architect zu Beginn von M2 zusammen mit der Umsetzung (gameplay-developer: `perfSampler`, ui-ux-designer: Anzeige), damit Typprüfung und Tests in einem Schritt grün bleiben. Dazu kommen Zähler für Audio-Stimmen im Perf-Panel.

M1-Messpunkt: Stresstest mit 300 Platzhalter-Gegnern (`?stress=300`) in der Platzhalter-Spielwelt, gemessen und berichtet vom Performance Engineer.

---

## 14. Build, Skripte, Konfiguration, Browserziele

### 14.1 Skripte (`package.json`)

| Skript | Befehl | Zweck |
|---|---|---|
| `dev` | `vite` | Dev-Server mit HMR |
| `build` | `tsc -b && vite build` | Typprüfung, danach Production-Build nach `dist/` |
| `preview` | `vite preview` | Production-Build lokal prüfen |
| `test` | `vitest run` | alle Tests einmal (CI/Abnahme) |
| `test:watch` | `vitest` | Tests im Watch-Modus |
| `typecheck` | `tsc -b` | nur Typprüfung (alle Projekte inkl. Tests und Konfiguration) |
| `lint` | `eslint .` | Linting inkl. Schichtregeln |

### 14.2 TypeScript-Konfiguration (Vorgaben für den Web & Platform Engineer)

- Projekt-Referenzen: `tsconfig.json` (nur `references`), `tsconfig.app.json` (`src`, `tests`), `tsconfig.node.json` (`vite.config.ts`, `vitest.config.ts`).
- Pflichtoptionen: `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true` (keine `enum`, keine Parameter-Properties, keine `namespace`), `noEmit: true`, `skipLibCheck: true`, `moduleResolution: "bundler"`, `module: "esnext"`, `target`/`lib`: ES2022 + DOM + DOM.Iterable, `jsx: "react-jsx"`, `types: ["vite/client"]` für die App.
- Kein `any`, kein `@ts-ignore`. `@ts-expect-error` nur mit Begründung im Kommentar.
- Die Schnittstellendateien in `src/shared` sind mit genau diesen Optionen geprüft (siehe Bericht).

### 14.3 Vite

- Minimal: `@vitejs/plugin-react`, Alias `@`, `base: './'` (lauffähig in Unterordnern und auf statischen Hosts).
- Kein manuelles Chunking nötig: `import('@/game')` trennt Phaser automatisch ab. `build.chunkSizeWarningLimit` darf für den Phaser-Chunk angehoben werden, die Begründung steht im Kommentar.
- Umgebungsvariablen: in M1 keine. Später nur mit `VITE_`-Präfix und ohne Geheimnisse. `import.meta.env.DEV` steuert Debug-Funktionen.

### 14.4 Assets

- Spiel-Assets liegen unter `public/assets/<bereich>/` und werden ausschließlich von Phaser über das Manifest geladen (Pfade relativ, ohne führenden `/`, wegen `base: './'`).
- UI-Grafiken (falls nötig) werden in React-Komponenten importiert (`import url from './x.svg'`).
- In M1 gibt es keine externen Assets. Platzhaltergrafiken werden zur Laufzeit erzeugt.
- Ab M2 entstehen alle Grafiken aus Code und Daten (Q1): Atlanten werden zur Build-Zeit mit `npm run art:build` erzeugt und eingecheckt (17.2). Ton entsteht zur Laufzeit, es gibt keine Audiodateien (Q16, 17.3). Fremde Assets nur mit Zustimmung des Projektinhabers (Ausnahme: OFL-Schriften, DECISIONS 5.1).

### 14.5 Browserziele

- Aktuelle Versionen von Chrome, Edge und Firefox (Desktop). Safari nur ohne Mehraufwand. Keine Mobilgeräte.
- Build-Ziel: Vite-Standard (`baseline-widely-available`). Keine Polyfills.
- WebGL 2 bevorzugt, Canvas-Rückfall durch `Phaser.AUTO`.
- Mindestauflösung 1280 × 720.

---

## 15. Milestone-1-Dateizuständigkeiten

Jede Datei und jeder Ordner hat in M1 **genau einen** Besitzer. Andere Agenten ändern sie nicht. Benötigte Änderungen laufen über den Project Director an den Besitzer.

### 15.1 Tabelle

| Datei / Ordner | Besitzer | Inhalt |
|---|---|---|
| `docs/TECHNICAL_ARCHITECTURE.md` | software-architect | dieses Dokument |
| `src/shared/canon/*.ts` | software-architect | Kanon-IDs und -Regeltabellen |
| `src/shared/content/*.ts` | software-architect | Definitionen, IDs, Bundle, Registry, Validierung |
| `src/shared/events/*.ts` | software-architect | EventBus, Event-Map |
| `src/shared/state/*.ts` | software-architect | RunState, MetaState, Settings, Speicherstand-Schnittstelle |
| `src/shared/contracts/*.ts` | software-architect | Vertrag `createGame` / `GameHandle` |
| `src/shared/errors/*.ts` | software-architect | ErrorReport, `toErrorReport` |
| `src/shared/utils/*.ts` | software-architect | Result, assertNever, Rng |
| `package.json`, `package-lock.json` | web-platform-engineer | Pakete aus 2.2, Skripte aus 14.1, `engines` |
| `index.html` | web-platform-engineer | `#root`, Titel, Viewport |
| `vite.config.ts` | web-platform-engineer | Plugin, Alias, `base` |
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | web-platform-engineer | nach 14.2 |
| `eslint.config.js` | web-platform-engineer | Basisregeln und Schichtregeln aus 4.3 |
| `.editorconfig` | web-platform-engineer | Grundformat |
| `src/main.tsx`, `src/vite-env.d.ts` | web-platform-engineer | Einstieg |
| `src/app/App.tsx` | web-platform-engineer | Stage-Layout, Bildschirm-Routing, Verdrahtung |
| `src/app/appState.ts` | web-platform-engineer | `AppScreen`, `AppState`, Reducer |
| `src/app/ErrorBoundary.tsx` | web-platform-engineer | React-Fehlergrenze |
| `src/app/globalErrorHandlers.ts` | web-platform-engineer | `window` `error`/`unhandledrejection` |
| `src/app/contentBootstrap.ts` | web-platform-engineer | Validierung und Registry beim Start |
| `src/bridge/gameBus.ts` | web-platform-engineer | die eine Bus-Instanz |
| `src/bridge/gameHost.ts` | web-platform-engineer | acquire/release, StrictMode-Schutz, HMR |
| `src/bridge/debugOptions.ts` | web-platform-engineer | `?debug`, `?stress` (nur DEV) |
| `src/bridge/GameContainer.tsx` | web-platform-engineer | **Game-Container-Komponente** |
| `src/bridge/useGameEvent.ts`, `src/bridge/useLatestGameEvent.ts`, `src/bridge/useGameCommands.ts`, `src/bridge/index.ts` | web-platform-engineer | **Bridge-Hooks** |
| `src/ui/screens/MainMenuScreen.tsx`, `SettingsScreen.tsx`, `ErrorScreen.tsx` | ui-ux-designer | Bildschirme |
| `src/ui/hud/Hud.tsx` | ui-ux-designer | HUD inkl. Debug-Perf-Anzeige |
| `src/ui/overlays/PauseMenu.tsx` | ui-ux-designer | Pausenmenü |
| `src/ui/components/Button.tsx` | ui-ux-designer | Basis-Knopf |
| `src/ui/text/uiText.ts` | ui-ux-designer | UI-Texte |
| `src/ui/styles/global.css` | ui-ux-designer | Reset, Stage-Layout-Klassen |
| `src/ui/styles/tokens.css` | ui-ux-designer (M1, vorläufig) | Design-Tokens nach `ART_DIRECTION.md`; Übergabe an art-director siehe 16 |
| `tests/ui/**` | ui-ux-designer | Komponententests der UI |
| `src/game/index.ts`, `src/game/createGame.ts`, `src/game/config.ts` | gameplay-developer | Einstieg, Phaser-Konfiguration |
| `src/game/core/**` (`gameContext.ts`, `commandRouter.ts`, `runController.ts`, `sceneKeys.ts`, `gameErrors.ts`) | gameplay-developer | Kontext, Befehle → Szenen, Run-Steuerung, Fehlermeldungen |
| `src/game/scenes/**` (`BootScene.ts`, `PreloadScene.ts`, `GameScene.ts`, `gameInput.ts`) | gameplay-developer | Szenen aus 6.3; `gameInput.ts` = Tastenobjekte der GameScene → reiner `MoveInput` (camelCase, da Funktions-/Typdatei) |
| `src/game/objects/**` | gameplay-developer | Spieler-Platzhalter, Stresstest-Gegner |
| `src/game/systems/**` | gameplay-developer | reine Logik (HUD-Reporter, Bewegung, Perf-Sampler) |
| `src/game/assets/**` (`assetManifest.ts`, `placeholderTextures.ts`) | gameplay-developer | Asset-Keys, Manifest, Platzhalter-Texturen |
| `src/data/index.ts`, `attributes.ts`, `classes.ts`, `weapons.ts`, `abilities.ts`, `enemies.ts`, `regions.ts`, `player.ts` | gameplay-developer (M1, Platzhalter) | Minimalinhalte: alle 20 Attribute (Kanon 8.3), **die drei Startklassen** `warrior`, `elementalist`, `magic_swordsman` (Kanon 8.13) mit **je einer** pfadgültigen Platzhalter-Startwaffe, Region `lost_forest`, ein Stresstest-Gegner, technische Spielerkonstanten (Grundtempo px/s, Radius). Bestätigt: Alle drei Startklassen sind sinnvoll, weil die Validierung so die Pfadregeln aller drei Pfade an echten Daten prüft. Der Run-Start nutzt in M1 weiter fest `warrior` (8.1). Übergabe an die Spezialisten siehe 16 |
| `public/assets/` | gameplay-developer | in M1 leer (`.gitkeep`) |
| `tests/game/**` | gameplay-developer | Tests reiner Spiellogik |
| `vitest.config.ts` | qa-test-engineer | `mergeConfig` mit `vite.config.ts`; zwei Projekte `logic` (node) und `dom` (jsdom + `setupFiles`) nach 12.1; Tests nur aus `tests/**/*.test.{ts,tsx}` |
| `tests/setup.ts` | qa-test-engineer | RTL-Cleanup, Mock-Reset |
| `tests/shared/**`, `tests/data/**`, `tests/bridge/**`, `tests/app/**`, `tests/architecture/**` | qa-test-engineer | Tests aus 12.2 |
| `README.md` | technical-documentation | Voraussetzungen (Node ≥ 22.13), Installation, Skripte, Ordnerüberblick (Verweis auf dieses Dokument) |
| `CHANGELOG.md` | technical-documentation | Eintrag Milestone 1 |
| `docs/README.md` | technical-documentation | Doku-Index aktualisieren |

### 15.2 Reihenfolge und Abhängigkeiten

1. **software-architect** – Schnittstellen und dieses Dokument (erledigt).
2. **web-platform-engineer** – Projektgerüst: `package.json`, Installation, `tsconfig*`, `vite.config.ts`, `eslint.config.js`, `index.html`, `main.tsx`; danach `npm run typecheck` und `npm run lint` über `src/shared`.
3. **parallel**, sobald Schritt 2 steht (Dateimengen überschneiden sich nicht):
   - web-platform-engineer: `src/app/**`, `src/bridge/**`;
   - gameplay-developer: `src/game/**`, `src/data/**`, `tests/game/**`;
   - ui-ux-designer: `src/ui/**`, `tests/ui/**` (gegen die Props-Verträge aus 5.3 und die Hooks aus 5.4).
4. **qa-test-engineer** – `vitest.config.ts`, `tests/setup.ts` (kann schon nach Schritt 2 beginnen), danach Tests aus 12.2 und die Abnahme.
5. **performance-engineer** – Messung des Stresstests, Budgetvorschläge an den software-architect (kein Dateibesitz).
6. **technical-documentation** – README, CHANGELOG, Doku-Index.

Abgestimmte Schnittstellen zwischen den parallelen Paketen: Event-Map (9.3), `CreateGame` (7), Props-Verträge (5.3), Hooks (5.4), `ContentBundle` (10.4). Wer davon abweichen muss, meldet das über den Project Director an den software-architect.

---

## 16. Änderungsprozess und offene Punkte

### 16.1 Änderungsprozess

- **Neue Events, neue Kerntypen, neue Definitionsfelder, neue Ordner, neue Pakete:** Antrag mit Fundstelle, Zweck und Vorschlag über den Project Director an den software-architect. Erst Dokumentation hier, dann Umsetzung in `src/shared`, dann Nutzung.
- **Kanon-Listen** in `src/shared/canon` werden nur nach einer Kanon-Änderung im `GAME_DESIGN.md` angepasst. Neue Tags der Kategorien „Waffenfamilie“ und „Form“ (Kanon 8.11) meldet der Spezialist mit Verweis auf sein Dokument.
- Jede Änderung einer Schnittstelle wird allen betroffenen Agenten über den Project Director mitgeteilt.

### 16.2 Offene Punkte

Stand 2026-12-04. Status: **erledigt**, **entschieden** (Umsetzung im genannten Milestone) oder **offen**.

| # | Punkt | Status |
|---|---|---|
| T1 | Design-Tokens: Besitz von `src/ui/styles/tokens.css` | **M2:** Übergabe an art-director (project-director). Farb-Tokens leiten sich aus `src/data/art/palette.json` ab (17.2) |
| T2 | `src/data/*` dateiweise an die Spezialisten | **M2**, in der Reihenfolge von 17.6: `attributes.ts`/`weapons.ts` → combat-weapon-specialist, `abilities.ts` → magic-ability-specialist, `classes.ts` → class-system-specialist, `enemies.ts`/`regions.ts` (+ Boss) → enemy-boss-designer, Passive/Relikte → roguelite-progression-specialist, `data/audio/**` → audio-designer, `data/art/**` → art-director. **M3:** Verderbnis-Daten → game-designer bzw. zuständiger Spezialist. Bestätigung in `AGENT_RESPONSIBILITIES.md` durch den project-director |
| T3 | Besitz der Tests in `tests/ui/**`, `tests/game/**` | offen beim project-director (Vorschlag: Implementierer); neu: `tests/art/**`, `tests/audio/**` analog |
| T4 | TypeScript 7 | offen, web-platform-engineer (sobald `typescript-eslint` TS 7 unterstützt) |
| T5 | Node 24 LTS | offen, web-platform-engineer; nicht nötig für die Grafik-Pipeline (17.2 läuft ab Node 22.6 mit Flag) |
| T6 | `silent_choir` in `BOSS_IDS`/`REGION_BOSS` | **erledigt** (Q3 bestätigt; Kommentar in `canon/world.ts` angepasst, ID war bereits enthalten) |
| T7 | Schemas für Effekt-Bausteine, Statuseffekte, Spielerzustände, Passive, Relikte, Verderbnis | **entschieden**, Entwurf und Reihenfolge in 17.6; Umsetzung M2 (Effekte, Status, Waffen, Fähigkeiten, Passive, Relikte, Gegner, Boss, Audio), M3 (Verderbnis, Sondergegner, Meta) |
| T8 | `vitest.config.ts` importiert `./vite.config` ohne Endung | offen, unverändert: web-platform-engineer (`allowImportingTsExtensions` in `tsconfig.node.json`) und qa-test-engineer (Import) gemeinsam |
| T9 | Strukturprüfung für Rohdaten (JSON, Speicherstand) | **entschieden:** eigener Parse-Schritt vor `validateContent`, spätestens mit dem Speichern in **M3** (17.6) |
| Q4 | Rendering des Art-Rasters | **entschieden** (17.1), Umsetzung M2 |
| Grafik | Pipeline Code/Daten → Atlanten | **entschieden** (17.2), Umsetzung M2 |
| AF7 | Phaser-Sound oder eigene Schicht | **entschieden:** eigene Schicht, `noAudio: true` (17.3) |
| P-M2 | `maxFrameTimeMs` | **entschieden** (13.2), Umsetzung zu Beginn von M2 |
| P-L1 | widersprüchliche Budgets | **erledigt** (13.2) |
| UI O10 | Klassenvorschau als Phaser-Miniszene oder vorgerendert | offen (software-architect, art-director, ui-ux-designer); Vorschlag: Animation aus dem Klassen-Atlas in einem React-Canvas ohne Phaser, Entscheidung mit der Charakterauswahl (M2/M3) |

---

## 17. Milestone-2-Architektur: Rendering, Grafik, Audio, Spielzeit, Schemas

Umsetzung der Entscheidungen aus `DECISIONS.md` (Q1, Q4, Q16, Q20–Q22, Z5, Abschnitt 4 und 6). Kanon-Konstanten dazu liegen in `src/shared/canon` (Abschnitt 10.2). Werte, die Startwerte sind (z. B. Hit-Stop 40 ms, Blutschwelle 0,35), stehen in `src/data`, nicht im Code.

### 17.1 Rendering des Art-Rasters (entschieden: DECISIONS 6 „Q4 (Rendering)“)

**Entscheidung: große Zeichenfläche in ganzzahliger Bildschirmauflösung, Sprites ×1 im Atlas, Darstellung mit 3 u pro Art-Pixel. Keine interne 640 × 360-Zeichenfläche.**

| Größe | Festlegung |
|---|---|
| Welt | Positionen, Tempo und Kollision in **u** (Kanon 8.1). Sichtfläche fest **1920 × 1080 u** (`VISIBLE_WORLD_SIZE`). |
| Art-Raster | 640 × 360 Art-Pixel, **1 Art-Pixel = 3 u** (`ART_RASTER_SIZE`, `ART_PIXEL_SIZE`, ART 2.3). Sprites liegen im Atlas in Art-Pixel-Größe (×1) und werden mit `setScale(ART_PIXEL_SIZE)` in die Welt gestellt. |
| Skalierfaktor `k` | größte ganze Zahl mit 640·k ≤ Viewport-Breite × `devicePixelRatio` und 360·k ≤ Höhe (1280 × 720 → 2, 1080p → 3, 1440p → 4, 4K → 6). Mindestens 1. |
| Zeichenfläche (Backbuffer) | **640·k × 360·k** Bildschirmpixel; Phaser `scale.mode: NONE`, Größe setzt ein kleiner Resize-Handler in `game/` (`scale.resize`). Rest des Fensters: dunkler Rand (ART 2.3). |
| Kamera | `zoom = k / 3`, damit immer genau 1920 × 1080 u sichtbar sind. Ein Art-Pixel ist damit **k Bildschirmpixel** (ganzzahlig). |
| Filter und Rundung | `pixelArt: true` (Nearest-Neighbor), `roundPixels: true` → Positionen werden auf **Bildschirmpixel** gerundet, nicht auf Art-Pixel (ART 2.3, flüssige Bewegung). Masken und Licht-Sprites erhalten pro Textur `FilterMode.LINEAR` (weiche additive Lichtebene, ART 2.1). |
| Leistungsgrenze | `render_quality` (PERF O7) deckelt `k`: `Settings.graphics.renderQuality` ∈ `'auto' \| 1 \| 2 \| 3 \| 4` (Standard `'auto'` = k ≤ `AUTO_RENDER_SCALE_CAP` 4; Deckel über `renderScaleCap()`, A3). Der Rest wird per CSS ganzzahlig vergrößert (`image-rendering: pixelated`), die Gesamtvergrößerung bleibt ganzzahlig. |
| „Bildschirm füllen“ (ART A3) | Canvas per CSS nicht ganzzahlig auf die Stage skaliert (leicht weicher). Sichtfläche bleibt 1920 × 1080 u. |

**Begründung:** Eine interne 640 × 360-Fläche rundet jede Position auf 3 u. Bei 200 u/s und 60 FPS (3,3 u pro Frame) entsteht sichtbares Zittern von Spieler und Kamera, langsame Gegner und Zugeffekte (≤ 120 u/s) springen. Das widerspricht ART 2.3. Lichtebene, gedrehte Effekte und Bitmap-Schrift würden zusätzlich grob. Die große Zeichenfläche hält Art-Pixel ganzzahlig und erlaubt trotzdem bildschirmpixelgenaue Bewegung. Die Füllrate wächst mit `k`. Bis k = 3 ist das nach M1-Messung unkritisch, darüber deckelt `render_quality`. Abnahme in M2: Stresstest bei 1080p und 1440p (performance-engineer).

Besitz: `game/config.ts` und Resize-Handler gameplay-developer, Messung performance-engineer, Sichtprüfung art-director.

### 17.2 Prozedurale Grafik-Pipeline (entschieden: DECISIONS 6 „Grafik-Pipeline“, ART 9.4)

**Entscheidung: Hybrid mit Schwerpunkt Build-Zeit (ART 9.4, Empfehlung übernommen).**

1. **Generator-Kern** `tools/art/core/` in TypeScript, **ohne DOM, Phaser und React**: Rezept → indizierter Pixelpuffer (`Uint8Array`) → RGBA. Seed-Zufall, nie `Math.random`. Bitgleiche Ausgaben bei gleichen Eingaben.
2. **Build-Skript** `npm run art:build` (web-platform-engineer legt das Skript an): `node --experimental-strip-types tools/art/build.ts`. Das läuft ab Node 22.6 (unser `engines`: ≥ 22.13) ohne neue Abhängigkeit, ab Node 22.18/23.6 ohne Flag. Daraus folgen drei Regeln für `tools/art/`:
   - nur löschbare TS-Syntax (`erasableSyntaxOnly`: keine `enum`, keine `namespace`, keine Parameter-Properties);
   - relative Importe **mit** `.ts`-Endung, nur innerhalb von `tools/art/` sowie JSON-Daten (per `node:fs` gelesen); keine Importe aus `src/` mit endungslosen Pfaden;
   - Node-APIs (`node:fs/promises`, `node:zlib`, `node:path`) über eine kleine eigene Deklarationsdatei `tools/art/node.d.ts` (kein `@types/node`).
   - eigene `tools/art/tsconfig.json` (`noEmit`, `allowImportingTsExtensions`, `erasableSyntaxOnly`), als Referenz in `tsconfig.json`, damit `npm run typecheck` sie prüft (web-platform-engineer).
   - `tests/art` importiert den Generator mit `.ts`-Endungen und hat deshalb ein eigenes Projekt `tsconfig.test-art.json` (App-Optionen plus `allowImportingTsExtensions`, ohne `@types/node`), ebenfalls als Referenz in `tsconfig.json` (B2).
3. **Ausgabe:** PNG-32 (eigener Encoder über `node:zlib`), Phaser-JSON-Hash-Atlas (eigener Regal-Packer, max. 2048², ART 9.2), Herkunftsdatei, `ASSET_REGISTER.json`, Kontaktbögen (nicht eingecheckt). Ziel `public/assets/atlases/`.
4. **Erzeugte Atlanten werden eingecheckt.** Dev-Server und Build brauchen keine Vorstufe. Ein Test (`tests/art/`, QA) erzeugt die RGBA-Puffer im Speicher neu und vergleicht sie mit dem im Atlas-JSON gespeicherten Hash („Ausgaben aktuell“).
5. **Palette:** eine Quelle `src/data/art/palette.json` (art-director). Generator, Spiel (Tönung von Masken, Hintergrundfarbe) und die Farb-Tokens in `tokens.css` leiten sich davon ab. Ein Test prüft, dass `tokens.css` dazu passt.
6. **Laufzeit-Erzeugung** (`generateTexture`, `CanvasTexture`) nur für Platzhalter (`BootScene`), einfache Masken, Debug-Ansichten und eine Rezept-Vorschau im Dev-Server. Bei WebGL-`contextlost` müssen nur diese neu erzeugt werden.
7. Laden laut ART 9.2: `atlas_core`, `atlas_weapons`, `ui_icons` beim Start, Klassen-, Regions- und Boss-Atlanten beim Run-Start. Keys als Konstanten im Asset-Manifest (6.3).

Besitz: `tools/art/**` art-director (Rezepte, Generatoren), Kern-Schnittstellen und Ordner software-architect, Skript und tsconfig web-platform-engineer, Budgets performance-engineer.

### 17.3 Prozedurale Audio-Schicht (entschieden: Q16, AUDIO 8, AF7, PERF P-I6, Z5)

**Neue Schicht `src/audio/`** (Laufzeit), Daten in `src/data/audio/` (Klangrezepte `SoundPatchDef`, Musik `MusicPieceDef`, Instrumente). Keine Audiodateien, keine neue Abhängigkeit.

| Baustein | Aufgabe | Web Audio |
|---|---|---|
| `AudioDirector` (`audio/AudioDirector.ts`) | **einziger Ort, der Klänge startet**; abonniert Bus-Events, setzt sie in Klang- und Musikbefehle um; besitzt den einzigen `AudioContext` | dünn |
| `VoiceAllocator` | Stimmenbudget, Prioritäten, Verdrängung, `minInterval`, Bündelung (50 ms) | nein |
| `MusicSequencer` | Musikuhr, Lookahead (Takt 25 ms, Vorlauf 120 ms), Schichten, Taktkopplung (17.5) | Planung nein |
| `IntensityModel` | Intensitätsstufen aus Spielereignissen | nein |
| `SynthEngine`, `PatchBaker`, `MixGraph` | Knotengraphen aus Rezepten, Vorrendern per `OfflineAudioContext`, Busse (`master`, `music`, `sfx`, `ambience`, `ui`), Ducking, Hall, Limiter | ja |
| `AudioBackend` (Schnittstelle) | kapselt alle Web-Audio-Aufrufe; in Tests eine Attrappe | – |

Regeln:
- **Phaser ohne Ton:** `audio: { noAudio: true }` in `game/config.ts`. Phaser-Sound wird nicht benutzt (AF7: eigene Schicht).
- **Lebenszyklus:** Die Bridge erzeugt den AudioDirector einmal beim App-Start (`bridge/audioHost.ts`, besitzt die Bus-Instanz) unabhängig von der Phaser-Instanz. Menümusik läuft ohne Spielszene. Angebunden ist der Host am `GameContainer` (B2): `acquireAudio` beim Einhängen, `releaseAudio` beim Aushängen, mit Referenzzählung und verzögertem Abbau wie `gameHost` (StrictMode erzeugt genau einen Host). Die Phaser-Instanz kann zerstört und neu erzeugt werden, ohne dass der Ton neu startet. Run-Start → `music_<regionId>` (A4: künftig `RegionDef.musicId`, falls gesetzt), Run-Ende/Aufgeben → alle Schleifen stoppen, Menümusik.
- **Entsperrung (PERF P-I6, AUDIO 8.7):** Der `AudioContext` entsteht erst in der **ersten echten Geste** (`pointerdown` oder `keydown` an `window`, einmalig), danach `resume()`. Vorher keine Klänge und keine Fehler. SFX-Ereignisse werden verworfen, Musik wird nachgeholt. Vorrendern darf schon vorher laufen.
- **Stumm (`mute`, Z5, Standard M):** `Settings.audio.muted` (gehört der App, 10.6). Im Run erkennt Phaser die Taste und sendet `muteToggleRequested`, im Menü behandelt React sie selbst. Die App schaltet die Einstellung um und sendet `settingsChanged`. Der AudioDirector liest den Wert beim Start und bei jedem `settingsChanged`, auch vor der Entsperrung (beim Erzeugen des Kontexts angewendet). Bleibt der Ton > 2 s stumm, gehen Sequencer und Kontext in `suspend()`.
- **Zufall:** eigener Seed-Zufall der Audio-Schicht, getrennt vom Spielzufall (Seed-Runs bleiben gleich).
- **Hauptthread:** keine Objekte pro Klangstart außer Quellknoten; Ereignisse aus heißen Pfaden gebündelt (vorab angelegte Zähler pro Sound-ID).
- **Referenzen:** Fremde Daten tragen nur `SoundRef` (`sound:<id>`, Kanon 8.1). Lautstärken und Syntheseparameter stehen nur in `src/data/audio`. Die Validierung prüft, dass jede `SoundRef` existiert.
- **Importregeln:** `audio` importiert nur `shared` und `data` (kein React, kein Phaser). Nur `bridge` importiert `@/audio` (4.1).
- **Budgets:** 13.2 (Audio).
- **Cues und Schleifen (A3, A4):** `SoundCue.duration?` (Echtzeit-Sekunden für Patches mit `params.duration { min, max }`, z. B. Telegraphs). Schleifen laufen über `SoundCueBatch.loops` (`start`/`update`/`stop` mit `SoundLoopId`, einer vom Spiel vergebenen, eindeutigen Zahl; keine Rückantwort nötig). Schleifen-`params` speisen `params.inputs.<name>` des Patches (`in`-Bereich linear auf `out`); das Format steht im Kopf von `src/data/audio/soundPatches.ts` (AUDIO 8.4). Seit A4 sind `startLoop`, `updateLoop`, `stopLoop`, `stopAllLoops`, `setLoopsPaused` und `voiceStats().dropped` **Pflicht**; die Bridge ruft sie ohne `?.` auf.
- **Pausen-Mix (A4, AUDIO 3.6/3.7):** `AudioPort.setPauseMix?(reason: PauseReason | null)`. Die Audio-Schicht wählt Tiefpass, Pegel und Ambiente je Grund aus ihren Daten (`menu`/`focus_lost` 800 Hz −6 dB, `level_up`/`chest` 1,2 kHz −4 dB, `specialization` zusätzlich `amb_specialization_choice`), `null` = normaler Mix, Rampe ~0,3 s. Optional, bis der audio-designer ihn umsetzt; dann ruft die Bridge ihn bei `gamePaused` mit dem Grund und bei `gameResumed`/`runEnded`/`abandonRun`/`runStarted` mit `null` auf (web-platform-engineer).
- **`audio_dash_ready_cue`:** `Settings.audio.dashReadyCue` (Standard aus). Das Spiel sendet `sfx_player_dash_ready` nur, wenn die Option an ist; der Lichtrand im HUD erscheint immer.

Besitz: `src/audio/**` und `src/data/audio/**` audio-designer, Schnittstellen und Event-Payloads software-architect, Entsperrung und Safari-Prüfung web-platform-engineer.

### 17.4 Zentrale Spielzeit, Zeitfaktor, Hit-Stop, Pause (entschieden: Q22, COMBAT C5)

- **Eine Uhr:** `GameClock` (`game/systems/gameClock.ts`, ohne Phaser) ist die **einzige** Zeitquelle für Spiellogik: Run-Timer, Wellen, Abklingzeiten, Statusdauern, Zonen, Takt (17.5), Ausweichen. Pro Frame: `clock.advance(rawDeltaMs)` → liefert `dt` in Sekunden Spielzeit und `now`.
- **Rechnung:** `dt = 0` bei Pause oder aktivem Hit-Stop, sonst `min(rawDelta, maxStep) × timeScale`. `maxStep` (Vorschlag 0,1 s) verhindert Sprünge nach Rucklern.
- **Zeitfaktor:** `timeScale` mit Standard `DEFAULT_TIME_SCALE` (1,0, Kanon 2.4). In der ersten spielbaren Version gibt es keine Spieleroption, nur einen Debug-Parameter im Entwicklungsmodus: `DebugOptions.timeScale` (gelesen über `debugTimeScale()`, Bereich `DEBUG_TIME_SCALE_RANGE` 0,1–4), daneben `DebugOptions.physicsDebug` (A3). Balancing gilt für 1,0.
- **URL-Parameter (nur Entwicklung, `bridge/debugOptions.ts`, B2):** `?debug=1` (Overlay, Perf-Panel), `?stress=N` (Stressmodus), `?timescale=X` (über `normalizeDebugTimeScale`; ungültig → 1,0, sonst auf 0,1–4 begrenzt), `?physics=1`/`?physics=0` (Arcade-Debug-Zeichnung; ohne Parameter an bei `debug=1` ohne Stresstest). Production erhält immer `DEBUG_OPTIONS_DISABLED`.
- **Hit-Stop:** `clock.hitStop(durationSeconds)` friert die Spielzeit für die Dauer in **Echtzeit** ein (nicht skaliert). Kein Stapeln, es gilt das Maximum der Restzeit. Dauer aus Daten (Startwert 0,04 s bei Elite- und Bosstod). Ist die Einstellung `hit_stop` aus, wird nicht angehalten.
- **Pause:** `clock.pause()`/`resume()` über die bestehenden Pausepfade (6.5). Der Loop darf in der Pause schlafen (PERF O5).
- **Darstellung:** Rein visuelle Tweens und Partikel dürfen in Echtzeit laufen. Alles mit Spielwirkung liest `GameClock`. Phaser-`this.time`-Timer werden für Spiellogik **nicht** mehr verwendet (ersetzt 13.1 Regel 4).
- **Audio** hat eine eigene Uhr (`AudioContext.currentTime`) und folgt der Spielzeit nur über Events (17.5).

### 17.5 Takt: `region_beat` und `boss_beat` (entschieden: DR C12, DECISIONS 4 AF11)

- **Die Spiellogik besitzt den Takt.** Ein `BeatClock` (`game/systems/beatClock.ts`) zählt Schläge auf der `GameClock`. Tempo aus Daten: Region Verdammnis 72 BPM 4/4 (`RegionDef.beat`; `lost_forest` 70 BPM 4/4 nur für die Musik, A3), Silent Choir je Phase 72 / 84 / 96 BPM (`BossDef.phases[].bpm`). Tempo-Modifikatoren (Mitternacht, Totenglocke, Verderbnis) ändern den Takt nie. Gegner mit `beatSync` handeln auf Schläge. Ankündigungen dauern ganze Schläge.
- **Events** (Phaser → Audio, React; Name im Code camelCase, in Designdokumenten `region_beat`/`boss_beat`):

| Event | Payload | Rate |
|---|---|---|
| `regionBeat` | `BeatInfo { beatIndex, beatInBar, beatsPerBar, bpm, gameTime }` | ≤ 2 Hz (72 BPM = 1,2 Hz) |
| `bossBeat` | `BeatInfo & { bossId: BossId, phase: number }` | ≤ 2 Hz (96 BPM = 1,6 Hz) |

- **Die Musik folgt:** Der `MusicSequencer` plant aus eigener Uhr und korrigiert über die Events (Phasenregelung ±2 %, > 50 ms harter Neuansatz am nächsten Takt, AUDIO 8.6). Ziel ±20 ms zwischen hörbarem und sichtbarem Schlag.
- Pause, Dialog und Hit-Stop halten die `GameClock` und damit den Takt an. Die gedämpfte Musik läuft frei weiter und richtet sich am nächsten Schlag 1 neu aus. Ein globaler Zeitfaktor wirkt über `bpm × timeScale` im Payload mit.
- Ohne Ton (stumm, blockiert) ändert sich am Kampfverhalten nichts. Der Takt ist immer auch sichtbar.

### 17.6 Neue Schemas und Datenfelder (TA T2, T7, T9)

Ort: `src/shared/content/` (Typen und Validierung, software-architect), Inhalte in `src/data/` (Spezialisten). Feldnamen im Code `camelCase`, in Designdokumenten `snake_case` (10.2). Neue Kinds werden in `ContentBundle` und `CONTENT_KINDS` ergänzt. **Inhalts-IDs sind global eindeutig** (Kanon 8.1): Die Validierung prüft Waffen, Fähigkeiten, Evolutionen, Passive, Relikte, Verderbnis-Verbesserungen, Klassenmerkmale, Spezialisierungen und Funkenbaum-Knoten gemeinsam.

**Gemeinsame Felder und Regeln:**
- Texte: `nameKey`, `descriptionKey`, `flavorKey?`, `subtitleKey?` (darf je Sprache leer sein, Kanon 8.1).
- `tags` (was das Objekt **ist**) und `synergyTags` (Bezüge auf andere Objekte, nie aktive Magie; Kanon 8.11). `enemy_kind`-Tags nur in Gegnerdaten (`isEnemyKindTag`).
- Seltenheit `rarity` **nur** bei Passiven und Relikten (Verderbnis immer `corrupted`). Waffen tragen **`baseWeight`** statt `rarity` (Q14, DR C15). `luck` wirkt nicht auf `baseWeight`.
- Ton: `sfxKey: SoundRef` bzw. `sfxKeys` (Objekt), Grafik: `vfxKey`.

| Schema | Kernfelder (Auszug) | Milestone |
|---|---|---|
| `EffectDef` | Discriminated Union über `kind: EffectKind` (`EFFECT_KINDS`, COMBAT 12.2). Gemeinsam: `effectId`, `tags`, `synergyTags`, `school?`, `hitClass`, `damage?`, `instanceFactor`, `statuses`, `knockback?`, `pull? { strength, to, duration }`, `staggerPower`, `targeting: AbilityTargetingMode`, `targetPriority?`, `scaling`, `children` (max. Tiefe 3), `telegraph?` (nur Gegner), `hitsEnemies` (nur Gegner-Effekte, Standard `false`), `vfxKey`, `sfxKey`, `shakeClass`. Je Art: `projectile.blockedByObstacles` (Standard Spieler `false`, Gegner `true`, `CANON_FLAG_DEFAULTS`), `buff.modifiers` inkl. `BuffModifierId` (`dashLock.duration` ≤ 3 s, Ankündigung ≥ 0,5 s, Abstand ≥ 6 s), `buff.playerState`, `imbue { affects, charges, duration, addComponent, statuses, replace }`, `barrier`, `zone.blocksEnemies` | M2 |
| `StatusEffectDef` | `id: StatusEffectId`, `stackRule`, `maxStacks`, `duration`, `tickInterval?`, `damageType?`, Kontrollregeln je Gegnerrang, `affectedByDuration` (nie bei `stun`/`freeze`/`fear`, Deckel +0,50) | M2 |
| `PlayerStateDef` | `id: PlayerStateId`, `kind: 'buff' \| 'counter' \| 'mode'`, `nameKey`, `iconKey`; `counter`: `maxStacks`; `mode`: `values` (feste Liste, genau ein Wert aktiv, ohne Dauer und Stapel); `madness_episode`: `variant: 'mirror' \| 'leaden'` | M2 (`mode`, `buff`, `counter`), M3 (`madness_episode`) |
| `WeaponDef` (erweitert) | `baseWeight` ∈ `WEAPON_BASE_WEIGHTS` (100 / 70 / 45; seit A4 scharf geprüft, `ENFORCE_WEAPON_BASE_WEIGHTS = true`), `effects: EffectDef[]` je Stufe, `evolution? { partner: ContentRef \| AttributeId, resultId }` (ohne Partner im Pool wird nicht angeboten) | M2 |
| `AbilityDef` (erweitert) | `targeting: AbilityTargetingMode`, `effects`, `cost?` nach Manaregel (`MANA_COST_RULE`), Blutschwelle als Datenwert (Start 0,35) | M2 |
| `PassiveDef` | `id: PassiveId`, `rarity`, `levels[]` mit `modifiers`, `tags`, `synergyTags`, `evolutionPartnerFor?`, `classOnly?`, `specializationOnly?`; Angebot (A4): `baseWeight` (> 0, frei), `minLevel` (ganzzahlig ≥ 1), `paths` (nicht leer), `source` (`general`/`magic`/`class`), `requires?`/`excludes?` (`kind:id`, existierend, nicht sich selbst, nicht beides) | M2 |
| `RelicDef` | `id: RelicId`, `rarity`, `effects`, `modifiers?`, `tags`, `synergyTags`, `unique`; Angebot (A4): `paths` (nicht leer), `startable`, `sources` (`RELIC_SOURCE_IDS`: `chest_relic`, `chest_corrupted`; leer nur bei `startable`), `inStartPool` (M3: Freischaltung), `triggers?: RelicTriggerDef[]` (`heal_vial_bonus`, `damage_type_bonus`, `periodic_pickup`, `start_resource`, `kill_milestone_damage`, `regen_without_hit`, `periodic_hit_discharge` mit `effectId` aus den eigenen `effects`) | M2 |
| `ProgressionRulesDef` (kein Kind, ein Wert in `src/data/progression.ts`, Export `progressionRules`) | PROGRESSION 2: `xpCurve`, `essence`, `magnet`, `bonusDrops`, `offer` (`maxEvolutionsPerOffer` 1), `weights`, `guarantees`, `rarity`, `specialization`, `classStages`, `chests`, `fallbacks` (A4, `src/shared/content/progressionRules.ts`). Kanon statt Daten: `SLOT_COUNTS`, `FALLBACK_REWARD_IDS`, `ROLLED_RARITY_IDS`, `PATH_OFFER_RULES` | M2 |
| `EnemyDef` (erweitert) | `kindTags: EnemyKindTag[]`, `staggerable` (Standard `true`), `staggerEscalation`, `staggerThreshold?`, `attacks: EffectDef[]` mit `telegraph`, `beatSync?`, `sfxKeys` | M2 |
| `BossDef` | `id: BossId`, `phases[] { healthThreshold, bpm?, attacks }`, `stagger { threshold, escalation }` | M2 (`bone_king`) |
| `RegionDef` (erweitert) | `mechanicId: RegionMechanicId`, `eventId: RegionEventId`, `beat? { bpm, beatsPerBar }`, `musicId?: MusicPieceId` (A4; muss existieren, sonst gilt `music_<regionId>`), `map: RegionMapDef` (Pflicht; `obstacles`: `seed?`, Dichte, Platzhaltergrößen, Abstände, `positionStep` in ganzen Art-Pixeln, `kinds[] { prop, weight }` → Frame-Gruppe `prop_<regionId>_<prop>`), Wellenplan | M2 (Region 1) |
| `ClassDef` (erweitert) | `playerStates: PlayerStateId[]`, `specializations`, Klassenmerkmale als `EffectDef`, `leadWeaponFamilies: WeaponFamilyId[]` (A4; Angebotsgewicht ×`weights.leadWeapon`, jede Familie für den Pfad erlaubt, keine doppelt) | M2 |
| `SoundPatchDef`, `MusicPieceDef` | AUDIO 8.4/8.5: `bus`, `priority`, `variation`, `limits`, `render: 'live' \| 'baked'`, `captionKey`, `visualCue`; Stücke mit `tempo: { bpm } \| { source: 'region_beat' \| 'boss_beat' }` | M2 |
| `CorruptionBoonDef` | CORRUPTION 13: `corruptionValue`, `rarity: 'corrupted'`, `advantageEffects`, `drawbackEffects`, `antiSynergyTags`, `offerConditions`, `hudElements`, `accessibilityVariant? { settingId: GameplaySettingId, replaceEffects: EffectDef[] }`, `sfxKeys`, `subtitleKey`, `unlockCondition` | M3 |
| `CorruptionRulesDef` | Stufen (`threshold`, `hysteresis`), Abklingmodell der temporären Verderbnis als Daten (5 %/s, mind. 0,5/s, nach 3 s ohne Zuwachs +2/s), Altäre, Boss-Modifikator `abyss_echo` | M3 |
| `SpecialEnemyDef` | `abyss_herald`, `revenant` (mit `sourceEnemyId`) als `EnemyDef` mit Sonderregeln | M3 |
| `SparkTreeNodeDef`, `UnlockDef` | Funkenbaum, Freischaltbedingungen (`ContentRef`) | M3 |

**Reihenfolge (Q21):** M2 in dieser Folge, weil jede Stufe die vorige nutzt: (1) `EffectDef` + `StatusEffectDef` + `PlayerStateDef`, (2) Waffen-, Fähigkeits-, Passiv- und Relikt-Erweiterungen, (3) Gegner, Boss und Region 1 mit Takt, (4) Audio-Daten. M3: Verderbnis (`CorruptionBoonDef`, `CorruptionRulesDef`), Sondergegner, Meta (Funkenbaum, Freischaltungen, Speicherstand). Jede Stufe zuerst als Typ und Validierung (software-architect), danach Daten (Spezialist) und Tests (QA).

**Rohdaten (T9):** Solange alle Inhalte TypeScript-Module sind, reicht `validateContent`. Speicherstand und künftige JSON-Daten bekommen einen eigenen Parse-Schritt (`parseSaveGame`, unbekannte Felder verwerfen, Version prüfen) vor der Validierung, spätestens mit dem Speichern in M3.

### 17.7 Vertragsrunde A4: Einstellungen, Level-up-Events, Bildschirmwackeln

**Einstellungen** (`src/shared/state/settings.ts`, Migration in `normalizeSettings`):
- `audio.soundCaptions` (`sound_captions`, Standard aus). Die Anzeige folgt mit K1.
- `gameplay.damageNumbers: DamageNumbersMode` = `'on' | 'reduced' | 'off'` (`DAMAGE_NUMBER_MODES`, Standard `'on'`; `reduced` = nur Krits und große Treffer, Spielerschaden immer). Ein gespeicherter Bool wird migriert: `true` → `'on'`, `false` → `'off'`.
- `accessibility.reduceScreenShake` und damit die Gruppe `accessibility` sind entfernt. Gespeichertes `true` ergibt `gameplay.screenShake` 0,5 (`REDUCED_SCREEN_SHAKE_MIGRATION`), sofern keine Stärke gespeichert ist.

**Level-up- und Truhen-Events** (`runEvents.ts`):
- `LevelUpOption` = `LevelUpContentOption { ref, kind: 'new' | 'upgrade' | 'evolution', level, rarity? }` | `LevelUpFallbackOption { kind: 'fallback', fallbackId }`. Ersatzbelohnungen stehen immer am Ende. `optionIndex` zählt im Payload und intern gleich.
- `LevelUpOffer.source: 'level_up' | 'chest_elite' | 'chest_relic'` (Pflicht) und `relics?` (nur `chest_relic`: eigene Relikte in Slot-Reihenfolge).
- `LevelUpChoice` `pick` hat `replaceRelicIndex?`: Bei vollen Relikt-Slots (`SLOT_COUNTS.relic` = 6) ersetzt das Relikt den Eintrag an diesem Index. `skip` lehnt ab (+25 LS).
- `PauseReason` hat zusätzlich `'chest'` (Elite- und Relikt-Truhe).

**Bildschirmwackeln** (`src/shared/contracts/feedbackContract.ts`, COMBAT 11.3): Kampf-, Gegner- und Bosssysteme rufen `GameContext.feedback.screenShake(request)` auf und lesen keine Einstellungen.
- `ScreenShakeRequest`: entweder `{ source: 'player_weapon' | 'enemy_attack', shakeClass, key? }` oder `{ source: 'player_hit', lostHealthShare }`.
- Der Kern (gameplay-developer) setzt das Trauma-Modell aus `ScreenShakeRules` um. Die Werte stehen in den Daten: Trauma je Quelle und Klasse, Spielertreffer `min(0,5; 0,25 × Anteil ÷ 0,1)` (Bezugsanteil 0,1 ist ein Vorschlag), Abklingen 1,5/s, Ausschlag 8 u × `Settings.gameplay.screenShake`, Sperre je `key` 0,3 s.
- Bildschirmwackeln läuft in Spielzeit: Pause und Hit-Stop halten es an. Bei 0 % wackelt nichts.

**WebGL-Kontextverlust:** 11.2 (nicht sofort fatal, `WEBGL_CONTEXT_RESTORE_TIMEOUT_MS`).

### 17.8 Vertragsrunde A5a: Run-HUD, Untertitel, Ergebnis, Klassen

Typen in `src/shared/events/hudEvents.ts`, Event-Map `gameEvents.ts`. Neue Felder sind optional, bis C3 sie sendet; ab C3 sind sie im Run immer gesetzt.

**Drei HUD-Kanäle** (UI 9.8: jedes Element abonniert nur seine Daten):

| Event | Payload | Rate | Inhalt |
|---|---|---|---|
| `hudUpdated` | `HudSnapshot` | ≤ 10 Hz, nur bei Änderung gerundeter Werte | Bisherige Felder; neu: `pathResourceId` (`PATH_RESOURCE[path]`, Mana also nur bei Arcane), `pathResource`/`pathResourceMax`, `pathResourceDecaying`, `resonanceLastHit`, `spark`/`sparkMax`, `manaWaitingMask` (Bit i = `loadout.abilities[i]` wartet auf Mana), `lightshards`. Nur flache Zahlen, keine Arrays: Die Spielseite allokiert nur das Snapshot-Objekt. |
| `actionsUpdated` | `ActionBarSnapshot { dash, classAbility?, ultimate? }` | bei Run-Start und jeder Änderung | Dash: `charges`/`maxCharges`, `recharge?`, `lock?` (`dash_lock`). Klassenfähigkeit/Ultimate: `abilityId` (wechselt mit der Spezialisierung), `level`/`maxLevel`, `cost?` (Pfadressource bzw. Funke), `cooldown?`, `active?` |
| `loadoutUpdated` | `LoadoutSnapshot { weapons, abilities, passives, relics, specializationId? }` | bei Run-Start und jeder Änderung | Slots in Reihenfolge, je `LoadoutSlot { ref, level, maxLevel, evolutionReady?, rarity? }`; Slotzahlen aus `SLOT_COUNTS` |

**Timer** (`TimerSnapshot { remaining, duration }`): **reale Sekunden zum Zeitpunkt des Sendens** (Spielzeit ÷ Zeitfaktor), kein Endzeitpunkt. Grund: Die UI hat keine Spieluhr; ein Endzeitpunkt in Spielzeit bräuchte einen laufenden Zeitabgleich, und Pause und Hit-Stop verschieben ihn ohnehin. Die UI startet die CSS-Animation beim Empfang und hält sie zwischen `gamePaused` und `gameResumed` an. Das Spiel sendet neu, wenn sich eine Dauer ändert (Abklingzeitreduktion, Zeitfaktor) und immer beim Ende; Drift durch Hit-Stop überlebt also keinen Zustandswechsel. Fehlt `cooldown`, ist die Fähigkeit bereit.

**Spielerzustände:** Leitelement (`lead_element`, `mode`) und Schattenzustand (`concealed`/`exposed`, `buff`) laufen über das bestehende `playerStatesUpdated`. `PlayerStateEntry.duration?` ist neu (Gesamtdauer für den Zeitring).

**Untertitel** (AUDIO 9.2): eigenes Event `soundCaptioned: SoundCaption { captionKey, sound, pan? }`, nicht über `soundCuesEmitted`. Grund: Der Ton-Batch kommt bis zu einmal pro Frame und gehört der Audio-Schicht; die UI soll nicht pro Frame aufwachen. (Die Importregeln würden `ui → data/audio` erlauben; die Daten liegen ohnehin im Einstiegs-Chunk, aber die Zuordnung gehört zum Sender.) Das Spiel sendet nur bei `settings.audio.soundCaptions`, je `captionKey` höchstens einmal pro `SOUND_CAPTION_MIN_INTERVAL` (1 s), insgesamt höchstens `SOUND_CAPTION_MAX_PER_SECOND` (10). Die Zuordnung liefert `createSoundCaptionIndex(contentBundle.sound)`, einmal pro Spielinstanz gebaut. `pan` ist derselbe Wert wie im Ton-Cue (−1 links … 1 rechts, fehlt = mittig).

**Run-Ergebnis** (`RunSummary`, optional bis C3): `eliteKills`, `evolutions`, `essenceCollected`, `totalXp`, `chestsOpened`, `damageTaken`, `killedBy` (`enemy:<id>`/`boss:<id>`, nur bei `defeat`), `damageBySource: RunDamageSource[]` (absteigend). `lightshardsEarned` = alle im Run erhaltenen Lichtscherben (Pickups + Fallback/Skip/Überlauf).

**Klassen und Inhalte:** `RunSetup.classId` reicht für die Charakterauswahl. Die UI liest Klassen-, Waffen- und Fähigkeitsdaten aus der validierten `ContentRegistry`, die die App bereits hält (`bootstrapContent`). Alternativ ist `import { contentBundle } from '@/data'` erlaubt und kostet nichts, weil `main.tsx` die Daten schon in den Einstiegs-Chunk lädt. Texte nur als Schlüssel (`nameKey`, `descriptionKey`). `ClassDef.classAbilityId`/`ultimateId` sind gesetzt (aus `STARTER_CLASS_ABILITIES`), die 4 magischen Passive stehen im Bundle (`passive: [...passives, ...magicPassives]`).

### 17.9 Vertragsrunde A5b: Waffen-Abklingzeiten, Icons, Schema-Wünsche E1/H1/G1/K1

**Waffen-Abklingzeiten (Spieltest 2026-12-09):** `ActionBarSnapshot.weapons?: WeaponCooldownSnapshot[]` mit `{ weaponId, cooldown?: TimerSnapshot }`, gleiche Reihenfolge und Länge wie `LoadoutSnapshot.weapons`; `cooldown` fehlt = bereit. Das Spiel sendet bei jedem Angriff (neue Abklingzeit) und bei geänderten Intervallen; Änderungen eines Zeitfensters werden zusammengefasst, höchstens `ACTIONS_UPDATED_MAX_PER_SECOND` (10) `actionsUpdated` pro Sekunde, Restzeit zum Sendezeitpunkt. Die UI animiert lokal wie bei der Klassenfähigkeit. `dash_lock` ist bereits über `DashSnapshot.lock` abgedeckt.

**Icons und Porträts:** kein `iconKey` in den Inhaltsdaten. Konvention `icon_<contentId>` (Waffe, Fähigkeit, Passiv, Relikt, Spezialisierung – gemeinsamer ID-Raum) und `portrait_<classId>`; Helfer `iconFrameName`/`portraitFrameName` (`src/shared/content/iconFrames.ts`). Fehlt ein Frame, zeigt die UI den neutralen Rahmen der Objektart.

**Schema-Erweiterungen (alle optional, Migration durch die Datenbesitzer):**
- `WeaponDef.combat?: WeaponCombatDef` (`levelFactors`, `evolutionFactor`, Krit-Boni, `amountMode`/`amountEfficiency`/`amountSpread`, `elementCycle`, `traits`, `dpsProfile`, `referenceStDps`, `startPool`, `evolvesFrom`, `aliasOf`). Blockfelder auf `EffectDef`: `maxTargets`, `joinParentRegistry`, `onHitChildren`, `randomStatus`; `melee.width`, `zone.width`, `projectile.homingRate`/`distinctTargets`.
- `StatusEffectDef`: `kind`, `dotRatio`, `magnitude`, `vulnerabilityType`, `immunityAfter`, `convertsAt`, `bossSubstituteSlow`, `deathJump`, `stopsContactDamage`.
- `AbilityDef.cast?: AbilityCastDef` (Cast-Profil), `evolution?: AbilityEvolutionDef`, `classOnly?`/`specializationOnly?` (Feld statt Tag, wie `PassiveDef`; Kanon 8.11: Tags beschreiben nur das Objekt).
- `EnemyDef.behavior?: EnemyBehaviorDef` (Bewegung, Rüstung, Rückstoßresistenz, Schadenswachstum, Angriffstiming je `effectId`, Beschwörung, Aura, Essenzquelle, `artKey`). Wellenplan: `WaveSegmentDef.patterns`/`roleCapShares`, `SpawnEventDef.pattern`/`healthMultiplier`/`relief`/`horde`/`rageAfter`, `RegionSpawnProfileDef.director`/`patternRules`/`fogWall`.
- Regelobjekte (keine Inhaltsarten): `CombatRulesDef` (Daten `src/data/combat.ts`, bis zur Übernahme `undefined`) und `EnemyRuntimeRulesDef` (`enemyRules`), geprüft mit `validateCombatRules`/`validateEnemyRuntimeRules`.
- `BossPhaseDef.nameKey?` → `BossBarSnapshot.phaseNameKey?`; `LevelUpContentOption.stats?: StatDelta[]` (`stat`, `unit`, `from?`, `to`, `cap?`, `overCap?`, max. 4 Zeilen).
- Einstellungen: `gameplay.autoAim` (aus), neue Gruppe `ui` mit `holdConfirmDuration` (0,3–1,5 s, 0,6) und `dialogInputLock` (0–1 s, 0,4).

**Kampf-Events (COMBAT 14):** spielinterner Vertrag `src/shared/contracts/combatEvents.ts` (`CombatEventListener`, `PlayerCombatEventListener`, Payloads `CombatHitEvent`/`CombatDotTickEvent`/`CombatKillEvent` mit `creditedToPlayer`). Synchron, wiederverwendete Payload-Objekte, **nie** auf dem UI-Bus; React erfährt Kampffolgen nur über die gedrosselten Snapshots.

---

## Änderungsprotokoll

| Datum | Abschnitt | Änderung | Anlass |
|---|---|---|---|
| 2026-12-09 | 17.9 (neu) (Umsetzung A5b) | Waffen-Abklingzeiten in `actionsUpdated` (`ActionBarSnapshot.weapons`, Ratengrenze 10/s); Icon-/Porträt-Konvention mit Helfern; optionale Schemagruppen `WeaponDef.combat`, `AbilityDef.cast`/`evolution`/`classOnly`, `EnemyDef.behavior`, Status-Tuning-Felder, Blockfelder, Wellenplan-Felder; `CombatRulesDef` mit `src/data/combat.ts`, `EnemyRuntimeRulesDef`, Regel-Validierung; Kampf-Event-Vertrag; `phaseNameKey`, `StatDelta`; Settings `autoAim` und Gruppe `ui` | Spieltest 2026-12-09, MILESTONE_2_PLAN A5b (Wünsche E1, H1, G1, K1, C3) |
| 2026-12-08 | 17.8 (neu) (Umsetzung A5a) | `HudSnapshot` um Pfadressource, Funke, Mana-Wartemaske und Lichtscherben erweitert; neue Events `actionsUpdated` (Dash mit Sperre, Klassenfähigkeit, Ultimate; Timer als Restzeit + Dauer in realen Sekunden), `loadoutUpdated`, `soundCaptioned` mit `createSoundCaptionIndex` und Ratengrenzen; `PlayerStateEntry.duration?`; `RunSummary` um Ergebnisfelder erweitert; `ClassDef.classAbilityId`/`ultimateId` gesetzt, magische Passive im Bundle | MILESTONE_2_PLAN A5a, Wünsche H1 |
| 2026-12-07 | 11.2, 17.2, 17.3, 17.4, 17.6, 17.7 (neu) (Umsetzung A4) | AudioPort: Schleifenmethoden und `voiceStats().dropped` Pflicht, `setPauseMix?` (Pausen-Mix AUDIO 3.6/3.7), Verweis auf das `params`-Format; `RegionDef.musicId?`; Settings `audio.soundCaptions`, `gameplay.damageNumbers` dreistufig (Bool-Migration), `reduceScreenShake` entfernt (Migration 0,5); Vertrag Bildschirmwackeln (`ScreenShakeRequest`, `ScreenShakeRules`); WebGL-Kontextverlust erst nach 5 s fatal; `PassiveDef`/`RelicDef` mit Angebotsfeldern und `triggers`, `ClassDef.leadWeaponFamilies`, `ProgressionRulesDef` vollständig (`progressionRules.ts`), Kanon `SLOT_COUNTS`, `PATH_OFFER_RULES`, `FALLBACK_REWARD_IDS`, `ROLLED_RARITY_IDS`, `RELIC_SOURCE_IDS`; Events: Fallback-Option, `LevelUpOffer.source`/`relics`, `replaceRelicIndex`, `PauseReason 'chest'`; `ENFORCE_WEAPON_BASE_WEIGHTS` an (Waffendaten E1 nur 100/70/45); Nachträge: Audio-Host am `GameContainer`, `?timescale`/`?physics`, `tsconfig.test-art.json` | MILESTONE_2_PLAN A4 (Sammelliste 2b), game-designer: 1 Evolution pro Angebot |
| 2026-12-04 | 17.1, 17.3, 17.4, 17.5, 17.6 (Umsetzung A3) | Settings `audio.dashReadyCue` (Standard aus) und neue Gruppe `graphics.renderQuality` (`'auto'`/1–4) mit Migration; Audio-Vertrag: `SoundCue.duration`, Schleifen über `SoundCueBatch.loops` und `SoundLoopId`, `AudioPort.voiceStats()` und Schleifenmethoden (optional); `DebugOptions.timeScale`/`physicsDebug` (optional) mit `normalizeDebugTimeScale`, `debugTimeScale`, `DEBUG_OPTIONS_DISABLED`; `RegionDef.map` (Pflicht) mit Validierung, `lost_forest` mit Takt 70/4 und Karte; Kanon `WEAPON_BASE_WEIGHTS` mit Prüfung `checkWeaponBaseWeight` (in `validateContent` noch hinter `ENFORCE_WEAPON_BASE_WEIGHTS`, bis `src/data/weapons.ts` umgestellt ist) | MILESTONE_2_PLAN A3 |
| 2026-12-04 | 10.4, 10.5, 17.6 (Umsetzung A2) | `EXTENDED_CONTENT_KINDS` in `CONTENT_KINDS` aufgegangen (14 Inhaltsarten, alle Pflicht im `ContentBundle`, leere Liste erlaubt); `src/data/playerStates.ts` registriert; M2-Kernfelder Pflicht: Waffe `baseWeight`/`synergyTags`/`levels[].effects`, Fähigkeit `targeting`/`synergyTags`/`levels[].effects`, Klasse `playerStates`/`specializations`/`traitEffects`, Gegner `kindTags`/`attacks`, Region `mechanicId`/`eventId`; optional bleiben `evolution`, `bloodThreshold`, Stagger-Felder, `beatSync`, `maxAlive`, `sfxKeys` (bis Audio-Daten), `beat`, `spawnProfile` (bis Wellenplan); M2-Querverweise null-sicher (`findById`/`hasId`); `validateDefinitions.ts` geteilt (`validateAbility.ts`) | MILESTONE_2_PLAN A2, Q1-Befund |
| 2026-12-04 | 17.6 (Umsetzung A1) | Schemas Stufe 1–4 in `src/shared/content` (`effects.ts`, `effectKinds.ts`, `statusDefinitions.ts`, `progressionDefinitions.ts`, `worldDefinitions.ts`, `audioDefinitions.ts`) mit Validierung; M2-Kinds (`status_effect`, `player_state`, `passive`, `relic`, `specialization`, `boss`, `sound`, `music`) als `EXTENDED_CONTENT_KINDS`, im Bundle optional bis Daten und Fixtures nachgezogen sind; M2-Felder bestehender Schemas optional; gemeinsamer ID-Raum (Waffe, Fähigkeit, Passiv, Relikt, Spezialisierung); Kanon-Deckel `effectChildMaxDepth`, `untargetableMaxDuration`, `TELEGRAPH_MIN_DURATION`; Settings `gameplay` + `audio.muted`/`ambienceVolume`/`uiVolume` mit `normalizeSettings`; M2-Events (`runEvents.ts`); Vertrag `AudioPort` (`contracts/audioContract.ts`) | MILESTONE_2_PLAN A1 |
| 2026-12-04 | Kopf, 3, 4.1, 6.2, 9.4, 10.2, 10.3, 13.1, 13.2, 14.4, 16.2, 17 (neu) | Vorgaben für M2: Rendering (große Zeichenfläche 640·k × 360·k, Kamera-Zoom k/3), Build-Zeit-Grafik-Pipeline ohne neue Abhängigkeit, Audio-Schicht `src/audio` mit `noAudio: true`, `GameClock` mit Zeitfaktor, Hit-Stop und Pause, `regionBeat`/`bossBeat`, Schemas und Reihenfolge (M2/M3), Budgets aus PERF bereinigt, offene Punkte T1–T9 aktualisiert; Kanon-Nachzug in `src/shared/canon` | DECISIONS Q1, Q4, Q16, Q20–Q22, Z5, Abschnitt 4 und 6; DR 6; Kanon 8.18-27 bis 8.18-29; PERF O1, O2 |
