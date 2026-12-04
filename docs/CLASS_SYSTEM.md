# Klassensystem

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Die drei Pfade und alle 28 Klassen von **ABYSS – THE LAST SPARK**. Besitzer: **class-system-specialist**.

Grundlage ist der Kanon in `GAME_DESIGN.md` (Abschnitt 8, inklusive Änderungsprotokoll 8.18). IDs, Attribute, Schadensarten, Statuseffekte, Ressourcen, Tags, Slots, Waffenfamilien und Schulen stammen von dort. Rahmenwerte für Zauber, Ultimates und Klassenfähigkeiten mit Schule kommen aus `MAGIC_SYSTEM.md` (1.6, 1.7), Schadensformel, Bonusgruppen, Rüstung und Effekt-Bausteine aus `COMBAT_SYSTEM.md` (4, 12), Angebots- und Freischaltregeln aus `PROGRESSION_SYSTEM.md` (2.5, 2.7, 5.4, 5.5). Entscheidungen des Projektinhabers und Standardentscheidungen stehen in `DECISIONS.md` (Kürzel „DECISIONS Qxx“), Konfliktauflösungen in `DESIGN_REVIEW.md` (Kürzel „DR Cxx“).

Kennzeichnungen:
- **Startwert:** Alle Zahlen sind Startwerte für das Balancing und werden in den Klassendaten gepflegt.
- **Startwaffen-IDs:** Alle Startwaffen sind reguläre Waffen aus `WEAPON_SYSTEM.md` (Kanon 8.14, 8.18-1; DR C01). Die früheren Arbeits-IDs sind ersetzt (Zuordnung in 3.3 und 1.12).
- **Vorschlag:** Erfindung dieses Dokuments, die eine Abstimmung mit einem anderen System braucht.
- **Entschieden:** Frühere Annahmen, Vorschläge und offene Fragen, die inzwischen entschieden sind, tragen den Vermerk „entschieden – siehe DECISIONS Qxx / DR Cxx“.
- **Längen:** „px“ bedeutet in diesem Dokument immer Welteinheit (`u`) (Kanon 8.1, DR C05).

---

## Inhalt

1. Grundregeln für alle Klassen
2. Die drei Pfade
3. Klassenübersicht
4. Way of Steel – 10 Klassen
5. Arcane Power – 9 Klassen
6. Union – 9 Klassen
7. Abgrenzung ähnlicher Klassen
8. Klassen und Verderbnis
9. MVP-Staffelung
10. Balancing-Leitplanken und Prüfregeln
11. Annahmen über andere Systeme
12. Kanon-Änderungsvorschläge
13. Offene Fragen

---

## 1. Grundregeln für alle Klassen

### 1.1 Was eine Klasse festlegt

Eine Klasse ist ein Echo eines gefallenen Helden (`GAME_DESIGN.md` 3.4). Sie legt fest:

| Bestandteil | Datenfeld (fachlich) | Regel |
|---|---|---|
| Pfad | `path` | `steel`, `arcane` oder `union`; bestimmt alle Filter (Kanon 8.2) |
| Klassenwerte | `stat_modifiers` | Abweichungen von den Basiswerten (Kanon 8.3), siehe 3.2 |
| Startwaffe | `start_weapon` | ID einer regulären Waffe aus `WEAPON_SYSTEM.md` (Kanon 8.18-1); belegt Waffen-Slot 1, kann gestuft, aber nicht abgelegt werden; Sonderverhalten liegt im Klassenmerkmal (1.12) |
| Leitwaffenfamilien | `lead_weapon_families` | Angebotsgewicht ×2 (PROGRESSION 2.5.4) |
| Schulen | `primary_school`, `secondary_school` | nur Arcane und Union; Angebotsgewicht ×3 / ×2 / ×0,5 (Kanon 8.12) |
| Klassenfähigkeit | `class_ability` | Rechtsklick, fest, Stufen 1–3 |
| Ultimate | `ultimate` | Q bei Funke = 100, fest, Stufen 1–3 |
| Klassenmerkmal | `class_passive` | dauerhaft, kein Slot |
| Klassen-Upgrade-Pool | `class_upgrades` | Stufen von Klassenfähigkeit und Ultimate plus 2 exklusive Upgrades (`class_only`) |
| Spezialisierungen | `specializations` | 2 je Klasse, Wahl bei Level 15 |
| Synergie-Tags | `synergy_tags` | für Upgrade-Synergie (PROGRESSION 2.5.4) und Altar-Gewichtung (CORRUPTION 5.3) |
| Freischaltung | `unlock` | Bedingung und Kosten (Abschnitt 1.7) |
| Komplexität | `complexity` | 1–3, für die Klassenauswahl; Werte in 3.1 (UI K8 angenommen – entschieden, siehe DR 3.7) |
| Spielerzustände | `player_states` | Liste der `player_state`-Einträge der Klasse (Kanon 8.7), siehe 1.11 |
| Anzeige | `name_key`, `role_key`, `description_key`, `preview_asset` | Lokalisierungsschlüssel |

### 1.2 Klassenwerte

- Klassenwerte sind **Abweichungen** vom Basiswert des Kanons (z. B. `max_health` 120 statt 100).
- Bandbreite: `max_health` 80–130, `armor` 0–15, `move_speed` 0,92–1,12. Rüstung wirkt nach `armor / (armor + 100)` (COMBAT 4.6): 15 Rüstung ≈ 13 % Reduktion.
- Klassenboni auf Schaden mit Zustands-, Ziel- oder Positionsbedingung (z. B. Grimm des Berserkers, Ruhm des Gladiators) gehören zur Bonusgruppe **C – Bedingt** (COMBAT 4.3, Deckel +150 %). Reine Tag-Boni (z. B. „+15 % Schaden des Leitelements“ ohne weitere Bedingung) gehören zu **P – Macht**.
- Schutz durch Blocken, Auren oder Haltungen nutzt `damage_reduction` (COMBAT 4.11, Deckel 40 %).

### 1.3 Klassenfähigkeit

| Pfad | Art | Kosten | Mindest-Abklingzeit | Quelle |
|---|---|---|---|---|
| Steel | Technik (`technique`) | 15–40 `resolve` | 2 s | dieses Dokument |
| Arcane | Zauber (`spell`, Schule gesetzt) | 20–40 `mana` plus Schulpreis | 4 s | MAGIC 1.7 |
| Union | Zauber (`spell`, Schule gesetzt) | 25–50 `resonance` plus Schulpreis | 3 s | MAGIC 1.7 |

- Alle Union-Klassenfähigkeiten in diesem Dokument sind Zauber mit Schule. Damit erfüllt jede Union-Klasse die **Identitätsregel** (Kanon 8.2.5), und jede Auslösung **verzaubert** die Waffe (MAGIC 12.2).
- Die angegebenen Abklingzeiten sind Endwerte. Der Union-Faktor ×1,2 (MAGIC 1.4) ist bei Klassenfähigkeiten bereits eingerechnet.
- `cooldown_reduction` verkürzt die Abklingzeit bis zum Kanon-Deckel von 50 %, aber nie unter die Mindest-Abklingzeit des Pfads.
- Steel: Kampfgeist startet bei 0. Die Klassenfähigkeit ist also erst nach den ersten Treffern bereit. Das ist gewollt.
- Union: Resonanz auszugeben verzögert den automatischen Einklang. **Kernentscheidung jeder Union-Klasse:** jetzt die Klassenfähigkeit nutzen oder auf den Einklang sparen.
- **Schadensformel:** Klasseneffekte geben `W_base` als `a + b × Lv` an (Lv = Spielerlevel, wie die Aschespur in CORRUPTION 6.7). Beispiel: `30 + 6 × Lv` = 36 auf Level 1, 120 auf Level 15, 210 auf Level 30. Darauf wirken alle Bonusgruppen (COMBAT 4.1).

### 1.4 Ultimate

- Auslösung bei Funke = 100 (Taste Q). Kostet den gesamten Funken und **nie Mana** (MAGIC 1.6).
- **Steel:** immer eine Technik mit Tags `technique`, `ultimate`, meist mit `radiant`-Schaden (Kraft des Funkens, Kanon 8.2.1).
- **Arcane und Union:** entweder ein Zauber (`spell`, `ultimate`, Schule, Schulpreis nach MAGIC 1.6) oder Funkenkraft (`radiant`, `ultimate`, ohne Schule). Die Variante steht bei jeder Klasse.
- **Machtbudget (MAGIC 1.6):** Stufe 1 ≈ 8 s Einzelziel-DPS des Referenz-Builds zum Auslösezeitpunkt (Lv 15 ≈ 900, Lv 25 ≈ 1 900, Lv 30 ≈ 2 600 Schaden auf ein Ziel), dazu eine Flächenwirkung, die `swarm`-Gegner räumt. Stufe 2 ≈ ×1,3, Stufe 3 ≈ ×1,6 oder neue Eigenschaft. Defensive Ultimates gleichen fehlenden Schaden durch Überleben aus.

### 1.5 Klassen-Upgrade-Pool

Jede Klasse hat einen eigenen Pool mit `class_only`-Upgrades:

| Upgrade | Slot | Mindestlevel (`min_level`) | Regel |
|---|---|---|---|
| Klassenfähigkeit Stufe 2 / 3 | keiner | 6 / 16 | PROGRESSION 2.5.2 |
| Ultimate Stufe 2 / 3 | keiner | 10 / 20 | PROGRESSION 2.5.2 |
| Exklusives Passiv | Passiv-Slot | 1 | 5 Stufen, nur Attribute oder Auslöserregel (Kanon 8.7) |
| Exklusive Fähigkeit (`auto`) | Fähigkeits-Slot | 3 | 5 Stufen; Steel: Technik, Arcane: Zauber mit Mana, Union: Zauber oder Technik |
| Spezialisierungs-Upgrade | je nach Art | 15 | nur nach Wahl der Spezialisierung (`specialization_only`) |

- Stufen 2 und 3 von Klassenfähigkeit und Ultimate bringen immer eine **sichtbare** Änderung (Form, Anzahl, neue Eigenschaft), keine reine Prozentsteigerung. Der Stufenfaktor `L` bleibt 1,0, sofern nicht anders angegeben.
- Exklusive Upgrades folgen dem Stufenmuster aus MAGIC 3 (Stufe 5 bringt eine qualitative Neuerung). In diesem Dokument stehen Startwert und Steigerung, die Stufe-5-Neuerung erarbeite ich gemeinsam mit dem Magic & Ability Specialist beim Anlegen der Daten (entschieden – siehe DECISIONS 4, CLASS O3).
- **Kennzeichnung (DR C09, Kanon 8.7):** „exklusiv“ in den Klassenkapiteln heißt in den Daten `class_only: <class_id>`; Spezialisierungs-Upgrades tragen zusätzlich `specialization_only: <specialization_id>`. Klassenexklusive Passive gehören zum gemeinsamen Passiv-Pool (allgemein + magisch + klassenexklusiv); die Gesamtliste und die Angebotsregeln führt `PROGRESSION_SYSTEM.md`. Exklusive Passive bleiben **ohne** Wirkungsinstanz, ohne `spell` und ohne `school` in `tags`; Bezüge auf andere Objekte (z. B. „stärkt Runen“, „stärkt die Klassenfähigkeit“) stehen in `synergy_tags`.
- **IDs:** Alle IDs dieses Dokuments (Klassenfähigkeiten, Ultimates, Klassenmerkmale, exklusive Upgrades, Spezialisierungen) sind **global eindeutig** über alle Inhaltsobjekte (Kanon 8.1, 8.18-5). Kollisionen wurden in der Korrekturrunde bereinigt (siehe Änderungsprotokoll).

### 1.6 Spezialisierungen

- Wahl **im Run bei Level 15** (Kanon 8.7, PROGRESSION 2.7; entschieden – siehe DECISIONS Q8). Eine pro Run, endgültig.
- **Dialog (entschieden – siehe DECISIONS 5.1, DR C22):** Der Spezialisierungsdialog erscheint immer bei Level 15, **vor** der Level-up-Auswahl. A ist wählbar, eine gesperrte B erscheint als Umriss mit Freischaltbedingung. Die Wahl ist Pflicht.
- Jede Spezialisierung verändert **drei Dinge**: die Klassenfähigkeit (neue Variante, erreichte Stufen bleiben erhalten), das Klassenmerkmal und den Klassen-Pool (1 neues `specialization_only`-Upgrade, bei Bedarf 1 Upgrade entfernt).
- **Qualitätsregel:** Die zwei Spezialisierungen einer Klasse unterscheiden sich in **Distanz, Tempo oder Risiko**, nicht nur in Zahlen.
- Spezialisierung **A** ist mit der Klasse freigeschaltet. Spezialisierung **B** kostet `class_mastery` Rang 3 und 2 Funkenkerne (PROGRESSION 5.5).

### 1.7 Freischaltung

- Startklassen: `warrior`, `elementalist`, `magic_swordsman` (Kanon 8.13; entschieden – siehe DECISIONS Q7).
- **Hunter:** keine vierte Startklasse; wird frei, sobald ein Run 6:00 erreicht (`run_survived: 360`, 0 FK; entschieden – siehe DECISIONS Q7 und 5.2).
- Die übrigen 25 Klassen folgen dem Modell aus PROGRESSION 5.4. Ich übernehme Bedingungen und Kosten von dort unverändert (Summe 58 Funkenkerne). Begründungen und thematische Einordnung stehen bei jeder Klasse.
- **Mastery-Inhalt:** Ab `class_mastery` Rang 4 ist für jede Klasse eine **alternative Startwaffe** aus einer ihrer Leitfamilien wählbar (Möglichkeit statt Wert, PROGRESSION 5.5); der Weaponmaster wählt dann frei aus allen Steel-Familien (entschieden – siehe DECISIONS 4, CLASS O7). Die Waffen liefert `WEAPON_SYSTEM.md`; zulässig sind nur reguläre Waffen, die die Pfad- und Schulfilter der Klasse bestehen.
- **Farbvarianten:** ab `class_mastery` Rang 2, Gestaltung beim Art Director (entschieden – siehe DECISIONS 4, CLASS O8).

### 1.8 Legende für die Klassenkapitel

| Abkürzung | Bedeutung |
|---|---|
| Lv | Spielerlevel |
| KG | Kampfgeist (`resolve`) |
| Res. | Resonanz (`resonance`) |
| CD | Abklingzeit (Endwert vor `cooldown_reduction`) |
| Distanz | Nah ≤ 180 px, Mittel 180–350 px, Fern ≥ 350 px |
| Komplexität | 1 = Einstieg, 2 = mittel, 3 = anspruchsvoll |
| Tags-Spalte | nur Tags aus Kanon 8.11. Die Auslöseart (`active`, `ultimate`, `class_passive`, Kanon 8.7) steht in der Spalte „Art“; die Objektart-Tags `class_ability` bzw. `ultimate` ergänzen die Daten automatisch. |

### 1.9 Ausweichen (`dash`)

Entschieden – siehe DECISIONS Q6: **Alle 28 Klassen** haben dasselbe Ausweichen, **1 Ladung, 3 s Abklingzeit** (Werte und Regeln: COMBAT 8.3).

- **Keine Klasse und keine Spezialisierung ändert Ladungen, Abklingzeit oder Strecke des Dashs oder sperrt ihn.** Abweichungen kommen nur aus Pakten (Hollow Crown ×2; Ausweichsperre `dash_lock` ausschließlich als Verderbnis-Nachteil, COMBAT 12.4) oder allgemeinen Upgrades mit `on_dash`/`movement` (COMBAT 8.3).
- Bewegungs-Klassenfähigkeiten (Sprint, Sprung, Teleport, Ausfall: z. B. `passing_cut`, `savage_bound`, `umbral_passage`, `arcane_lunge`) sind **eigene Klassenfähigkeiten**, kein Ausweichen. Sie lösen **kein** `on_dash` aus, tragen nicht den Form-Tag `dash_effect` (der ist Ausweich-Upgrades vorbehalten, COMBAT 12.2) und nutzen ihre eigene Unverwundbarkeit laut Klassentext.
- Klasseninhalte, die auf das Ausweichen **reagieren**, ohne es zu verändern, bleiben erlaubt: `flowing_steps` (Assassin, `blade_dancer`: Dash lädt eine Schnitt-Ladung), `twilight_reflex` (Shadowblade: Bonus nach dem Dash), `synergy_tags` `on_dash` bei Assassin und Shadowblade.

### 1.10 Effekt-Bausteine (Namen aus COMBAT 12.2)

Entschieden – siehe DR C02, Kanon 8.18-2: Verbindlich sind die `kind`-Namen aus COMBAT 12.2 und die Schutz-, Kontroll- und Verzauberungsbausteine aus COMBAT 12.4 (Felder, Pipeline-Reihenfolge, Regel für Großangriffe). Klasseneffekte nutzen sie so:

| Klasseneffekt (Beispiele) | Baustein / Feld | Klassen |
|---|---|---|
| gerichteter Block (Deckung, Kegel mit `damage_reduction`) | `buff` mit Modifikator `block_cone` | Knight (`shield_guard`, `sentinel` rundum) |
| Negation aller Treffer für eine Dauer / für n Treffer | `buff` mit Modifikator `negate_charges` (Dauer bzw. Ladungen) | Knight (`iron_reprisal`, `unbroken_line`), Runeknight (`rune_ward`: 4–6 Ladungen, an die Umlauf-Runen gekoppelt, jede verbrauchte Ladung detoniert ihre Rune als Kind-Baustein) |
| Paradefenster mit Riposte | `buff` mit Modifikator `parry_window` (Negation plus Konter-Kind) | Duelist (`blade_catch`) |
| Leben fällt nicht unter 1 | `buff` mit Modifikator `life_floor` | Berserker (`red_hour`) |
| nicht angreifbar | `buff` mit Modifikator `untargetable` | Dragon Knight (`wyrm_descent`, 1 s) |
| Wall, den normale Gegner nicht durchqueren | `zone` mit `blocks_enemies` | Spearmaster (`spear_wall`) |
| Anziehen von Gegnern | Feld `pull` an einem Baustein (`zone`, `aoe` …), keine eigene Art; Bosse immun (COMBAT 12.1) | Knight `sentinel`, Berserker `deathwish`, Warlock `abyssal_rift`, Runemage `inscribe` III, Hunter `snare_trap` III, Spearmaster `spark_lance` III, Necromancer `grave_summons` III |
| Rückstoß | Feld `knockback` | alle Rückstöße |
| Barriere (Absorption mit Dauer) | `barrier` | Magic Swordsman `spellguard` (Frostwehr) |
| Verzauberung der Waffe durch Union-Klassenfähigkeiten | `imbue` (Form-Tag `imbue`) | alle Union-Klassen (MAGIC 12.2) |
| Runen | `trap` mit Form-Tag `rune` | Runemage, Runeknight |
| Beschwörungen, Gefährte | `ally` mit `ally_type: summon` bzw. `companion` | Necromancer, Summoner, Illusionist (Trugbilder), Druid `carrion_mother`, Hunter (Hund) |
| Zielmodi für Fähigkeiten | `densest`, `most_status`, `self` (Kanon 2.3) | Elementalist `triune_cataclysm` III (`densest` als Ersatzziel), Selbstbuffs (`self`) |
| Zielverlust bei Gegnern | Gegnerzustand `target_lost` (ENEMY-Zielmodell, DR C10) | Illusionist (`mirror_flight`), Shadowblade (`shadow_reel`) |

Die übrigen Formen (`melee`, `projectile`, `aoe`, `zone`, `aura`, `chain`, `cone`, `beam`, `orbit`, `heal`, `apply_status`, `resource`) werden unverändert verwendet. Neue Bausteinwünsche gehen über den Project Director an den Combat & Weapon Specialist.

### 1.11 Spielerzustände (`player_state`)

Entschieden – siehe Kanon 8.7, DR 3.1 (K2): Klasseneigene Stapel und sichtbare Zustände sind **Spielerzustände** (`player_state`), keine Ressource und kein Statuseffekt. HUD, Events und Tests behandeln sie einheitlich (UI-Auftrag in DR 5).

| ID | Unterart | Klasse | Bedeutung |
|---|---|---|---|
| `glory` | `counter` (0–10) | Gladiator | Ruhm aus Kill-Serien (4.7) |
| `wrath` | `counter` (Anzeige des aktuellen Bonus) | Berserker | Grimm (4.4) |
| `lead_element` | `buff` ohne Dauer (Vorschlag K9: Unterart `mode`) | Elementalist | aktuelles Leitelement (5.1) |
| `druid_form` | `buff` ohne Dauer (Vorschlag K9: Unterart `mode`) | Druid | aktive Gestalt (5.5) |
| `combat_stance` | `buff` ohne Dauer (Vorschlag K9: Unterart `mode`) | Weaponmaster `stance_master` | Nah- oder Fernhaltung (4.6) |
| `concealed`, `exposed` | `buff` | Illusionist, Shadowblade, Bloodblade `dusk_bleeder` | aus MAGIC 10.2 übernommen |
| `attunement` | `buff` | alle Union-Klassen | Einklang (Kanon 8.4) |

Fallenzahl (Hunter), Runenzahl (Runemage, Runeknight), Hund-Zustand, Gebundene und Herausforderungsziel sind Weltobjekte bzw. Markierungen und werden im HUD als Klassenanzeige geführt (A-U1), nicht als `player_state`.

### 1.12 Startwaffen und Waffenparameter

Entschieden – siehe DR C01, Kanon 8.14 und 8.18-1:

- Jede Startwaffe ist eine **reguläre Waffe aus `WEAPON_SYSTEM.md`** (Abschnitte 5–7). Bevorzugt die Familienstandardwaffe; eine andere Waffe derselben Familie nur, wenn ihr Verhalten die Klassenidentität deutlich besser trägt oder mehrere Klassen dieselbe Familie führen. Seit DECISIONS Q14 haben Waffen keine sichtbare Seltenheit; die frühere Seltenheitsspalte ist nur noch Angebotsgewicht (`base_weight`).
- **Klassenspezifisches Verhalten liegt im Klassenmerkmal**, nicht in der Waffe. Braucht ein Merkmal einen Waffenparameter, ist das ein **allgemeiner Parameter** aus `WEAPON_SYSTEM.md` 10.1 (`allowed_elements`, `element_mode`, `target_priority`; Zielvorrang: COMBAT 12.5), den das Merkmal für die Waffen des Spielers setzt:

| Parameter (WEAPON) | Gesetzt durch | Wert |
|---|---|---|
| `allowed_elements` | Magic Swordsman `blade_and_word` | `[fire, lightning]` für eigene Elementarklingen; `spellguard`: `[frost, lightning]` |
| `allowed_elements` | Storm Knight `stormborn` | `[lightning]` für eigene Elementarklingen |
| `element_mode: class_state` mit `allowed_elements: [<Leitelement>]` | Elementalist `elemental_flow` | Element eigener Stäbe folgt dem Leitelement (Start `fire`); wechselt mit `element_shift` |
| `target_priority: class_target` | Duelist `duel_challenge` | Vorrang für das Herausforderungsziel bei `nearest`/`random`-Waffen |
| `target_priority: highest_health` (`range` 300) | Arcane Duelist `cadence` | Vorrang für das Ziel mit dem meisten Leben im Umkreis von 300 px bei `nearest`/`random`-Waffen |

- Runen aus Stabgeschossen (Runemage) sind **Merkmalseffekte**: Kind-Bausteine des Klassenmerkmals, die an Treffern eigener Waffen hängen; ihre Detonationen zählen nach Kanon 8.4 als direkte Treffer eines Klassenmerkmals mit Schule (magisch). Die Elementvorgabe des Elementalist ändert nur Schadensart und Status des Stabtreffers, nicht seine Trefferklasse (bleibt Treffer einer magischen Waffe).
- Wird eine Klasse freigeschaltet, kommt ihre Startwaffe in den allgemeinen Waffenpool (WEAPON 9).

---

## 2. Die drei Pfade

### 2.1 Way of Steel (`steel`)

> *„Kein Wort, kein Zauber. Nur Stahl, Wille und das Licht, das wir in uns tragen.“*

| Aspekt | Regel |
|---|---|
| Kanon | rein physisch, **keine aktive Magie** (8.2.2) |
| Waffen | nur physische Familien: `sword`, `greatsword`, `dagger`, `twin_blades`, `axe`, `spear`, `halberd`, `hammer`, `shield`, `bow`, `crossbow` |
| Fähigkeiten | nur Techniken und Klassenmerkmale; keine Zauber, keine Beschwörungen |
| Schaden | `physical`, `radiant`; `corruption` nur über Pakte ohne Schule: Verderbnis-Verbesserungen, Klassenreaktionen auf einen gewählten Pakt (Paladin „Gebrochenes Licht“) und verderbte Relikte (Kanon 8.2.2; entschieden – siehe DR C13, DECISIONS Q13) |
| Status | nur `bleed`, `stun`, `slow`, `weaken`, `armor_break`, `mark` |
| Besonderheit | Gefährten (`companion`) erlaubt (Hunter) |
| Ressource | **Kampfgeist** (`resolve`) 0–100, Start 0: +1 je Waffentreffer (max. +8/s), +3 je erlittenem Treffer, +1 je Kill, verfällt nach 3 s ohne eigenen Treffer mit 10/s |

**Spielgefühl:** Steel lebt vom **Kontakt**. Kampfgeist entsteht nur im Kampf und zerfällt in Ruhephasen. Steel-Klassen werden stärker, je länger sie ununterbrochen kämpfen. Ihre Merkmale skalieren oft mit Kampfgeist. Sie haben die höchste Grundhaltbarkeit, aber keine Fernwirkung aus dem Nichts: Jeder Effekt geht von Waffe, Körper, Aura oder einem geworfenen Gegenstand aus. Der Funke zeigt sich als `radiant`-Licht in Ultimates und beim Paladin.

**Pfadprüfung Steel (verbindlich für alle Steel-Kapitel):** keine Ressource außer `resolve`, keine Lebenskosten als Fähigkeitskosten (Kanon 8.2.2, K7 angenommen), keine Schule, keine Beschwörung, keine nicht erlaubten Status. `radiant` ist für Steel **keine Magie** (entschieden – siehe DECISIONS Q13).

### 2.2 Arcane Power (`arcane`)

> *„Der Stahl ist zerbrochen. Was bleibt, ist das Wort.“*

| Aspekt | Regel |
|---|---|
| Kanon | reine Magie, keine physischen Waffen (8.2.4) |
| Waffen | nur magische Familien: `staff`, `wand`, `arcane_focus`, `summoning_catalyst`, `soul_focus` |
| Fähigkeiten | nur Zauber und Klassenmerkmale; keine Techniken |
| Schaden | alle außer `physical`, auch bei Beschwörungen und Verwandlungen |
| Schulen | alle sieben |
| Ressource | **Mana** 0–100, Start 100, +5/s, +1 je Treffer der magischen Waffe (max. +5/s); jeder Arcane-Zauber kostet Mana, **auch automatische**; fehlt Mana, **wartet** er (MAGIC 1.3). Ausgenommen: Ultimates und Klassenmerkmale (Kanon 8.4; entschieden – siehe DECISIONS Q5, DR C03). Mana gibt es **nur** in Arcane. |

