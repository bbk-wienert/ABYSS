# Dokumentation – ABYSS – THE LAST SPARK

Stand: 2026-12-02 · Besitzer dieses Index: **technical-documentation**

Projektüberblick, Schnellstart und Skripte: [../README.md](../README.md). Änderungsprotokoll: [../CHANGELOG.md](../CHANGELOG.md).

## Design

Grundlage aller Systemdokumente ist der Kanon in `GAME_DESIGN.md` (Abschnitt 8). Bei Widerspruch gilt der Kanon.

| Dokument | Inhalt | Besitzer | Status |
|---|---|---|---|
| [GAME_DESIGN.md](GAME_DESIGN.md) | Gesamtkonzept, Welt, Spielschleife, Kanon | game-designer | Entwurf – zur Freigabe |
| [CORRUPTION_SYSTEM.md](CORRUPTION_SYSTEM.md) | Verderbnis: Macht mit Preis | game-designer | Entwurf – zur Freigabe |
| [CLASS_SYSTEM.md](CLASS_SYSTEM.md) | Way of Steel, Arcane Power, Union; 28 Klassen | class-system-specialist | Entwurf – zur Freigabe |
| [COMBAT_SYSTEM.md](COMBAT_SYSTEM.md) | Schadensformel, Treffer, Statuseffekte, Effekt-Bausteine | combat-weapon-specialist | Entwurf – zur Freigabe |
| [WEAPON_SYSTEM.md](WEAPON_SYSTEM.md) | Waffenfamilien, Waffen, Stufen, Evolutionen | combat-weapon-specialist | Entwurf – zur Freigabe |
| [MAGIC_SYSTEM.md](MAGIC_SYSTEM.md) | Magieschulen, Zauber, Synergien, Evolutionen | magic-ability-specialist | Entwurf – zur Freigabe |
| [ENEMY_BOSS_DESIGN.md](ENEMY_BOSS_DESIGN.md) | Gegner, Bosse, Spawn-System, Wellen, KI | enemy-boss-designer | Entwurf – zur Freigabe |
| [PROGRESSION_SYSTEM.md](PROGRESSION_SYSTEM.md) | Run- und Meta-Progression | roguelite-progression-specialist | Entwurf – zur Freigabe |
| [UI_UX_GUIDELINES.md](UI_UX_GUIDELINES.md) | Menüs, HUD, Dialoge, Bedienung | ui-ux-designer | Entwurf – zur Freigabe |
| [ART_DIRECTION.md](ART_DIRECTION.md) | Visueller Stil, Farbpalette | art-director | Entwurf – zur Freigabe |
| [AUDIO_DESIGN.md](AUDIO_DESIGN.md) | Musik, Soundeffekte, Audioatmosphäre | audio-designer | Entwurf – zur Freigabe |
| [DESIGN_REVIEW.md](DESIGN_REVIEW.md) | Konsistenzprüfung: 25 Konflikte (per Kanon entschieden), 15 Fragen an den Projektinhaber, Aufträge für die Korrekturrunde | game-designer | Prüfbericht, 2026-12-02 |

Hinweis: Die Korrekturrunde der Spezialisten aus `DESIGN_REVIEW.md` Abschnitt 5 steht noch aus. Bis dahin können die Systemdokumente vom Kanon abweichen.

## Technik und Projekt

| Dokument | Inhalt | Besitzer | Status |
|---|---|---|---|
| [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) | Architektur, Schichten, React ↔ Event-Bus ↔ Phaser, Daten, Tests, Build | software-architect | Milestone 1, verbindlich für den Code |
| [PERFORMANCE_REVIEW_M1.md](PERFORMANCE_REVIEW_M1.md) | Messwerte, Befunde und Budget-Vorschlag zu Milestone 1 | performance-engineer | Prüfbericht, 2026-12-02 |
| [AGENT_RESPONSIBILITIES.md](AGENT_RESPONSIBILITIES.md) | Subagents und Zuständigkeiten | project-director | Entwurf |
| [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) | Phasen und Meilensteine | project-director | Entwurf (Gerüst, Abschnitte noch „Offen“) |
| [CLAUDE_CODE_SETUP.md](CLAUDE_CODE_SETUP.md) | Plugins, Skills, Subagents, Berechtigungen | technical-documentation | eingerichtet 2026-12-01, aktualisiert 2026-12-02 |

## Konventionen

- Dokumente auf Deutsch, Fachbegriffe und Bezeichner aus dem Code auf Englisch.
- Jedes Dokument beginnt mit einer Statuszeile (`Entwurf`, `Entwurf – zur Freigabe`, `In Prüfung`, `Freigegeben`; Prüfberichte: `Prüfbericht` mit Datum).
- Zahlenwerte für Gameplay stehen in den Datendateien im Code (`src/data/`). Die Docs beschreiben Regeln und Zielwerte.
