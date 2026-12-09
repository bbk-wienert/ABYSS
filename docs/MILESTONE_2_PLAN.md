# Milestone 2 – Spielbarer Kern: Arbeitsplan

> Status: **freigegeben** (Projektinhaber, 2026-12-04; DECISIONS M2-F1–F4) · Stand 2026-12-04 · Besitzer: **project-director**

Umfang: `GAME_DESIGN.md` 11.1 (DECISIONS Q21). Technische Grundlage: `TECHNICAL_ARCHITECTURE.md` (TA) 17. Verbindlich sind `DECISIONS.md` und der Kanon (`GAME_DESIGN.md` 8).

## 1. Ziel und Gesamtabnahme

Ein vollständiger Run in Region 1 (Verlorener Wald, ca. 10 min) ist spielbar: Klasse wählen → Gegnerwellen → Level-ups → Spezialisierung bei Level 15 → Regionswächter `barrow_warden` → Boss `bone_king` → Ergebnisbildschirm. Danach geht es zurück ins Hauptmenü.

**Abnahme Milestone 2:**
1. Alle drei Startklassen (Warrior, Elementalist, Magic Swordsman) sind spielbar, jede mit einer Spezialisierung.
2. Inhalte: 11 Waffen, die MVP-Zauber (MAGIC M8), 10 allgemeine und 4 magische Passive, 10 Relikte, 7 Gegner, 2 Elites, Regionswächter und Boss, alles aus Daten.
3. Kampf-Grundregeln funktionieren und sind in Unit-Tests abgedeckt:
   - Schadenspipeline (COMBAT 3), Statuseffekte, Stagger
   - Ausweichen mit 1 Ladung und 3 s Abklingzeit (Q6)
   - Spielerprojektile fliegen durch Hindernisse, Gegnerprojektile werden blockiert (Q20)
4. Grafik und Ton sind vollständig prozedural (Q1, Q16): keine Bild- oder Audiodateien von außen. Stummschalten mit M (Z5).
5. Leistung: Der realistische Stressmodus (P-M1) hält die Budgets aus TA 13.2 (60 FPS, Simulation + Physik ≤ 7 ms). Ruckler sind über `maxFrameTimeMs` sichtbar (P-M2).
6. `npm run typecheck`, `lint`, `test` und `build` sind grün. Der Architekturtest prüft die neuen Schichten (`src/audio`).
7. Manueller Test durch den Projektinhaber ist bestanden (Prüfpunkte in Abschnitt 4).

## 2. Arbeitsregeln für Milestone 2

- **Parallele Agenten:** Seit 2026-12-04 ist die Zahl der Agenten nicht mehr begrenzt (Freigabe des Projektinhabers). Zwei Agenten arbeiten nie an derselben Datei. Jeder Schritt endet mit einer Prüfung durch den project-director: typecheck, lint, test und build. Danach folgt ein kurzer Bericht an den Projektinhaber.
- **Dateibesitz (Standardentscheidung project-director, löst TA T2/T3):** Jeder Spezialist besitzt seine Systemordner, Datendateien und Tests (Tabelle 3). Der qa-test-engineer besitzt Testkonfiguration, `tests/{shared,data,bridge,app,architecture}/**` und die Abnahmetests.
- **Gemeinsame Verträge:** `src/shared/**` (Typen, Schemas, Event-Map, Settings) und `src/data/index.ts` ändert nur der software-architect. Wer ein neues Event oder Feld braucht, meldet es an den project-director. Diese Wünsche werden gesammelt und schrittweise umgesetzt.
- **Werte in Daten**, Logik in `src/game/systems/**` ohne Phaser-Import (testbar). Phaser-Objekte liegen in `src/game/objects/**`.

## 3. Dateibesitz ab Milestone 2