**Spielgefühl:** Arcane lebt vom **Abstand und vom Haushalten**. Die Klassen sind zerbrechlich (80–100 Leben, kaum Rüstung), haben aber den größten Flächenschaden und Zugriff auf Beschwörungen. Das Mana-Management wird im späten Run spürbar: Mehr Abklingzeitreduktion heißt mehr Verbrauch. Jede Arcane-Klasse hat eine Primärschule, deren Preis (Leichen, Seelen, Leben, Varianz, Verborgenheit, Verderbnis) ihr Spielgefühl prägt.

**Pfadprüfung Arcane:** keine Technik, kein `physical`-Schaden, keine physische oder hybride Waffe; Klassenmerkmale mit Schule kosten **kein** Mana (nur ausgelöste Zauber kosten Mana).

### 2.3 Union (`union`)

> *„Klinge und Wort, im selben Atemzug.“*

| Aspekt | Regel |
|---|---|
| Kanon | hybrid: Waffe und Magie verbunden (8.2.5) |
| Waffen | physische Nahkampffamilien (`sword`, `greatsword`, `dagger`, `twin_blades`, `axe`, `spear`, `halberd`, `hammer`, `shield`), hybride Familien (`rune_blade`, `blood_blade`, `elemental_blade`), magische Nebenhand (`wand`, `arcane_focus`, `soul_focus`); **nie** `bow`, `crossbow`, `staff`, `summoning_catalyst` |
| Fähigkeiten | Zauber und Techniken gemischt |
| Schulen | `elemental_magic`, `blood_magic`, `soul_magic`, `shadow_magic`, `chaos_magic`; **nie** `necromancy`, `corruption_magic` (entschieden – siehe DECISIONS Q13) |
| Verboten | Beschwörungen (`summon`), Gefährten (`companion`), Bögen und Armbrüste (entschieden – siehe DECISIONS Q13) |
| Identitätsregel | Startwaffe **und** eine Klassenfähigkeit mit Schule (hier bei allen 9 Klassen erfüllt) |
| Ressource | **Resonanz** 0–100, Start 0: +4 beim Wechsel physisch ↔ magisch innerhalb 1,5 s (max. +10/s), Hybridwaffe +2 (max. +6/s), verfällt nach 4 s mit 5/s; bei 100 **Einklang** (6 s: +15 % Schaden, +15 % Angriffstempo), danach 0 |
| Zauberkosten | kein Mana (entschieden – siehe DECISIONS Q5, 5.2); Union-Faktor ×1,2 auf Abklingzeiten, Schulpreis gilt (MAGIC 1.4, DECISIONS 4 MAGIC M2) |

**Spielgefühl:** Union lebt vom **Rhythmus**. Physische und magische Treffer im Wechsel füllen die Resonanz, Zauber verzaubern die Klinge (MAGIC 12.2), die verzauberte Klinge füllt weiter. Union-Klassen sind mittelschwer (90–125 Leben) und kämpfen meist nah bis mittel. Ihre Klassenmerkmale erzeugen fast immer eine eigene magische Trefferquelle, damit der Wechsel auch ohne Zauber-Upgrades gelingt.

**Pfadprüfung Union:** keine Nekromantie, keine Verderbnismagie, keine Beschwörung, kein Gefährte, keine gesperrte Waffenfamilie. „Begleitende Seelen“ oder „Nachbilder“ sind Effekt-Bausteine (`orbit`, Verzögerung), nie Wesen mit eigener KI oder eigenem Leben.

### 2.4 Pfade im Vergleich

| | Way of Steel | Arcane Power | Union |
|---|---|---|---|
| Ressource füllt sich durch | Kontakt und Treffer | Zeit (Regeneration) | Wechsel physisch ↔ magisch |
| Ressource bestraft | Ruhephasen | Verschwendung | Einseitigkeit |
| Typische Distanz | nah (Hunter: fern) | mittel bis fern | nah bis mittel |
| Leben / Rüstung | hoch / mittel bis hoch | niedrig / niedrig | mittel / mittel |
| Stärke | Ausdauer, Raumkontrolle im Nahfeld | Flächenschaden, Beschwörungen | Spitzen im Einklang, Flexibilität |
| Schwäche | wenig Reichweite | zerbrechlich, Mana-Engpässe | verlangt Rhythmus, keine Fernkampfwaffen |

---

## 3. Klassenübersicht

### 3.1 Rollen und Freischaltung

| ID | Pfad | Rolle (Kurzform) | Distanz | Tempo | Risiko | Kompl. | Freischaltung (PROGRESSION 5.4) |
|---|---|---|---|---|---|---|---|
| `warrior` | steel | robuster Allrounder | nah | mittel | niedrig | 1 | Start |
| `knight` | steel | Bollwerk mit Konter | nah | langsam | niedrig | 2 | Regionswächter mit Steel besiegt; 0 FK |
| `paladin` | steel | Eidkrieger, Licht und Selbstheilung | nah | mittel | niedrig | 2 | `fallen_queen` mit Steel; 3 FK |
| `berserker` | steel | Wenig-Leben-Schadensspitze | nah | schnell | hoch | 2 | `bone_king` mit Steel; 2 FK |
| `assassin` | steel | Krit, Blutung, Bewegung | nah | sehr schnell | hoch | 3 | 500 Krits in einem Steel-Run; 2 FK |
| `weaponmaster` | steel | vier Waffen, Vielfalt | variabel | mittel | mittel | 3 | 3 Waffen auf Stufe 5 (Steel); 4 FK |
| `gladiator` | steel | Kill-Serien, Ruhm | nah–mittel | schnell | mittel | 2 | 1 200 Kills in einem Run; 3 FK |
| `duelist` | steel | Einzelziel, Parade | nah | mittel | mittel–hoch | 3 | Elite in ≤ 6 s getötet; 2 FK |
| `spearmaster` | steel | Distanzkontrolle in Linien | mittel | mittel | niedrig | 2 | 5 000 Kills mit Steel; 2 FK |
| `hunter` | steel | Fernkampf, Fallen, Hund | fern | mittel | niedrig | 2 | Run ≥ 6:00 überlebt; 0 FK |
| `elementalist` | arcane | Elementar-Flächenmagier | fern | mittel | mittel | 1 | Start |
| `necromancer` | arcane | kurzlebige Leichenarmee | mittel | langsam | mittel | 2 | 5 000 Kills mit Arcane; 2 FK |
| `warlock` | arcane | Paktmagier, Verderbnis als Treibstoff | mittel–fern | mittel | hoch | 3 | Verderbnisstufe 3 erreicht; 3 FK |
| `arcanist` | arcane | Chaos durch Präzision, Zauberverstärker | fern | mittel | mittel | 3 | Evolution mit Arcane; 3 FK |
| `druid` | arcane | zwei Gestalten: Sturm und Verfall | nah–mittel | mittel | mittel | 3 | `bone_king` mit Arcane; 2 FK |
| `summoner` | arcane | wenige mächtige Gebundene | mittel | langsam | niedrig | 2 | `fallen_queen` mit Arcane; 3 FK |
| `illusionist` | arcane | Trugbilder, Furcht, Täuschung | mittel | schnell | mittel | 3 | 60 s ohne Treffer; 2 FK |
| `runemage` | arcane | Runenfallen, Feldkontrolle | mittel | langsam | niedrig | 2 | Regionswächter mit Arcane; 0 FK |
| `soul_mage` | arcane | Seelen sammeln und entladen | fern | mittel | mittel | 2 | `blood_judge` mit Arcane; 4 FK |
| `magic_swordsman` | union | Gleichgewicht Klinge und Zauber | nah–mittel | mittel | niedrig | 1 | Start |
| `battlemage` | union | Explosionen im Getümmel | nah | langsam–mittel | mittel | 2 | 10 Einklänge in einem Run; 2 FK |
| `runeknight` | union | gepanzerter Runenträger | nah | langsam | niedrig | 2 | `bone_king` mit Union; 2 FK |
| `bloodblade` | union | Leben zahlen, über Blutung heilen | nah | schnell | hoch | 2 | `blood_judge` besiegt; 3 FK |
| `shadowblade` | union | Schattenpassagen, Verborgenheit | nah | sehr schnell | hoch | 3 | Abgrundbote besiegt; 3 FK |
| `dragon_knight` | union | Lanze, Drachenblut, Feuerkegel | nah–mittel | langsam–mittel | niedrig | 2 | `devourer` mit Union; 4 FK |
| `soul_warrior` | union | Großschwert mit Seelengeleit | nah | langsam | mittel | 2 | `silent_choir` besiegt; 4 FK |
| `storm_knight` | union | schneller Kettenblitz-Ritter | nah | sehr schnell | mittel | 2 | Regionswächter mit Union; 0 FK |
| `arcane_duelist` | union | Einzelziel im Wechselrhythmus | nah | schnell | hoch | 3 | `fallen_queen` mit Union; 3 FK |

### 3.2 Klassenwerte (Startwerte)

Nicht genannte Attribute haben den Kanon-Basiswert. Prozentwerte in den Daten als Dezimalzahl.

| ID | `max_health` | `armor` | `move_speed` | weitere |
|---|---|---|---|---|
| `warrior` | 120 | 8 | 1,00 | – |
| `knight` | 130 | 15 | 0,92 | – |
| `paladin` | 115 | 12 | 0,95 | – |
| `berserker` | 110 | 4 | 1,05 | – |
| `assassin` | 85 | 0 | 1,12 | `crit_chance` +0,10 |
| `weaponmaster` | 105 | 6 | 1,00 | – |
| `gladiator` | 105 | 6 | 1,05 | – |
| `duelist` | 95 | 4 | 1,08 | `crit_chance` +0,05, `crit_damage` +0,25 |
| `spearmaster` | 105 | 8 | 1,00 | `area` +0,10 |
| `hunter` | 95 | 3 | 1,08 | `projectile_speed` +0,15 |
| `elementalist` | 85 | 0 | 1,00 | `area` +0,10 |
| `necromancer` | 85 | 2 | 0,98 | `duration` +0,10 |
| `warlock` | 90 | 2 | 1,00 | – |
| `arcanist` | 85 | 0 | 1,00 | `cooldown_reduction` +0,05 |
| `druid` | 100 | 4 | 1,00 | – |
| `summoner` | 90 | 2 | 1,00 | `duration` +0,10 |
| `illusionist` | 80 | 0 | 1,06 | – |
| `runemage` | 90 | 3 | 0,98 | `duration` +0,15 |
| `soul_mage` | 85 | 1 | 1,00 | – |
| `magic_swordsman` | 105 | 5 | 1,02 | – |
| `battlemage` | 110 | 8 | 0,96 | `area` +0,10 |
| `runeknight` | 125 | 14 | 0,92 | – |
| `bloodblade` | 110 | 4 | 1,04 | – |
| `shadowblade` | 90 | 2 | 1,10 | `crit_chance` +0,10 |
| `dragon_knight` | 125 | 12 | 0,94 | – |
| `soul_warrior` | 115 | 8 | 0,98 | – |
| `storm_knight` | 105 | 8 | 1,08 | – |
| `arcane_duelist` | 95 | 3 | 1,06 | `crit_chance` +0,05 |

### 3.3 Waffen, Schulen und Synergie-Tags

| ID | Startwaffe (WEAPON-ID, Familie) | Leitfamilien (×2) | Schulen (P / S) | `synergy_tags` |
|---|---|---|---|---|
| `warrior` | `ashen_longsword` (`sword`) | `sword`, `shield` | – | `melee`, `aoe`, `defense` |
| `knight` | `ysmar_wardshield` (`shield`) | `shield`, `sword` | – | `melee`, `defense`, `on_damaged` |
| `paladin` | `pyrrhen_forgehammer` (`hammer`) | `hammer`, `shield` | – | `melee`, `oath`, `radiant`, `heal`, `aura` |
| `berserker` | `woodcutters_grief` (`axe`) | `axe`, `greatsword` | – | `melee`, `on_damaged`, `on_kill`, `status_bleed` |
| `assassin` | `rat_fang` (`dagger`) | `dagger`, `twin_blades` | – | `crit`, `on_crit`, `status_bleed`, `on_dash`, `movement` |
| `weaponmaster` | `gravewarden_blade` (`sword`) | Sonderregel (4.6) | – | `weapon`, `physical_weapon` |
| `gladiator` | `wyrmtooth` (`spear`) | `spear`, `shield`, `twin_blades` | – | `melee`, `on_kill`, `movement` |
| `duelist` | `veil_stiletto` (`dagger`) | `sword`, `dagger` | – | `melee`, `crit`, `status_mark` |
| `spearmaster` | `veyrwald_pike` (`spear`) | `spear`, `halberd` | – | `melee`, `defense`, `status_slow` |
| `hunter` | `yew_huntbow` (`bow`) | `bow`, `crossbow` | – | `projectile`, `companion`, `trap`, `status_mark` |
| `elementalist` | `cinder_staff` (`staff`) | `staff` | `elemental_magic` / – | `elemental`, `aoe`, `elemental_magic` |
| `necromancer` | `bone_bell` (`summoning_catalyst`) | `summoning_catalyst`, `wand` | `necromancy` / `shadow_magic` | `summon`, `on_kill`, `status_rot`, `necromancy` |
| `warlock` | `blood_quill` (`wand`) | `wand`, `arcane_focus` | `corruption_magic` / `blood_magic` | `corruption`, `corruption_magic`, `blood_magic` |
| `arcanist` | `chaos_shard_focus` (`arcane_focus`) | `arcane_focus` | `chaos_magic` / `elemental_magic` | `spell`, `chaos_magic`, `timed` |
| `druid` | `stormcrown_staff` (`staff`) | `staff` | `elemental_magic` / `necromancy` | `aura`, `chain`, `status_rot`, `lightning` |
| `summoner` | `soul_lantern` (`summoning_catalyst`) | `summoning_catalyst`, `soul_focus` | `soul_magic` / `chaos_magic` | `summon`, `soul_magic`, `chaos_magic` |
| `illusionist` | `shadow_rod` (`wand`) | `wand`, `arcane_focus` | `shadow_magic` / `chaos_magic` | `shadow_magic`, `movement`, `status_fear`, `status_curse` |
| `runemage` | `rimefrost_staff` (`staff`) | `staff`, `arcane_focus` | `elemental_magic` / `chaos_magic` | `rune`, `trap`, `zone` |
| `soul_mage` | `soulcatcher` (`soul_focus`) | `soul_focus` | `soul_magic` / `corruption_magic` | `soul_magic`, `on_kill`, `beam`, `pickup` |
| `magic_swordsman` | `tristorm_blade` (`elemental_blade`) | `elemental_blade`, `sword` | `elemental_magic` / – | `hybrid_weapon`, `elemental`, `melee`, `projectile` |
| `battlemage` | `bellstriker` (`hammer`) | `hammer`, `arcane_focus` | `chaos_magic` / `elemental_magic` | `aoe`, `melee`, `chaos_magic` |
| `runeknight` | `warden_runeblade` (`rune_blade`) | `rune_blade`, `shield` | `elemental_magic` / `chaos_magic` | `rune`, `defense`, `orbit`, `frost` |
| `bloodblade` | `vein_cutter` (`blood_blade`) | `blood_blade`, `dagger` | `blood_magic` / `shadow_magic` | `blood_magic`, `status_bleed`, `heal` |
| `shadowblade` | `ash_whirl` (`twin_blades`) | `twin_blades`, `dagger` | `shadow_magic` / `chaos_magic` | `shadow_magic`, `on_dash`, `movement`, `crit` |
| `dragon_knight` | `impaler` (`spear`) | `spear`, `halberd` | `elemental_magic` (Feuer) / `blood_magic` | `fire`, `cone`, `status_burn`, `defense` |
| `soul_warrior` | `kingsfall` (`greatsword`) | `greatsword`, `soul_focus` | `soul_magic` / `blood_magic` | `soul_magic`, `orbit`, `melee` |
| `storm_knight` | `tristorm_blade` (`elemental_blade`) | `hammer`, `elemental_blade` | `elemental_magic` (Blitz) / – | `lightning`, `chain`, `movement` |
| `arcane_duelist` | `crownsplinter` (`sword`) | `sword`, `wand` | `chaos_magic` / `soul_magic` | `crit`, `chaos_magic`, `soul_magic` |

Alle übrigen pfad-erlaubten Familien und Schulen bleiben für jede Klasse erlaubt (Gewicht ×1 bzw. ×0,5). Gesperrt sind nur die Familien und Schulen, die der Pfad sperrt. Ausnahmen stehen bei der jeweiligen Spezialisierung.

**Startwaffen (entschieden – siehe DR C01, Kanon 8.18-1):** Alle 28 Startwaffen sind reguläre Waffen aus `WEAPON_SYSTEM.md` 5–7; MVP-Startwaffen `ashen_longsword`, `cinder_staff`, `tristorm_blade` (Kanon 11). Auswahlregeln:
- Familienstandard, wo eine Familie nur eine Klasse als Startfamilie trägt oder die Klasse die „Kernklasse“ der Familie ist (z. B. Warrior `ashen_longsword`, Spearmaster `veyrwald_pike`, Magic Swordsman `tristorm_blade`).
- Teilen sich mehrere Klassen eine Familie, erhält die zweite und dritte Klasse eine andere Waffe der Familie, deren Verhalten zur Klasse passt: Weaponmaster `gravewarden_blade` (Rückhieb, Rundumschutz), Arcane Duelist `crownsplinter` (schmal, weit, kritlastig), Gladiator `wyrmtooth` (Speerwurf, passend zum Arenawurf), Dragon Knight `impaler` (Aufspießen, schwere Lanze), Battlemage `bellstriker` (Nachring als Explosion), Druid `stormcrown_staff` (Blitz, Hirsch), Runemage `rimefrost_staff` (Splitter, Feldkontrolle).
- Identität vor Familienstandard: Duelist `veil_stiletto` (Parierdolch; Krits setzen `mark`, `nearest`-Ziel, sodass der Zielvorrang des Merkmals greift), Summoner `soul_lantern` (Irrlicht mit `soul_mark`), Shadowblade `ash_whirl` (Tempo in Bewegung).
- Storm Knight nutzt wie der Magic Swordsman `tristorm_blade`; das Merkmal `stormborn` setzt `allowed_elements: [lightning]` (1.12).
- **Warlock:** Es gibt keine Waffe der Schule `corruption_magic`. Startwaffe ist `blood_quill` (Sekundärschule `blood_magic`). Eine Verderbnis-Waffe ist ein **Wunsch** an WEAPON für die Vollversion, keine Voraussetzung.
- `soul_lantern` ist die **Waffe**; das gleichnamige Passiv aus MAGIC wird dort umbenannt (DR C09, Vorschlag `soul_beacon`).
- **Referenz:** Die Zuordnungstabelle in `WEAPON_SYSTEM.md` 1.4 (inklusive Parameter) ist mit dieser Tabelle **identisch** (abgeglichen 2026-12-03). Bei künftigen Abweichungen gilt WEAPON 1.4, und dieses Dokument wird nachgezogen.

---

## 4. Way of Steel – 10 Klassen

Alle Fähigkeiten dieses Kapitels sind Techniken (`technique`) ohne Schule. Schaden nur `physical` oder `radiant`.

### 4.1 Warrior (`warrior`) – Startklasse

> *„Ich habe diesen Posten nie verlassen. Ich werde es auch jetzt nicht tun.“*

| | |
|---|---|
| Identität | Echo eines Grenzsoldaten aus Ostrel, der seinen Posten hielt, als alle anderen flohen. |
| Leitmotiv | zerbeulter Rundschild, Langschwert mit glühender Kerbe, zerfetzter roter Wappenrock; der Funke glimmt im Schwertheft. |
| Spielstil | nah (Hiebradius 140 px) · Tempo mittel · Risiko niedrig · Komplexität 1 |
| Startwaffe | `ashen_longsword` – Aschenlangschwert (`sword`, Familienstandard, `facing`): Bogenhieb 120° vor dem Spieler (WEAPON 5.1) |
| Waffen | Leit: `sword`, `shield`; erlaubt: alle Steel-Familien |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `rampart_sweep` | Wallhieb | Rundumschlag 360°, Radius 180 px, `30 + 6 × Lv` `physical`, Rückstoß 120 px; danach 2 s `damage_reduction` 0,25 | 30 KG · 6 s | `technique`, `melee`, `aoe`, `defense` |
| Ultimate | `spark_cleave` | Funkenschnitt | drei Bogenhiebe (180°, Radius 320 px) im Abstand von 0,4 s, je `80 + 20 × Lv` `radiant`; während der 1,2 s unverwundbar | Funke 100 | `technique`, `ultimate`, `radiant`, `melee`, `aoe` |
| Klassenmerkmal | `steadfast` | Standhaft | je 10 KG: +1 `armor` und +2 % `area` (bei 100 KG: +10 / +20 %) | – | `resource`, `defense` |

- **Stärken:** höchstes Leben der Startklassen und damit verzeihend; Wallhieb schafft auf Knopfdruck Raum und schützt kurz; einfache Ressource ohne Sonderregeln.
- **Schwächen:** keine Bewegungsfähigkeit außer Ausweichen; Fernkämpfer und Bosse ohne Fernwaffe sind mühsam; Standhaft fällt in Ruhephasen schnell ab (Kampfgeist verfällt).

**Upgrades**
- Wallhieb **II:** Radius 220 px, Schutz 3 s. **III:** zweiter Rundumschlag nach 0,5 s mit 60 % Schaden, Schutz 0,35.
- Funkenschnitt **II:** vierter Hieb als 360°-Kreis. **III:** jeder Hieb hinterlässt 3 s eine Glutfurche (`zone`, 15 % des Hiebschadens pro s, `radiant`).
- `veterans_grit` Veteranenzähigkeit (Passiv, exklusiv): je Stufe +4 % `max_health` und +1 KG pro erlittenem Treffer.
- `pommel_strike` Knaufstoß (Technik `auto`, exklusiv): alle 4 s Stoß in Blickrichtung (Kegel 90°, 140 px), `12 + 3 × Lv` `physical`, Rückstoß 80 px; je Stufe +20 % Schaden oder −0,4 s Takt.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `vanguard` Vorhut (A) | **Sturmbresche:** Sturmlauf 300 px in Zielrichtung (0,3 s unverwundbar), schiebt Gegner mit, endet in einem Wallhieb (Radius 160 px) | statt Rüstung +1,5 % `move_speed` je 10 KG; Fläche bleibt | + `breach_momentum` (Passiv: nach Sturmbresche 3 s +8 % `attack_speed` je Stufe) | aggressiv: in die Masse hinein und wieder heraus |
| `reaper` Schnitter (B) | **Erntehieb:** verbraucht den gesamten Kampfgeist (mind. 30); je Punkt über 30: +2 % Schaden und +1 px Radius (bei 100 KG: +140 %, 250 px) | statt Rüstung +1 % Schaden je 10 KG (Gruppe C); `greatsword` wird Leitfamilie | + `harvest_rhythm` (Passiv: jeder Kill mit Erntehieb gibt 2 KG zurück, +1 je Stufe); − `veterans_grit` | Kampfgeist aufstauen und im richtigen Moment entladen |

**Synergien**
- Waffen: `shield` (Rüstung stapelt mit Standhaft), `greatsword` und `halberd` (Fläche skaliert mit Standhaft).
- Relikte: Auslöser `on_damaged`, Thema `defense`, Flächenboni.
- Verderbnis: **+** Hollow Crown (wenig Ausweichen nötig), Bloodlust (Wallhieb sammelt Kills). **−** Shadowheart (−30 % Leben untergräbt die Rolle).

**Freischaltung:** Startklasse.

---

### 4.2 Knight (`knight`)

> *„Hinter mir steht niemand mehr. Und trotzdem weiche ich nicht.“*

| | |
|---|---|
| Identität | Echo eines Bannerritters von Ysmar, der die Kathedralentore hielt, als das Wasser kam. |
| Leitmotiv | Turmschild mit verwittertem Goldwappen, geschlossener Helm, Wasserränder auf dem Wappenrock; Blocks lassen einen goldenen Bogen aufleuchten. |
| Spielstil | nah (130 px) · Tempo langsam · Risiko niedrig · Komplexität 2 |
| Startwaffe | `ysmar_wardshield` – Ysmarischer Wachschild (`shield`, Familienstandard, `facing`): Schildstoß im Kegel 90°, `weaken` 35 %, Rüstung +8 (WEAPON 5.9) |
| Waffen | Leit: `shield`, `sword`; erlaubt: alle Steel-Familien |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `iron_reprisal` | Eiserne Vergeltung | 1,5 s Wehrhaltung (Tempo −50 %): **alle** Treffer werden geblockt (negiert). Danach Konterstoß im Kegel 120°, 220 px: `40 + 8 × Lv` + 50 % des in der Haltung geblockten Schadens (Zusatz max. `20 × Lv`) `physical`, `weaken` | 35 KG · 8 s | `technique`, `melee`, `defense`, `cone` |
| Ultimate | `unbroken_line` | Ungebrochene Linie | 6 s kein erlittener Schaden; jeder dabei negierte Treffer löst eine Lichtwelle aus (Radius 200 px, `60 + 12 × Lv` `radiant`, höchstens 1 pro 0,5 s); Gegner im Radius 250 px werden jede 1 s um 60 px weggestoßen | Funke 100 | `technique`, `ultimate`, `radiant`, `defense` |
| Klassenmerkmal | `shield_guard` | Deckung | Treffer aus einem 120°-Kegel in Blickrichtung: `damage_reduction` 0,35. Jeder so verringerte Treffer gibt +5 KG statt +3 | – | `defense`, `on_damaged` |

- **Stärken:** höchste Rüstung; bestraft Nahkampfdruck mit Kontern; `weaken` senkt den eingehenden Schaden ganzer Gruppen.
- **Schwächen:** langsam; Deckung wirkt nicht gegen Treffer von hinten; Konterschaden hängt vom Gegnerdruck ab (schwach gegen Bosse mit seltenen Angriffen).

