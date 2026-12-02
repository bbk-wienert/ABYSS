# ABYSS – THE LAST SPARK

Dark-Fantasy-Action-Roguelite im Survivors-like-Stil.

## Technologie

- React + TypeScript (Strict Mode)
- Phaser 3
- Vite
- HTML5 Canvas, Web Audio API

## Projektregeln

- Kommunikation auf Deutsch.
- Code und Bezeichner auf Englisch.
- Modulare und wartbare Architektur.
- Keine unnötigen Abhängigkeiten.
- Gameplay-Systeme datengetrieben aufbauen (Werte in Daten, nicht im Code).
- Tests für neue Funktionen.
- Performance von Anfang an berücksichtigen.
- Vor Änderungen die bestehende Architektur untersuchen.
- Keine fremden Spiele oder geschützten Assets kopieren.

## Aufgabenteilung React / Phaser

- **React:** Menüs, HUD, Charakterauswahl, Inventar, Skilltrees, Einstellungen.
- **Phaser:** Spielwelt, Bewegung, Gegner, Kampf, Projektile, Effekte, Kollisionen, Game Loop.
- Die Kommunikation läuft ausschließlich über einen Event-Bus; beide Seiten bleiben voneinander getrennt.

## Arbeitsweise

- Vor jeder Aufgabe: das passende Dokument in `docs/` und den passenden Projekt-Skill lesen.
- Kleine, überprüfbare Schritte. Bei kritischen Entscheidungen (Kernmechaniken, neue Abhängigkeiten, externe Dienste) vorher den Projektinhaber fragen.
- Nach jeder Aufgabe berichten: Was wurde erledigt? Welche Dateien wurden geändert? Welche Tests liefen? Welche Probleme und Abhängigkeiten gibt es?
- Kein Ergebnis als fertig melden, wenn Typprüfung, Tests oder Build nicht erfolgreich waren.

## Projekt-Skills

Unter `.claude/skills/` liegen 27 ABYSS-Skills, z. B. `game-design`, `phaser-development`, `phaser-react-integration`, `combat-system`, `testing-strategy` und `release-checklist`. Übersicht: `docs/CLAUDE_CODE_SETUP.md`.

## Ordnerstruktur

- `docs/` – Design- und Technikdokumentation (siehe `docs/`)
- `src/` – Quellcode
- `public/` – statische Assets
- `tests/` – Tests
- `.claude/agents/` – Subagents
- `.claude/skills/` – Projekt-Skills
- `.claude/rules/` – zusätzliche Regeln

## Status

Stand 2026-12-02: Design-Entwurf fertig (Korrekturrunde ausstehend, siehe `docs/DESIGN_REVIEW.md`), Milestone 1 (technische Grundlage) abgeschlossen. Nächster Schritt: Antworten auf die Designfragen, dann Milestone 2. Siehe `docs/DEVELOPMENT_ROADMAP.md`.

Befehle: `npm run dev`, `npm run build`, `npm run test`, `npm run typecheck`, `npm run lint`.