| Agent | Code und Daten | Tests |
|---|---|---|
| software-architect | `src/shared/**`, `src/data/index.ts`, `src/data/attributes.ts` | – (meldet Testbedarf an QA) |
| web-platform-engineer | Konfiguration, `package.json`, `tools/art/tsconfig.json`, `src/app/**`, `src/bridge/**` (inkl. Audio-Host) | `tests/app/**`, `tests/bridge/**` nach Absprache mit QA |
| gameplay-developer | `src/game/{core,scenes,assets}/**`, `src/game/objects/{player,world}/**`, `src/game/systems/*.ts` (Kern: Zeit, Bewegung, Kollision, Spatial Grid, Run), `src/data/player.ts` | `tests/game/{core,systems}/*` (Kern) |
| art-director | `tools/art/**`, `src/data/art/**`, `public/assets/atlases/**`, `src/ui/styles/tokens.css` (Übergabe T1) | `tests/art/**` |
| audio-designer | `src/audio/**`, `src/data/audio/**` | `tests/audio/**` |
| combat-weapon-specialist | `src/game/systems/combat/**`, `src/game/objects/projectiles/**`, `src/data/weapons.ts`, `src/data/statusEffects.ts` | `tests/game/systems/combat/**` |
| magic-ability-specialist | `src/game/systems/magic/**`, `src/data/abilities.ts` | `tests/game/systems/magic/**` |
| class-system-specialist | `src/game/systems/classes/**`, `src/data/classes.ts`, `src/data/specializations.ts`, `src/data/playerStates.ts` (alle `player_state`-Definitionen; Einträge anderer Systeme auf Zuruf) | `tests/game/systems/classes/**` |
| enemy-boss-designer | `src/game/systems/enemies/**`, `src/game/objects/enemies/**`, `src/data/{enemies,bosses,regions}.ts`, `src/data/waves/**` | `tests/game/systems/enemies/**` |
| roguelite-progression-specialist | `src/game/systems/progression/**`, `src/data/{passives,relics,progression}.ts` | `tests/game/systems/progression/**` |
| ui-ux-designer | `src/ui/**` (ohne `tokens.css`) | `tests/ui/**` |
| qa-test-engineer | `vitest.config.ts`, `tests/setup.ts`, `tests/{shared,data,architecture}/**`, Abnahmetests | – |
| performance-engineer | keine Dateien; Bericht `docs/PERFORMANCE_REVIEW_M2.md` | – |
| technical-documentation | `README.md`, `CHANGELOG.md`, `docs/README.md` | – |

## 4. Schritte und Arbeitspakete

Je Schritt laufen höchstens zwei Pakete parallel. Ein Schritt beginnt erst, wenn der vorige geprüft ist.

### Schritt 1 – Verträge und Werkzeuge

**A1 · software-architect: Schemas Stufe 1+2, Verträge**
- Dateien: `src/shared/content/**`, `src/shared/events/**`, `src/shared/state/**`, `src/data/index.ts`.
- Inhalt:
  - `EffectDef`, `StatusEffectDef` und `PlayerStateDef` mit Validierung. Erweiterungen von `WeaponDef`, `AbilityDef`, `EnemyDef`, `RegionDef` und `ClassDef`. Neu: `PassiveDef`, `RelicDef`, `BossDef`, `SoundPatchDef`, `MusicPieceDef` (TA 17.6).
  - Prüfung auf global eindeutige Inhalts-IDs.
  - `Settings`-Felder: `audio.muted`, `hit_stop`, Bildschirmwackeln, Schadenszahlen, Blut. Dazu `PerfStats.maxFrameTimeMs`.
  - M2-Events in der Event-Map: Level-up-Angebot und -Wahl, Spezialisierungsdialog, Boss-Leiste, Spielerzustände, `regionBeat`/`bossBeat`, Run-Ergebnis.
  - Leere, registrierte Datenmodule für alle Dateien aus Tabelle 3.
- Abnahme: typecheck, lint und test grün. Jede neue Validierung hat einen Positiv- und einen Negativfall; diese Testliste geht an QA. Bestehende Daten bleiben gültig.

**B1 · web-platform-engineer: Werkzeuge**
- Dateien: `package.json` (Skript `art:build`), `tools/art/tsconfig.json`, `eslint.config.js` (Grenzen für `src/audio`), `src/bridge/**` (Audio-Host-Gerüst, Entsperrung beim ersten echten Klick, P-I6).
- Abnahme:
  - `npm run art:build` läuft unter Node 22.14 ohne neue Abhängigkeit.
  - ESLint verbietet Phaser- und React-Importe in `src/audio`.
  - Prüfung von T4, T5 und T8 im Bericht.

