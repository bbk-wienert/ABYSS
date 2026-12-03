# Entwicklungs-Roadmap

> Status: Entwurf · Stand 2026-12-02 · Besitzer: **project-director**

Phasen und Meilensteine von ABYSS – THE LAST SPARK.

| Phase | Status |
|---|---|
| Phase 0: Setup | abgeschlossen |
| Phase 1: Game Design | alle Fragen entschieden (`DECISIONS.md`), Korrekturrunde abgeschlossen (2026-12-03); kleine Restabstimmungen offen |
| Milestone 1: Technische Grundlage | abgeschlossen |
| Milestone 2: Spielbarer Kern | geplant (Teil 1 der ersten spielbaren Version) |
| Milestone 3: Verderbnis und Meta | geplant (Teil 2 der ersten spielbaren Version) |

Die **erste spielbare Version** ist der MVP aus `GAME_DESIGN.md` 11 und entsteht aus Milestone 2 plus Milestone 3 (DECISIONS Q21).

## Phase 0: Setup – abgeschlossen (2026-12-01)

- Projektstruktur, `CLAUDE.md`, Dokumentationsgerüst.
- 10 Claude-Code-Plugins (Projekt-Scope), 27 Projekt-Skills, 16 Subagents.
- Details: [CLAUDE_CODE_SETUP.md](CLAUDE_CODE_SETUP.md).

## Phase 1: Game Design – Entwurf fertig

- Game Design Document mit verbindlichem Kanon und 10 Systemdokumente (Status „Entwurf – zur Freigabe“).
- Konsistenzprüfung: [DESIGN_REVIEW.md](DESIGN_REVIEW.md) – 25 Konflikte als Klarstellung im Kanon entschieden.
- **Offen:**
  1. Antworten des Projektinhabers auf die Fragen Q1–Q15 in `DESIGN_REVIEW.md`.
  2. Korrekturrunde der Spezialisten nach `DESIGN_REVIEW.md` Abschnitt 5 (in einem Durchgang nach den Antworten).
  3. Nachzug des Kanons in `src/shared/canon` (software-architect, `DESIGN_REVIEW.md` Abschnitt 6).
  4. Freigabe der Dokumente durch den Projektinhaber.

## Milestone 1: Technische Grundlage – abgeschlossen (2026-12-02)

- Vite + React 19 + TypeScript (strict) + Phaser 3.90, ESLint, Vitest.
- Schichten `app`, `ui`, `bridge`, `game`, `shared`, `data` mit Architekturtest für die Importgrenzen.
- Typisierter Event-Bus React ↔ Phaser, Game-Container (eine Instanz, StrictMode-sicher), Szenen Boot/Preload/Game, Platzhalter-Spielwelt, Hauptmenü, Einstellungen, Pause, HUD, Fehlerbildschirm.
- Datenarchitektur mit Kanon-IDs, Registry und robuster Validierung.
- Abnahme: typecheck, lint, 333/333 Tests, Production-Build grün; `?stress=300` stabil 60 FPS ([PERFORMANCE_REVIEW_M1.md](PERFORMANCE_REVIEW_M1.md)).
- Manueller Test durch den Projektinhaber am 2026-12-02: bestanden (Menü, Run-Start, Bewegung, Zeit, Pause, Stresstest).

## Milestone 2: Spielbarer Kern – geplant

Umfang laut `GAME_DESIGN.md` 11.1 (DECISIONS Q21). Detailplanung folgt nach Abschluss der Korrekturrunde.

- Datenübergabe `src/data/*` an die Spezialisten; Schemas für Effekt-Bausteine, Statuseffekte, Passive (T2, T7).
- Kanon-Nachzug in `src/shared/canon` (DESIGN_REVIEW 6, DECISIONS 6).
- Globale Spielzeit mit Zeitfaktor (Q22), Dash mit 1 Ladung / 3 s (Q6).
- Region 1 (Verlorener Wald) mit Gegnerwellen und Spawn-Direktor, Kampf (Schadensformel, Treffer, Projektile mit Hindernisregel Q20), XP und Level-up mit drei Optionen, Spezialisierung auf Level 15 (Q8), Boss Bone King.
- 3 Startklassen (Warrior, Elementalist, Magic Swordsman) mit Startwaffen, MVP-Waffen und MVP-Zaubern (MAGIC M8).
- Prozedurale Grafik-Pipeline (Pixel-Art 640 × 360, Q1/Q4) und prozedurale Audio-Schicht (Web Audio, Q16) als Grundlage.
- UI: Charakterauswahl, Regionsauswahl, HUD mit Dash- und Ressourcenanzeige, Level-up-Karten, Ergebnisbildschirm.
- Performance: realistischer Stressmodus mit Physik und Kollisionen (P-M1), Ruckler-Anzeige (P-M2), Budgets aus `PERFORMANCE_REVIEW_M1.md`.

## Milestone 3: Verderbnis und Meta – geplant

Umfang laut `GAME_DESIGN.md` 11.2 (DECISIONS Q18, Q19, Q21).

- Verderbnissystem mit Altären, Pakten, Stufen; Freischaltung nach erstem Run ≥ 5:00 (Q18c); `restless_dead` als erste Meta-Freischaltung.
- Abgrundbote und Wiedergänger.
- Meta-Progression: Refugium, Lichtscherben, Funkenbaum (kostenlos zurücksetzbar, Q19d), Relikte, Freischaltungen.
- **Hunter** als erste freischaltbare Klasse (nach erstem Run ≥ 6:00, Q7) – vorläufige Einordnung des project-director.
- Speicherstand mit Versionierung.

Danach ist die **erste spielbare Version** erreicht (Playtest, Balancing).

## Weitere Milestones

Nach der ersten spielbaren Version: Regionen 2–6 mit Bossen (inkl. The Silent Choir), weitere Klassen, Zauberfusionen (Q9), Gamepad (Z3), Endgame mit Nachtgraden und Endloser Nacht (Q19a), Englisch (Q11), Barrierefreiheit vollständig, Release.
