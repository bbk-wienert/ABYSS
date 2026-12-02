# Changelog

Alle wichtigen Änderungen an ABYSS – THE LAST SPARK. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

#### Setup
- 2026-12-01: Projektstruktur, `CLAUDE.md`, Dokumentationsgerüst in `docs/`.
- 2026-12-01: Claude-Code-Setup mit 10 Plugins (Projekt-Scope) und 27 Projekt-Skills.
- 2026-12-01: 16 Subagents unter `.claude/agents/` und Zuständigkeitsmatrix in `docs/AGENT_RESPONSIBILITIES.md`.

#### Game Design (Status: Entwurf – zur Freigabe)
- 2026-12-01: `docs/GAME_DESIGN.md` mit Gesamtkonzept und verbindlichem Kanon (Abschnitt 8: Begriffe, IDs, Regeln).
- 2026-12-01: `docs/CORRUPTION_SYSTEM.md` – Verderbnissystem.
- 2026-12-01: Systemdokumente der Spezialisten: `CLASS_SYSTEM.md` (3 Pfade, 28 Klassen), `COMBAT_SYSTEM.md` (verbindliche Schadensformel, Statuseffekte, Effekt-Bausteine), `WEAPON_SYSTEM.md`, `MAGIC_SYSTEM.md`, `ENEMY_BOSS_DESIGN.md`, `PROGRESSION_SYSTEM.md`, `UI_UX_GUIDELINES.md`, `ART_DIRECTION.md`, `AUDIO_DESIGN.md`.
- 2026-12-02: `docs/DESIGN_REVIEW.md` – Konsistenzprüfung aller Design-Dokumente: 25 Konflikte (5 blockierend, 6 wichtig, 14 klein), alle als Klarstellung im Kanon entschieden (`GAME_DESIGN.md` 8.18); 63 Kanon-Änderungsvorschläge bewertet; 15 Fragen an den Projektinhaber; Aufträge für die Korrekturrunde der Spezialisten.

#### Milestone 1 – Technical Foundation
- 2026-12-01: `docs/TECHNICAL_ARCHITECTURE.md` – verbindliche Architektur: Schichten `app`, `ui`, `bridge`, `game`, `shared`, `data` mit festen Importregeln, Event-Liste, Datenarchitektur, Fehlerbehandlung, Teststrategie, Performance-Budgets.
- 2026-12-01: Projektgerüst mit Vite, React, TypeScript (Strict Mode, Projekt-Referenzen), ESLint (Flat Config) und Vitest; Pfad-Alias `@/` → `src/`; `.editorconfig`.
- 2026-12-01: Pakete: `phaser` 3.90.0, `react`/`react-dom` 19.3.1, `typescript` 6.0.3, `vite` 8.4.0, `@vitejs/plugin-react` 6.3, `vitest` 5.1.2, `eslint` 10.16, `typescript-eslint` 8.74, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `jsdom` 29.1, `@testing-library/react` 16.3, `@testing-library/dom` 10.4. Node `^22.13.0 || >=24.0.0`.
- 2026-12-01: Skripte `dev`, `build`, `preview`, `test`, `test:watch`, `typecheck`, `lint`.
- 2026-12-01: `src/shared`: generischer, allokationsfreier Event-Bus mit typisierter Event-Map, getrennt nach Richtung (Phaser → React, React → Phaser); Kanon-IDs; Inhaltstypen, Registry und Validierung beim Start; Run-, Meta- und Einstellungszustand; Fehlerberichte; deterministischer Zufall.
- 2026-12-01: `src/data`: Platzhalter-Inhaltsdaten (Attribute, Klassen, Waffen, Fähigkeiten, Gegner, Regionen).
- 2026-12-01: `src/bridge`: Game-Host und `GameContainer` (eine Phaser-Instanz auch unter StrictMode, sauberer Abbau), React-Hooks für den Bus, Debug-Optionen `?debug=1` und `?stress=N` (nur im Dev-Server).
- 2026-12-01: `src/game`: Szenen `BootScene`, `PreloadScene`, `GameScene`; Platzhalter-Spielwelt mit Spieler (WASD/Pfeiltasten), Kamera, Run-Timer, gedrosselte HUD- und Leistungsdaten, Pause bei Esc und Fokusverlust; Stresstest-Gegner mit Object Pool; Phaser lädt als eigener Chunk erst nach dem Menü.
- 2026-12-01: `src/app` und `src/ui`: App-Shell mit Bildschirmzustand, ErrorBoundary, globaler Fehlerbehandlung und Fehlerbildschirm; Hauptmenü, Einstellungen, Pausenmenü, HUD, Design-Tokens.
- 2026-12-02: Tests: 32 Testdateien, 333 Tests in den Vitest-Projekten `logic` (Node) und `dom` (jsdom), darunter ein Architekturtest für die Importgrenzen.
- 2026-12-02: `docs/PERFORMANCE_REVIEW_M1.md` – Messungen und Befunde: `?stress=300` stabil 60 FPS (Chrome headless), kein Leck über 12 Runs, App-Einstieg 82 KB gzip, Phaser-Chunk 323 KB gzip (lazy); kein kritischer oder hoher Befund.
- 2026-12-02: `README.md` mit Schnellstart, Skripten, Projektstruktur und Architekturprinzip; Doku-Index `docs/README.md` mit Status je Dokument.

### Geprüft
- 2026-12-02: Abnahme Milestone 1: `typecheck`, `lint`, 333/333 Tests (ca. 30 s) und Production-Build grün; `npm audit` ohne Schwachstellen; Hauptmenü rendert im Production-Build (Edge headless).

### Bekannte Probleme
- Phaser-Szenen bisher nur automatisiert und headless geprüft, noch nicht manuell vom Projektinhaber.
- Schriften sind noch System-Fallbacks.
- Performance-Befunde für Milestone 2: realistischer Stressmodus mit Physik und Kollisionen (P-M1), Ruckler im Perf-Panel (P-M2).
- Kein Favicon (404 in der Konsole), keine Content Security Policy.
- Noch kein Commit im Git-Repository.