### Schritt 1 – Ergebnis (2026-12-04)

- A1 und B1 sind abgenommen: typecheck, lint, 341/341 Tests, build und `art:build` grün.
- **Standardentscheidungen des project-directors:**
  - `src/audio` darf `src/shared` und `src/data` importieren (TA 17.3).
  - Neue Inhaltsarten stehen vorerst in `EXTENDED_CONTENT_KINDS`, neue Felder sind optional. Grund: Bestehende QA-Fixtures sollen nicht brechen.
  - `player_state`-Daten liegen beim class-system-specialist (Tabelle 3).

### Schritt 1b – Tests nachziehen und Verträge schließen

**Q1 · qa-test-engineer** (allein, danach A2)
- Inhalt:
  - Fixtures auf alle Inhaltsarten umstellen.
  - Testliste aus A1 umsetzen: 15 Regelgruppen, je Regel ein Positiv- und ein Negativfall.
  - Architekturtest um den Layer `audio` erweitern; nur `bridge` darf ihn importieren.
- Abnahme: Tests grün; jede Validierungsregel aus A1 hat beide Fälle.

**A2 · software-architect** (klein)
- Inhalt:
  - `EXTENDED_CONTENT_KINDS` in `CONTENT_KINDS` zusammenführen.
  - M2-Pflichtfelder wieder als Pflichtfelder führen.
  - `playerStates` registrieren.
  - `validateDefinitions.ts` unter 200 Zeilen teilen.
- Abnahme: typecheck, lint, test grün.

### Schritt 2 – Spielwelt und Grafik-Pipeline

**C1 · gameplay-developer: Kern-Spielwelt**
- Dateien: Bereich gameplay-developer (Tabelle 3).
- Inhalt:
  - `GameClock` als einzige Zeitquelle mit Zeitfaktor, Hit-Stop und Pause; der Loop schläft in der Pause (TA 17.4, P-L2).
  - Rendering nach TA 17.1: Zeichenfläche 640·k × 360·k, Kamera-Zoom k/3, Rundung auf Bildschirmpixel.
  - Spieler mit Bewegung (200 u/s) und Ausweichen: 1 Ladung, 3 s Abklingzeit, Eingabepuffer 0,15 s, I-Frames.
  - Hindernisse und Kollisionen, Spatial Grid.
  - Realistischer Stressmodus mit Arcade-Bodies, Overlaps und Projektilen (P-M1); `maxFrameTimeMs` im Perf-Panel (P-M2).
- Abnahme:
  - Unit-Tests für `GameClock`, Dash-Regeln und Spatial Grid.
  - `?stress=` realistisch: Messwerte im Bericht.
  - Bewegung zittert bei 200 u/s nicht (ART 2.3).

**D1 · art-director: prozedurale Pixel-Art**
- Dateien: Bereich art-director.
- Inhalt:
  - `palette.json` aus einer Quelle.
  - Generator `tools/art` (TA 17.2) für die Spielerfiguren der 3 Klassen, das Tileset und die Hindernisse von Region 1, Projektile und Treffer-Effekte als Grundsatz, Pickups (Essenz).
  - Atlanten eingecheckt, Hash-Test.
  - Design-Tokens übernommen (T1).
- Abnahme:
  - Atlanten lassen sich reproduzierbar erzeugen.
  - Kontrast der Gefahrenfarbe `#FF2B2B` gegen den Hintergrund nachgewiesen.
  - Keine Fremd-Assets.

> **Prüfpunkt Projektinhaber 1:** Figur läuft und weicht in der gezeichneten Region-1-Karte aus. Der Stressmodus hält 60 FPS.

### Schritt 1b und 2 – Ergebnis (2026-12-04)

- Q1, A2, C1 und D1 sind abgenommen. F1 (Audio-Schicht) wurde aus Schritt 3 vorgezogen und ist ebenfalls abgenommen.
- Gesamtprüfung: typecheck, lint, 668/668 Tests, build grün. `art:build` reproduziert die eingecheckten Atlanten.
- Stressmodus mit 300 Gegnern, Arcade-Bodies und bis zu 200 Projektilen: ca. 60 FPS, p99 17 ms. Vereinzelte Ausreißer über 33 ms prüft der performance-engineer.
- Detailentscheidungen des project-directors:
  - `tests/art` und `tests/audio` sind in `vitest.config.ts` eingebunden.
  - Der Atlas-Test hat ein Zeitlimit von 30 s.
  - Essenz-Frames sind 10×10 statt 8×8 (Begründung des art-directors).