**Upgrades**
- Vergeltung **II:** Haltung 2 s, Konterkegel 160°. **III:** Konter stößt 150 px zurück und verursacht 2 `armor_break`.
- Linie **II:** 8 s. **III:** jede Lichtwelle heilt 1 % `max_health`.
- `tempered_guard` Gehärtete Deckung (Passiv, exklusiv): Deckung +0,01 je Stufe und Kegel +10° je Stufe (Stufe 5: 0,40, 170°).
- `counter_edge` Konterschneide (Technik `auto`, Auslöser `on_damaged`, exklusiv): nach einem Treffer im Deckungskegel Gegenhieb im Kegel 90°, 150 px, `10 + 3 × Lv`; interne Abklingzeit 1 s, −0,1 s je Stufe.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `sentinel` Wächter (A) | **Bannkreis:** 2,5 s verwurzelt, zieht Gegner im Radius 300 px um 100 px heran, blockt rundum, danach Konter 360° (Radius 200 px) | steht er ≥ 1 s still, gilt die Deckung rundum | + `immovable` (Passiv: +3 `armor` je Stufe, solange er stillsteht) | Fels in der Brandung: Wellen kommen lassen |
| `shieldbreaker` Schildbrecher (B) | **Schildwurf:** Schild prallt zwischen bis zu 5 Gegnern (`35 + 7 × Lv`, 2 `armor_break`, `weaken`) und kehrt zurück; währenddessen keine Deckung | Deckung nur 0,20; dafür +20 % Schaden gegen Gegner mit `weaken` (Gruppe C) | + `ricochet_rim` (Passiv: +1 Abpraller je 2 Stufen, +5 % Wurfschaden je Stufe); − `tempered_guard` | mittlere Distanz, offensiv, Schwächen verteilen |

**Synergien**
- Waffen: zweiter `shield` (doppelter Schildstoß), `hammer` (`stun` gegen geschwächte Gruppen).
- Relikte: `on_damaged`, `defense`, Rüstung.
- Verderbnis: **+** Hollow Crown, Black Covenant (6 s Schutz der Ultimate überdecken die 3 s ohne Ausweichen). **−** Cinder Veins (Wehrhaltung ist stationär), Shadowheart.

**Freischaltung:** Regionswächter mit einer Steel-Klasse besiegt; 0 FK. Erste Steel-Klasse nach dem Warrior, führt Blocken ein.

---

### 4.3 Paladin (`paladin`)

> *„Ich wirke kein Wunder. Ich halte nur, was ich geschworen habe.“*

| | |
|---|---|
| Identität | Echo eines Eidritters von Auralis, der das Licht nicht als Gabe, sondern als Schwur trägt. |
| Leitmotiv | Kriegshammer mit glimmendem Funkenkern, Halbmantel in verwittertem Gold; Licht dringt aus Rissen in der Rüstung, **nie** aus den Händen. |
| Spielstil | nah (Aura 120 px) · Tempo mittel · Risiko niedrig · Komplexität 2 |
| Startwaffe | `pyrrhen_forgehammer` – Pyrrhenischer Schmiedehammer (`hammer`, Familienstandard, `facing`): Flächenschlag, `stun` 25 % (WEAPON 5.8) |
| Waffen | Leit: `hammer`, `shield`; erlaubt: alle Steel-Familien |

**Pfadprüfung (Kanon 8.2.3):** kein Mana, keine Schule, kein Zauber, keine Beschwörung. Alle Lichteffekte tragen `oath` und `radiant` und gehen von Hammer, Körper oder Aura aus. Nichts entsteht an fernen Orten.

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `dawnbreak_slam` | Morgenbruch | Hammerschlag 80 px vor ihm: Aufschlag (Radius 100 px) `physical` mit `stun`; Licht-Schockwelle um den Aufschlag (Radius 200 px) `35 + 7 × Lv` `radiant`; heilt 2 % `max_health` je getroffenem Gegner (max. 10 %) | 40 KG · 7 s | `technique`, `oath`, `radiant`, `aoe`, `heal` |
| Ultimate | `spark_vigil` | Funkenwacht | 8 s: Eidlicht-Radius ×2,5 (300 px), Auraschaden ×3, Waffentreffer verursachen zusätzlich 30 % als `radiant`, Trefferheilung ×2 | Funke 100 | `technique`, `ultimate`, `oath`, `radiant`, `aura` |
| Klassenmerkmal | `oath_light` | Eidlicht | Aura Radius 120 px: `4 + 1 × Lv` `radiant` pro s; Waffentreffer heilen 0,4 Leben (max. 3/s); bei ≥ 3 Gegnern in der Aura `damage_reduction` 0,10 | – | `oath`, `radiant`, `aura`, `heal`, `on_hit` |

- **Stärken:** stärkste Selbstheilung im Getümmel; `radiant` wird von keinem Gegner vollständig ignoriert (Kanon 8.5); gute Ausdauer im Bosskampf.
- **Schwächen:** alles wirkt im Nahfeld; Heilung hängt von Treffern ab; hohe KG-Kosten machen Morgenbruch in Ruhephasen selten.

**Upgrades**
- Morgenbruch **II:** Welle 260 px, zweite Welle nach 0,6 s mit 50 %. **III:** Heilung 3 % je Gegner (max. 15 %), Kosten 30 KG.
- Funkenwacht **II:** 10 s. **III:** am Ende eine Lichtwelle um ihn (Radius 400 px, `150 + 30 × Lv` `radiant`).
- `vow_of_endurance` Eid der Beharrlichkeit (Passiv, exklusiv): je Stufe +2 `armor` und +0,1 Trefferheilung.
- `radiant_stomp` Lichttritt (Technik `auto`, exklusiv): alle 5 s stampft er auf; Welle um ihn (Radius 150 px), `10 + 3 × Lv` `radiant`; je Stufe +20 % Schaden oder +20 px Radius.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `lightbearer` Lichtträger (A) | **Lichtpuls:** Puls aus der Aura (Radius = Aura × 1,8), +50 % Schaden, ohne `stun` | Aura-Radius +1 px je KG (max. +100 px) | + `widening_vow` (Passiv: Aura-Radius +8 % je Stufe) | wandelnde Lichtzone, mitten durch Schwärme gehen |
| `zealot` Eiferer (B) | **Eifersprung:** Sprung zum Cursor (max. 260 px), Landung = Morgenbruch | Aura nur 80 px; Trefferheilung ×2; +0,10 `crit_chance` | + `zealous_rhythm` (Passiv: Kill innerhalb von 2 s nach dem Sprung verkürzt die CD um 0,5 s je Stufe) | springt von Gruppe zu Gruppe, heilt über Einzeltreffer |

**Synergien**
- Waffen: `hammer` (Fläche + `stun`), `shield` (Rüstung).
- Relikte: `radiant`, `heal`, `aura`, `oath`.
- Verderbnis: **+** Black Covenant (Ultimate +30 %; die 4 s ohne Heilung, davon 3 s ohne Ausweichen, trägt die hohe Rüstung), Hollow Crown. **−** Shadowheart (Heilung −50 %).
- **Gebrochener Eid (Sonderregel, freigegeben – entschieden, siehe DR C13, Kanon 8.2.2, DECISIONS 4 CLASS O2):** Wählt der Paladin `broken_oath`, wird Eidlicht zu **Gebrochenem Licht**: Die `damage_reduction` 0,10 entfällt, dafür verursacht die Aura zusätzlich 50 % ihres Schadens als `corruption`-Schaden. Der Effekt gehört zum Pakt (Kanon 8.2.1), nicht zur Klasse. Eigene Sprachzeile, dunkler Aurarand.

**Freischaltung:** `fallen_queen` mit einer Steel-Klasse besiegt; 3 FK. Das Licht von Auralis braucht eine zweite entzündete Flamme.

---

### 4.4 Berserker (`berserker`)

> *„Ich hätte fallen sollen. Also kämpfe ich einfach weiter.“*

| | |
|---|---|
| Identität | Echo eines Grenzplünderers aus Karvath, der in der letzten Schlacht weiterkämpfte, als er längst hätte fallen müssen. |
| Leitmotiv | Kerbenaxt, Narben und Aschebemalung, unruhig rot flackernder Funke; je weniger Leben, desto stärker glühen die Narben. |
| Spielstil | nah · Tempo schnell · Risiko hoch · Komplexität 2 |
| Startwaffe | `woodcutters_grief` – Holzfällers Gram (`axe`, Familienstandard, `facing`): Spalthieb, `bleed` 40 % (WEAPON 5.5) |
| Waffen | Leit: `axe`, `greatsword`; erlaubt: alle Steel-Familien |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `savage_bound` | Rasender Satz | Sprung zum Cursor (max. 280 px, 0,35 s, unverwundbar); Landung Radius 160 px, `35 + 7 × Lv` `physical`, 2 `bleed`; danach 4 s +25 % Schaden (Gruppe C) und +15 % erlittener Schaden | 30 KG · 5 s | `technique`, `melee`, `aoe`, `movement` |
| Ultimate | `red_hour` | Die Rote Stunde | 7 s: Leben fällt nicht unter 1; Grimm wirkt mit Höchstwert; jeder Kill heilt 1 % `max_health` (max. 5 %/s). Danach 2 s `damage_reduction` 0,40 | Funke 100 | `technique`, `ultimate`, `defense` |
| Klassenmerkmal | `wrath` | Grimm | je 2 % fehlendem Leben +1 % Schaden und +0,8 % `attack_speed`; **Deckel bei 20 % Leben**: +40 % / +32 % (Gruppe C) | – | `on_damaged` |

- **Stärken:** höchster Schaden bei niedrigem Leben; der Sprung ist Angriff und Flucht zugleich; die Ultimate ist eine Notbremse.
- **Schwächen:** wenig Rüstung; Spitzenleistung nur am Rand des Todes; jede Heilung senkt den Grimm.

**Upgrades**
- Satz **II:** 2 Ladungen. **III:** Landung hinterlässt 3 s einen Splitterkrater (`zone`, 1 `bleed` pro s).
- Rote Stunde **II:** 9 s. **III:** jeder Kill verlängert sie um 0,2 s (max. +4 s).
- `scar_tissue` Narbengewebe (Passiv, exklusiv): unter 50 % Leben `damage_reduction` +0,015 je Stufe.
- `frenzied_throw` Rasender Wurf (Technik `auto`, exklusiv): alle 3 s Handaxt auf den nächsten Gegner, `12 + 3 × Lv`, 1 `bleed`, kehrt zurück (zweiter Treffer); je Stufe +1 Axt bei Stufe 2 und 4, sonst +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `ravager` Verwüster (A) | Satz trifft doppelt: Nachbeben nach 0,5 s (Radius 220 px, 60 %) | Grimm gibt statt Angriffstempo `area` (+0,8 % je 2 % fehlendem Leben) | + `aftershock_rage` (Passiv: Nachbeben-Radius +10 % je Stufe) | springt in Massen, Flächenwalze |
| `deathwish` Todessehnsucht (B) | **Blutgeheul:** Schrei Radius 250 px, zieht Gegner 80 px heran, 2 `armor_break`; 5 s lang gibt jeder erlittene Treffer +2 % Schaden (max. +20 %) und +5 KG | Grimm-Deckel +50 % / +40 % (weiter bei 20 % Leben); erhaltene Heilung −20 % | + `grim_embrace` (Passiv: unter 30 % Leben +0,004 `life_steal` je Stufe) | bleibt stehen, frisst Treffer, lebt an der Kante |

**Synergien**
- Waffen: `axe` (`bleed`), `greatsword` (Fläche).
- Relikte: `on_damaged`, `on_kill`.
- Verderbnis: **+** Bloodlust (siehe 8.2), Black Covenant (Lebenskosten füllen den Grimm). **−** Hollow Crown (braucht Mobilität), Cinder Veins bei `deathwish`.

**Freischaltung:** `bone_king` mit einer Steel-Klasse besiegt; 2 FK.

---

### 4.5 Assassin (`assassin`)

> *„Die Glocken haben mich nie gehört. Du wirst es auch nicht.“*

| | |
|---|---|
| Identität | Echo einer Hofklinge aus Ysmar, die im Schatten der Glockentürme jagte. |
| Leitmotiv | schmaler, gekrümmter Dolch, Kapuze mit Gezeitenmuster, rote Bänder, die bei Bewegung nachwehen. |
| Spielstil | nah · Tempo sehr schnell · Risiko hoch · Komplexität 3 |
| Startwaffe | `rat_fang` – Rattenzahn (`dagger`, Familienstandard, `nearest`): sehr schnelle Stiche (WEAPON 5.3) |
| Waffen | Leit: `dagger`, `twin_blades`; erlaubt: alle Steel-Familien |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `passing_cut` | Schnitt im Vorbeigehen | Sprint 300 px in Zielrichtung durch Gegner (0,25 s, unverwundbar); alle auf der Bahn (Breite 60 px): `25 + 5 × Lv` `physical`, garantiert kritisch, 2 `bleed`. Kill mit dem Schnitt: +15 KG | 25 KG · 3 s | `technique`, `melee`, `crit`, `movement` |
| Ultimate | `crimson_harvest` | Rote Ernte | alle Gegner auf dem Bildschirm mit `bleed`: verbleibender Blutungsschaden wird sofort ×3 ausgezahlt, dazu `40 + 8 × Lv` `radiant`; die Blutung endet | Funke 100 | `technique`, `ultimate`, `radiant`, `status_bleed` |
| Klassenmerkmal | `crimson_opening` | Rote Blöße | kritische Treffer setzen 1 `bleed`; gegen Ziele mit ≥ 5 `bleed`-Stapeln +0,30 `crit_damage` | – | `on_crit`, `status_bleed` |

- **Stärken:** höchste kritische Chance; sehr mobil; die Ultimate räumt vorbereitete Bildschirme.
- **Schwächen:** niedrigstes Steel-Leben, keine Rüstung; Ultimate schwach ohne Blutungsvorbereitung; wenig Flächenschaden außerhalb der Schnittbahn.

**Upgrades**
- Schnitt **II:** 400 px, Bahn 90 px breit. **III:** 2 Ladungen.
- Rote Ernte **II:** Auszahlung ×4. **III:** getötete Gegner übertragen 3 `bleed` auf Gegner im Umkreis von 150 px.
- `keen_edge` Scharfe Schneide (Passiv, exklusiv): je Stufe +0,03 `crit_chance` und +0,05 `crit_damage`.
- `sleeve_blades` Ärmelklingen (Technik `auto`, exklusiv): alle 2,5 s 3 Wurfmesser im Kegel 30° auf den nächsten Gegner, je `6 + 2 × Lv`; je Stufe +1 Messer bei Stufe 2 und 4, sonst +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `blade_dancer` Klingentänzer (A) | Schnitt mit 2 Ladungen, CD 2 s, aber ohne garantierten Krit; jeder Schnitt: 3 s +10 % `move_speed` (max. 3 Stapel) | Rote Blöße gilt schon ab 3 `bleed` | + `flowing_steps` (Passiv: `dash` lädt 1 Schnitt-Ladung mit 20 % Chance je Stufe) | Dauerbewegung durch die Horde |
| `bloodletter` Aderlasser (B) | **Klingensaat:** wirft 6 Klingen als Falle an den Cursor (max. 350 px; `trap`, Radius 140 px, 4 s): jede 0,5 s 1 `bleed` an Gegnern darin | eigene Blutungen ticken 30 % schneller | + `deep_cuts` (Passiv: +6 % Blutungsschaden je Stufe) | Fallen legen, Gegner hineinziehen, ernten |

**Synergien**
- Waffen: `dagger`, `twin_blades` (Krit), `axe` (`bleed`).
- Relikte: `on_crit`, `crit`, `status_bleed`, `on_dash`.
- Verderbnis: **+** Abyss Gaze, Shadowheart, Cinder Veins. **−** Hollow Crown, Black Covenant.

**Freischaltung:** 500 kritische Treffer in einem Run mit einer Steel-Klasse; 2 FK.

---

### 4.6 Weaponmaster (`weaponmaster`)

> *„Jede Klinge, die je in Pyrrhen geschmiedet wurde, kenne ich beim Namen.“*

| | |
|---|---|
| Identität | Echo des Waffenmeisters der Schmieden von Pyrrhen. |
| Leitmotiv | Rücken voller Waffen in Lederriemen, rußige Schmiedeschürze; jede ausgerüstete Waffe trägt einen glühenden Schmiedefunken. |
| Spielstil | variabel (nah bis fern) · Tempo mittel · Risiko mittel · Komplexität 3 |
| Startwaffe | `gravewarden_blade` – Klinge des Grabwächters (`sword`, `facing`): breiter Bogen, jeder 3. Hieb mit Rückhieb (WEAPON 5.1); ab `class_mastery` Rang 4 frei aus allen Steel-Familien wählbar (entschieden – siehe DECISIONS 4, CLASS O7) |
| Waffen | **Sonderregel:** keine Leitfamilien. Eine neue Waffe einer Familie, die er **noch nicht** ausgerüstet hat, erhält Gewicht ×2 (Gewichtsregel `class_weight_rule` in PROGRESSION 2.5.4; entschieden – siehe DR C25) |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `arsenal_storm` | Arsenalsturm | jede ausgerüstete Waffe führt sofort 2 zusätzliche Angriffe mit 150 % Schaden aus (Instanzfaktor `I` = 1,5) | 40 KG · 10 s | `technique`, `weapon` |
| Ultimate | `armory_unleashed` | Entfesselte Rüstkammer | 6 s: alle Waffen +100 % `attack_speed` (Kanon-Deckel gilt), jeder Angriff zusätzlich gespiegelt in die Gegenrichtung | Funke 100 | `technique`, `ultimate`, `weapon` |
| Klassenmerkmal | `arsenal` | Arsenal | **4 Waffen-Slots** (Kanon 8.8); je unterschiedlicher Waffenfamilie unter den ausgerüsteten Waffen +6 % Schaden (Gruppe C) und +4 % `attack_speed` (bei 4: +24 % / +16 %) | – | `weapon` |

- **Stärken:** die meisten Angriffsquellen; flexibel gegen jede Gegnerform; Arsenalsturm skaliert mit der Zahl der Waffen.
- **Schwächen:** schwache Frühphase, weil Waffen erst gesammelt werden müssen; Stufen verteilen sich, Evolutionen kommen spät; keine defensive Klassenfähigkeit.

**Upgrades**
- Arsenalsturm **II:** 3 Zusatzangriffe. **III:** 30 KG, CD 8 s.
- Rüstkammer **II:** 8 s. **III:** beim Auslösen feuert jede Waffe einmal rundum (Zielverhalten `around`) mit 200 %.
- `quartermaster` Quartiermeister (Passiv, exklusiv): Waffen unter Stufe 3 erhalten +4 % Schaden je Stufe (Gruppe C).
- `hurled_arsenal` Wurfarsenal (Technik `auto`, exklusiv): alle 4 s wirft er die Kopie einer zufälligen ausgerüsteten Nahkampfwaffe (Projektil, `15 + 4 × Lv` `physical`, Durchschlag 2); je Stufe +20 % Schaden oder −0,5 s Takt.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `war_scholar` Kriegsgelehrter (A) | **Kaskade:** Waffen greifen nacheinander im Abstand von 0,25 s an; jede weitere +25 % (die vierte +75 %) | +9 % Schaden je Familie statt 6 %; jede Familie nur **einmal** ausrüstbar | + `broad_training` (Passiv: +1,5 % Schaden je Familie und Stufe) | maximale Vielfalt, Rotation aus Angriffen |
| `stance_master` Haltungsmeister (B) | **Haltungswechsel** (10 KG, CD 2 s): Nahhaltung (Nahkampfwaffen +40 %, Fernwaffen −40 %) ↔ Fernhaltung (umgekehrt); jeder Wechsel löst einen Angriff aller Waffen der neuen Haltung aus | Familienbonus halbiert (+3 %) | + `practiced_switch` (Passiv: nach einem Wechsel 2 s +8 % `attack_speed` je Stufe) | Rhythmus aus Nähe und Distanz |

**Synergien**
- Waffen: alle Steel-Familien, besonders gemischte Nah-/Fern-Kombinationen.
- Relikte: `weapon`, `physical_weapon`, Evolutionspartner.
- Verderbnis: **+** Broken Oath (5 Waffen-Slots, siehe 8.2), Madness (Echo pro Waffe). **−** Builds, die viele Passiv-Slots brauchen.

**Freischaltung:** in einem Steel-Run 3 Waffen gleichzeitig auf Stufe 5; 4 FK.

---

### 4.7 Gladiator (`gladiator`)

> *„Die Ränge sind leer. Ich höre sie trotzdem.“*

| | |
|---|---|
| Identität | Echo eines Arenakämpfers aus Ostrel, dessen Namen die Menge noch rief, als die Ränge längst leer waren. |
| Leitmotiv | Speer mit Bannerfetzen, Bronzehelm mit Kamm, ein Armschild; bei Serien geisterhafter Applaus und goldene Funken. |
| Spielstil | nah bis mittel · Tempo schnell · Risiko mittel · Komplexität 2 |
| Startwaffe | `wyrmtooth` – Wyrmzahn (`spear`, `cursor`): Stoß in einer Linie, jeder 3. Angriff wirft den Speer (WEAPON 5.6) |
| Waffen | Leit: `spear`, `shield`, `twin_blades`; erlaubt: alle Steel-Familien |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `arena_toss` | Arenawurf | wirft den Speer 450 px (Durchschlag unbegrenzt, `40 + 8 × Lv` `physical`) und sprintet ihm sofort nach (0,3 s, unverwundbar); ≥ 5 getroffene Gegner: +1 Ruhm | 30 KG · 5 s | `technique`, `projectile`, `movement` |
| Ultimate | `roaring_stands` | Tosende Ränge | 8 s: Ruhm sofort 10 und verfällt nicht; jeder Kill löst eine Schockwelle aus (Radius 100 px, `25 + 5 × Lv` `radiant`) | Funke 100 | `technique`, `ultimate`, `radiant`, `on_kill` |
| Klassenmerkmal | `glory` | Ruhm | Kills innerhalb von 2 s nach dem letzten bilden eine **Serie**; je 15 Kills in Serie +1 Ruhm (max. 10). Je Ruhm +3 % Schaden (Gruppe C) und +2 % `move_speed`. 2 s ohne Kill: −1 Ruhm pro s. Ruhm ist ein Spielerzustand (`player_state`, Unterart `counter`, Kanon 8.7; entschieden – siehe DR 3.1 K2) | – | `on_kill` |

- **Stärken:** Schneeballeffekt in dichten Wellen; mobil durch den Arenawurf; Ultimate passt perfekt zu Hordenphasen.
- **Schwächen:** Ruhm bricht in Ruhephasen und gegen Bosse ein; wenig Schutz; Einzelzielschaden unterdurchschnittlich.

**Upgrades**
- Arenawurf **II:** der Speer prallt am Ende zurück (zweiter Treffer). **III:** ≥ 5 getroffene Gegner geben +2 Ruhm.
- Tosende Ränge **II:** 10 s. **III:** Schockwellen-Radius 160 px.
- `crowd_roar` Beifall (Passiv, exklusiv): die Serie bricht erst nach 2 s + 0,3 s je Stufe.
- `flourish` Schaueinlage (Technik `auto`, exklusiv): alle 3 s Wirbelhieb um ihn (Radius 110 px), `10 + 3 × Lv`; je Stufe +15 px Radius oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `net_fighter` Netzkämpfer (A) | **Netzwurf:** Netz an den Cursor (max. 400 px; `zone`, Radius 160 px, 3 s): `slow`, und Gegner darin erleiden +25 % Schaden von ihm (Gruppe C) | Kills im Netz zählen doppelt für die Serie | + `weighted_mesh` (Passiv: Netzradius +10 % je Stufe) | Gegner bündeln, dann abernten |
| `crowd_favorite` Publikumsliebling (B) | **Triumphzug:** 2 s Sturmlauf (+60 % `move_speed`), stößt Gegner beiseite (`15 + 3 × Lv`), jeder Kill +0,25 s | Ruhm verfällt nur 1 pro 2 s; bei 10 Ruhm kostet die nächste Klassenfähigkeit 0 KG | + `encore` (Passiv: +0,3 % Schaden je Ruhm und Stufe) | Dauerlauf, die Serie nie abreißen lassen |

**Synergien**
- Waffen: `spear`, `twin_blades`, `shield`.
- Relikte: `on_kill`, `movement`.
- Verderbnis: **+** Bloodlust, Soul Hunger (Bewegung durch Kill-Felder passt), Restless Dead (mehr Kills). **−** Hollow Crown.

**Freischaltung:** 1 200 Kills in einem einzigen Run; 3 FK.

---

### 4.8 Duelist (`duelist`)

> *„Einer gegen einen. Den Rest der Welt bitte ich um Geduld.“*

| | |
|---|---|
| Identität | Echo eines Ehrenfechters aus Karvath, der zwischen den Kriegen Duelle für Könige ausfocht. |
| Leitmotiv | schlanke Klinge und Parierdolch, hoher Kragen, ein einzelner weißer Handschuh; das Herausforderungsziel trägt ein rotes Fadenkreuz. |
| Spielstil | nah · Tempo mittel · Risiko mittel bis hoch · Komplexität 3 |
| Startwaffe | `veil_stiletto` – Schleierstilett (`dagger`, `nearest`): Parierdolch, Krits setzen `mark` (WEAPON 5.3). Der Vorrang für das Herausforderungsziel kommt aus dem Merkmal (`target_priority`, 1.12) |
| Waffen | Leit: `sword`, `dagger`; erlaubt: alle Steel-Familien |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `blade_catch` | Klingenfang | 0,5 s Paradefenster. Trifft ihn ein Gegnerangriff (Kontakt oder Projektil), wird er negiert; Riposte gegen den Angreifer `80 + 16 × Lv` `physical`, garantiert kritisch, +20 KG, bei Bossen Stagger-Schaden (A-E2). Angekündigte Großangriffe (≥ 25 % `max_health`) werden nicht negiert, sondern um 50 % verringert. Ohne Treffer: CD nur 1 s | 15 KG · 2,5 s | `technique`, `melee`, `defense`, `crit` |
| Ultimate | `final_bout` | Letzter Gang | 6 s: gegen das Herausforderungsziel +60 % Schaden (Gruppe C); jeder 3. Treffer darauf löst einen Lichtschnitt aus (`80 + 16 × Lv` `radiant`); Gegner im Radius 250 px werden jede 1 s um 80 px weggestoßen | Funke 100 | `technique`, `ultimate`, `radiant` |
| Klassenmerkmal | `duel_challenge` | Herausforderung | das nächste Elite, der Regionswächter oder Boss im Umkreis von 500 px erhält dauerhaft `mark`; ohne solche Gegner der Gegner mit dem meisten Leben. +20 % Schaden gegen das Ziel (Gruppe C). Stirbt es, springt die Herausforderung über. Eigene Waffen mit `nearest` oder `random` bevorzugen das Herausforderungsziel in ihrer Reichweite (`target_priority`, 1.12) | – | `status_mark` |

- **Stärken:** bester Einzelzielschaden in Steel; Paraden erlauben nahezu fehlerfreie Bosskämpfe; Riposten finanzieren den Kampfgeist.
- **Schwächen:** schwach gegen Schwärme; Paraden verlangen Timing; ohne Elites ist die Herausforderung wenig wert.

