# Agenten und Zuständigkeiten

> Status: Entwurf · Stand 2026-12-02. Code-Pfade für Milestone 1 sind bestätigt; die Zuordnung ab Milestone 2 ist vorläufig.

Die 16 Subagents liegen als Claude-Code-Subagents unter `.claude/agents/`. Besitzer dieses Dokuments: **project-director**.

## Übersicht der Agenten

| # | Agent | Datei | Zuständigkeit |
|---|---|---|---|
| 01 | Project Director | `project-director.md` | Planung, Koordination, Aufgabenverteilung |
| 02 | Game Designer | `game-designer.md` | Spielkonzept, Spielschleife, Verderbnis, Balancing |
| 03 | Software Architect | `software-architect.md` | Architektur, Schnittstellen, Modularität |
| 04 | Gameplay Developer | `gameplay-developer.md` | Phaser-Kern, Scenes, Spieler, Kollisionen |
| 05 | Class System Specialist | `class-system-specialist.md` | Klassen, Spezialisierungen, Synergien |
| 06 | Combat & Weapon Specialist | `combat-weapon-specialist.md` | Waffen, Schaden, Treffer, Kampf |
| 07 | Magic & Ability Specialist | `magic-ability-specialist.md` | Magie, Fähigkeiten, Zauber |
| 08 | Enemy & Boss Designer | `enemy-boss-designer.md` | Gegner, Bosse, Wellen, Spawns |
| 09 | Roguelite & Progression Specialist | `roguelite-progression-specialist.md` | XP, Upgrades, Meta-Progression, Speicherstand |
| 10 | UI/UX Designer | `ui-ux-designer.md` | Menüs, HUD, React-UI |
| 11 | Art Director | `art-director.md` | Visueller Stil, Design-Tokens, Grafik-Assets |
| 12 | Audio Designer | `audio-designer.md` | Musik, Soundeffekte, Audio-System |
| 13 | Performance Engineer | `performance-engineer.md` | FPS, Speicher, Optimierung |
| 14 | QA & Test Engineer | `qa-test-engineer.md` | Tests, Fehleranalyse, Abnahme |
| 15 | Web & Platform Engineer | `web-platform-engineer.md` | Vite, React-Grundgerüst, TS, Build, Deployment |
| 16 | Technical Documentation | `technical-documentation.md` | README, Doku-Index, Changelog |

## Koordination durch den Project Director

- Der Project Director zerlegt Aufgaben in Arbeitspakete mit genau einem verantwortlichen Agenten.
- Er kann andere Agenten nur beauftragen, wenn er als Hauptsitzung läuft: `claude --agent project-director`. Als normaler Subagent liefert er einen Auftragsplan zurück, den die Hauptsitzung ausführt. Subagents können in Claude Code keine weiteren Subagents starten.
- Reihenfolge: Design → Schnittstellen → Implementierung → Performance/QA → Dokumentation.
- Parallele Arbeit nur, wenn Schnittstellen feststehen und sich die Dateimengen nicht überschneiden.

## Dateizuständigkeiten

Jede Datei hat genau einen Besitzer. Andere Agenten ändern sie nur mit ausdrücklichem Auftrag des Project Directors und nie gleichzeitig mit dem Besitzer.

### Dokumente

| Datei | Besitzer |
|---|---|
| `docs/DEVELOPMENT_ROADMAP.md`, `docs/AGENT_RESPONSIBILITIES.md` | project-director |
| `docs/GAME_DESIGN.md`, `docs/CORRUPTION_SYSTEM.md`, `docs/DESIGN_REVIEW.md` | game-designer |
| `docs/PERFORMANCE_REVIEW_M1.md` (und spätere Performance-Berichte) | performance-engineer |
| `docs/TECHNICAL_ARCHITECTURE.md` | software-architect |
| `docs/CLASS_SYSTEM.md` | class-system-specialist |
| `docs/COMBAT_SYSTEM.md`, `docs/WEAPON_SYSTEM.md` | combat-weapon-specialist |
| `docs/MAGIC_SYSTEM.md` | magic-ability-specialist |
| `docs/ENEMY_BOSS_DESIGN.md` | enemy-boss-designer |
| `docs/PROGRESSION_SYSTEM.md` | roguelite-progression-specialist |
| `docs/UI_UX_GUIDELINES.md` | ui-ux-designer |
| `docs/ART_DIRECTION.md` | art-director |
| `docs/AUDIO_DESIGN.md` | audio-designer |
| `README.md`, `CHANGELOG.md`, `docs/README.md`, `docs/CLAUDE_CODE_SETUP.md` | technical-documentation |

### Code und Assets (Milestone 1, bestätigt)

Details je Datei: `docs/TECHNICAL_ARCHITECTURE.md`, Abschnitt „Milestone-1-Dateizuständigkeiten“.

| Bereich | Besitzer |
|---|---|
| `src/shared/**` (Kanon, Content-Typen, Events, State, Contracts, Errors, Utils) | software-architect |
| `package.json`, Lockfile, `index.html`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `.editorconfig`, `src/main.tsx`, `src/vite-env.d.ts`, `src/app/**`, `src/bridge/**` | web-platform-engineer |
| `src/game/**`, `public/assets/`, `tests/game/**`, in M1 vorläufig `src/data/**` | gameplay-developer |
| `src/ui/**` (inkl. vorläufig `src/ui/styles/tokens.css`), `tests/ui/**` | ui-ux-designer |
| `vitest.config.ts`, `tests/setup.ts`, `tests/{shared,data,bridge,app,architecture}/**` | qa-test-engineer |

Übergaben ab Milestone 2: `tokens.css` an art-director; `src/data/*` dateiweise an die Spezialisten (classes → class-system-specialist, weapons/attributes → combat-weapon-specialist, abilities → magic-ability-specialist, enemies/regions → enemy-boss-designer).

### Code und Assets (ab Milestone 2, vorläufig)

| Bereich | Besitzer |
|---|---|
| Kampflogik, Effekt-Bausteine für Angriffe, Waffendaten | combat-weapon-specialist |
| Fähigkeiten, Zauber, Magiedaten | magic-ability-specialist |
| Klassendaten | class-system-specialist |
| Gegner-KI, Bosse, Spawn-System, Gegner- und Wellendaten | enemy-boss-designer |
| Level-up, Upgrade-Auswahl, Meta-Progression, Speicherstand, zugehörige Daten | roguelite-progression-specialist |
| React-UI (Menüs, HUD, Bildschirme) | ui-ux-designer |
| Design-Tokens, Grafik-Assets | art-director |
| Audio-System, Audio-Assets | audio-designer |
| `tests/`, Testkonfiguration | qa-test-engineer |
| keine festen Dateien (Änderungen nur mit Freigabe) | performance-engineer |

## Berichtsformat

Jeder Agent berichtet nach jeder Aufgabe:

1. Was wurde erledigt?
2. Welche Dateien wurden verändert?
3. Welche Tests wurden durchgeführt?
4. Welche Probleme bestehen?
5. Welche Abhängigkeiten gibt es?