### Schritt 2b – Anschlüsse (vor oder mit Schritt 3)

| Paket | Agent | Inhalt |
|---|---|---|
| A3 | software-architect | Audio-Vertrag: `duration` für Cues, Start/Stop für Schleifen, Einstellung `dash_ready_cue`, `voiceStats`. Außerdem: `RegionDef.beat` und Kartenbeschreibung (Hindernisse) für `lost_forest`, `DebugOptions` (Zeitfaktor, `physicsDebug`), Einstellung `render_quality` als Deckel für k, Validierung `baseWeight` ∈ {100, 70, 45} |
| B2 | web-platform-engineer | Audio-Host in `src/bridge` (`createAudioModule`, Unlock, Settings, `soundCuesEmitted`, Beats, Musik bei Run-Start und -Ende); eigene tsconfig für `tests/art` (typisierte Importe) |
| C2 | gameplay-developer | Klang-Cues und `regionBeat` aus dem Spiel senden, Hit-Stop-Anschluss, Boden-RenderTexture nach Kontextverlust neu erzeugen |
| K0 | ui-ux-designer | `maxFrameTimeMs` im Perf-Panel, Texte für `caption.sfx_*`, Settings-Oberfläche für die neuen Einstellungen |

### Schritt 2b – Ergebnis und Sammelliste (2026-12-06)

A3, B2, C2, K0 und F2 sind fertig; J1 wurde aus Schritt 5 vorgezogen und ist ebenfalls fertig.

**A4 · software-architect – erledigt am 2026-12-07.** Alle Punkte der Liste unten sind umgesetzt. `ENFORCE_WEAPON_BASE_WEIGHTS` ist eingeschaltet. Die Gesamtprüfung ist grün: 1078 Tests und Build.

Offen bleiben folgende Folgearbeiten:
- audio-designer: `setPauseMix`; danach muss die Bridge angebunden werden.
- gameplay-developer: Screenshake über `ScreenShakePort` und das Kontextverlust-Verhalten nach TA 11.2.
- web-platform-engineer: `region.musicId`.

Ursprüngliche Liste:
- Audio:
  - Schleifenmethoden im `AudioPort` und `voiceStats().dropped` werden Pflicht; danach `?.` in der Bridge entfernen.
  - Methode zum Dämpfen der Musik in der Pause (AUDIO 3.6/3.7).
  - Optional `RegionDef.musicId`.
  - Vertragskommentare verweisen auf das `params`-Format in `soundPatches.ts`.
- Settings:
  - `audio.soundCaptions` anlegen.
  - `gameplay.damageNumbers` dreistufig (an, reduziert, aus).
  - `reduceScreenShake` entfernen.
- Feedback: Event oder Schnittstelle für Bildschirmwackeln (`GameFeedback.screenShake(shakeClass)`); Entscheidung, ob WebGL-Kontextverlust nicht mehr fatal ist.
- Progression (Wünsche J1):
  - `PassiveDef` mit `baseWeight`, `minLevel`, `paths`, `requires`/`excludes`.
  - `RelicDef` mit `paths`, `startable`, `sources` und Auslösern.
  - `ProgressionRulesDef` um `RunProgressionRules` erweitern.
  - `ClassDef.leadWeaponFamilies`.
  - Kanon `SLOT_COUNTS`, `PATH_OFFER_RULES`.
  - Event-Erweiterungen: `fallback`-Option, `LevelUpOffer.source`, `PauseReason 'chest'`, `replaceRelicIndex`.
  - Exporte in `src/data/index.ts`.
- `ENFORCE_WEAPON_BASE_WEIGHTS` einschalten, sobald `weapons.ts` (E1) nur 100/70/45 enthält.

**Doku-Nachträge:**
- TA 17.3/17.4: Audio-Host am `GameContainer`, `?timescale`, `?physics`, `tsconfig.test-art.json`.
- AUDIO 8.4: `params.duration`/`inputs`.
- UI 12.2: `render_quality` mit Automatisch/1×–4×, `damage_numbers`.

