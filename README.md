# ABYSS – THE LAST SPARK

Eine uralte Dunkelheit hat sieben Königreiche verschlungen. Der letzte Funke des Lichts ist die einzige Hoffnung gegen den Abgrund.

Dark-Fantasy-Action-Roguelite (Survivors-like) für den Desktop-Browser, gebaut mit React, TypeScript, Phaser 3 und Vite.

## Status

Stand: 2026-12-02

| Bereich | Stand |
|---|---|
| Game Design | Alle Design-Dokumente liegen als **Entwurf – zur Freigabe** vor. Die Konsistenzprüfung ([docs/DESIGN_REVIEW.md](docs/DESIGN_REVIEW.md)) hat 25 Konflikte als Kanon-Klarstellung entschieden. 15 Fragen an den Projektinhaber sind offen. Die Korrekturrunde der Spezialisten steht noch aus. |
| Milestone 1 – Technical Foundation | **Abgeschlossen.** Projektgerüst, Schichtarchitektur, typisierter Event-Bus, Phaser-Lebenszyklus, Hauptmenü, Einstellungen, Pausenmenü, HUD, Platzhalter-Spielwelt mit bewegbarem Spieler und Stresstest. Typprüfung, Lint, 333 Tests und Production-Build sind grün. |
| Spielinhalte | Noch keine. Kampf, Gegner-KI, Waffen, Zauber und Progression folgen in späteren Milestones. |

Bekannte offene Punkte (Details in [docs/PERFORMANCE_REVIEW_M1.md](docs/PERFORMANCE_REVIEW_M1.md)):

- Die Phaser-Szenen sind bisher nur automatisiert und headless geprüft. Eine manuelle Prüfung durch den Projektinhaber steht aus.
- Schriften sind noch System-Fallbacks.
- Der Stresstest misst nur Bewegung und Zeichnen. Ein realistischer Stressmodus (P-M1) und Ruckler im Perf-Panel (P-M2) sind für Milestone 2 vorgemerkt.
- Es gibt noch kein Favicon (404 in der Konsole) und keine Content Security Policy.

## Voraussetzungen

- **Node.js** `^22.13.0 || >=24.0.0` (siehe `engines` in `package.json`)
- npm (wird mit Node.js installiert)
- Aktueller Desktop-Browser: Chrome, Edge oder Firefox. Mindestauflösung 1280 × 720.

## Schnellstart

```
npm install
npm run dev
```

Danach die vom Dev-Server angezeigte Adresse öffnen, standardmäßig <http://localhost:5173/>.

Bedienung im Platzhalter-Run: „Aufbrechen“ im Hauptmenü startet den Run, **WASD** oder **Pfeiltasten** bewegen den Spieler, **Esc** öffnet das Pausenmenü.

### Debug- und Stress-Parameter

Nur im **Dev-Server** (`npm run dev`) wirksam. Im Production-Build (`build`/`preview`) werden sie ignoriert.

| Parameter | Wirkung |
|---|---|
| `?debug=1` | Debug-Modus: Leistungsanzeige (FPS, Frame-Zeit, aktive Objekte) und Phaser-Debug-Ausgabe |
| `?stress=N` | Erzeugt N Stresstest-Gegner im Run (ganze Zahl, höchstens 300). Wirkt auch ohne `debug=1` |

Beispiel: <http://localhost:5173/?debug=1&stress=300>

## Skripte

| Befehl | Zweck |
|---|---|
| `npm run dev` | Dev-Server mit Hot Module Replacement |
| `npm run build` | Typprüfung (`tsc -b`), danach Production-Build nach `dist/` |
| `npm run preview` | Production-Build lokal ausliefern |
| `npm test` | Alle Tests einmal ausführen (Vitest, Projekte `logic` und `dom`) |
| `npm run test:watch` | Tests im Watch-Modus |
| `npm run typecheck` | Nur Typprüfung (App, Tests, Konfiguration) |
| `npm run lint` | ESLint inklusive Schichtregeln |

## Projektstruktur

```
index.html        Einstieg für Vite
public/assets/    statische Spiel-Assets (von Phaser geladen)
src/
  main.tsx        Einstieg: Fehlerhandler, Inhalte laden, <App/> rendern
  app/            App-Shell: Bildschirmzustand, ErrorBoundary, Inhalts-Bootstrap
  ui/             React: Bildschirme, HUD, Overlays, Komponenten, Texte, Styles
  bridge/         einzige Verbindung React ↔ Phaser: Bus, Game-Host, Game-Container, Hooks
  game/           Phaser: Szenen, Objekte, Pools, Assets; game/systems ohne Phaser-Import
  shared/         ohne React und Phaser: Kanon-IDs, Inhaltstypen, Event-Bus, Zustände, Fehler
  data/           Inhaltsdaten (Attribute, Klassen, Waffen, Fähigkeiten, Gegner, Regionen)
tests/            Tests, spiegeln die Struktur von src/
docs/             Design- und Technikdokumentation
.claude/          Claude-Code-Konfiguration: Subagents, Skills, Einstellungen
```

Die verbindliche Struktur mit allen Regeln steht in [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md), Abschnitt 3.

## Architekturprinzip

React und Phaser sind zwei getrennte Welten, die sich nie gegenseitig importieren. React (`src/ui`, `src/app`) zeichnet Menüs, HUD und Dialoge. Phaser (`src/game`) betreibt Spielwelt, Bewegung, Kampf und Game Loop. Beide Seiten sprechen ausschließlich über einen typisierten Event-Bus (`src/shared/events`): Phaser sendet Benachrichtigungen wie `hudUpdated`, React sendet Befehle wie `startRun`. Die Bridge (`src/bridge`) erzeugt die Phaser-Instanz und lädt Phaser erst nach dem ersten Render des Menüs als eigenen Chunk nach. Die Schichtgrenzen prüfen ESLint und ein Architekturtest automatisch.

## Dokumentation

Alle Design- und Technikdokumente liegen in [docs/](docs/). Einstieg und Übersicht mit Status je Dokument: [docs/README.md](docs/README.md).

Wichtigste Dokumente:

- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) – Gesamtkonzept und Kanon
- [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md) – verbindliche Architektur für den Code
- [docs/DESIGN_REVIEW.md](docs/DESIGN_REVIEW.md) – Konsistenzprüfung der Design-Dokumente
- [docs/PERFORMANCE_REVIEW_M1.md](docs/PERFORMANCE_REVIEW_M1.md) – Messwerte und Befunde zu Milestone 1
- [CHANGELOG.md](CHANGELOG.md) – Änderungsprotokoll

## Entwicklung mit Claude Code

Das Projekt ist für die Arbeit mit Claude Code eingerichtet:

- 16 Subagents unter `.claude/agents/`, Zuständigkeiten in [docs/AGENT_RESPONSIBILITIES.md](docs/AGENT_RESPONSIBILITIES.md)
- 27 Projekt-Skills unter `.claude/skills/`
- Plugins und Berechtigungen in `.claude/settings.json`
- Projektregeln in [CLAUDE.md](CLAUDE.md)

Claude Code muss **in diesem Ordner** gestartet werden, damit die Subagents geladen werden. Details: [docs/CLAUDE_CODE_SETUP.md](docs/CLAUDE_CODE_SETUP.md).