**Upgrades**
- Klingenfang **II:** Fenster 0,65 s. **III:** die Riposte trifft zusätzlich alle Gegner im Kegel 90°, 180 px, mit 50 %.
- Letzter Gang **II:** 8 s. **III:** das Ziel hält währenddessen 5 `armor_break`.
- `measured_strikes` Gemessene Stiche (Passiv, exklusiv): +4 % Schaden gegen `elite`, `miniboss`, `boss` je Stufe (Gruppe C).
- `feint` Finte (Technik `auto`, exklusiv): alle 3,5 s Doppelstich auf das Herausforderungsziel (max. 250 px Sprungschritt), `15 + 4 × Lv`, 2 `armor_break`; je Stufe +20 % Schaden oder −0,4 s Takt.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `fencing_master` Fechtmeister (A) | Fenster 0,7 s; Paraden innerhalb von 3 s nacheinander: +25 % Riposte-Schaden je Glied (max. 4) | Herausforderung +30 % statt +20 % | + `perfect_form` (Passiv: +3 KG je Parade und Stufe) | sucht den Kontakt bewusst, reines Timing |
| `swordbreaker` Klingenbrecher (B) | **Entwaffnen:** Stoß auf das Herausforderungsziel (max. 250 px), `60 + 12 × Lv`, 3 `armor_break`, `slow`; kein Paradefenster; CD 4 s | zwei Herausforderungsziele gleichzeitig | + `sundering_edge` (Passiv: Krits gegen markierte Ziele +1 `armor_break`, 15 % Chance je Stufe) | verlässlicher Dauerschaden, wenig Timing |

**Synergien**
- Waffen: `sword`, `dagger`, `crossbow` (durchschlagende Einzelziel-Bolzen).
- Relikte: `on_crit`, `crit`, `status_mark`.
- Verderbnis: **+** Abyss Gaze, Shadowheart. **−** Bloodlust (wenige Kills), Restless Dead.

**Freischaltung:** ein Elite in höchstens 6 s getötet; 2 FK.

---

### 4.9 Spearmaster (`spearmaster`)

> *„Komm näher. Noch ein Stück. Genau dorthin.“*

| | |
|---|---|
| Identität | Echo eines Lanzenhauptmanns aus Karvath, dessen Linie an der Furt nie brach. |
| Leitmotiv | überlanger Speer, lange Mantelschleppe; ein heller Ring am Boden zeigt seinen bevorzugten Abstand. |
| Spielstil | mittel (150–320 px) · Tempo mittel · Risiko niedrig · Komplexität 2 |
| Startwaffe | `veyrwald_pike` – Veyrwalder Pike (`spear`, Familienstandard, `cursor`): Linienstoß 190 px mit Durchschlag; mit dem Merkmal +20 % Reichweite und +1 Durchschlag (WEAPON 5.6) |
| Waffen | Leit: `spear`, `halberd`; erlaubt: alle Steel-Familien |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `spear_wall` | Lanzenwall | Speerwall 240 px breit, 180 px vor ihm, 4 s: Gegner, die ihn berühren, erleiden `30 + 6 × Lv` `physical`, 150 px Rückstoß und `slow`; normale Gegner können ihn nicht durchqueren, Elites und Bosse schon | 30 KG · 8 s | `technique`, `zone`, `defense` |
| Ultimate | `spark_lance` | Funkenlanze | drei bildschirmlange Linienstöße (Breite 110 px) in Zielrichtung und ±15°, je `90 + 18 × Lv` (50 % `physical`, 50 % `radiant`), unbegrenzter Durchschlag | Funke 100 | `technique`, `ultimate`, `radiant` |
| Klassenmerkmal | `reach` | Reichweite | Gegner im Abstand 150–320 px erleiden +20 % Schaden (Gruppe C, Ring am Boden sichtbar); `spear` und `halberd` +20 % Reichweite und +1 Durchschlag | – | `melee` |

- **Stärken:** sicherster Nahkampf durch Abstand; Durchschlag gegen Kolonnen; Kontrolle mit dem Wall.
- **Schwächen:** schwach, wenn er umringt wird; Linien verfehlen verstreute Gegner; der Wall schützt nur nach vorn.

**Upgrades**
- Lanzenwall **II:** 340 px breit, 5 s. **III:** V-Form aus zwei Flügeln, die Gegner zur Mitte lenken.
- Funkenlanze **II:** 5 Stöße im Fächer ±30°. **III:** getroffene Gegner werden 200 px ans Linienende gezogen (gebündelt).
- `measured_distance` Gemessene Distanz (Passiv, exklusiv): Abstandsbonus +4 Prozentpunkte je Stufe.
- `sweeping_haft` Schaftschwung (Technik `auto`, exklusiv): alle 3 s Schaftschwung 360° (Radius 120 px), `8 + 2 × Lv`, 100 px Rückstoß (schafft Abstand); je Stufe +20 px Rückstoß oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `phalanx` Phalanx (A) | **Igelring:** Speerring um ihn (Radius 180 px, 4 s), stößt Gegner nach außen | Abstandsbonus bei 100–260 px; +2 `armor` je Gegner im Ring (max. +10) | + `bristling_line` (Passiv: Igelring +0,5 s je Stufe) | Zentrum halten, rundum Distanz |
| `skirmisher` Plänkler (B) | **Speersalve:** 5 Speere im Fächer 60°, 500 px, kehren nach 0,6 s zurück (zweiter Treffer) | Abstandsbonus bei 250–450 px; +0,10 `move_speed` | + `light_javelins` (Passiv: +1 Speer bei Stufe 2 und 4, sonst +10 % Schaden) | Kiten auf mittlere Distanz |

**Synergien**
- Waffen: `spear`, `halberd`, `crossbow` (Linie).
- Relikte: Durchschlag, `area`, `defense`.
- Verderbnis: **+** Hollow Crown. **−** Soul Hunger (zwingt ins Kill-Feld), Madness (Positionsspiel).

**Freischaltung:** 5 000 Kills insgesamt mit Steel-Klassen; 2 FK.

---

### 4.10 Hunter (`hunter`)

> *„Der Wald gehört dem Nebel. Aber die Fährten gehören noch mir.“*

| | |
|---|---|
| Identität | Echo einer Wildhüterin aus Veyrwald, die mit ihrem Hund die Waldgrenze bewachte, bis der Nebel kam. |
| Leitmotiv | Eibenlangbogen, Mantel aus Moos und Fell, grauer Wolfshund mit glimmendem Funkenhalsband. |
| Spielstil | fern (300–500 px) · Tempo mittel · Risiko niedrig · Komplexität 2 |
| Startwaffe | `yew_huntbow` – Eibenjagdbogen (`bow`, Familienstandard, `nearest`): schnelle Pfeile (WEAPON 5.10) |
| Waffen | Leit: `bow`, `crossbow`; erlaubt: alle Steel-Familien |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `snare_trap` | Fangeisen | wirft eine Falle an den Cursor (max. 400 px, Flugzeit 0,3 s, physischer Gegenstand); max. 3 Fallen; Auslösung bei Kontakt: Radius 120 px, `40 + 8 × Lv` `physical`, `slow`, `mark` | 20 KG · 3 s | `technique`, `trap`, `status_mark` |
| Ultimate | `drive_hunt` | Treibjagd | 8 s: alle Gegner auf dem Bildschirm erhalten `mark`; der Hund +200 % Schaden und +100 % Tempo, springt zwischen markierten Zielen; Pfeile und Bolzen +2 Durchschlag | Funke 100 | `technique`, `ultimate`, `companion` |
| Klassenmerkmal | `hunting_hound` | Jagdhund | Gefährte `hunter_hound`: greift das nächste markierte Ziel an, sonst das nächste; Biss alle 1 s `8 + 2 × Lv` `physical`, 1 `bleed`. Leben 60 % des `max_health` des Hunters, erleidet 50 % Schaden; bei 0 Leben 8 s **erschöpft** (zieht sich zurück, regeneriert). Der erste Treffer des Hunters auf ein Elite oder einen Boss setzt `mark` | – | `companion`, `status_mark` |

- **Stärken:** sicherer Abstand; der Hund ist zweite Schadensquelle und lenkt Gegner ab; `mark` erhöht die Kritchance gegen wichtige Ziele.
- **Schwächen:** wenig Fläche ohne Fallen; der Hund kann erschöpft werden; schwach bei Einkesselung.

**Upgrades**
- Fangeisen **II:** max. 5 Fallen. **III:** Fallen ziehen Gegner beim Auslösen 80 px zur Mitte.
- Treibjagd **II:** 10 s. **III:** jeder Hundebiss setzt 3 `bleed`.
- `tracker` Fährtenleser (Passiv, exklusiv): je Stufe +3 % Schaden gegen markierte Gegner (Gruppe C) und +4 % Hundeschaden.
- `scatter_shot` Streuschuss (Technik `auto`, exklusiv): alle 3 s 5 Pfeile im Fächer 45°, je `8 + 2 × Lv`; je Stufe +1 Pfeil oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `trapper` Fallenstellerin (A) | max. 6 Fallen, 15 KG; eine ausgelöste Falle löst alle Fallen im Umkreis von 200 px mit aus | Hundebisse schieben Gegner 40 px in Richtung der nächsten Falle | + `spring_steel` (Passiv: +8 % Fallenschaden je Stufe) | Boden vorbereiten, Gegner hineintreiben |
| `packleader` Rudelführerin (B) | **Hetzpfiff:** beide Hunde springen zum Gegner am Cursor, je `60 + 12 × Lv`, `mark`, 3 `bleed` | zwei Hunde mit je 70 % Schaden; jeder Biss +1 KG (max. +4/s) | + `pack_bond` (Passiv: +6 % Hundeschaden und +5 % Hundeleben je Stufe) | Befehle geben, Gefährten führen |

**Synergien**
- Waffen: `bow`, `crossbow`.
- Relikte: `projectile`, `status_mark`, `companion`, `trap`.
- Verderbnis: **+** Cinder Veins (Kiten), Broken Oath (mehr Fernwaffen). **−** Soul Hunger (Fragmente liegen weit weg), Abyss Gaze (Sichtgrenze trifft Fernkampf).

**Freischaltung:** einen Run 6:00 lang überlebt; 0 FK. Empfohlene Fernkampf-Alternative für Einsteiger (Antwort auf F4: Hunter wird sehr früh frei, statt vierte Startklasse zu sein).

---

## 5. Arcane Power – 9 Klassen

Alle Fähigkeiten dieses Kapitels sind Zauber (`spell`) mit Schule. Kein `physical`-Schaden. Klassenmerkmale kosten kein Mana. Ultimates kosten kein Mana, ihr Schulpreis folgt MAGIC 1.6. Exklusive `auto`-Zauber liegen bei 1,5–2,5 Mana/s auf Stufe 1 (MAGIC 1.3).

### 5.1 Elementalist (`elementalist`) – Startklasse

> *„Glut, Gezeiten, Gewitter. Eine Formel. Drei Stimmen.“*

| | |
|---|---|
| Identität | Echo eines Sturmgelehrten aus Ysmar, der Glut, Frost und Gewitter in einer Formel vereinte. |
| Leitmotiv | Stab mit drei Kristallen (Glut, Eis, Blitz), der Kristall des Leitelements leuchtet; Robe mit gefrorenem Saum und Brandflecken. |
| Spielstil | fern (250–450 px) · Tempo mittel · Risiko mittel · Komplexität 1 |
| Startwaffe | `cinder_staff` – Aschenstab (`staff`, Familienstandard, `nearest`): Kugel mit Explosion; das Merkmal setzt das Element auf das Leitelement (`element_mode: class_state`, 1.12), Start Feuer (WEAPON 6.1) |
| Waffen / Schulen | Leit: `staff`; Primärschule `elemental_magic`, keine Sekundärschule |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `element_shift` | Elementwechsel | wechselt das Leitelement in der Reihenfolge **Feuer → Blitz → Frost → Feuer** und löst eine Nova des neuen Elements aus: Radius 200 px, `30 + 6 × Lv`, Rückstoß 60 px; Feuer `burn`, Blitz `shock`, Frost 2 `chill` | 20 Mana · 4 s | `spell`, `elemental_magic`, `aoe` |
| Ultimate (Zauber) | `triune_cataclysm` | Dreifacher Kataklysmus | Feld am Cursor (max. 500 px), Radius 300 px, 3 s: nacheinander Feuersturz, Blitzschlag, Frostring, je `100 + 20 × Lv` mit Status; löst Reaktionen aus (MAGIC 5.2) | Funke 100 | `spell`, `ultimate`, `elemental_magic`, `aoe` |
| Klassenmerkmal | `elemental_flow` | Elementarfluss | eigene Stäbe verursachen das **Leitelement** (Schadensart und Status; setzt `element_mode: class_state`, 1.12), Start Feuer; Zauber und Stabangriffe des Leitelements +15 % Schaden (Gruppe P); Reaktionen `overload` und `shatter` des Elementalist +25 % Schaden | – | `elemental` |

- Die Wechselreihenfolge ist bewusst gewählt: Feuer → Blitz (Überladung) und Blitz → Frost (Splitterbruch) belohnen, der Schritt Frost → Feuer löst die **Auslöschung** aus. Der Preis der Schule bleibt spürbar.
- **Stärken:** größter Flächenschaden der Startklassen; flexibel gegen Resistenzen; die Nova ist ein Notfall-Abstand.
- **Schwächen:** zerbrechlich; Mana-Management; falsches Timing beim Wechsel kostet Schaden.

**Upgrades**
- Elementwechsel **II:** Nova 260 px, Rückstoß 100 px. **III:** die Nova hinterlässt 3 s eine Zone ihres Elements (30 % Schaden pro s).
- Kataklysmus **II:** Radius 380 px. **III:** ein zweites Feld entsteht am nächsten Elite (sonst am dichtesten Gegnerpulk, Zielmodus `densest`).
- `triad_focus` Dreiklang-Fokus (Passiv, exklusiv): Leitelement-Bonus +5 Prozentpunkte je Stufe.
- `element_orb` Elementkugel (Zauber `auto`, `elemental_magic`, exklusiv): Kugel umkreist ihn (`orbit`, Radius 110 px) im Leitelement, `10 + 2 × Lv` pro Kontakt; 4 Mana, CD 2 s; je Stufe +1 Kugel bei Stufe 2 und 4, sonst +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `conduit` Leiter (A) | 2 Ladungen, 15 Mana je Wechsel | nach einem Wechsel gilt der Leitelement-Bonus 2 s lang auch für das vorige Element | + `rapid_shift` (Passiv: +10 % Novaschaden je Stufe) | schneller Rhythmus, Dauerwechsel, Reaktionsketten |
| `purist` Purist (B) | **Elementsturm:** kein Wechsel mehr (Leitelement = aktuelles bei der Wahl); große Nova Radius 320 px, `60 + 12 × Lv`; 30 Mana, 6 s | Leitelement +35 %, die anderen Elemente −25 %; Zauber der anderen Elemente Angebotsgewicht ×0,3 | + `elemental_depth` (Passiv: Status des Leitelements +1 Stapel bzw. +0,5 s je 2 Stufen) | ein Element bis zum Äußersten |

**Synergien**
- Waffen: `staff`.
- Schulen: `elemental_magic` (alle Elementarzauber, besonders `arc_lightning` und `frost_ring`).
- Relikte: `elemental`, `aoe`, `area`.
- Verderbnis: **+** Black Covenant, Madness (Echo). **−** Shadowheart (niedriges Leben).

**Freischaltung:** Startklasse.

---

### 5.2 Necromancer (`necromancer`)

> *„Unter den Wurzeln ist niemand allein. Ich rufe sie nur beim Namen.“*

| | |
|---|---|
| Identität | Echo eines Totengräbers aus Veyrwald, der unter den Wurzeln mit den Toten zu sprechen lernte. |
| Leitmotiv | Glockenkatalysator aus Knochen, Laterne mit verrottet grünem Licht; nutzbare Leichen leuchten schwach auf. |
| Spielstil | mittel (150–350 px) · Tempo langsam · Risiko mittel · Komplexität 2 |
| Startwaffe | `bone_bell` – Knochenglocke (`summoning_catalyst`, Familienstandard): beschwört Knochenkriecher, die Gegner anspringen, `rot` 15 % (WEAPON 6.4) |
| Waffen / Schulen | Leit: `summoning_catalyst`, `wand`; `necromancy` / `shadow_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `grave_summons` | Grabruf | verbraucht bis zu 6 Leichen im Umkreis von 300 px; jede erhebt sich als **Hülle** (`husk`, Beschwörung aus `raise_husk`, MAGIC 6.3.3) für 10 s: Nahkampf `6 + 2 × Lv` `necrotic` pro s, 1 `rot` je Treffer, Leben `20 + 5 × Lv`. Ohne Leiche im Umkreis nicht auslösbar (Symbol ausgegraut) | 25 Mana · 4 s | `spell`, `necromancy`, `summon` |
| Ultimate (Zauber) | `night_of_graves` | Nacht der Gräber | alle Leichen auf dem Bildschirm und 8 zusätzliche erheben sich 12 s als Hüllen mit +50 % Schaden; Beschwörungsgrenze für die Dauer 24; sterbende Hüllen hinterlassen 3 `rot` im Radius 80 px | Funke 100 | `spell`, `ultimate`, `necromancy`, `summon` |
| Klassenmerkmal | `grave_tithe` | Grabzehnt | Leichen bleiben 8 s statt 5 s; eigene Beschwörungsgrenze 16 statt 12 (unter Vorbehalt der Bestätigung durch den Performance Engineer; bis dahin 12 – siehe DR C14, Kanon 8.15); je aktiver eigener Beschwörung +2 % Schaden für Nekromantiezauber (max. +30 %, Gruppe C) | – | `necromancy`, `summon` |

- **Stärken:** die Armee blockt Gegner und wächst mit den Kills; wirkt gegen viele Ziele gleichzeitig; die Ultimate dreht Hordenphasen zum Vorteil.
- **Schwächen:** abhängig von Leichen (Bosskampf: kaum Kills); Hüllen leben kurz; langsam.

**Upgrades**
- Grabruf **II:** bis zu 8 Leichen, Hüllen 14 s. **III:** Hüllen +30 % Tempo und ziehen Gegner im Umkreis von 100 px auf sich.
- Nacht der Gräber **II:** +16 statt +8 Hüllen. **III:** Dauer 16 s.
- `deathless_bond` Ungestorbener Bund (Passiv, exklusiv): je Stufe +6 % Beschwörungsdauer und +4 % Beschwörungsschaden.
- `marrow_lance` Markspieß (Zauber `auto`, `necromancy`, exklusiv): alle 2 s Knochenspieß auf das nächste Ziel, `10 + 2 × Lv` `necrotic`, 1 `rot`; 4 Mana; je Stufe +1 Durchschlag oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `grave_marshal` Totenmarschall (A) | bis zu 10 Leichen; Hüllen 15 s, aber −25 % Schaden | eigene Beschwörungsgrenze 20; Bonus je Beschwörung +1,5 % (max. +30 %) | + `endless_ranks` (Passiv: 10 % Chance je Stufe, dass eine sterbende Hülle eine Leiche hinterlässt) | Masse statt Klasse, die Armee als Schutzwall |
| `plague_bringer` Seuchenbringer (B) | **Moderfeld:** verwandelt bis zu 6 Leichen in Fäulnisfelder (`zone`, Radius 90 px, 4 s, 2 `rot` pro s); Kills durch `rot` in einem Feld erheben automatisch eine Hülle (max. 10) | `rot`-Schaden +25 %; Leichen 10 s | + `festering` (Passiv: Fäulnisfelder +0,5 s und +10 % Radius je Stufe) | Flächen verseuchen, die Armee entsteht nebenbei |

**Synergien**
- Waffen: `summoning_catalyst`, `wand`.
- Schulen: `necromancy` (`raise_husk`, `rot_mire`), `shadow_magic` (`fear` schützt die Armee).
- Relikte: `summon`, `on_kill`, `status_rot`, `duration`.
- Verderbnis: **+** Restless Dead (Wiedergänger hinterlassen beim zweiten Tod garantiert eine Leiche, CORRUPTION 6.6), Bloodlust (Beschwörungs-Kills zählen). **−** Cinder Veins (langsame Klasse), Soul Hunger.

**Freischaltung:** 5 000 Kills insgesamt mit Arcane-Klassen; 2 FK.

---

### 5.3 Warlock (`warlock`)

> *„Ich habe mit dem Abgrund verhandelt. Er glaubt, er gewinnt.“*

| | |
|---|---|
| Identität | Echo eines Ketzerpriesters von Auralis, der als Erster mit dem Abgrund verhandelte und glaubte, er könne ihn betrügen. |
| Leitmotiv | Zauberstab aus schwarzem Glas; ein Paktmal auf der Hand wächst mit jeder Verderbnis-Verbesserung weiter den Arm hinauf. |
| Spielstil | mittel bis fern · Tempo mittel · Risiko hoch · Komplexität 3 |
| Startwaffe | `blood_quill` – Blutgriffel (`wand`, `nearest`, Schule `blood_magic`): schnelle `blood`-Geschosse, `bleed` 25 % (WEAPON 6.2). Keine Verderbnis-Waffe vorhanden (3.3) |
| Waffen / Schulen | Leit: `wand`, `arcane_focus`; `corruption_magic` / `blood_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `black_offering` | Schwarze Opfergabe | Verderbniskugel zum Cursor (max. 450 px), Einschlag Radius 160 px, `50 + 10 × Lv` `corruption`, 3 `taint`; +5 temporäre Verderbnis (CORRUPTION 7) | 25 Mana · 4 s | `spell`, `corruption_magic`, `aoe` |
| Ultimate (Zauber) | `abyssal_rift` | Abgrundtor | Riss am Cursor für 5 s: zieht normale Gegner und Elites im Radius 350 px an (Bosse nicht), `60 + 12 × Lv` `corruption` pro s im Radius 150 px; +10 temporäre Verderbnis | Funke 100 | `spell`, `ultimate`, `corruption_magic`, `zone` |
| Klassenmerkmal | `abyssal_pact` | Abgrundpakt | 3 statt 2 Angebote pro Altar und ein zusätzlicher Altar um 3:30 (Kanon, CORRUPTION 5.2). Zusätzlich je gewählter Verderbnis-Verbesserung +5 % Schaden für Verderbnis- und Blutzauber (max. +25 %, Gruppe C, **nicht** Verderbnis-Gruppe) | – | `corruption` |

- **Stärken:** stärkste Verderbnis-Skalierung; beste Auswahl an Pakten; `taint` springt durch dichte Gruppen.
- **Schwächen:** erreicht die Schwellen-Nachteile schneller als jede andere Klasse; zerbrechlich; ohne Pakte unterdurchschnittlich.

**Upgrades**
- Opfergabe **II:** Radius 200 px, 4 `taint`. **III:** hinterlässt 3 s eine Abgrundpfütze (`zone`, 30 % Schaden pro s).
- Abgrundtor **II:** 7 s. **III:** endet in einer Implosion, `200 + 40 × Lv` `corruption`.
- `dark_bargain` Dunkler Handel (Passiv, exklusiv): +4 % erhaltene Heilung je Stufe (mildert die Stufen-Nachteile, hebt sie nie auf).
- `abyss_lash` Abgrundpeitsche (Zauber `auto`, `corruption_magic`, exklusiv): alle 2 s Kegel 100°, 150 px, `12 + 3 × Lv`, 1 `taint`, +1 temporäre Verderbnis; 4 Mana; je Stufe +15° Kegel oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `abyss_caller` Abgrundrufer (A) | **Tiefe Opfergabe:** ab Verderbnisstufe 2 Radius +50 % und 5 `taint` | temporäre Verderbnis verliert **3 % statt 5 %** ihres Werts pro s (Untergrenze 0,5/s bleibt); das Zusatzabklingen nach 3 s ohne Zuwachs beträgt **1 statt 2** Punkte pro s (Warlock-Regel nach CORRUPTION 3.1 und 7, Regel 7; entschieden – siehe DR C08) | + `deepening_rift` (Passiv: Zusatzabklingen setzt +0,5 s später ein, je Stufe) | reitet hohe Stufen, lebt mit allen Nachteilen |
| `blood_debtor` Blutschuldner (B) | **Blutschuld** (Schule `blood_magic`): `50 + 10 × Lv` `blood`, 3 `bleed`, heilt 1 % `max_health` je getroffenem blutenden Gegner (max. 8 %); keine temporäre Verderbnis | Paktbonus gilt doppelt für Blutzauber, Verderbniszauber −15 % | + `sanguine_ledger` (Passiv: Lebenskosten von Blutzaubern −5 % je Stufe) | Leben als Ressource, Verderbnis nur über Altäre |

Kosten Blutschuld: 20 Mana + 6 % des aktuellen Lebens (Blutpreis, darf bis auf 1 Leben senken, MAGIC 1.7), CD 4 s.

**Synergien**
- Waffen: `wand`, `arcane_focus`.
- Schulen: `corruption_magic`, `blood_magic`.
- Relikte: verderbte Relikte, `corruption`, `heal`.
- Verderbnis: alle Pakte; **+** Black Covenant, Madness; **−** Shadowheart (Heilung −50 % trifft den Blutschuldner).

**Freischaltung:** Verderbnisstufe 3 (`lost`) in einem Run erreicht; 3 FK.

---

### 5.4 Arcanist (`arcanist`)

> *„Chaos ist nur eine Gleichung, die noch niemand zu Ende gerechnet hat.“*