**Abstimmung game-designer (erledigt 2026-12-06):**
- Ein Angebot enthält höchstens 1 Evolution, die älteste zuerst. PROGRESSION und WEAPON sind abgeglichen; der Code wird in A4 angepasst.
- Magnetwerte bestätigt (PROGRESSION 2.1).
- UI 12.1/12.2 nachgezogen.
- Offen für später: Evolutionen von Fähigkeiten in `readyEvolutions` mit H1. UI-Text „Evolution bereit“ bei mehreren Evolutionen mit K1.

**Offen für K1:** Reiter mit Q/E in den Einstellungen; Untertitel-Anzeige.

**E1 – Ergebnis (2026-12-07):**
- Kampfsystem und 12 MVP-Waffen sind fertig. WEAPON 11 enthält 12 eindeutige IDs.
- ST-DPS aller Waffen auf Stufe 1 liegt innerhalb von ±1 % der Referenz.
- Stagger `pyrrhen_forgehammer` → `bone_king` nach 25,7 s; Ziel ist 27 ± 2 s, der erste Schlag fällt bei 0,5 s.

**A5 · software-architect (Wünsche aus E1):**
- `StatusEffectDef`-Felder: `dotRatio`, `magnitude`, `immunityAfter`, `deathJump`, `convertsAt`, `bossSubstituteSlow`. Diese Werte liegen heute in `statusEffectTuning`.
- `WeaponDef`/`EffectDef`-Felder: Krit-Boni, `amountMode`, `maxTargets`, `width`, `homingRate`, `distinctTargets`, `traits` und weitere. Sie liegen heute in `weaponCombatProfiles`.
- Kampf-Events: hit, kill (`creditedToPlayer`), `boss_staggered`, `player_damaged`/`healed`/`died` und weitere.
- `src/data/combat.ts` für `COMBAT_RULES`.

**Zur Prüfung durch den game-designer:** Gegen ein Einzelziel erreicht Stufe 5 nur das 2,05- bis 2,59-Fache von Stufe 1 (Soll ≈ ×2,7). Bogen, Stab, Fokus und Seelenfokus wirken vor allem gegen Gruppen.

**H1 – Ergebnis (2026-12-07):**
- Fertig: 8 Zauber, 6 Klassenfähigkeiten/Ultimates, 4 magische Passive (`src/data/magicPassives.ts`), Manaregel und Reaktionen.
- 68 Tests grün.

Wünsche aus H1:
- **an E1:**
  - Hook vor der Schadensberechnung (Multiplikator pro Treffer/Ziel)
  - Orbit mit Lebensdauer
  - `CastContext.extraCount`/`randomStatus`
  - `chain` trifft auch das erste Ziel
  - buff/barrier/heal im Kampfsystem
- **an A5:**
  - Felder der Cast-Profile in `AbilityDef`
  - Evolutionsfeld für Fähigkeiten
  - Tag `class_only`
  - `magicPassives` ins Bundle aufnehmen
  - `classAbilityId`/`ultimateId` in `classes.ts`
- **an J1:** `readyEvolutions` auch für Fähigkeiten

**G1 – Ergebnis (2026-12-07):**
- 7 Gegner und 2 Elites, Telegraphs, Spawn-Direktor und Wellenplan für 10 min.
- 66 Tests, darunter Ausweichbarkeit je Muster und eine Zeitleiste über 540 s.
- Wünsche für A5b: `EnemyDef`-Felder (heute in `enemyProfiles`), Wellenplan-Schema, `EnemyRuntimeRulesDef`, `CombatTargetAdapter.damageTakenMultiplier`, UI-Texte `enemy.<id>.name`.

**Gesamtprüfung (2026-12-07):**
- 1212/1212 Tests, typecheck, lint und build sind grün.
- Hinweis für L1: Das Einstiegs-Bundle hat 122 KB gzip und liegt damit über dem Budget von 120 KB.

**Nächste Pakete:**
1. A5a (Verträge für HUD, Untertitel und Ergebnis) parallel mit D2 (art-director: Gegner-Frames).
2. Danach C3 (gameplay-developer: Szenen-Einbau) parallel mit K1 (UI).
3. A5b (übrige Schema-Wünsche aus E1, H1 und G1) folgt später.

**D2, G1b, A5a, C3 – Ergebnis (2026-12-09):**
- Gegner-Atlas mit 144 Frames, Renderer mit Telegraph- und Todesanimation.
- HUD-Verträge stehen.
- C3: Das Spiel ist spielbar mit allen Systemen. Ergebnis: 1339 Tests grün.
- Offen nach C3:
  - Sieg ist vorläufig bis G2 (Boss-Ereignis 510 s bzw. 600 s).
  - Feuer- und Angriffssounds der Waffen fehlen.
  - `enemy_attack`-Screenshake fehlt.
  - Buff-Attributmodifikatoren, Relikt-Auslöser, Fähigkeits-Evolutionen fehlen.
  - `dash_lock` im `actionsUpdated` fehlt.
  - Pfadressourcen übergangsweise im Run-Kern (→ I1).
  - Auto-Zielen-Einstellung fehlt (Wunsch an A5b).
  - FPS im Browser noch nicht gemessen.

**K1 – Ergebnis und Gesamtprüfung (2026-12-09):**
- K1 ist fertig: Charakterauswahl, vollständiges HUD, Level-up mit Relikt-Tausch, Spezialisierung, Ergebnis, Reiter in den Einstellungen, Untertitel.
- Gesamtprüfung: typecheck, lint, 1339/1339 Tests und build sind grün.
- Budgets für L1:
  - Einstieg 128 KB gzip (Budget 120)
  - Spiel-Chunk 407 KB gzip (Budget 380)
  - CSS 29 KB roh / 6 KB gzip (Budget 20 KB; klären, ob roh oder gzip gemeint ist)
- Offene UI-Wünsche:
  - semantische Farbtokens und Icons (art-director)
  - `StatDelta` je Option (Architektur)
  - Name der Bossphase
  - Einstellungen für Eingabesperre und Haltedauer
  - Zwischenspeicher der letzten HUD-Events in der Bridge
- Nächste Pakete: I1 (Klassen und Spezialisierungen), G2 (Wächter und Bone King), A5b (Schema-Wünsche), danach L1, M1 und N1.

**Feedback des Projektinhabers nach dem ersten Spieltest (2026-12-09):**
1. Die Charakterauswahl ist grundsätzlich gut. Es fehlen **Bilder der Helden** (Porträts bzw. Vorschau-Sprites der 3 Startklassen).
2. Der **Auto-Angriff** soll im HUD wie die Klassenfähigkeit sichtbar sein: Abklingzeit bzw. Wischer pro Waffe, damit man sieht, wann der nächste Angriff kommt.
3. Das Level-up ist grundsätzlich gut. Gewünscht sind **Bilder bzw. Icons** für Waffen, Fähigkeiten, Passive und Relikte auf den Karten (und in den HUD-Slots).
4. **Musik:** passende Hintergrundmusik. Die vorhandene Waldmusik ist im Verhältnis zu den Effekten zu leise. Mix anheben, mehr musikalische Substanz, eventuell Menümusik.

Daraus folgende Pakete (vor I1 und G2 oder parallel dazu):
- **D3** art-director: Heldenporträts (3 Startklassen) und Icons für alle MVP-Waffen, -Zauber, -Passive und -Relikte sowie die Klassenfähigkeiten, dazu semantische Farbtokens (K1-Wunsch).
- **A5b** software-architect: Waffen-Abklingzeiten im `actionsUpdated`- oder `loadoutUpdated`-Vertrag, Icon-Keys in den Inhaltsdaten bzw. in `src/data/art`, dazu die übrigen Schema-Wünsche aus E1, H1, G1 und K1.
- **C4** gameplay-developer: Waffen-Abklingzeiten senden; Feuer- und Angriffssounds der Waffen; `dash_lock` in `actionsUpdated`.
- **K2** ui-ux-designer: Porträts in der Charakterauswahl, Icons auf den Level-up-Karten und in den Slots, Waffen-Abklingzeiten im HUD.
- **F3** audio-designer: Musik-Mix (Pegel der Musik gegenüber SFX), Überarbeitung der Waldmusik, Menümusik `music_main_theme`, `setPauseMix`.