| | |
|---|---|
| Identität | Echo einer Hofastronomin aus Nhal, die als Einzige ahnte, was unter dem Thron schlief, und das Chaos mit Mathematik zu bändigen versuchte. |
| Leitmotiv | schwebender Prismenfokus, Kristallbrille, Notizseiten, die um sie kreisen; Zahlenglyphen in der Luft. |
| Spielstil | fern · Tempo mittel · Risiko mittel · Komplexität 3 |
| Startwaffe | `chaos_shard_focus` – Chaossplitter-Fokus (`arcane_focus`, Familienstandard, `around`): kreisende Chaossplitter (WEAPON 6.3) |
| Waffen / Schulen | Leit: `arcane_focus`; `chaos_magic` / `elemental_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `convergence` | Konvergenz | Fokuspunkt am Cursor (max. 500 px) für 3 s: Projektile automatischer Zauber werden darauf umgelenkt; danach Detonation Radius 180 px: `40 + 8 × Lv` + 25 % des Schadens, den Zauber im Fokus verursacht haben, `chaos` | 30 Mana · 8 s | `spell`, `chaos_magic`, `aoe` |
| Ultimate (Zauber) | `perfect_formula` | Vollendete Formel | 6 s: keine Fehlschläge, Chaoswürfe immer ×1,3; jede Auslösung eines automatischen Zaubers löst ein zweites Mal mit 60 % aus | Funke 100 | `spell`, `ultimate`, `chaos_magic` |
| Klassenmerkmal | `tempered_chaos` | Gezügeltes Chaos | eigener Chaoswurf ×0,85–1,35 statt ×0,6–1,6 (MAGIC 9.2); Fehlschlagchance halbiert (6 %); jeder 5. Chaoszauber würfelt garantiert ×1,35 | – | `chaos_magic` |

- **Stärken:** planbarer Burst; verstärkt den ganzen Zauber-Build; die Konvergenz bündelt Schaden auf Bosse.
- **Schwächen:** hängt von Zauber-Upgrades ab (schwache Startphase); manahungrig; kaum Verteidigung.

**Upgrades**
- Konvergenz **II:** Detonation +35 % statt +25 %. **III:** der Fokuspunkt folgt dem nächsten Elite oder Boss.
- Vollendete Formel **II:** 8 s. **III:** die zweite Auslösung wirkt mit 100 %.
- `variance_theory` Varianzlehre (Passiv, exklusiv): +4 % Schaden für Chaoszauber je Stufe.
- `unstable_sphere` Instabile Sphäre (Zauber `auto`, `chaos_magic`, exklusiv): langsame Kugel zum Cursor, explodiert nach 2 s (Radius 140 px, `20 + 4 × Lv` `chaos`, Zufallsstatus); 6 Mana, CD 3 s; je Stufe +20 px Radius oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `entropist` Entropistin (A) | **Riss:** der Fokuspunkt springt alle 0,5 s an eine zufällige Stelle im Radius 200 px; Detonation +50 % | Chaoswurf ×0,4–1,8; jeder Wurf ≥ ×1,6 löst ein Chaos-Echo (gleicher Zauber, 50 %) aus | + `embrace_entropy` (Passiv: +3 % Echo-Chance je Stufe) | Glücksspiel, Schadensspitzen |
| `formula_weaver` Formelweberin (B) | **Verkettung** (30 Mana, 10 s): verknüpft 8 s lang die Fähigkeits-Slots 1 → 2 → 3: löst Slot 1 aus, folgt Slot 2 mit 50 %, dann Slot 3 mit 25 % | Gezügeltes Chaos bleibt; +0,05 `cooldown_reduction` | + `cascading_proof` (Passiv: Kettenanteile +5 Prozentpunkte je Stufe) | Build planen, Zauber zu Kombos verbinden |

**Synergien**
- Waffen: `arcane_focus`.
- Schulen: `chaos_magic` (`chaos_bolt`, `wild_cascade`), `elemental_magic` (Chaos-Status löst Reaktionen aus).
- Relikte: `spell`, `cooldown_reduction`, `projectile`.
- Verderbnis: **+** Madness (Echo), Hollow Crown (4 Optionen für einen präzisen Build). **−** Shadowheart.

**Freischaltung:** eine Evolution mit einer Arcane-Klasse erhalten; 3 FK.

---

### 5.5 Druid (`druid`)

> *„Wachstum und Verfall sind dasselbe Lied. Ich singe beide Strophen.“*

| | |
|---|---|
| Identität | Echo einer Moorhüterin aus Veyrwald, die gelernt hat, dass Wachstum und Verfall nur zwei Tonarten desselben Lieds sind. |
| Leitmotiv | Stab aus lebendem und totem Holz, Geweihkrone; als **Sturmhirsch** mit einem Geweih aus Blitzen, als **Aaskrähe** in einen Schwarm schwarzer Vögel mit grünem Glimmen zerfallen. |
| Spielstil | nah bis mittel · Tempo mittel · Risiko mittel · Komplexität 3 |
| Startwaffe | `stormcrown_staff` – Sturmkronenstab (`staff`, `nearest`): langsame Blitzkugel, die nahe Gegner trifft (WEAPON 6.1) |
| Waffen / Schulen | Leit: `staff`; `elemental_magic` / `necromancy` |

**Pfadprüfung:** Verwandlungen sind Zauber (Kanon 8.13). Beide Gestalten verursachen nur Schulschaden. Die Gestalt selbst ist Teil des Klassenmerkmals und kostet kein Mana, nur der Wechsel kostet.

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `form_shift` | Gestaltwandel | wechselt die Gestalt; Wechselimpuls Radius 180 px, `25 + 5 × Lv`: zum Hirsch `lightning` + `shock`, zur Krähe `necrotic` + 2 `rot`. Schule = Schule der Zielgestalt | 20 Mana · 4 s | `spell`, `elemental_magic` / `necromancy`, `aoe` |
| Ultimate (Zauber) | `grove_of_decay` | Hain der Verwesung | Hain an ihrer Position, Radius 350 px, 8 s: Gegner darin `40 + 8 × Lv` pro s (Hirsch: `frost` + `chill`; Krähe: `necrotic` + `rot`); sie regeneriert darin 2 % `max_health` pro s. Krähe: verbraucht Leichen im Radius als Verstärkung (+5 % je Leiche, MAGIC 1.6) | Funke 100 | `spell`, `ultimate`, `zone`, `heal` |
| Klassenmerkmal | `twofold_form` | Zweigestalt | **Sturmhirsch** (`elemental_magic`, Start): +0,10 `move_speed`, Elementarzauber +20 %, Stabgeschosse springen als Kette auf 2 weitere Ziele. **Aaskrähe** (`necromancy`): Krähenaura Radius 130 px, `5 + 1 × Lv` `necrotic` pro s und 1 `rot` pro s, Nekromantiezauber +20 %, `damage_reduction` 0,15, −0,10 `move_speed` | – | `aura`, `chain` |

- **Stärken:** wählt Angriff oder Verteidigung per Gestalt; nachhaltige Heilung im Hain; zwei Schulen mit echten Boni.
- **Schwächen:** Boni gelten immer nur für eine Schule; der Wechsel verlangt Timing; der Hirsch ist zerbrechlich, die Krähe langsam.

**Upgrades**
- Gestaltwandel **II:** Impuls 240 px. **III:** nach einem Wechsel 3 s lang beide Gestaltboni aktiv.
- Hain **II:** Radius 450 px. **III:** der Hain wandert mit ihr.
- `seasons_turn` Jahreslauf (Passiv, exklusiv): Gestaltboni +4 Prozentpunkte je Stufe.
- `carrion_swarm` Aasschwarm (Zauber `auto`, `necromancy`, exklusiv): alle 2,5 s fliegen 5 Krähen (Projektile, keine Beschwörung) auf zufällige Gegner, je `8 + 2 × Lv` `necrotic`, 1 `rot`; 5 Mana; je Stufe +1 Krähe oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `storm_stag` Sturmhirsch (A) | **Hirschsturm** (`elemental_magic`): Ansturm 320 px, Blitzspur 2 s (`zone`, `20 + 4 × Lv` pro s, `shock`) | dauerhaft Hirsch, Hirschboni ×1,5; Nekromantiezauber Angebotsgewicht ×0,5 | + `thunder_antlers` (Passiv: Kettensprünge +1 bei Stufe 2 und 4, sonst +10 % Kettenschaden) | schnelle Elementar-Nahkämpferin |
| `carrion_mother` Aasmutter (B) | **Krähenflut** (`necromancy`): 8 Krähen (Beschwörung, 6 s) jagen Gegner am Cursor, je `6 + 2 × Lv` pro s, `rot`; `rot`-Kills erzeugen weitere Krähen (Beschwörungsgrenze gilt) | dauerhaft Krähe, Aura-Radius +40 %; Elementarzauber Angebotsgewicht ×0,5 | + `murder_of_crows` (Passiv: Krähendauer +1 s je Stufe) | langsamer Verfallsherd mit Schwarm |

**Synergien**
- Waffen: `staff`.
- Schulen: `elemental_magic` (Blitz und Frost), `necromancy` (`rot_mire`, Leichen für den Hain).
- Relikte: `aura`, `chain`, `status_rot`.
- Verderbnis: **+** Restless Dead (Krähenaura bremst Wiedergänger). **−** Madness (Gestaltwechsel braucht Positionsplanung).

**Freischaltung:** `bone_king` mit einer Arcane-Klasse besiegt; 2 FK.

---

### 5.6 Summoner (`summoner`)

> *„Ich brauche keine Toten. Die beiden, die mir folgen, haben sich selbst entschieden.“*

| | |
|---|---|
| Identität | Echo eines Seelenbinders aus Auralis, der den Chören Schutzgeister lieh; nur zwei sind ihm treu geblieben. |
| Leitmotiv | Kettenkatalysator mit zwei Siegeln; die Gebundenen hängen an sichtbaren Lichtfäden, blasse Seelenflamme mit flackernden Chaossprenkeln. |
| Spielstil | mittel · Tempo langsam · Risiko niedrig · Komplexität 2 |
| Startwaffe | `soul_lantern` – Seelenlaterne (`summoning_catalyst`): Irrlicht, das einen Gegner sucht und zerplatzt, `soul_mark` (WEAPON 6.4) |
| Waffen / Schulen | Leit: `summoning_catalyst`, `soul_focus`; `soul_magic` / `chaos_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `binding_command` | Bündelungsbefehl | alle Gebundenen springen zum Cursor (max. 450 px) und entladen einen Flächenangriff, Radius 160 px, `60 + 12 × Lv` `soul`, `soul_mark`; danach 4 s +30 % Angriffstempo der Gebundenen | 25 Mana · 6 s | `spell`, `soul_magic`, `summon`, `aoe` |
| Ultimate (Zauber) | `ascension_of_the_bound` | Erhebung der Gebundenen | 10 s: Gebundene doppelt so groß, +100 % Schaden, nehmen keinen Schaden, Angriffe treffen in Fläche (Radius 100 px). Verbraucht alle Seelen als Verstärkung (+3 % je Seele, MAGIC 1.6) | Funke 100 | `spell`, `ultimate`, `soul_magic`, `summon` |
| Klassenmerkmal | `bound_ones` | Gebundene | dauerhafte Beschwörungen: **Wächter** (`bound_warden`, Nahkampf, `12 + 3 × Lv` `soul` pro s, Leben `40 + 10 × Lv`, zieht Gegner auf sich) ab Start, **Hetzer** (`bound_harrier`, Fernkampf, `8 + 2 × Lv` `chaos` pro s) ab Level 5. Gefallene kehren nach 10 s zurück. `amount` erzeugt keine weiteren Gebundenen, sondern gibt +15 % Gebundenen-Schaden je Punkt (K7) | – | `summon` |

- **Stärken:** die Gebundenen halten Gegner auf Abstand; verlässlicher Schaden auch ohne Kills (Boss); einfache Steuerung.
- **Schwächen:** wenig eigene Wirkung; fällt ein Gebundener, entsteht eine Lücke von 10 s; wenig Flächenschaden ohne Befehl.

**Upgrades**
- Befehl **II:** Radius 220 px. **III:** die Gebundenen hinterlassen 3 s eine Seelenzone (`zone`, `soul_mark`, 20 % Schaden pro s).
- Erhebung **II:** 13 s. **III:** danach 10 s `damage_reduction` 0,50 für die Gebundenen.
- `deep_binding` Tiefe Bindung (Passiv, exklusiv): +6 % Leben und Schaden der Gebundenen je Stufe.
- `soul_tether` Seelenband (Zauber `auto`, `soul_magic`, exklusiv): Strahl (`beam`) zwischen dem Summoner und dem Wächter, `10 + 2 × Lv` pro s an Gegnern dazwischen, `soul_mark`; 2 Mana pro s; je Stufe +20 % Schaden oder +10 px Breite.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `soul_shepherd` Seelenhirte (A) | Befehl verbraucht bis zu 5 Seelen: +10 % Schaden je Seele | drei Gebundene (zweiter Wächter), alle −20 % Werte; Treffer der Gebundenen setzen `soul_mark`; der Summoner zählt als Klasse mit `souls` (Soul Hunger) | + `flock_bond` (Passiv: +1 Seele je Elite-Kill der Gebundenen je 2 Stufen) | Seelenwirtschaft, breiter Schutz |
| `chaos_binder` Chaosbinder (B) | **Entfesseln:** 5 s Raserei des Kolosses: +60 % Tempo, folgt dem Cursor, trifft rundum | nur ein Gebundener, der **Chaoskoloss** (`chaos_colossus`, `chaos`, +150 % Leben und Schaden, Flächenangriff); alle 20 s eine zufällige Mutation (Größe, Tempo, Splitterangriff, Wutschrei mit `weaken`) | + `wild_leash` (Passiv: Mutationen alle 20 s − 2 s je Stufe) | ein Monster lenken |

**Synergien**
- Waffen: `summoning_catalyst`, `soul_focus`.
- Schulen: `soul_magic` (`soul_ward` schützt den Summoner), `chaos_magic`.
- Relikte: `summon`, `duration`.
- Verderbnis: **+** Soul Hunger (mit `soul_shepherd`), Hollow Crown (die Gebundenen schützen, wenig Ausweichen nötig). **−** Cinder Veins (stationäres Befehlen).

**Freischaltung:** `fallen_queen` mit einer Arcane-Klasse besiegt; 3 FK.

---

### 5.7 Illusionist (`illusionist`)

> *„Was du gesehen hast, war nie da. Was dich trifft, schon.“*

| | |
|---|---|
| Identität | Echo eines Gauklers aus Nhal, der am Königshof Trugbilder webte und so der Dunkelheit zunächst entkam. |
| Leitmotiv | Zauberstab mit Spiegelscherbe, Maske mit zwei Gesichtern, Gewand, dessen Farbe bei Bewegung verläuft; Trugbilder halbtransparent mit violettem Rand (immer vom Spieler unterscheidbar). |
| Spielstil | mittel · Tempo schnell · Risiko mittel · Komplexität 3 |
| Startwaffe | `shadow_rod` – Schattenrute (`wand`, Familienstandard, `nearest`): `shadow`-Geschosse, `curse` 10 % (WEAPON 6.2) |
| Waffen / Schulen | Leit: `wand`, `arcane_focus`; `shadow_magic` / `chaos_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `mirror_flight` | Spiegelflucht | Teleport bis 250 px zum Cursor; 2 Trugbilder bleiben am Ausgangsort; danach 2 s `concealed` (MAGIC 10.2) und Zielverlust: Gegner greifen sie nicht gezielt an, solange sie keinen Kontakt hat (A-M6); der erste Treffer aus der Verborgenheit +100 % (Gruppe C) | 25 Mana · 5 s | `spell`, `shadow_magic`, `movement` |
| Ultimate (Zauber) | `hall_of_phantoms` | Saal der Trugbilder | 8 Trugbilder im Ring (Radius 200 px) für 8 s; Gegner, die ein Trugbild angreifen, erleiden `30 + 6 × Lv` `shadow` und `fear`; alle Gegner auf dem Bildschirm `curse`; 4 s Verborgenheit (Schulpreis: 2 s, MAGIC 1.6, hier verlängert) | Funke 100 | `spell`, `ultimate`, `shadow_magic`, `summon` |
| Klassenmerkmal | `false_presence` | Falsche Gegenwart | alle 6 s bleibt an ihrer Position ein **Trugbild** (`phantom`, Beschwörung, 4 s, 1 Treffer), das Gegner im Umkreis von 250 px auf sich zieht; zerplatzt es, `fear` im Radius 120 px. +20 % Schaden gegen Gegner mit `fear` oder `curse` (Gruppe C) | – | `summon`, `status_fear` |

- **Stärken:** Gegner greifen Trugbilder statt sie an; starke Kontrolle über `fear`; Burst aus der Verborgenheit.
- **Schwächen:** niedrigstes Leben aller Klassen; Bosse sind immun gegen `fear`; Flächenangriffe lassen Trugbilder sofort zerplatzen.

**Upgrades**
- Spiegelflucht **II:** 3 Trugbilder, 320 px. **III:** 3 s Verborgenheit.
- Saal **II:** 12 Trugbilder. **III:** beim Ende zerplatzen alle Trugbilder in Wellen aus `curse` und `fear` (Radius 150 px).
- `sleight` Fingerfertigkeit (Passiv, exklusiv): Trugbild-Takt −0,4 s je Stufe.
- `whisper_of_dread` Schreckensflüstern (Zauber `auto`, `shadow_magic`, exklusiv): alle 2,5 s Kegel 90°, 200 px, `10 + 2 × Lv` `shadow`, 30 % `fear`-Chance; 5 Mana; je Stufe +15° oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `dread_weaver` Schreckensweberin (A) | **Schreckensspiegel:** kein Teleport; 4 Trugbilder entstehen im Kreis um sie und lösen sofort `fear` aus | Trugbilder zerplatzen in Zonen (Radius 140 px, 3 s, `curse`, `8 + 2 × Lv` `shadow` pro s) | + `lingering_dread` (Passiv: Zonen +0,5 s je Stufe) | Kontrolle, Felder des Schreckens |
| `mask_bearer` Maskenträgerin (B) | Spiegelflucht mit 2 Ladungen, 3 s Verborgenheit, Treffer aus der Verborgenheit +150 % | Trugbild nur alle 10 s | + `vanishing_act` (Passiv: Kill aus der Verborgenheit gibt 0,3 s Verborgenheit je Stufe) | zuschlagen und verschwinden |

**Synergien**
- Waffen: `wand`, `arcane_focus`.
- Schulen: `shadow_magic` (`night_shroud`, `dread_pulse`), `chaos_magic`.
- Relikte: `movement`, `status_fear`, `status_curse`, `on_dash`.
- Verderbnis: **+** Shadowheart, Madness. **−** Restless Dead (mehr Gegner), Black Covenant (kein Ausweichen).

**Freischaltung:** 60 s am Stück ohne erlittenen Treffer; 2 FK.

---

### 5.8 Runemage (`runemage`)

> *„Stein vergisst nicht. Ich habe ihm nur beigebracht, was er tun soll.“*

| | |
|---|---|
| Identität | Echo eines Runenschmieds aus Pyrrhen, der Flammen in Stein band, bevor das Feuer erlosch. |
| Leitmotiv | Stab mit Meißelspitze, glühende Runen auf der Robe; Bodenrunen glimmen je Element in eigener Form (Kreis Feuer, Raute Frost, Zickzack Blitz, Splitter Chaos). |
| Spielstil | mittel (Feldkontrolle) · Tempo langsam · Risiko niedrig · Komplexität 2 |
| Startwaffe | `rimefrost_staff` – Raureifstab (`staff`, `nearest`): Frostkugel mit Splittern, `chill` (WEAPON 6.1). Die Runen am Einschlag kommen aus dem Merkmal `rune_lattice` |
| Waffen / Schulen | Leit: `staff`, `arcane_focus`; `elemental_magic` / `chaos_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `inscribe` | Einritzen | 3 Runen im Dreieck um den Cursor (Abstand 110 px, max. 450 px entfernt); Auslösung bei Gegnerkontakt, Radius 100 px, `40 + 8 × Lv`; Element im Wechsel Feuer (`burn`), Blitz (`shock`), Frost (`chill`) | 25 Mana · 4 s | `spell`, `elemental_magic`, `rune`, `trap` |
| Ultimate (Zauber) | `great_seal` | Großes Siegel | Siegel um ihn, Radius 400 px, 6 s: Gegner darin `slow`; jede Sekunde lösen alle eigenen Runen im Siegel erneut aus, ohne zu verschwinden | Funke 100 | `spell`, `ultimate`, `elemental_magic`, `zone`, `rune` |
| Klassenmerkmal | `rune_lattice` | Runengitter | eigene Runen halten 12 s, max. 10 gleichzeitig; löst eine Rune aus, lösen alle eigenen Runen im Umkreis von 180 px mit 50 % Schaden mit aus (jede Rune höchstens einmal je Kette). Jedes 4. Geschoss eigener Stäbe hinterlässt am Einschlag eine kleine Rune (`trap` + `rune`, Radius 60 px, `10 + 2 × Lv`, Element der Waffe; Startwerte) | – | `rune`, `trap` |

- **Stärken:** beste Feldkontrolle; Kettenreaktionen in Wellen; arbeitet aus sicherer Distanz.
- **Schwächen:** braucht Vorlauf; schnelle Gegner und Flieger umgehen Runen; kaum Mobilität.

**Upgrades**
- Einritzen **II:** 4 Runen im Quadrat. **III:** Runen ziehen Gegner beim Auslösen 60 px zur Mitte.
- Großes Siegel **II:** 8 s. **III:** das Siegel folgt ihm.
- `etched_mastery` Tiefe Kerben (Passiv, exklusiv): +6 % Runenschaden je Stufe.
- `rune_scatter` Runensaat (Zauber `auto`, `elemental_magic`, exklusiv): alle 3 s 2 Runen an zufälligen Stellen im Umkreis von 250 px; 5 Mana; je Stufe +1 Rune bei Stufe 2 und 4, sonst +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `ward_scribe` Bannschreiber (A) | **Bannring:** die Runen entstehen um ihn selbst (Radius 120 px) und verlangsamen (`slow`) | max. 14 Runen, 16 s; steht er innerhalb eines Dreiecks eigener Runen, `damage_reduction` 0,25 | + `warded_ground` (Passiv: Runen-Radius +8 % je Stufe) | eine Festung bauen und halten |
| `volatile_scribe` Sprengschreiber (B) | **Wurfrunen** (`chaos_magic`): 3 Chaosrunen auf Gegner im Kegel 60°; sie detonieren nach 1,2 s von selbst (Radius 130 px, `50 + 10 × Lv` `chaos`) | Gitterkette 100 % statt 50 %; Runen halten nur 4 s | + `short_fuse` (Passiv: Zündzeit −0,15 s je Stufe) | mobiler Grenadier |

**Synergien**
- Waffen: `staff`, `arcane_focus`.
- Schulen: `elemental_magic` (Reaktionen zwischen Runen), `chaos_magic` (`fracture_sigil`).
- Relikte: `trap`, `rune`, `zone`, `duration`.
- Verderbnis: **+** Hollow Crown, Restless Dead (Runen fangen Wiedergänger). **−** Soul Hunger, Cinder Veins.

**Freischaltung:** Regionswächter mit einer Arcane-Klasse besiegt; 0 FK. Erste Arcane-Klasse nach dem Elementalist, führt Fallen ein.

---

### 5.9 Soul Mage (`soul_mage`)

> *„Ich sollte sie ins Licht führen. Aber sie sind so warm.“*