**Szenen-Einbau:** Kampf und Progression bindet der gameplay-developer zusammen mit G1 (Gegner) ein. Die Anleitungen stehen in den Berichten von E1 und J1.

### Schritt 3 – Kampf und Ton

**E1 · combat-weapon-specialist: Kampfsystem und Waffen**
- Dateien: Bereich combat-weapon-specialist.
- Inhalt:
  - Schadenspipeline mit allen Schritten (COMBAT 3), einschließlich `hits_enemies`, Hit-Registry, Durchschlag, Rüstung und Resistenz, Krit.
  - Statuseffekte, Stagger (7.6), Knockback und Zug (≤ 120 u/s), `imbue`.
  - Projektile mit Hindernisregel (Q20) und Pool.
  - Die 11 MVP-Waffen (WEAPON 11) mit Stufen 1–5 und `baseWeight`. Evolutionen nur dort, wo das Partner-Passiv im MVP-Pool ist.
  - Schadenszahlen und Hit-Stop über Events.
- Abnahme:
  - Testkriterien aus COMBAT 15 und WEAPON 12 als Unit-Tests.
  - Simulation: ST-DPS aller 11 Waffen liegt im Korridor (±15 %).
  - Stagger-Nachweis: `pyrrhen_forgehammer` Stufe 3 staggert `bone_king` (Schwelle 600) nach 27 s ± 2 s (COMBAT 7.6).

**F1 · audio-designer: Audio-Schicht**
- Dateien: Bereich audio-designer.
- Inhalt:
  - `AudioDirector`, Synth, Busse, Stimmenbegrenzung, Mute (TA 17.3).
  - Klangrezepte für Kernaktionen: Treffer, Ausweichen, Level-up, Essenz, UI, Warnungen.
  - Regionsmusik Region 1, gekoppelt an `regionBeat`.
- Abnahme:
  - Unit-Tests für Rezepte (Validierung) und Stimmenbegrenzung.
  - CPU-Budget der Synthese laut TA 13.2 eingehalten.
  - Ohne ersten Klick kein Ton und keine Fehlermeldung.

### Schritt 4 – Gegner und Magie

**G1 · enemy-boss-designer: Gegner von Region 1**
- Dateien: Bereich enemy-boss-designer.
- Inhalt:
  - 7 Gegner und 2 Elites mit KI und Zielmodell (Spieler und Verbündete, `target_lost`).
  - Angriffsankündigungen (`telegraph`).
  - Spawn-Direktor mit Wellenplan für 10 min (ENEMY 8), Essenz-Drops.
- Abnahme:
  - Jedes Angriffsmuster ist mit einer Dash-Ladung je 3 s vermeidbar (Testfall je Muster).
  - Die Zeitleiste von Region 1 läuft in der Simulation durch.
  - Gegnerlimit und Budgets werden eingehalten.

**H1 · magic-ability-specialist: Magie**
- Dateien: Bereich magic-ability-specialist.
- Inhalt:
  - Mana und Manaregel (Q5).
  - 6 Elementarzauber, `chaos_bolt`, `umbral_bolt` (M8).
  - 4 magische Passive, Elementreaktionen.
  - Klassenfähigkeiten der 3 Startklassen.
- Abnahme:
  - Testkriterien aus MAGIC als Unit-Tests.
  - Union-Zauber kosten kein Mana; im MVP betrifft das nur die Regel.

### Schritt 5 – Klassen und Progression

**I1 · class-system-specialist: Klassen**
- Dateien: Bereich class-system-specialist.
- Inhalt:
  - Warrior, Elementalist und Magic Swordsman mit Startwaffe, Klassenmerkmal und `player_state`-Modi (`lead_element` …).
  - Je eine Spezialisierung, Wahl bei Level 15 (Q8).
- Abnahme:
  - Klassentests aus CLASS.
  - Magic Swordsman bekommt nie `frost`.
  - Die Spezialisierungswahl ist Pflicht und kommt vor der Level-up-Auswahl.