| | |
|---|---|
| Identität | Echo einer Totenwächterin aus Auralis, die die Seelen der Verstorbenen ins Licht geleiten sollte und stattdessen begann, sie zu sammeln. |
| Leitmotiv | Seelenfokus als Laterne; je gehaltener Seele kreist eine blassblaugrüne Flamme um sie (max. 10 sichtbar, je eine für 2 Seelen). |
| Spielstil | fern · Tempo mittel · Risiko mittel · Komplexität 2 |
| Startwaffe | `soulcatcher` – Seelenfänger (`soul_focus`, Familienstandard, `nearest`): Seelengeschosse mit `soul_mark` (WEAPON 6.5) |
| Waffen / Schulen | Leit: `soul_focus`; `soul_magic` / `corruption_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `soulfall` | Seelensturz | verbraucht alle Seelen (mind. 3): Strahl zum Cursor (`beam`, 600 px, Breite 60 px), `20 + 4 × Lv` `soul` je verbrauchter Seele | 20 Mana · 6 s | `spell`, `soul_magic`, `beam` |
| Ultimate (Zauber) | `soul_maelstrom` | Seelenmahlstrom | verbraucht alle Seelen als Verstärkung (+4 % je Seele, MAGIC 1.6); 8 s lang alle 0,4 s ein Seelengeschoss auf einen zufälligen Gegner im Radius 450 px, `50 + 10 × Lv` `soul`; Kills mit `soul_mark` geben in dieser Zeit doppelte Seelen | Funke 100 | `spell`, `ultimate`, `soul_magic` |
| Klassenmerkmal | `soul_vessel` | Seelengefäß | Kills mit `soul_mark` geben mit 50 % Chance +1 Seele zusätzlich; Seelenzauber +3 % Schaden je gehaltener Seele (max. +60 %, Gruppe C) | – | `soul_magic`, `on_kill` |

- Kernentscheidung: Seelen **halten** (Merkmal) oder **entladen** (Seelensturz).
- **Stärken:** höchster Einzelburst der Arcane-Klassen; skaliert mit Kills; klare, lesbare Entscheidung.
- **Schwächen:** im Bosskampf kommen kaum Seelen nach; zerbrechlich; der Burst braucht lange Vorbereitung.

**Upgrades**
- Seelensturz **II:** Strahl 90 px breit. **III:** verbraucht nur 75 % der Seelen (abgerundet), Schaden wie bei 100 %.
- Mahlstrom **II:** 10 s. **III:** jedes Geschoss setzt `soul_mark`, Kills verlängern um 0,1 s.
- `soul_lore` Seelenkunde (Passiv, exklusiv): +4 % Schaden für Seelenzauber je Stufe.
- `soul_siphon` Seelenheber (Zauber `auto`, `soul_magic`, exklusiv): alle 2 s Kette auf 3 Ziele (`chain`), `8 + 2 × Lv` `soul`, `soul_mark`; 4 Mana; je Stufe +1 Sprung bei Stufe 2 und 4, sonst +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `soul_hoarder` Seelenhorterin (A) | verbraucht genau 5 Seelen, Schaden je Seele ×2,5, CD 4 s | +4 % je Seele (max. +80 %) | + `brimming_vessel` (Passiv: 10 % Chance je Stufe, dass Seelensturz keine Seelen verbraucht) | Seelen halten, oft kleine Entladungen |
| `abyss_reaper` Abgrundschnitterin (B) | Seelensturz wird ein Verderbniszauber (`corruption_magic`, Schaden `corruption`, +5 temporäre Verderbnis, Skalierung CORRUPTION 7.1) | Seelenbonus gilt auch für Verderbniszauber | + `black_harvest` (Passiv: +1 Seele je 10 Punkte Gesamt-Verderbnis bei jedem Seelensturz, je Stufe +1 Seele Obergrenze, max. 5) | Seelen in Verderbnis verwandeln, Stufen streifen |

**Synergien**
- Waffen: `soul_focus`.
- Schulen: `soul_magic` (`soul_harvest`, `soul_release`), `corruption_magic`.
- Relikte: `on_kill`, `pickup`, `beam`.
- Verderbnis: **+** Soul Hunger (Fragmente zählen als Seelen), Restless Dead (mehr Kills). **−** Abyss Gaze, Shadowheart.

**Freischaltung:** `blood_judge` mit einer Arcane-Klasse besiegt; 4 FK.

---

## 6. Union – 9 Klassen

Alle Klassenfähigkeiten dieses Kapitels sind Zauber mit Schule (Identitätsregel erfüllt) und verzaubern bei Auslösung die Waffe (MAGIC 12.2). Kein Mana. Keine Beschwörungen, keine Gefährten, keine Nekromantie, keine Verderbnismagie. Abklingzeiten exklusiver `auto`-Zauber enthalten bereits den Union-Faktor ×1,2.

### 6.1 Magic Swordsman (`magic_swordsman`) – Startklasse

> *„An der Akademie gab es kein Fach ‚Schwert‘ und kein Fach ‚Zauber‘. Nur eines.“*

| | |
|---|---|
| Identität | Echo eines Klingengelehrten aus Ysmar, ausgebildet an einer Akademie, an der Schwertkampf und Zauberkunst ein einziges Fach waren. |
| Leitmotiv | Klinge, deren Schneide zwischen Glut und Raureif wechselt; leichte Rüstung mit Runenbändern; der Funke tanzt an der Schneide. |
| Spielstil | nah bis mittel · Tempo mittel · Risiko niedrig · Komplexität 1 |
| Startwaffe | `tristorm_blade` – Dreisturmklinge (`elemental_blade`, Familienstandard, `facing`): Hieb mit wechselndem Element; das Merkmal setzt `allowed_elements: [fire, lightning]` (MAGIC 12.3, 1.12; WEAPON 7.3) |
| Waffen / Schulen | Leit: `elemental_blade`, `sword`; `elemental_magic`, keine Sekundärschule |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `sickle_wave` | Sichelwelle | Elementarsichel in Zielrichtung (Projektil, 380 px, Breite 140 px, unbegrenzter Durchschlag), `35 + 7 × Lv` `fire`, `burn`; während Einklang kostet sie keine Resonanz | 25 Res. · 4 s | `spell`, `elemental_magic`, `projectile` |
| Ultimate (Zauber) | `accord` | Gleichklang | löst sofort Einklang aus (8 s, danach Resonanz 0); jeder Waffentreffer feuert eine Sichelwelle mit 40 % Schaden (max. 3 pro s) | Funke 100 | `spell`, `ultimate`, `elemental_magic` |
| Klassenmerkmal | `blade_and_word` | Klinge und Wort | eigene Elementarklingen wechseln nur zwischen `fire` und `lightning` (`allowed_elements: [fire, lightning]`, 1.12); jeder 4. Waffentreffer feuert einen Elementarbolzen (abwechselnd `fire` und `lightning`, `10 + 2 × Lv`) auf den nächsten Gegner, zählt als magischer Treffer; Einklang dauert 8 s statt 6 s | – | `elemental`, `on_hit` |

- **Stärken:** ausgewogen in Nah- und Mitteldistanz; Resonanz baut sich leicht auf (Hybridwaffe + Bolzen); verzeihend.
- **Schwächen:** keine Spitzenwerte; Einzelzielschaden nur mittel; kaum Verteidigung.

**Upgrades**
- Sichelwelle **II:** 2 Wellen im Fächer 20°. **III:** die Wellen kehren zurück (zweiter Treffer).
- Gleichklang **II:** 10 s. **III:** Sichelwellen mit 60 %.
- `balanced_stance` Gleichgewicht (Passiv, exklusiv): +3 % Schaden je Stufe (Gruppe C), wenn in den letzten 2 s sowohl eine Waffe als auch ein Zauber getroffen hat.
- `storm_sigil` Sturmsiegel (Zauber `auto`, `elemental_magic`, exklusiv): alle 4 s Blitzring um ihn (Radius 120 px), `10 + 2 × Lv` `lightning`, `shock`; je Stufe +20 px oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `blade_caller` Klingenrufer (A) | **Sichelfächer:** 3 Wellen im Fächer 40°, je 70 % | Bolzen bei jedem 3. Treffer | + `far_edge` (Passiv: +10 % Wellenreichweite je Stufe) | Wellen auf mittlere Distanz |
| `spellguard` Zauberwehr (B) | **Frostwehr** (`frost`): 4 s Barriere, absorbiert `20 + 5 × Lv` Schaden; solange aktiv Kälteaura Radius 140 px (1 `chill` pro s) | +6 `armor`; Bolzen nur noch `frost` (Klinge auf Frost + Blitz umgestellt: `allowed_elements: [frost, lightning]`) | + `rime_mantle` (Passiv: Barriere +10 % je Stufe) | Nahkampf-Bollwerk |

**Synergien**
- Waffen: `elemental_blade`, `sword`.
- Schulen: `elemental_magic` (Feuer + Blitz für Überladung).
- Relikte: `hybrid_weapon`, `elemental`, `projectile`.
- Verderbnis: **+** Madness (Echo), Hollow Crown. **−** Shadowheart.

**Freischaltung:** Startklasse.

---

### 6.2 Battlemage (`battlemage`)

> *„Ich werfe keine Zauber über die Mauer. Ich schlage sie hinein.“*

| | |
|---|---|
| Identität | Echo eines Belagerungsmagiers aus Karvath, der seine Zauber nicht von den Mauern warf, sondern mit dem Hammer in die Bresche schlug. |
| Leitmotiv | Kriegshammer mit gesprungenem Chaoskristall im Kopf, schwere Robe über Kettenhemd; Funkenregen bei jedem Schlag. |
| Spielstil | nah (im Getümmel) · Tempo langsam bis mittel · Risiko mittel · Komplexität 2 |
| Startwaffe | `bellstriker` – Glockenschläger (`hammer`, `facing`): Flächenschlag, `stun`, danach ein Ring um die Einschlagstelle (WEAPON 5.8) |
| Waffen / Schulen | Leit: `hammer`, `arcane_focus`; `chaos_magic` / `elemental_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `core_breach` | Kernbruch | Explosion um ihn, Radius 220 px, `50 + 10 × Lv` `chaos` (Chaoswurf), Rückstoß 150 px; kein Eigenschaden | 30 Res. · 6 s | `spell`, `chaos_magic`, `aoe` |
| Ultimate (Zauber) | `walking_cataclysm` | Wandelnde Katastrophe | 8 s: jeder Waffentreffer löst eine Explosion aus (Radius 120 px, `30 + 6 × Lv`, abwechselnd `chaos` und `fire`, max. 4 pro s); `damage_reduction` 0,20; Chaospreis: kein Fehlschlag | Funke 100 | `spell`, `ultimate`, `chaos_magic`, `aoe` |
| Klassenmerkmal | `volatile_core` | Instabiler Kern | je 20 gewonnene Resonanz lädt sich der Kern; der nächste Waffentreffer löst eine Chaosexplosion aus (Radius 140 px, `20 + 4 × Lv` `chaos`, Zufallsstatus), die als magischer Treffer zählt | – | `chaos_magic`, `on_hit` |

- **Stärken:** höchster Union-Flächenschaden im Nahkampf; robust; der Rückstoß schafft Raum.
- **Schwächen:** langsam; geringe Reichweite; der Chaoswurf macht den Schaden schwer planbar.

**Upgrades**
- Kernbruch **II:** Radius 280 px. **III:** zweite Explosion nach 0,6 s mit 60 %.
- Katastrophe **II:** 10 s. **III:** Explosionsradius 160 px.
- `blast_plating` Druckpanzer (Passiv, exklusiv): je Stufe +2 `armor` und +3 % `area`.
- `chaos_ember` Chaosglut (Zauber `auto`, `chaos_magic`, exklusiv): alle 3,6 s springen 3 instabile Funken auf Gegner in seiner Nähe (`chain`, 160 px), `10 + 2 × Lv` `chaos`; je Stufe +1 Sprung oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `siegebreaker` Breschenschläger (A) | 0,5 s Aufladung, dann Radius +50 %, Schaden +60 %, `stun` | der Kern lädt sich je 15 Resonanz | + `breach_tremor` (Passiv: Aufladung −0,05 s je Stufe) | schwer, wuchtig, auf Timing |
| `ember_juggernaut` Glutwalze (B) | **Glutmantel** (`elemental_magic`): 4 s Feueraura (Radius 160 px, `25 + 5 × Lv` `fire` pro s, `burn`), +0,15 `move_speed` | Kernexplosionen werden `fire` mit `burn`; Elementar wird Primärschule | + `stoked_flames` (Passiv: Glutmantel +0,5 s je Stufe) | rollt durch Gegnerpulks |

**Synergien**
- Waffen: `hammer`, `arcane_focus`.
- Schulen: `chaos_magic` (Zufallsstatus löst Reaktionen aus), `elemental_magic`.
- Relikte: `aoe`, `area`, `on_hit`.
- Verderbnis: **+** Madness, Broken Oath. **−** Abyss Gaze (die Klasse braucht Überblick über Pulks).

**Freischaltung:** 10 Einklänge in einem Run; 2 FK.

---

### 6.3 Runeknight (`runeknight`)

> *„Jede Rune auf meiner Rüstung ist ein Versprechen an die Schmiede.“*

| | |
|---|---|
| Identität | Echo eines Torwächters von Pyrrhen, dessen Rüstung mit Schutzrunen beschlagen war, die die Schmiedeflamme hüteten. |
| Leitmotiv | Runenklinge mit leuchtender Gravur, Turmschild mit Runenrand, schwere Platte; Runen auf Gegnern leuchten frostweiß. |
| Spielstil | nah · Tempo langsam · Risiko niedrig · Komplexität 2 |
| Startwaffe | `warden_runeblade` – Runenklinge des Wächters (`rune_blade`, Familienstandard, `facing`): Hiebe legen Bodenrunen (`lightning`, `shock`), die nach 1 s detonieren (WEAPON 7.1); sie zählen als eigene Runen für `runic_plating` |
| Waffen / Schulen | Leit: `rune_blade`, `shield`; `elemental_magic` / `chaos_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `rune_ward` | Runenwehr | 4 Runen umkreisen ihn (`orbit`, Radius 90 px, 8 s); jede negiert einen erlittenen Treffer (Block) und detoniert dann (Radius 120 px, `40 + 8 × Lv` `frost`, 2 `chill`) | 30 Res. · 9 s | `spell`, `elemental_magic`, `orbit`, `defense` |
| Ultimate (Zauber) | `sealbreak` | Siegelbruch | alle eigenen Runen auf dem Bildschirm detonieren mit 300 % Schaden; danach 6 s Runenkreis zu seinen Füßen (Radius 200 px): `damage_reduction` 0,30, Gegner darin 1 `chill` pro s | Funke 100 | `spell`, `ultimate`, `elemental_magic`, `rune` |
| Klassenmerkmal | `runic_plating` | Runenpanzer | +2 `armor` je eigener Rune im Umkreis von 300 px (max. +16); Nahkampftreffer auf Gegner mit Rune bringen diese zur Detonation (Radius 80 px, `15 + 3 × Lv` `frost`, `chill`) – zählt als magischer Treffer | – | `rune`, `defense` |

- **Stärken:** sehr zäh; Runenwehr negiert Treffer; Resonanz kommt verlässlich (Treffer → Detonation → Treffer).
- **Schwächen:** langsam; Schaden kommt verzögert (Runen legen, dann zünden); kein Fernkampf.

**Upgrades**
- Runenwehr **II:** 6 Runen. **III:** nicht verbrauchte Runen detonieren am Ende automatisch.
- Siegelbruch **II:** 400 %. **III:** Runenkreis 9 s.
- `deep_inscription` Tiefe Gravur (Passiv, exklusiv): +6 % Runendetonationsschaden je Stufe.
- `frost_glyph` Frostglyphe (Zauber `auto`, `elemental_magic`, exklusiv): alle 3,6 s legt er eine Rune auf den nächsten Gegner ohne Rune und einen weiteren im Umkreis; je Stufe +1 Ziel bei Stufe 2 und 4, sonst +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `ward_knight` Bannritter (A) | 6 Runen; jede negierende Rune gibt +10 Resonanz | Rüstungsbonus max. +24 | + `bulwark_runes` (Passiv: Runenwehr +1 s je Stufe) | unverwüstlich, Treffer in Resonanz verwandeln |
| `rune_breaker` Runensprenger (B) | **Runensalve** (`chaos_magic`): 4 Chaosrunen im Kegel 60° haften an Gegnern und detonieren beim nächsten Waffentreffer mit 200 % (Radius 140 px, `chaos`) | Detonationen werden `chaos`, Radius +40 %; Rüstungsbonus halbiert | + `chain_fracture` (Passiv: 8 % Chance je Stufe, dass eine Detonation benachbarte Runen mitzündet) | offensive Kettendetonationen |

**Synergien**
- Waffen: `rune_blade`, `shield`.
- Schulen: `elemental_magic` (Frost + Blitz für Splitterbruch), `chaos_magic`.
- Relikte: `defense`, `rune`, `orbit`.
- Verderbnis: **+** Hollow Crown, Black Covenant. **−** Cinder Veins, Shadowheart.

**Freischaltung:** `bone_king` mit einer Union-Klasse besiegt; 2 FK.

---

### 6.4 Bloodblade (`bloodblade`)

> *„Für jeden Gefallenen einen Tropfen. Ich bin noch lange nicht fertig.“*

| | |
|---|---|
| Identität | Echo eines Blutritters aus Ostrel, der schwor, für jeden gefallenen Kameraden mit eigenem Blut zu bezahlen. |
| Leitmotiv | Blutklinge mit pulsierender Blutrinne, Narben, die bei Zaubern aufleuchten, dunkelroter Umhang. |
| Spielstil | nah · Tempo schnell · Risiko hoch · Komplexität 2 |
| Startwaffe | `vein_cutter` – Aderschnitt (`blood_blade`, Familienstandard, `facing`): schnelle Hiebe, `bleed`, kostet 1 % Leben je Angriff (WEAPON 7.2) |
| Waffen / Schulen | Leit: `blood_blade`, `dagger`; `blood_magic` / `shadow_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `vein_wave` | Aderlasswelle | Kegel 120°, 250 px, `40 + 8 × Lv` `blood`, 3 `bleed` | 25 Res. + 5 % des aktuellen Lebens (Blutpreis, tötet nie) · 4 s | `spell`, `blood_magic`, `cone` |
| Ultimate (Zauber) | `blood_draw` | Blutsog | 6 s: Blutfäden zu allen blutenden Gegnern im Radius 400 px (max. 12): je `20 + 4 × Lv` `blood` pro s; Heilung 0,5 % `max_health` pro s und Faden (max. 4 %/s). Blutpreis: 10 % des aktuellen Lebens | Funke 100 | `spell`, `ultimate`, `blood_magic`, `heal` |
| Klassenmerkmal | `bloodcycle` | Blutkreislauf | Blutungsticks aus eigenen Quellen heilen ihn um 10 % ihres Schadens (max. 2 % `max_health` pro s); Lebenskosten von Blutzaubern −20 % | – | `status_bleed`, `heal` |

- **Stärken:** hohe Selbstheilung bei verbreiteter Blutung; starker Kegelschaden; die Ultimate ist Angriff und Rettung zugleich.
- **Schwächen:** Lebenskosten machen ihn verwundbar; ohne Blutung keine Heilung; Heilungsreduktionen (Verderbnisstufen) treffen ihn besonders.

**Upgrades**
- Aderlasswelle **II:** Kegel 160°, 4 `bleed`. **III:** ein Kill mit der Welle erstattet die Lebenskosten.
- Blutsog **II:** max. 20 Fäden. **III:** 8 s.
- `thick_blood` Dickes Blut (Passiv, exklusiv): je Stufe +4 % `max_health` und +5 % Blutungsschaden.
- `blood_spikes` Blutdornen (Zauber `auto`, `blood_magic`, exklusiv): alle 3,6 s 4 Blutdornen um ihn (Radius 140 px), je `12 + 3 × Lv` `blood`, 1 `bleed`; kostet 1 % des aktuellen Lebens; je Stufe +1 Dorn oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `vein_render` Aderreißer (A) | **Aderkranz:** Welle als 360°-Ring (Radius 200 px), Lebenskosten ×2, Schaden +40 % | Blutkreislauf-Heilung ×1,5 (max. 3 %/s) | + `red_tide` (Passiv: +4 % Blutzauberschaden je Stufe unter 50 % Leben) | Lebens-Jonglage am Limit |
| `dusk_bleeder` Nachtbluter (B) | **Schattenschnitt** (`shadow_magic`): Schattensprung 250 px durch Gegner, 3 `bleed` und `curse`; keine Lebenskosten | Blutkreislauf-Heilung halbiert; +10 % Schaden gegen verfluchte Gegner (Gruppe C) | + `cloak_of_dusk` (Passiv: nach Schattenschnitt 0,3 s `concealed` je Stufe) | mobil und sicherer |

**Synergien**
- Waffen: `blood_blade`, `dagger`, `axe` (`bleed` aus physischen Waffen zählt für `hemorrhage`, MAGIC 12.3).
- Schulen: `blood_magic` (`blood_tether`, `hemorrhage`), `shadow_magic`.
- Relikte: `heal`, `status_bleed`.
- Verderbnis: **+** Bloodlust (Kill-Heilung ersetzt fehlende Regeneration). **−** Shadowheart (Heilung −50 %), Verderbnisstufen ab 2.

**Freischaltung:** `blood_judge` besiegt (beliebige Klasse); 3 FK.

---

### 6.5 Shadowblade (`shadowblade`)

> *„Ich war unten. Ein Teil von mir ist dort geblieben – und hilft mir jetzt.“*

| | |
|---|---|
| Identität | Echo einer Späherin aus Nhal, der Einzigen, die aus dem Abgrund zurückkam; seitdem wandelt sie halb im Schatten. |
| Leitmotiv | zwei schwarze Klingen, Schleier aus Rauch, flackernde Körperkonturen (der Umriss bleibt immer voll sichtbar); jede Schattenpassage hinterlässt eine violette Spur. |
| Spielstil | nah · Tempo sehr schnell · Risiko hoch · Komplexität 3 |
| Startwaffe | `ash_whirl` – Aschenwirbel (`twin_blades`, `around`): Wirbel aus Doppelschlägen, +30 % Angriffstempo in Bewegung (WEAPON 5.4) |
| Waffen / Schulen | Leit: `twin_blades`, `dagger`; `shadow_magic` / `chaos_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `umbral_passage` | Schattenpassage | Teleport bis 380 px in Zielrichtung; alle Gegner auf der Bahn (Breite 80 px): `35 + 7 × Lv` `shadow`, `curse`; 0,3 s unverwundbar; danach 1 s `concealed` | 25 Res. · 4 s je Ladung, 2 Ladungen | `spell`, `shadow_magic`, `movement` |
| Ultimate (Zauber) | `shadow_reel` | Schattenreigen | 6 s `concealed` und Zielverlust (A-M6); Schattenpassage kostet nichts, CD 1 s; Waffentreffer +50 % (Gruppe C) | Funke 100 | `spell`, `ultimate`, `shadow_magic` |
| Klassenmerkmal | `veiled_edge` | Schleierklinge | der erste Waffentreffer aus `concealed` +50 % (Gruppe C); der Bonus von `concealed` (+35 %) und der Malus von `exposed` (−25 %, MAGIC 10.2) gelten bei ihr auch für die Klassenfähigkeit | – | `shadow_magic`, `crit` |

- **Stärken:** höchste Mobilität aller Klassen; Burst aus der Verborgenheit; `curse` erhöht den gesamten Schaden auf das Ziel.
- **Schwächen:** zerbrechlich; Kontakt bestraft sie (`exposed`); Bosse mit großen Flächenangriffen sind schwer.

**Upgrades**
- Schattenpassage **II:** 3 Ladungen. **III:** die Bahn bleibt 2 s als Schattenzone (`zone`, `curse`).
- Schattenreigen **II:** 8 s. **III:** zum Ende eine Schattenwelle (Radius 300 px, `100 + 20 × Lv` `shadow`, `fear`).
- `twilight_reflex` Zwielichtreflex (Passiv, exklusiv): nach `dash` 2 s +5 % Schaden je Stufe (Gruppe C).
- `shadow_knives` Schattendolche (Zauber `auto`, `shadow_magic`, exklusiv): alle 3 s 3 Schattendolche auf das nächste Ziel, je `8 + 2 × Lv` `shadow`, 20 % `curse`-Chance; je Stufe +1 Dolch bei Stufe 2 und 4, sonst +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `phantom_edge` Phantomklinge (A) | jede Passage wiederholt sich nach 0,8 s als Nachbild mit 60 % Schaden (Effekt-Verzögerung, **keine** Beschwörung) | erster Treffer aus `concealed` +80 % | + `echoing_steps` (Passiv: Nachbild +8 % Schaden je Stufe) | doppelte Schnitte im Rhythmus |
| `rift_stalker` Rissläuferin (B) | **Risslinie** (`chaos_magic`): 1 Ladung, CD 6 s; die Bahn explodiert nach 1 s (`60 + 12 × Lv` `chaos`, Zufallsstatus) | Verborgen-Bonus gilt auch für Chaoszauber | + `unstable_trail` (Passiv: Risslinie +10 % Breite je Stufe) | Linien legen, Explosionen timen |

**Synergien**
- Waffen: `twin_blades`, `dagger`.
- Schulen: `shadow_magic` (`night_shroud`, `umbral_bolt`), `chaos_magic`.
- Relikte: `on_dash`, `crit`, `movement`.
- Verderbnis: **+** Shadowheart, Abyss Gaze, Cinder Veins. **−** Hollow Crown, Black Covenant.

**Freischaltung:** einen Abgrundboten besiegt; 3 FK. Thematisch: Wer den Boten des Abgrunds bezwingt, findet die Späherin, die von dort zurückkam.

---

### 6.6 Dragon Knight (`dragon_knight`)

> *„Mein Drache starb in der Asche. Sein Feuer nicht.“*

| | |
|---|---|
| Identität | Echo eines Drachenreiters aus Pyrrhen, der das Blut seines sterbenden Drachen trank, um dessen Feuer weiterzutragen. |
| Leitmotiv | Schuppenrüstung in Anthrazit und Glut, Lanze mit Drachenzahnspitze, gehörnter Helm; Glutatem hinter dem Visier. |
| Spielstil | nah bis mittel · Tempo langsam bis mittel · Risiko niedrig · Komplexität 2 |
| Startwaffe | `impaler` – Pfähler (`spear`, `cursor`): Stoß in einer Linie, das erste Ziel wird aufgespießt (`slow`, `bleed`) (WEAPON 5.6) |
| Waffen / Schulen | Leit: `spear`, `halberd`; `elemental_magic` (Feuer) / `blood_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `wyrm_breath` | Drachenodem | Kegel 90°, 280 px, 1,5 s (3 Stöße im Abstand von 0,5 s), je `30 + 6 × Lv` `fire`, `burn`; Bewegung −40 % während des Odems | 30 Res. · 7 s | `spell`, `elemental_magic`, `cone`, `fire` |
| Ultimate (Zauber) | `wyrm_descent` | Drachensturz | steigt auf (1 s nicht angreifbar) und landet am Cursor (max. 500 px): Krater Radius 300 px, `150 + 30 × Lv` `fire`; brennender Boden 4 s (`zone`, 20 % Schaden pro s) | Funke 100 | `spell`, `ultimate`, `elemental_magic`, `aoe` |
| Klassenmerkmal | `dragon_blood` | Drachenblut | immun gegen `burn`; −20 % erlittener `fire`-Schaden; jeder 4. Treffer mit `spear` oder `halberd` entfacht einen Glutstoß (`8 + 2 × Lv` `fire`, `burn`), der als magischer Treffer zählt | – | `fire`, `defense` |

- **Stärken:** zäh; starker Kegel-Flächenschaden; die Ultimate ist zugleich Positionswechsel.
- **Schwächen:** kurze Odemreichweite; langsam; auf Feuer festgelegt (Feuerresistenz in der Ewigen Asche).

**Upgrades**
- Drachenodem **II:** 120°, 340 px. **III:** 4 Stöße, keine Verlangsamung mehr.
- Drachensturz **II:** Radius 380 px. **III:** ein zweiter Sturz auf das nächste Elite 1 s später.
- `scaled_hide` Schuppenhaut (Passiv, exklusiv): je Stufe +2 `armor` und +3 % `max_health`.
- `ember_sweep` Glutschwung (Zauber `auto`, `elemental_magic`, exklusiv): alle 3,6 s Feuerschweif 180° vor ihm (Radius 150 px), `10 + 3 × Lv` `fire`; je Stufe +30° oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `scale_warden` Schuppenwacht (A) | **Blutodem** (`blood_magic`): 50 % `blood`, 50 % `fire`, `bleed`; heilt 1 % `max_health` je getroffenem brennenden oder blutenden Gegner (max. 6 % je Odem); kostet zusätzlich 3 % des aktuellen Lebens | +6 `armor`; während des Odems `damage_reduction` 0,20 | + `ancient_scales` (Passiv: +1 % Odemheilung-Deckel je Stufe) | Frontlinien-Tank |
| `sky_lancer` Himmelslanze (B) | **Sturzflug:** Ansturm 350 px mit gesenkter Lanze (`physical` + `fire`), am Ende ein Odemstoß | +0,08 `move_speed`; Glutstoß schon bei jedem 3. Treffer | + `dive_momentum` (Passiv: nach Sturzflug 2 s +5 % `attack_speed` je Stufe) | hinein, treffen, wieder heraus |

Hinweis: Der Sturzflug ist ein Zauber mit `physical`-Anteil. Das ist für Union erlaubt (Kanon 8.2.5: alle Schadensarten).

**Synergien**
- Waffen: `spear`, `halberd`.
- Schulen: `elemental_magic` (Feuer + Blitz, nie Feuer + Frost), `blood_magic`.
- Relikte: `fire`, `cone`, `status_burn`, `defense`.
- Verderbnis: **+** Black Covenant, Hollow Crown. **−** Cinder Veins (Odem verlangsamt).

**Freischaltung:** `devourer` mit einer Union-Klasse besiegt; 4 FK.

---

### 6.7 Soul Warrior (`soul_warrior`)

> *„Meine Einheit ist nie gegangen. Sie kämpft nur jetzt an meiner Klinge.“*

| | |
|---|---|
| Identität | Echo eines Grabwächters aus Veyrwald, der die Seelen seiner gefallenen Einheit nicht ziehen ließ und mit ihnen weiterkämpft. |
| Leitmotiv | riesiges Großschwert mit Seelenflammen; blassblaugrüne Seelenlichter kreisen um ihn. |
| Spielstil | nah · Tempo langsam · Risiko mittel · Komplexität 2 |
| Startwaffe | `kingsfall` – Königsfall (`greatsword`, Familienstandard, `facing`): langsame, weite Hiebe (WEAPON 5.2) |
| Waffen / Schulen | Leit: `greatsword`, `soul_focus`; `soul_magic` / `blood_magic` |

**Pfadprüfung:** Die Seelenlichter sind Umlauf-Effekte (`orbit`) ohne eigenes Leben und ohne KI, **keine** Beschwörung (Kanon 8.2.5).

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `soul_oath` | Seelenschwur | verbraucht bis zu 5 Seelen; die nächsten 3 Waffenangriffe innerhalb von 4 s werden von einer Seelenwelle begleitet (Kegel 120°, 260 px, `30 + 6 × Lv` `soul`, +10 % je verbrauchter Seele) | 25 Res. · 6 s | `spell`, `soul_magic`, `cone` |
| Ultimate (Zauber) | `soul_standard` | Seelenstandarte | verbraucht alle Seelen als Verstärkung (+4 % je Seele, MAGIC 1.6); 8 s lang 5 Seelenlichter in doppelter Größe (Umlaufradius 180 px), jeder Waffentreffer löst eine Seelenwelle mit 60 % aus | Funke 100 | `spell`, `ultimate`, `soul_magic`, `orbit` |
| Klassenmerkmal | `soul_retinue` | Seelengeleit | jeder 3. Waffentreffer setzt `soul_mark`; je 4 gehaltene Seelen kreist ein Seelenlicht (`orbit`, Radius 110 px, max. 5), Kontakt `10 + 2 × Lv` `soul` (magischer Treffer); Großschwerttreffer +2 % Schaden je gehaltener Seele (max. +40 %, Gruppe C) | – | `soul_magic`, `orbit` |