**J1 · roguelite-progression-specialist: Run-Progression**
- Dateien: Bereich roguelite-progression-specialist.
- Inhalt:
  - XP-Kurve und Essenz.
  - Level-up mit drei Optionen und Angebotsgewichten (`baseWeight`, Leitfamilie). `luck` wirkt nicht auf `baseWeight`.
  - 10 allgemeine Passive und 10 Relikte, Elite-Truhen.
  - Evolution als garantierte Option.
  - Run-Ergebnis als Event; noch kein Speicherstand, der kommt in M3.
- Abnahme:
  - Angebote sind mit Seed reproduzierbar.
  - Die Simulation erreicht Level 15 im Zielzeitfenster von PROGRESSION.

### Schritt 6 – Bosse und Benutzeroberfläche

**G2 · enemy-boss-designer: Regionswächter und Boss**
- Inhalt:
  - `barrow_warden` im offenen Feld (E3).
  - `bone_king` mit allen Phasen, `staggerable`/`stagger_escalation`, `bossBeat`.
  - Hit-Stop beim Tod.
- Abnahme:
  - Stagger-Zeitziel 25–35 s (DR C06) in der Simulation.
  - Phasenwechsel sind nicht staggerbar.
  - Mindestankündigungen sind eingehalten.

**K1 · ui-ux-designer: Bildschirme und HUD**
- Dateien: `src/ui/**`.
- Inhalt:
  - Charakterauswahl. Die Regionsauswahl entfällt (UI O2).
  - Vollständiges Run-HUD: Leben, Mana, Dash-Anzeige mit gesperrtem Zustand, XP, Zeit, Boss-Leiste mit Stagger, Spielerzustände.
  - Level-up-Karten ohne Seltenheitsrahmen (Q14), Spezialisierungsdialog, Ergebnisbildschirm.
  - Einstellungen: `mute`, `hit_stop`, Bildschirmwackeln (70 %), Schadenszahlen, Blut.
  - Alle Texte als Schlüssel (Q11).
- Abnahme:
  - Abnahmekriterien aus UI 16 für die M2-Teile.
  - Bedienung vollständig mit Tastatur.
  - Komponententests.

> **Prüfpunkt Projektinhaber 2:** Ein vollständiger Run mit jeder der drei Klassen läuft bis zum Bone King und zum Ergebnisbildschirm.

### Schritt 7 – Abnahme

**L1 · performance-engineer:** Messung mit realistischer Last über einen vollen Run, Heap-Verlauf, Bericht `PERFORMANCE_REVIEW_M2.md`. Abnahme: Budgets aus TA 13.2 sind eingehalten oder die Abweichungen sind mit Maßnahmen benannt.

**M1 · qa-test-engineer:** Abnahmetests über die Testkriterien aller Dokumente, Architekturtest für `src/audio`, Smoke-Test des Runs, Fehlerliste. Abnahme: typecheck, lint, test und build grün; keine offenen Fehler der Schwere „blockierend“.

Danach aktualisiert **technical-documentation** (N1) README und CHANGELOG, der project-director die Roadmap.

> **Prüfpunkt Projektinhaber 3:** Abnahme von Milestone 2.

## 5. Abhängigkeiten (Kurzform)

A1 → alle Inhaltspakete · B1 → D1, F1 · C1 → E1, G1 · E1 → G1, H1, I1 · H1 → I1 · G1 + J1 → G2, K1 · alles → L1, M1.

## 6. Freigaben des Projektinhabers (alle bestätigt am 2026-12-04)

| Nr. | Punkt | Vorschlag |
|---|---|---|
| F1 | **Rendering:** große Zeichenfläche (640·k × 360·k) mit Kamera-Zoom statt einer internen 640 × 360-Fläche (TA 17.1). Grund: kein Zittern bei 200 u/s (ART 2.3). | annehmen |
| F2 | **Grafik-Pipeline zur Build-Zeit:** `npm run art:build` erzeugt Atlanten. Sie werden eingecheckt; dafür wird das Node-Flag `--experimental-strip-types` genutzt, ohne neue Abhängigkeit (TA 17.2). | annehmen |
| F3 | **Dateibesitz und Testbesitz** wie in Abschnitt 3 (löst T2 und T3) | annehmen |
| F4 | **Reihenfolge und Prüfpunkte** wie in Abschnitt 4 | annehmen |