- **Stärken:** wuchtiger Nahkampf mit Flächenschutz durch die Lichter; wird im Run stetig stärker; stabil.
- **Schwächen:** langsam; jede ausgegebene Seele kostet Dauerschaden; Fernkämpfer erreichen ihn, er sie aber schlecht.

**Upgrades**
- Seelenschwur **II:** 4 begleitete Angriffe. **III:** verbraucht höchstens 3 Seelen, Bonus wie bei 5.
- Seelenstandarte **II:** 10 s. **III:** Seelenlichter heilen bei Kontakt 0,5 % `max_health` (max. 3 %/s).
- `kindred_souls` Verwandte Seelen (Passiv, exklusiv): je Stufe +5 % Seelenlichtschaden und +3 % `area`.
- `crimson_tithe` Blutzoll (Zauber `auto`, `blood_magic`, exklusiv): alle 4,8 s Blutwelle um ihn (Radius 150 px), `15 + 3 × Lv` `blood`, 1 `bleed`; kostet 2 % des aktuellen Lebens; je Stufe +20 px oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `soul_bulwark` Seelenbollwerk (A) | **Seelenschild:** 4 s formen die Lichter einen Wall vor ihm (160 px breit), der gegnerische Projektile abfängt | jedes Licht fängt alle 2 s ein Projektil ab; jedes abgefangene Projektil heilt 1 % `max_health` | + `steadfast_spirits` (Passiv: Abfangtakt −0,2 s je Stufe) | standhaft gegen Fernkämpfer |
| `keening_blade` Klagende Klinge (B) | **Klageschwung:** ein einziger Schwung (Kegel 180°, 320 px), verbraucht **alle** Seelen, `30 + 6 × Lv` +15 % je Seele | bei kritischen Treffern wird ein Licht als Geschoss auf den nächsten Gegner geschleudert und kehrt nach 2 s zurück | + `wailing_edge` (Passiv: Geschossschaden +8 % je Stufe) | aufladen, ein gewaltiger Schwung |

**Synergien**
- Waffen: `greatsword`, `soul_focus`.
- Schulen: `soul_magic` (`soul_ward`, `wailing_souls`), `blood_magic`.
- Relikte: `orbit`, `on_kill`.
- Verderbnis: **+** Soul Hunger (Fragmente zählen als Seelen), Restless Dead. **−** Cinder Veins, Shadowheart.

**Freischaltung:** `silent_choir` besiegt (beliebige Klasse); 4 FK.

---

### 6.8 Storm Knight (`storm_knight`)

> *„Auf den Klippen von Ysmar habe ich gelernt: Der Blitz wartet auf niemanden.“*

| | |
|---|---|
| Identität | Echo eines Sturmreiters aus Ysmar, der im Gewitter auf den Klippen exerzierte und den Blitz in seine Klinge rief. |
| Leitmotiv | schlanke Rüstung mit Kupferspulen, Klinge in weißgelbem Licht, statisch abstehendes Haar; Ketten in klarer weißgelber Zickzack-Form. |
| Spielstil | nah · Tempo sehr schnell · Risiko mittel · Komplexität 2 |
| Startwaffe | `tristorm_blade` – Dreisturmklinge (`elemental_blade`, Familienstandard, `facing`): das Merkmal setzt `allowed_elements: [lightning]` (1.12; WEAPON 7.3) |
| Waffen / Schulen | Leit: `hammer`, `elemental_blade`; `elemental_magic` (Blitz), keine Sekundärschule |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `storm_front` | Gewitterfront | 4 s aufgeladen: jeder Waffentreffer löst einen Kettenblitz aus, Ketten +2 Sprünge, +0,20 `move_speed` | 30 Res. · 8 s | `spell`, `elemental_magic`, `chain`, `lightning` |
| Ultimate (Zauber) | `storm_crown` | Sturmkrone | 8 s: alle 0,3 s schlägt ein Blitz in einen zufälligen Gegner im Radius 400 px ein (`50 + 10 × Lv` `lightning`, `shock`); +0,25 `move_speed` | Funke 100 | `spell`, `ultimate`, `elemental_magic`, `lightning` |
| Klassenmerkmal | `stormborn` | Sturmgeboren | eigene Elementarklingen verursachen nur `lightning` (`allowed_elements: [lightning]`, 1.12); jeder 3. Waffentreffer löst einen Kettenblitz aus (3 Sprünge, 160 px, `12 + 3 × Lv`, `shock`, magischer Treffer); jeder Kettensprung +2 % `move_speed` für 3 s (max. +12 %) | – | `chain`, `lightning`, `movement` |

- **Stärken:** schnellster Gruppenschaden durch Ketten; sehr mobil; `shock` verstärkt den eigenen Blitzschaden.
- **Schwächen:** nur ein Element (blitzresistente Gegner); Ketten brauchen Gruppen (gegen einen einzelnen Boss schwach); mittlere Zähigkeit.

**Upgrades**
- Gewitterfront **II:** 6 s. **III:** jeder Kill während der Front verlängert sie um 0,2 s (max. +3 s).
- Sturmkrone **II:** 10 s. **III:** Einschlag alle 0,2 s.
- `conductive_armor` Leitende Rüstung (Passiv, exklusiv): +5 % Kettenschaden je Stufe.
- `static_field` Statikfeld (Zauber `auto`, `elemental_magic`, exklusiv): Aura Radius 140 px, alle 1,2 s `6 + 1 × Lv` `lightning` und `shock` an Gegnern darin; je Stufe +15 px oder +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `thunder_bulwark` Donnerwall (A) | **Donnerschlag:** Hammerschlag um ihn (Radius 200 px), `50 + 10 × Lv` (50 % `physical` mit `stun`, 50 % `lightning`), Ketten von allen getroffenen Gegnern | Kettenblitz bei jedem 4. Treffer; +8 `armor` | + `grounding_strike` (Passiv: +6 % Donnerschlag-Radius je Stufe) | schwerer, kontrollierender Ritter |
| `gale_runner` Sturmläufer (B) | **Sturmlauf:** Sprint 300 px als Blitz, Spur 2 s (`zone`, `20 + 4 × Lv` pro s), am Ende ein Kettenblitz | +1 % Schaden je 1 % `move_speed` über 1,00 (max. +60 %, Gruppe C) | + `tailwind` (Passiv: +0,02 `move_speed` je Stufe) | Dauerlauf, Tempo ist Schaden |

**Synergien**
- Waffen: `elemental_blade`, `hammer`.
- Schulen: `elemental_magic` (`arc_lightning`, `storm_orbs`; Frost + Blitz für Splitterbruch).
- Relikte: `chain`, `lightning`, `movement`.
- Verderbnis: **+** Cinder Veins, Shadowheart. **−** Hollow Crown.

**Freischaltung:** Regionswächter mit einer Union-Klasse besiegt; 0 FK. Erste Union-Klasse nach dem Magic Swordsman.

---

### 6.9 Arcane Duelist (`arcane_duelist`)

> *„Stich. Wort. Stich. Wort. So betet man in Auralis.“*

| | |
|---|---|
| Identität | Echo einer Fechtmeisterin von Auralis, die das Duell als Gebet verstand: Stich und Wort im Wechsel. |
| Leitmotiv | Degen in der einen, Zauberstab in der anderen Hand, Fechtmantel mit Siegeln; Treffer hinterlassen abwechselnd weiße (Stahl) und magentafarbene (Chaos) Funken. |
| Spielstil | nah (Einzelziel) · Tempo schnell · Risiko hoch · Komplexität 3 |
| Startwaffe | `crownsplinter` – Kronensplitter (`sword`, `facing`): schmaler, weiter Stich-Hieb, Krit +10 %, Krits verursachen `bleed` (WEAPON 5.1). Der Zielvorrang für das Ziel mit dem meisten Leben kommt aus dem Merkmal (`target_priority`, 1.12) und wirkt auf `nearest`/`random`-Waffen wie Zauberstäbe |
| Waffen / Schulen | Leit: `sword`, `wand`; `chaos_magic` / `soul_magic` |

| Art | ID | Name | Wirkung (Startwerte) | Kosten · CD | Tags |
|---|---|---|---|---|---|
| Klassenfähigkeit | `arcane_lunge` | Arkaner Ausfall | Ausfallschritt bis 220 px zum Gegner am Cursor (sonst zum nächsten), Stich mit Chaosentladung auf ein Ziel: `60 + 12 × Lv` `chaos` (Chaoswurf), `soul_mark`; Kill: +15 Resonanz | 25 Res. · 3,5 s | `spell`, `chaos_magic`, `movement` |
| Ultimate (Zauber) | `grand_cadence` | Große Kadenz | 6 s: Einklang sofort aktiv und für die Dauer gehalten; jeder Treffer gilt für Klassen- und Upgrade-Auslöser als physisch und magisch (Sonderregel der Ultimate; die Resonanz-Trefferklasse nach Kanon 8.4 bleibt unberührt, der Einklang wird ohnehin gehalten); +50 % Schaden gegen das Ziel mit dem meisten Leben im Umkreis von 300 px (Gruppe C); kein Fehlschlag | Funke 100 | `spell`, `ultimate`, `chaos_magic` |
| Klassenmerkmal | `cadence` | Kadenz | 0,3 s nach jedem Schwerttreffer folgt ein Stabfunke auf dasselbe Ziel (`6 + 2 × Lv` `chaos`, magischer Treffer, kein Chaoswurf); während Einklang +0,20 `crit_chance`; das Auslösen des Einklangs setzt die CD des Ausfalls zurück. Eigene Waffen mit `nearest` oder `random` bevorzugen das Ziel mit dem meisten Leben im Umkreis von 300 px (`target_priority`, 1.12) | – | `chaos_magic`, `on_hit` |

- **Stärken:** höchster Union-Einzelzielschaden; höchste Einklang-Laufzeit; der Ausfall ist Angriff und Bewegung zugleich.
- **Schwächen:** schwach gegen Schwärme; zerbrechlich; der Ausfall führt in Gefahr.

**Upgrades**
- Ausfall **II:** 2 Ladungen. **III:** der Ausfall durchsticht und trifft Gegner auf der Bahn mit 50 %.
- Große Kadenz **II:** 8 s. **III:** am Ende Entladung auf das Hauptziel, `200 + 40 × Lv` `chaos`.
- `poised_blade` Gefasste Klinge (Passiv, exklusiv): +0,06 `resource_gain` je Stufe.
- `soul_flick` Seelenschnipp (Zauber `auto`, `soul_magic`, exklusiv): alle 2,4 s Seelenbolzen auf das Ziel mit dem meisten Leben, `10 + 2 × Lv` `soul`, `soul_mark`; je Stufe +1 Bolzen bei Stufe 2 und 4, sonst +20 % Schaden.

**Spezialisierungen**

| Spezialisierung | Klassenfähigkeit | Klassenmerkmal | Pool | Spielgefühl |
|---|---|---|---|---|
| `soul_fencer` Seelenfechterin (A) | Ausfall wird `soul_magic`: verbraucht bis zu 5 Seelen, +20 % je Seele | Stabfunke wird `soul` und setzt `soul_mark`; Elite-Kills mit `soul_mark` +2 Seelen zusätzlich | + `harvest_thrust` (Passiv: +4 % Ausfallschaden je Stufe gegen Elites) | Seelen ernten, Elites hinrichten |
| `chaos_virtuoso` Chaosvirtuosin (B) | **Chaosfinte** (25 Res., 3 s): zufällig eine von drei Varianten – Dreifachstich, Explosion (Radius 160 px) oder Teleport hinter das Ziel mit garantiertem Krit | Chaoswurf des Ausfalls ×0,5–1,8; Fehlschläge geben +10 Resonanz | + `improvisation` (Passiv: +5 % Schaden je Stufe für 3 s nach einer Variante, die zuletzt nicht kam) | Improvisation, nie dieselbe Folge |

**Synergien**
- Waffen: `sword`, `wand`, `dagger`.
- Schulen: `chaos_magic`, `soul_magic`.
- Relikte: `on_crit`, `crit`, `resource`.
- Verderbnis: **+** Abyss Gaze, Madness. **−** Restless Dead, Bloodlust (wenige Kills).

**Freischaltung:** `fallen_queen` mit einer Union-Klasse besiegt; 3 FK.

---

## 7. Abgrenzung ähnlicher Klassen

Klassen dürfen sich nicht nur in Zahlen unterscheiden. Diese Tabelle nennt für jedes nah verwandte Paar die **spielerische** Trennlinie.

| Klassen | Gemeinsam | Unterschied im Spielstil |
|---|---|---|
| **Warrior** / **Gladiator** | Steel, Nahkampf, Flächenhiebe | Der Warrior ist **stabil**: Standhaft belohnt Dauerkontakt, der Wallhieb schützt, Fehler werden verziehen. Der Gladiator ist **Schwung**: Ruhm entsteht nur aus Kill-Serien und zerfällt schnell, der Arenawurf zieht ihn quer über den Bildschirm. Warrior hält eine Stellung, Gladiator jagt die nächste Gruppe. |
| **Warrior** / **Knight** | Schild, Schwert, Haltbarkeit | Warrior verteilt Schaden rundum und schafft Raum. Knight **blockt gerichtet** (Blickrichtung zählt) und verwandelt geblockten Schaden in Konter. Knight belohnt Ausrichtung zum Gegner, Warrior Positionierung in der Masse. |
| **Knight** / **Paladin** / **Runeknight** | Tanks | Knight: Block und Konter, **reaktiv**. Paladin: Aura und Trefferheilung, **regenerativ**, Licht ohne Zauber. Runeknight: Runen negieren Treffer und **detonieren**, Schaden kommt verzögert, Resonanz-Rhythmus. |
| **Assassin** / **Duelist** | Krit, schnelle Klingen | Assassin ist **Breite in Bewegung**: Schnitt durch Pulks, Blutung auf vielen Zielen, Ultimate erntet den Bildschirm. Duelist ist **Tiefe auf einem Ziel**: feste Herausforderung, Parade-Timing, kaum Flächenschaden. Assassin meidet Treffer durch Tempo, Duelist sucht sie für die Riposte. |
| **Assassin** / **Shadowblade** | sehr schnell, Krit, Ausweichen | Assassin bewegt sich **körperlich** (Sprint, `bleed`, Kampfgeist). Shadowblade **teleportiert** (Magie), setzt `curse`, lebt von `concealed`/`exposed` und dem Resonanzwechsel. Assassin will Kontakt kurz und blutig, Shadowblade will gar keinen Kontakt. |
| **Duelist** / **Arcane Duelist** | Einzelziel, Fechten | Duelist: **Abwehr-Timing** (Parade, Riposte), physisch, Markierung. Arcane Duelist: **Angriffsrhythmus** (Stich–Funke–Stich), Einklang-Laufzeit, Ausfall als Bewegung. Der eine wartet auf den Angriff, die andere diktiert ihn. |
| **Berserker** / **Bloodblade** | Leben als Spielfaktor | Berserker **verliert** Leben passiv und wird dadurch stärker (Grimm), Heilung schadet ihm. Bloodblade **gibt** Leben aktiv für Zauber aus und holt es über Blutung zurück, Heilung ist sein Motor. |
| **Spearmaster** / **Dragon Knight** | Speer, Hellebarde | Spearmaster: **Abstand** (Sweet Spot 150–320 px), Linien, Wall, physisch. Dragon Knight: **Nähe und Kegel**, Feuer, sehr zäh, Ultimate als Sprung mitten hinein. |
| **Summoner** / **Necromancer** | Beschwörungen | Necromancer: **viele kurzlebige** Hüllen aus **Leichen**, Armee wächst mit Kills, bricht im Bosskampf ein. Summoner: **wenige dauerhafte** Gebundene **ohne** Leichen, verlässlich gegen Bosse, gelenkt per Befehl. |
| **Elementalist** / **Druid** / **Runemage** | Elementarmagie | Elementalist: **Wechselrhythmus** zwischen drei Elementen, Reaktionen. Druid: **Gestaltwechsel** zwischen zwei Schulen, ändert Tempo und Verteidigung. Runemage: **Vorbereitung**, Fallen und Ketten, kaum Echtzeit-Reaktion. |
| **Runemage** / **Runeknight** | Runen | Runemage legt Runen **auf Distanz als Fallen** und kontrolliert Felder. Runeknight legt Runen **mit der Klinge** und zündet sie im Nahkampf; Runen sind zugleich Rüstung. |
| **Soul Mage** / **Soul Warrior** | Seelen | Soul Mage **entlädt** Seelen aus der Ferne (Strahl, großer Burst). Soul Warrior **trägt** Seelen als kreisende Lichter und Schadensbonus im Nahkampf; Ausgeben schwächt ihn. |
| **Magic Swordsman** / **Arcane Duelist** / **Battlemage** | Union-Nahkampf mit Zauber | Magic Swordsman: **Allrounder**, Wellen auf mittlere Distanz, leichter Resonanzaufbau. Arcane Duelist: **Einzelziel-Spezialistin**, Einklang-Meisterin, hoher Anspruch. Battlemage: **Flächenexplosionen** mitten im Pulk, robust, Resonanz wird zu Explosionen. |
| **Magic Swordsman** / **Storm Knight** | Elementarklinge | Magic Swordsman nutzt Feuer und Blitz im Gleichgewicht. Storm Knight ist auf **Blitz und Ketten** festgelegt, sehr schnell, Tempo wird Schaden. |
| **Warlock** / **Soul Mage** | Verderbnismagie | Warlock ist **Paktspezialist** (mehr Altarangebote, Bonus je Pakt). Soul Mage nutzt Verderbnis nur als **Sekundärschule** und lebt von Seelen. |
| **Illusionist** / **Shadowblade** | Schattenmagie, Verborgenheit | Illusionist kämpft **indirekt** über Trugbilder und Furcht auf mittlere Distanz. Shadowblade kämpft **direkt** mit Klingen und nutzt Verborgenheit für den nächsten Treffer. |
| **Hunter** / alle anderen Steel | – | einzige Steel-Fernkampfklasse; einziger Gefährte im Spiel. |
| **Weaponmaster** / alle | – | einzige Klasse ohne Leitfamilien und mit 4 Waffen-Slots; Identität ist die Mischung selbst. |

---

## 8. Klassen und Verderbnis

### 8.1 Grundsätze

- Verderbnis-Verbesserungen sind Pakte und für **alle** Pfade erlaubt (Kanon 8.2.1). Klassen ändern Pakte nie, sie reagieren nur darauf.
- Die Altar-Gewichtung (CORRUPTION 5.3) nutzt die `synergy_tags` der Klasse aus 3.3. Die Klassennamen in den Synergielisten von CORRUPTION 6 werden zusätzlich als Klassen-Synergie gewertet.

### 8.2 Klassenspezifische Regeln

| Klasse | Verbesserung | Regel | Status |
|---|---|---|---|
| `warlock` | alle | 3 Angebote pro Altar, Zusatzaltar um 3:30 (Kanon); +5 % Schaden für Verderbnis- und Blutzauber je Pakt (max. +25 %, Gruppe C) | verbindlich aus Kanon, Bonus hier |
| `warlock` (`abyss_caller`) | – (Verderbnismagie) | temporäre Verderbnis verliert 3 % statt 5 % ihres Werts pro s (mind. 0,5/s), Zusatzabklingen nach 3 s ohne Zuwachs 1 statt 2 Punkte pro s; Zuwachs je Auslösung bleibt wie im Kanon (+1 / +5 / +10). Gleichgewicht ≈ Zuwachs/s × 33 statt × 20, Deckel 50 | Warlock-Regel nach CORRUPTION 3.1 und 7, Regel 7 (verlangsamt, schaltet nicht ab); entschieden – siehe DR C08 |
| `paladin` | `broken_oath` | Eidlicht wird Gebrochenes Licht: Schutz 0,10 entfällt, Aura verursacht zusätzlich 50 % als `corruption` (Pakteffekt) | freigegeben – entschieden, siehe DR C13, Kanon 8.2.2, DECISIONS 4 (CLASS O2) |
| `berserker` | `bloodlust` | Grimm ist bei 20 % Leben gedeckelt. Die 10-%-Untergrenze von Bloodlust gibt also **keinen** Zusatzbonus. Grimm (+40 %, Gruppe C) und Raserei (bis +37,5 %, Gruppe Vc) multiplizieren sich: bewusst freigegeben, Messung im Playtest (Ziel: ≤ +95 % gesamt) | freigegeben, prüfen |
| `weaponmaster` | `broken_oath` | 5 Waffen-Slots; Arsenalbonus bis +30 % / +20 % | freigegeben |
| `soul_mage`, `soul_warrior`, `summoner` (nur `soul_shepherd`) | `soul_hunger` | gelten als **Klassen mit `souls`**: jedes Seelenfragment zählt zusätzlich als 1 Seele (CORRUPTION 6.4) | verbindliche Liste |
| `necromancer` | `restless_dead` | Wiedergänger hinterlassen beim zweiten Tod garantiert eine Leiche (aus CORRUPTION 6.6) | übernommen |
| `soul_mage` (`abyss_reaper`) | – | Seelensturz als Verderbniszauber: +5 temporäre Verderbnis (Kanon-Startwert) | Kanon-konform |

### 8.3 Empfohlene Kombinationen (Spielerhilfe, Vorschlag für Tooltips)

| Pfad | Gute Paarungen | Schwierige Paarungen |
|---|---|---|
| Steel | Warrior + Hollow Crown, Assassin + Abyss Gaze, Berserker + Bloodlust, Gladiator + Soul Hunger, Hunter + Cinder Veins | Warrior + Shadowheart, Knight + Cinder Veins, Duelist + Bloodlust |
| Arcane | Warlock + Black Covenant, Necromancer + Restless Dead, Illusionist + Shadowheart, Soul Mage + Soul Hunger | Necromancer + Cinder Veins, Illusionist + Restless Dead |
| Union | Shadowblade + Shadowheart, Storm Knight + Cinder Veins, Soul Warrior + Soul Hunger, Dragon Knight + Black Covenant | Bloodblade + Shadowheart, Runeknight + Cinder Veins |

---

## 9. MVP-Staffelung

Ziel: zuerst die drei Pfadidentitäten mit möglichst wenigen neuen Effekt-Bausteinen beweisen, danach je Welle Klassen hinzufügen, die vorhandene Bausteine wiederverwenden.

| Welle | Inhalt | Neue Bausteine | Begründung |
|---|---|---|---|
| **MVP – Milestone 2** (Kanon 11, DECISIONS Q21a) | `warrior` + `vanguard`, `elementalist` + `conduit`, `magic_swordsman` + `blade_caller`; Startwaffen `ashen_longsword`, `cinder_staff` (`element_mode: class_state`), `tristorm_blade` (`allowed_elements: [fire, lightning]`) | Rundumschlag, Sprint mit I-Frames, Nova, die drei Pfadressourcen (KG, Mana, Resonanz), Projektilwelle, Verzauberung (`imbue`); Merkmale ohne Klassenzähler | eine Klasse pro Pfad; Spezialisierungen ändern nur Form und Werte, keine neuen Systeme |
| **MVP – Milestone 3** (DECISIONS Q7, Q21a; PROGRESSION 12) | `hunter` + `trapper` als erste freischaltbare Klasse (`run_survived: 360`); Startwaffe `yew_huntbow` | Gefährte (`ally` mit `ally_type: companion`), Falle | Hunter wird mit der Meta-Progression umgesetzt; seine zweite Spezialisierung `packleader` folgt in Welle 1 |
| **Welle 1** | zweite Spezialisierungen der Startklassen (`reaper`, `purist`, `spellguard`) und des Hunters (`packleader`); `knight`, `runemage`, `storm_knight` (die übrigen Gratis-Klassen) | gerichteter Block, Rune mit Kette, Kettenblitz, Barriere | frühe Freischaltungen der ersten Spielstunden (PROGRESSION 5.4) |
| **Welle 2** | `berserker`, `assassin`, `duelist`, `spearmaster`, `druid`, `necromancer`, `illusionist`, `battlemage`, `runeknight` | Wenig-Leben-Bonus, Parade, Wall-Zone, Verwandlung, Beschwörungen mit Leichen, Trugbilder, Umlauf-Runen | Bosse 1–2; nutzt Gruppe C und Beschwörungen aus MAGIC |
| **Welle 3** | `paladin`, `gladiator`, `weaponmaster`, `warlock`, `arcanist`, `summoner`, `arcane_duelist`, `shadowblade` | Aura mit Trefferheilung, Klassenzähler (Ruhm), 4. Waffen-Slot, Altar-Sonderregeln, Fokuspunkt, dauerhafte Beschwörungen, Teleport | braucht Verderbnis und Abgrundbote |
| **Welle 4** | `soul_mage`, `bloodblade`, `dragon_knight`, `soul_warrior` | Seelenstrahl, Blutfäden, Sprung-Ultimate, Seelenlichter | späte Bosse (Blood Judge bis Silent Choir) |

- Jede Welle bringt alle Spezialisierungen ihrer Klassen mit (Ausnahme MVP: je eine).
- **Spezialisierungsdialog im MVP:** Es gibt nur Spezialisierung A je Klasse. Der Dialog erscheint trotzdem bei Level 15 (Pflichtwahl, DECISIONS 5.1); B erscheint als Umriss erst, wenn ihre Daten existieren (Welle 1). Abstimmung mit `UI_UX_GUIDELINES.md` 8.
- **MVP-Klassen-Pools:** Die exklusiven Upgrades der MVP-Klassen (`veterans_grit`, `pommel_strike`, `breach_momentum`; `triad_focus`, `element_orb`, `rapid_shift`; `balanced_stance`, `storm_sigil`, `far_edge`; Hunter: `tracker`, `scatter_shot`, `spring_steel`) kommen **zusätzlich** zur MVP-Zauberauswahl aus MAGIC M8 (DECISIONS Q21c) und zu den MVP-Passiven (Kanon 11).
- Reihenfolge innerhalb einer Welle: zuerst die Klasse, deren Bausteine am meisten wiederverwendet werden (Knight → Runeknight, Hunter → Runemage).

---

## 10. Balancing-Leitplanken und Prüfregeln

### 10.1 Leitplanken

| Regel | Wert |
|---|---|
| Boss-Zielwert je Klasse | innerhalb ±20 % des Referenz-Builds (Kanon 9.8), Vergleich nur innerhalb der Rolle |
| Anteil der Klassenfähigkeit am Build-DPS um 8:30 | 10–15 % (MAGIC 3); defensive Klassenfähigkeiten liefern gleichwertige Überlebenszeit |
| Ultimate Stufe 1 | ≈ 8 s Referenz-Einzelziel-DPS plus Bildschirmräumung von `swarm` (MAGIC 1.6) |
| Klassenwerte | Leben 80–130, Rüstung 0–15, Tempo 0,92–1,12 |
| Bedingte Klassenboni | Gruppe C, gemeinsamer Deckel +150 % (COMBAT 4.3) |
| Schutz | `damage_reduction` aus Klassen ≤ 0,35 im Normalfall, Deckel 0,40 (COMBAT 4.11) |
| Zerbrechliche Klassen | < 90 Leben nur mit Ausgleich (Mobilität, Trugbilder, Abstand); Fairness-Prüfung aus COMBAT 4.11 wird je Klasse durchgeführt |
| Spezialisierungen | gleiches Machtbudget wie die Basisklasse (±10 %), Unterschied im Spielstil |

### 10.2 Automatische Prüfregeln für die Klassendaten (für den QA & Test Engineer)

1. **Steel:** keine Fähigkeit mit `spell`, `school` oder `summon`; Schadensarten nur `physical`, `radiant`; Status nur aus der Steel-Spalte (Kanon 8.6); Waffen nur physische Familien; Kosten nur `resolve`.
2. **Arcane:** keine Fähigkeit mit `technique`; kein `physical`-Schaden; Waffen nur magische Familien; Klassenfähigkeit kostet 20–40 Mana, CD ≥ 4 s.
3. **Union:** keine Schule `necromancy` oder `corruption_magic`; kein `summon`, kein `companion`; keine Familie `bow`, `crossbow`, `staff`, `summoning_catalyst`; Klassenfähigkeit hat eine Schule (Identitätsregel), kostet 25–50 Resonanz, CD ≥ 3 s.
4. **Alle:** jede Klasse hat genau 1 Klassenfähigkeit, 1 Ultimate, 1 Klassenmerkmal, 2 Spezialisierungen, 2 exklusive Upgrades (`class_only`); Spezialisierungs-Upgrades tragen `specialization_only`; alle IDs **global eindeutig** über alle Inhaltsobjekte (Kanon 8.1, DR C09); alle referenzierten Waffen, Zauber, Status, Tags und `player_state`-Einträge existieren.
8. **Startwaffe:** `start_weapon` ist eine Waffe aus `WEAPON_SYSTEM.md`, gleicht der Zuordnung in WEAPON 1.4 und besteht den Pfad- und Schulfilter der Klasse (Kanon 8.14); vom Klassenmerkmal gesetzte Waffenparameter stammen aus WEAPON 10.1.
9. **Ausweichen:** keine Klassendaten verändern Ladungen, Abklingzeit oder Strecke des Dashs; kein Klasseneffekt trägt den Form-Tag `dash_effect` oder den Modifikator `dash_lock` (1.9).
5. **Ultimates** kosten kein Mana; Steel-Ultimates tragen `technique`.
6. **Paladin:** kein Effekt mit Ursprung fern vom Spieler (Datenfeld `origin` ∈ {`weapon`, `body`, `aura`}).
7. **Startklassen:** genau `warrior`, `elementalist`, `magic_swordsman` mit `unlock.type = start`.

---

## 11. Annahmen über andere Systeme

Damit der Konsistenzprüfer abgleichen kann, sind alle Annahmen nummeriert.

### 11.1 `WEAPON_SYSTEM.md` (combat-weapon-specialist)

| # | Annahme |
|---|---|
| A-W1 | Es gibt 28 Startwaffen mit den Arbeits-IDs und Familien aus 3.3. Jede passt zum genannten Zielverhalten. Die endgültigen IDs und Werte legt `WEAPON_SYSTEM.md` fest; ich übernehme sie dann. **Entschieden – siehe DR C01, Kanon 8.18-1:** Arbeits-IDs ersetzt durch reguläre WEAPON-IDs (3.3, identisch mit WEAPON 1.4). |
| A-W2 | `elemental_blade` hat einen Parameter für die erlaubten Elemente. Magic Swordsman: Feuer + Blitz (MAGIC 12.3), Spellguard: Frost + Blitz, Storm Knight: nur Blitz. **Entschieden – siehe DR C01:** allgemeiner Parameter `allowed_elements` (WEAPON 10.1), gesetzt durch das Klassenmerkmal (1.12). |
| A-W3 | Stäbe können ein Element aus einer Klassenregel übernehmen (`triad_staff` → Leitelement) und Runen hinterlassen (`glyph_staff`). **Entschieden – siehe DR C01:** Elementvorgabe über `element_mode: class_state` (WEAPON 10.1); Runen am Einschlag sind ein Effekt des Merkmals `rune_lattice`, keine Waffeneigenschaft. |
| A-W4 | Das Zielverhalten kann eine **Vorrangregel** tragen (`prefer`: markiertes Ziel, meistes Leben). Keine neue Zielverhaltens-ID, nur ein Parameter. **Entschieden – siehe DR C01:** allgemeiner Parameter `target_priority` (`class_target`, `highest_health`; WEAPON 10.1, COMBAT 12.5), gesetzt durch das Klassenmerkmal. |
| A-W5 | `rune_blade` legt bei Treffern Runen auf Gegner, die als eigene Runen des Spielers gelten (Runeknight-Merkmal). **Entschieden – siehe DR C01, WEAPON 1.4:** Runenklingen legen Bodenrunen (`trap` + `rune`); `runic_plating` zählt sie als eigene Runen. |
| A-W6 | Hybridanteile und Startwaffen-DPS treffen das Ziel 20 Einzelziel-DPS bei 0:00 (Kanon 9.3), Klassenwerte eingerechnet. Teilweise geprüft: Startklassen-Waffen 18,2 / 19,0 / 19,4 ST-DPS (WEAPON 1.4). Varianten und Meisterwaffen der übrigen Klassen (16–23 ST-DPS) prüft der Balancing-Durchlauf. |

### 11.2 `MAGIC_SYSTEM.md` (magic-ability-specialist)

| # | Annahme |
|---|---|
| A-M1 | Rahmen aus MAGIC 1.6 und 1.7 gilt; dieses Dokument hält ihn ein (Kosten, Mindest-Abklingzeit, Schulpreis der Ultimates). |
| A-M2 | Klassenmerkmale mit Schule (Druidengestalt, Gebundene, Trugbilder, Kern-Explosion, Seelenlichter) kosten kein Mana und keinen Schulpreis. Nur ausgelöste Zauber kosten. **Entschieden – siehe Kanon 8.4, DECISIONS Q5, DR C03.** |
| A-M3 | Effekte aus Klassenmerkmalen mit Schule (Bolzen, Kettenblitz, Stabfunke, Runendetonation, Seelenlicht, Glutstoß) sind **direkte Treffer** und zählen als magische Treffer für die Resonanz (MAGIC 12.1). **Entschieden – siehe Kanon 8.4, DR C04** (Trefferklasse nach Quelle; Zusatzschaden ändert nichts). |
| A-M4 | `husk` aus `raise_husk` ist als Beschwörungsbaustein wiederverwendbar (Grabruf, Nacht der Gräber). |
| A-M5 | Die globale Beschwörungsgrenze von 12 darf je Klasse angehoben werden: Necromancer 16, Totenmarschall 20, Nacht der Gräber kurzzeitig 24. Abstimmung mit dem Performance Engineer nötig. **Entschieden (Rahmen) – siehe DR C14, Kanon 8.15:** bis 20 dauerhaft, 24 kurzzeitig (≤ 10 s); bis zur Bestätigung durch den Performance Engineer gilt 12 ohne Klassenregel (DECISIONS 6). |
| A-M6 | Es gibt einen Baustein **Zielverlust** wie bei `night_shroud` (MAGIC A6), den Spiegelflucht, Saal der Trugbilder und Schattenreigen nutzen dürfen. **Entschieden – siehe DR C10:** Zielverlust ist der Gegnerzustand `target_lost` im ENEMY-Zielmodell (nur normale Gegner). |
| A-M7 | Der **Technik-Pool** (automatische Techniken für Steel und Union) entsteht gemeinsam (MAGIC M1). Die exklusiven Techniken dieses Dokuments (`pommel_strike`, `frenzied_throw`, `sleeve_blades` …) sind ein erster Beitrag dazu. |
| A-M8 | Der Chaoswurf einer Klasse ist über Parameter einstellbar (Arcanist ×0,85–1,35, Entropistin ×0,4–1,8, Chaosvirtuosin ×0,5–1,8). |
| A-M9 | Verwandlungen (Druid) nutzen den Buff-Baustein mit Aura und Waffenersatz; keine eigene Codeverzweigung. Abgleich mit COMBAT 12.2: Gestalt als `buff` mit `player_state` `druid_form` (1.11). |

### 11.3 `COMBAT_SYSTEM.md` (combat-weapon-specialist)

| # | Annahme |
|---|---|
| A-C1 | Klasseneffekte liefern `W_base = a + b × Lv`; Bonusgruppen nach COMBAT 4.3 (Grimm, Ruhm, Herausforderung, Paktbonus, Seelenbonus → C; Leitelement → P). |
| A-C2 | Bausteine für **gerichteten Block** (Kegel, `damage_reduction`), **Paradefenster** (Negation mit Konter), **Negation durch Umlauf-Runen**, **Lebensuntergrenze 1** (Rote Stunde), **nicht angreifbar** (Drachensturz) und **Wall** (blockiert normale Gegner) existieren oder werden ergänzt. **Entschieden – siehe DR C02, COMBAT 12.4:** `block_cone`, `parry_window`, `negate_charges`, `life_floor`, `untargetable`, `zone` mit `blocks_enemies` (1.10). |
| A-C3 | Gegner können Gefährten, Trugbilder und Gebundene als Ziel wählen (Aggro-Regel). **Entschieden – siehe DR C10:** Verbündete mit `targetable: true` und `aggro_weight` im ENEMY-Zielmodell; Waffen-Beschwörungen nicht angreifbar (DECISIONS 4, COMBAT C6). |
| A-C4 | Angekündigte Großangriffe (≥ 25 % `max_health`) sind nicht vollständig parierbar; der Klingenfang verringert sie um 50 %. **Bestätigt – siehe COMBAT 12.4** (Regel für Großangriffe gilt für `negate_charges`, `parry_window`, `block_cone`). |

### 11.4 `PROGRESSION_SYSTEM.md` (roguelite-progression-specialist)

| # | Annahme |
|---|---|
| A-P1 | Mindestlevel für Stufen von Klassenfähigkeit und Ultimate wie PROGRESSION 2.5.2 (6/16, 10/20). |
| A-P2 | Exklusive Klassen-Upgrades tragen `class_only`, Spezialisierungs-Upgrades `specialization_only` und `min_level` 15. **Entschieden – siehe DR C09, PROGRESSION 3.2/12** (Kennzeichnung 1.5). |
| A-P3 | Freischaltbedingungen und Kosten aus PROGRESSION 5.4 werden unverändert übernommen (58 FK); Spezialisierung A gratis, B mit `class_mastery` Rang 3 und 2 FK (5.5). |
| A-P4 | Mastery Rang 4 schaltet eine alternative Startwaffe frei (Vorschlag in 1.7). **Entschieden – siehe DECISIONS 4 (CLASS O7).** |
| A-P5 | **Weaponmaster-Gewichtung:** statt „Leitwaffe ×2“ gilt „Familie noch nicht ausgerüstet ×2“. **Entschieden – siehe DR C25:** `class_weight_rule` in PROGRESSION 2.5.4. |
| A-P6 | Spezialisierungen können das Angebotsgewicht einzelner Schulen oder Elemente ändern (Purist ×0,3, Sturmhirsch/Aasmutter ×0,5). |
| A-P7 | Benötigte Statistik-Zähler für Freischaltungen und Meisterschaft: Krits je Run, Kills je Run, Einklänge je Run, Zeit ohne Treffer, schnellster Elite-Kill, Evolution erhalten, Verderbnisstufe erreicht. |

### 11.5 `CORRUPTION_SYSTEM.md` (game-designer)

| # | Annahme |
|---|---|
| A-V1 | Warlock-Sonderregeln (Abschnitt 8.2) liegen innerhalb von CORRUPTION 7, Regel 7. **Entschieden – siehe DR C08, CORRUPTION 3.1/7** (neues Abklingmodell, 8.2). |
| A-V2 | Die Liste der Klassen mit `souls` (8.2) ist die verbindliche Auslegung von CORRUPTION 6.4. |
| A-V3 | Die Paladin-Reaktion auf `broken_oath` ist als Pakteffekt zulässig (CORRUPTION 6.10, Hinweis). **Entschieden – siehe DR C13, Kanon 8.2.2.** |
| A-V4 | Die Kombination Berserker + Bloodlust ist bewusst freigegeben (CORRUPTION 6.1, Hinweis an Klassen). |

### 11.6 Weitere Systeme

| # | System | Annahme |
|---|---|---|
| A-E1 | `ENEMY_BOSS_DESIGN.md` | Bosse sind immun gegen `fear` und Anziehung (Abgrundtor, Funkenlanze III); Elites werden angezogen. Ergänzt durch Kanon 8.18-7 (`pull` ≤ 120 u/s gilt nur gegen den Spieler) und COMBAT 12.1 (`pull`: Bosse immun). |
| A-E2 | `ENEMY_BOSS_DESIGN.md` | Riposten und Ausfälle verursachen Stagger-Schaden (COMBAT 7.6). |
| A-U1 | `UI_UX_GUIDELINES.md` | Klassendaten liefern die Felder aus UI A-Class-1 und `complexity`. HUD braucht Klassenanzeigen für: Ruhm, Leitelement, Gestalt, Fallenzahl, Runenzahl, Hund-Zustand, Gebundene, Herausforderungsziel, Arsenal-Familien. **Entschieden – siehe DR 3.7 (K8), Kanon 8.7:** `complexity` in den Klassendaten; Ruhm, Leitelement, Gestalt und Haltung als `player_state` (1.11). |
| A-A1 | `ART_DIRECTION.md` | Leitmotive aus den Klassenkapiteln sind Richtungen; Trugbilder, Nachbilder und Seelenlichter bleiben klar vom Spieler und von Gegnern unterscheidbar und nutzen nie die Warnfarbe. |
| A-T1 | `TECHNICAL_ARCHITECTURE.md` | Die Klassendatenfelder aus 1.1 werden in ein Schema übernommen; Klassenreferenzen mit Typpräfix (`class:warrior`). |

---

## 12. Kanon-Änderungsvorschläge

An den Project Director zur Weitergabe an den Game Designer (Kanon 8.17).

| # | Fundstelle | Problem | Vorschlag | Status |
|---|---|---|---|---|
| K1 | Kanon 8.4 `mana` | „Jeder Zauber kostet Mana“ widerspricht Ultimates ohne Manakosten (MAGIC 1.6) und Union-Zaubern ohne Mana (MAGIC K1). | Ergänzen: „gilt für Arcane-Zauber außer Ultimates“. Unterstützt MAGIC K1. | angenommen – entschieden, siehe DR C03, Kanon 8.4 (8.18-3), DECISIONS Q5 |
| K2 | Kanon 8.4, 8.17 | Klasseneigene Stapel (Ruhm des Gladiators) sind weder Ressource noch Status. Präzedenz: `frenzy` (Bloodlust), `hunger` (Soul Hunger). | Begriff **Klassenzähler** (`class_counter`) aufnehmen: sichtbarer Buff-Zähler einer Klasse oder Verbesserung, nicht ausgebbar durch fremde Systeme, keine neue Ressource. Erster Eintrag: `glory` (0–10). | angenommen, zusammengeführt mit MAGIC K3 – entschieden, siehe Kanon 8.7 `player_state` (Unterart `counter`), DR 3.1; umgesetzt in 1.11 |
| K3 | Kanon 8.4 Resonanz | „magischer Treffer“ undefiniert. | Definition aus COMBAT 10 / MAGIC 12.1 übernehmen und ergänzen: Direkttreffer aus Klassenmerkmalen mit Schule zählen als magisch. Unterstützt COMBAT K5. | angenommen – entschieden, siehe DR C04, Kanon 8.4 (8.18-4) |
| K4 | Kanon 8.11, Kategorie Form | Für Haltungen, Sprünge und Verwandlungen fehlen Form-Tags. | Nach Kanon 8.11 gemeldet (Kategorie Form, Spezialisten dürfen ergänzen): `stance` (Knight, Haltungsmeister), `leap` (Berserker, Paladin-Eiferer, Drachensturz), `transformation` (Druid). Bitte bestätigen. | angenommen – entschieden, siehe Kanon 8.11 (8.18-14) |
| K5 | Kanon 8.3 `amount` | „zusätzliche Beschwörungen“ würde den Summoner sprengen (dauerhafte Gebundene). | Ergänzen: „Bei dauerhaften Beschwörungen einer Klasse kann `amount` laut Klassendaten in Schaden umgerechnet werden.“ | angenommen – entschieden, siehe Kanon 8.3 (8.18-9) |
| K6 | Kanon 8.6 `stun` | Quelle „physical (Hämmer, Schilde)“ – unklar, ob das eine abschließende Liste ist. | Klarstellen. Arbeitsstand dieses Dokuments: `stun` nur aus Hämmern, Schilden und Chaos; Fallen, Netze und Speere nutzen `slow`. | angenommen – entschieden, siehe Kanon 8.6 (8.18-6) |
| K7 | Kanon 8.2.2 | Unklar, ob Steel-Techniken Leben kosten dürfen (Kanon 8.2.1, Punkt 3 nennt „Leben als Zauberkosten“). | Klarstellen: Steel-Fähigkeiten kosten nie Leben. Dieses Dokument hält das bereits ein. | angenommen – entschieden, siehe Kanon 8.2.2 (8.18-8) |
| K8 | Kanon 8.7 Spezialisierung | Unterstützt PROGRESSION K6: erste Spezialisierung kommt mit der Klasse. | übernehmen | angenommen – entschieden, siehe Kanon 8.7 (8.18-11) |
| K9 | Kanon 8.7 `player_state` | Zustände ohne Dauer und ohne Stapel (Leitelement, Druidengestalt, Haltung des Haltungsmeisters) passen weder zu `buff` (zeitlich) noch zu `counter`. | Unterart `mode` ergänzen (sichtbarer Zustand mit fester Werteliste). Bis zur Entscheidung als `buff` ohne Dauer geführt (1.11). | **angenommen** (Kanon 8.7, Abschlussrunde 2026-12-04) |

---

## 13. Offene Fragen

Stand 2026-12-02: **Alle Fragen O1–O9 sind entschieden** (DECISIONS 8: O1 B(Q7) · O2 S · O3 S · O4 S · O5 T · O6 E · O7 S · O8 S · O9 S). Die Tabelle bleibt als Nachweis. Neue offene Punkte: K9 (Abschnitt 12).

| # | Frage | Arbeitsstand |
|---|---|---|
| O1 | Soll der **Hunter** vierte Startklasse werden (GAME_DESIGN F4)? | **entschieden – siehe DECISIONS Q7:** drei Startklassen; Hunter frei nach einem Run ≥ 6:00 (vorher: nein; gratis Freischaltung nach einem Run ≥ 6:00 (PROGRESSION 5.4)) |
| O2 | Ist die **Paladin-Reaktion auf Broken Oath** (Gebrochenes Licht) erwünscht? | **entschieden – siehe DECISIONS 4, DR C13:** „Gebrochenes Licht“ freigegeben (vorher: Vorschlag, braucht Freigabe des Game Designers) |
| O3 | Wer legt die **Stufe-5-Neuerungen** der exklusiven Upgrades fest? | **entschieden – siehe DECISIONS 4:** gemeinsam beim Anlegen der Daten (vorher: gemeinsam mit dem Magic & Ability Specialist beim Anlegen der Daten) |
| O4 | Sind Klassen mit **80–85 Leben** (Illusionist, Assassin, Elementalist, Necromancer, Arcanist, Soul Mage) gegen den größten angekündigten Bossangriff (≤ 40 % des Referenz-Builds = 40 Schaden) fair genug? | **entschieden (Standard) – siehe DECISIONS 4:** fair durch Mobilität und Abstand; nach Simulationen prüfen (vorher: ja, durch Mobilität und Abstand; nach ersten Simulationen prüfen) |
| O5 | Darf die **Beschwörungsgrenze** je Klasse über 12 steigen (A-M5)? | **technisch – siehe DECISIONS 6, DR C14:** dauerhaft 20, kurzzeitig 24; bis zur Bestätigung durch den Performance Engineer 12 (vorher: Vorschlag; Performance Engineer entscheidet) |
| O6 | Soll die **Spezialisierung im Run** auch bei gesperrter B-Spezialisierung immer einen Dialog zeigen (nur eine wählbare Karte)? | **entschieden – siehe DECISIONS Q8, 5.1, DR C22:** Dialog immer bei Level 15, vor der Level-up-Auswahl, B als Umriss, Pflichtwahl (vorher: ja, laut PROGRESSION 2.7 (Umriss als Motivation)) |
| O7 | Soll der **Weaponmaster** seine Startwaffe von Beginn an frei wählen dürfen statt erst ab Mastery Rang 4? | **entschieden – siehe DECISIONS 4:** ab Rang 4 (vorher: ab Rang 4 (Möglichkeit statt Wert)) |
| O8 | Sollen **Klassen-Leitmotive** eigene Farbvarianten über Mastery Rang 2 erhalten (PROGRESSION 5.5)? | **entschieden – siehe DECISIONS 4:** ja, Gestaltung beim Art Director (vorher: ja, Gestaltung beim Art Director) |
| O9 | Brauchen Gefährte, Trugbilder und Gebundene **eigene Lebensleisten** im HUD? | **entschieden – siehe DECISIONS 4:** kleine Leiste nur für den Hund und die Gebundenen; Trugbilder keine (vorher: nur der Hund und die Gebundenen (kleine Leiste); Trugbilder nicht (1 Treffer)) |

---

## Änderungsprotokoll

| Datum | Abschnitt | Änderung | Grundlage |
|---|---|---|---|
| 2026-12-02 | Kopf, 1.1, 3.3, 4–6 (alle Klassenkapitel) | Arbeits-IDs der Startwaffen durch reguläre WEAPON-IDs ersetzt (28 Klassen); Sonderverhalten (Leitelement, erlaubte Elemente, Runen am Einschlag, Zielvorrang) in die Klassenmerkmale verschoben; neuer Abschnitt 1.12 | DR C01, Kanon 8.14/8.18-1 |
| 2026-12-02 | 1.10, 4.2, 4.4, 4.8, 4.9, 6.1, 6.6, Tags | Bausteinnamen aus COMBAT 12.2/12.4 übernommen (`block_cone`, `negate_charges`, `parry_window`, `life_floor`, `untargetable`, `zone` + `blocks_enemies`, Feld `pull`, `barrier`, `imbue`, Zielmodus `densest`) | DR C02, Kanon 8.18-2 |
| 2026-12-02 | 1.9, 4.5, 6.5 | Ausweichen für alle Klassen einheitlich (1 Ladung, 3 s); Tag `dash_effect` von `passing_cut` und `umbral_passage` entfernt | DECISIONS Q6 |
| 2026-12-02 | 1.11, 4.7 | Klassenzähler als `player_state` (`glory` als `counter`); Liste der Spielerzustände; Kanon-Vorschlag K9 (Unterart `mode`) | Kanon 8.7, DR 3.1 K2 |
| 2026-12-02 | 1.5, 10.2 | Kennzeichnung `class_only` / `specialization_only`, Passiv-Pool, globale ID-Eindeutigkeit, neue Prüfregeln 8 und 9 | DR C09 |
| 2026-12-02 | 4.8, 5.2, 5.3 | ID-Kollisionen bereinigt: `challenge` → `duel_challenge` (PROGRESSION-Kategorie), `grave_call` → `grave_summons` (ENEMY-Bossangriff), `abyss_gate` → `abyssal_rift` (MAGIC-Evolution); Anzeigenamen unverändert | DR C09, Kanon 8.1 |
| 2026-12-03 | 4.9 | Spearmaster-Merkmal behält die ID `reach`; PROGRESSION hat den Funkenbaum-Knoten in `far_grasp` umbenannt | DR C09, PROGRESSION 13 |
| 2026-12-02 | 5.3, 8.2 | `abyss_caller` auf das neue Abklingmodell umgestellt (3 %/s statt 5 %/s, Zusatzabklingen 1/s statt 2/s) | DR C08, CORRUPTION 3.1/7 |
| 2026-12-02 | 2.1, 4.3, 8.2 | Paladin „Gebrochenes Licht“ freigegeben; `corruption`-Schaden für Steel nach Kanon 8.2.2 | DR C13, DECISIONS Q13 |
| 2026-12-02 | 5.2, 11.2 | Beschwörungsgrenzen unter Vorbehalt des Performance Engineers (bis dahin 12) | DR C14 |
| 2026-12-02 | 1.1, 11.6 | Feld `complexity` bestätigt, Feld `player_states` ergänzt | DR 3.7 K8 |
| 2026-12-02 | 1.6, 1.7, 2.2, 2.3, 4.6 | Entscheidungen eingearbeitet: Startklassen und Hunter-Freischaltung (Q7), Spezialisierung im Run bei Level 15 mit Pflichtdialog (Q8, C22), Mana nur Arcane (Q5), Pfadregeln Union (Q13), Weaponmaster-Gewichtung `class_weight_rule` (C25), Mastery-Startwaffe ab Rang 4 (O7) | DECISIONS 2, 4, 5 |
| 2026-12-03 | 6.9 | Große Kadenz: „zählt als physisch und magisch“ auf Auslöser beschränkt, Resonanz-Trefferklasse bleibt nach Kanon 8.4 | DR C04 |
| 2026-12-03 | 9 | MVP aufgeteilt in Milestone 2 (drei Startklassen, je Spezialisierung A) und Milestone 3 (Hunter + `trapper`); Hinweise zu Spezialisierungsdialog und Klassen-Pools im MVP | DECISIONS Q7, Q21; PROGRESSION 12 |
| 2026-12-03 | 1.12, 3.3 | Abgleich mit WEAPON 1.4 (identisch) und WEAPON 10.1 (`element_mode: class_state` für den Elementalist, `target_priority` `class_target` / `highest_health`) | DR C01 |
| 2026-12-02 | 11, 12, 13 | Annahmen, Kanon-Vorschläge K1–K8 und offene Fragen O1–O9 als entschieden markiert | DECISIONS 8, DR 3.1 |
| 2026-12-04 | Klassen mit Black Covenant, 12 | Black Covenant sperrt das Ausweichen 3 s statt 4 s (`dash_lock` ≤ 3 s, COMBAT 12.4); K9 (`mode`) als angenommen markiert | Abschlussrunde (project-director) |
