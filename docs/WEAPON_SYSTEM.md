# Waffensystem

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Waffenfamilien, konkrete Waffen, Angriffsformen, Stufen, Evolutionen und das Datenformat von Waffen in **ABYSS – THE LAST SPARK**. Besitzer: **combat-weapon-specialist**.

Grundlage sind der Kanon in `GAME_DESIGN.md` (Abschnitt 8, insbesondere 8.2, 8.7, 8.8, 8.9, 8.11 und 8.14) und die Kampfregeln in `COMBAT_SYSTEM.md`. Alle Zahlen sind **Startwerte** und werden in den Waffendaten gepflegt. Schadensberechnung, Treffererkennung und Statuseffekte stehen ausschließlich in `COMBAT_SYSTEM.md`. Entscheidungen: `DECISIONS.md` (**Qxx**), Konsistenzprüfung: `DESIGN_REVIEW.md` (**DR Cxx**).

**Einheiten (entschieden – Kanon 8.1, DR C05):** Reichweiten, Radien, Längen und Knockback sind **Welteinheiten (`u`)**; frühere „px“-Angaben bedeuten `u`. Tempi von Projektilen stehen in u/s. Sichtfläche fest 1920 × 1080 u, 1 Art-Pixel = 3 u (Q4). Abklingzeiten laufen in skalierter Spielzeit (Q22, `COMBAT_SYSTEM.md` 13.1).

**Kernentscheidungen für Waffen:** keine sichtbaren Waffenseltenheiten, stattdessen `base_weight` (Q14, DR C15); 57 Waffen, drei je Familie (Q21 d); Startwaffen sind reguläre Waffen (Kanon 8.14, DR C01, Abschnitt 1.4); Spielerprojektile fliegen durch Hindernisse, Gegnerrüstung wirkt gegen alle Schadensarten (Q20).

---

## Inhalt

1. Überblick
2. Grundregeln für Waffen
3. Balancing-Rahmen
4. Stufen und Evolutionen
5. Physische Waffenfamilien
6. Magische Waffenfamilien
7. Hybride Waffenfamilien
8. Synergien
9. Freischaltung (grob)
10. Datenmodell einer Waffe
11. MVP-Auswahl
12. Testkriterien
13. Annahmen über andere Systeme
14. Kanon-Änderungsvorschläge
15. Offene Fragen
16. Änderungsprotokoll

---

## 1. Überblick

### 1.1 Kategorien

| Kategorie | Tag | Schaden | Gilt als aktive Magie? | Familien |
|---|---|---|---|---|
| **physisch** | `physical_weapon` | nur `physical` | nein | `sword`, `greatsword`, `dagger`, `twin_blades`, `axe`, `spear`, `halberd`, `hammer`, `shield`, `bow`, `crossbow` |
| **magisch** | `magic_weapon` | eine Schulart (nie `physical`) | **ja** (Feld `school` gesetzt, Kanon 8.2.1) | `staff`, `wand`, `arcane_focus`, `summoning_catalyst`, `soul_focus` |
| **hybrid** | `hybrid_weapon` | geteilt: `physical` + eine Schulart | **ja** (Feld `school` gesetzt) | `rune_blade`, `blood_blade`, `elemental_blade` |

- Angriffe magischer und hybrider Waffen tragen den Schul-Tag (z. B. `elemental_magic`), aber **nie** `spell`. Boni auf Zauber wirken nicht auf Waffen (Kanon 8.7).
- Physische Waffen verursachen nur physische Statuseffekte (`bleed`, `stun`, `slow`, `weaken`, `armor_break`, `mark`; Kanon 8.6).

### 1.2 Pfaderlaubnisse (Kanon 8.14)

| Familie | Kategorie | Steel | Arcane | Union |
|---|---|---|---|---|
| `sword`, `greatsword`, `dagger`, `twin_blades`, `axe`, `spear`, `halberd`, `hammer`, `shield` | physisch, Nahkampf | ✓ | – | ✓ |
| `bow`, `crossbow` | physisch, Fernkampf | ✓ | – | – |
| `staff`, `summoning_catalyst` | magisch | – | ✓ | – |
| `wand`, `arcane_focus`, `soul_focus` | magisch (Nebenhand) | – | ✓ | ✓ |
| `rune_blade`, `blood_blade`, `elemental_blade` | hybrid | – | – | ✓ |

**Schulfilter (Regel):** Eine magische oder hybride Waffe ist nur für Pfade verfügbar, die ihre Schule nutzen dürfen (Kanon 8.2.5). Waffen mit `necromancy` oder `corruption_magic` sind deshalb **nur Arcane**, auch wenn ihre Familie für Union freigegeben ist (betrifft `bone_wand`). Bestätigt – Kanon 8.14 (8.18-1, W2 angenommen).

### 1.3 Waffen-Slots (Kanon 8.8)

| Fall | Slots |
|---|---|
| Standard | **3**, davon Slot 1 = Startwaffe der Klasse |
| Weaponmaster (Klassenmerkmal) | 4 |
| Broken Oath (`corruption_boon`) | +1 (Weaponmaster also bis 5) |

- Die Startwaffe beginnt auf Stufe 1. Sie ist immer eine **reguläre Waffe** dieses Dokuments (Zuordnung 1.4); `CLASS_SYSTEM.md` übernimmt die IDs.
- Waffen werden im Run **nicht** abgelegt oder getauscht. Eine Waffe belegt ihren Slot bis zum Run-Ende; eine Evolution bleibt im selben Slot.
- Max. Stufe je Waffe: **5** (Obergrenze, Kanon 8.8), danach optional Evolution.

### 1.4 Startwaffe je Klasse (entschieden – Kanon 8.14, DR C01)

**Regel:** Jede Startwaffe ist eine reguläre Waffe dieses Dokuments, bevorzugt die Familienstandard-Waffe (`base_weight` 100). Klassenspezifisches Verhalten liegt im **Klassenmerkmal**; braucht es dafür einen Waffenparameter, setzt das Merkmal einen der **allgemeinen Parameter** aus 10.1 (`allowed_elements`, `element_mode`, `target_priority`). Es gibt keine klasseneigenen Sonderwaffen. Teilen sich mehrere Klassen eine Familie oder verlangt die Klassenidentität es, ist eine Variante oder Meisterwaffe der Familie erlaubt (Begründung in der Tabelle). Die Zuordnung ist mit `CLASS_SYSTEM.md` 3.3 abgestimmt (identisch). Eine Startwaffe kommt mit der Klasse in den Pool (Abschnitt 9). Die Arbeits-IDs aus `CLASS_SYSTEM.md` 3.3 entfallen.

| Klasse | Pfad | Startwaffe (ID) | Familie | Parameter durch das Klassenmerkmal | Bemerkung (frühere Arbeits-ID) |
|---|---|---|---|---|---|
| `warrior` | Steel | `ashen_longsword` | `sword` | – | **MVP** (`veteran_longsword`) |
| `knight` | Steel | `ysmar_wardshield` | `shield` | – | (`bastion_shield`) |
| `paladin` | Steel | `pyrrhen_forgehammer` | `hammer` | – | `radiant`-Effekte im Merkmal (`oath_hammer`) |
| `berserker` | Steel | `woodcutters_grief` | `axe` | – | (`reaver_axe`) |
| `assassin` | Steel | `rat_fang` | `dagger` | – | (`dusk_dagger`) |
| `weaponmaster` | Steel | `gravewarden_blade` | `sword` | – | Variante: Rückhieb, Rundumschutz (CLASS 3.3); freie Startwaffe ab Mastery Rang 4 (DECISIONS 4, CLASS O7) (`proving_blade`) |
| `gladiator` | Steel | `wyrmtooth` | `spear` | – | Variante: Speerwurf passend zum Arenawurf (`arena_spear`) |
| `duelist` | Steel | `veil_stiletto` | `dagger` | `target_priority: class_target` (Herausforderungsziel, Merkmal `duel_challenge`) | Identität: Parierdolch, Krits setzen `mark`, `nearest` (Leitfamilie `dagger`) (`dueling_sword`) |
| `spearmaster` | Steel | `veyrwald_pike` | `spear` | – | (`longspear`) |
| `hunter` | Steel | `yew_huntbow` | `bow` | – | (`yew_longbow`) |
| `elementalist` | Arcane | `cinder_staff` | `staff` | `allowed_elements: [<Leitelement>]` (ein Element = Vorgabe; wechselt mit dem Leitelement, Merkmal `elemental_flow`), Start `fire` | **MVP** (`triad_staff`) |
| `necromancer` | Arcane | `bone_bell` | `summoning_catalyst` | – | (`gravebell_catalyst`) |
| `warlock` | Arcane | `blood_quill` | `wand` | – | Abweichung: einzige Waffe mit Warlock-Schule (`blood_magic`); es gibt keine Verderbnis-Waffe (`pact_wand`) |
| `arcanist` | Arcane | `chaos_shard_focus` | `arcane_focus` | – | (`prism_focus`) |
| `druid` | Arcane | `stormcrown_staff` | `staff` | – | Abweichung: Blitz-Identität (`chain`, `lightning`) (`stormbranch_staff`) |
| `summoner` | Arcane | `soul_lantern` | `summoning_catalyst` | – | Abweichung: einzige Seelen-Beschwörung; Passiv in MAGIC wird umbenannt (DR C09) (`binding_sigil`) |
| `illusionist` | Arcane | `shadow_rod` | `wand` | – | (`mirage_wand`) |
| `runemage` | Arcane | `rimefrost_staff` | `staff` | – | Variante: Splitter, Feldkontrolle; Runen am Einschlag über das Klassenmerkmal (`glyph_staff`) |
| `soul_mage` | Arcane | `soulcatcher` | `soul_focus` | – | (`wraith_lantern`) |
| `magic_swordsman` | Union | `tristorm_blade` | `elemental_blade` | `allowed_elements: [fire, lightning]` | **MVP** (`spellsteel_edge`) |
| `battlemage` | Union | `bellstriker` | `hammer` | – | Variante: Nachring als Explosion (`siege_maul`) |
| `runeknight` | Union | `warden_runeblade` | `rune_blade` | – | Runen gelten als eigene Runen über das Merkmal (A-W5) |
| `bloodblade` | Union | `vein_cutter` | `blood_blade` | – | (`vein_blade`) |
| `shadowblade` | Union | `ash_whirl` | `twin_blades` | – | Identität: Tempo in Bewegung (`dusk_twinblades`) |
| `dragon_knight` | Union | `impaler` | `spear` | – | Meisterwaffe: Aufspießen, schwere Lanze; Feuer über Zauber und Merkmal (`drake_lance`) |
| `soul_warrior` | Union | `kingsfall` | `greatsword` | – | (`soulbound_greatsword`) |
| `storm_knight` | Union | `tristorm_blade` | `elemental_blade` | `allowed_elements: [lightning]` | (`stormedge`) |
| `arcane_duelist` | Union | `crownsplinter` | `sword` | `target_priority: highest_health`, `range` 300 (Merkmal `cadence`) | Meisterwaffe: schmal, weit, kritlastig (`spellfoil`) |

- Spezialisierungen dürfen dieselben Parameter anders setzen (z. B. Spellguard `allowed_elements: [frost, lightning]`, CLASS A-W2).
- Zusammenhang Startwaffe ↔ Pfad- und Schulfilter wird per Datentest geprüft. Die ST-DPS der drei Startklassen-Waffen liegen bei 18,2 / 19,0 / 19,4 (Ziel 18–20, Kanon 9.3).

---

## 2. Grundregeln für Waffen

### 2.1 Angriffstakt

- Jede Waffe hat eine **Abklingzeit** (`cooldown`) zwischen zwei Angriffen. Formel mit `attack_speed`: `COMBAT_SYSTEM.md` Abschnitt 5 (Mindestwert 0,15 s).
- Waffen haben **unabhängige Timer**. Beim Run-Start greift Slot 1 nach 0,5 s an, jede weitere neue Waffe erhält einen Startversatz von 0,2 s gegenüber der vorherigen. So feuern nicht alle Waffen im selben Frame (Lesbarkeit, Lastspitzen).
- Waffen greifen auch während des Ausweichens an.
- Umlaufwaffen (`orbit`) und Beschwörungskatalysatoren haben keinen klassischen Angriffstakt; `attack_speed` wirkt laut `COMBAT_SYSTEM.md` Abschnitt 5.

### 2.2 Zielverhalten (Kanon 2.3)

| Wert | Verhalten | Ohne Ziel |
|---|---|---|
| `nearest` | nächster Gegner innerhalb `acquire_range` (Spatial Grid) | `hold`: Der Angriff wartet und löst sofort aus, sobald ein Ziel in Reichweite ist |
| `facing` | Blickrichtung (folgt der Maus oder optional der Bewegungsrichtung) | greift trotzdem an |
| `cursor` | Richtung zum Mauszeiger; mit der Option **Auto-Zielen** wie `nearest` | greift trotzdem an |
| `random` | zufälliger Gegner innerhalb `acquire_range` (Seed, `combat_rng`) | `hold` |
| `around` | zentriert auf den Spieler, ohne Richtung | greift trotzdem an |

`acquire_range` ist standardmäßig Reichweite + 40 u. Optional trägt `targeting` einen **Zielvorrang** `target_priority` (allgemeiner Parameter, `COMBAT_SYSTEM.md` 12.5; z. B. Duelist, Arcane Duelist). Die Zielmodi `densest`, `most_status`, `self` gelten nur für Fähigkeiten, nicht für Waffen (Kanon 2.3). Zielsuche und Projektile prüfen keine Sichtlinie: Spielerprojektile fliegen durch Hindernisse (entschieden – Q20 a).

### 2.3 Zusätzliche Instanzen (`amount`)

Jede Familie legt fest, was ein Punkt `amount` bewirkt (`amount_mode`) und wie stark die zusätzliche Instanz ist (`amount_efficiency`, Instanzfaktor `I` in der Formel). Zusatzinstanzen sind eigene Angriffsinstanzen mit eigener Hit-Registry (`COMBAT_SYSTEM.md` 7.3) und folgen dem Hauptangriff im Abstand von 0,1 s.

### 2.4 Hybridschaden (Anteile)

| Familie | `physical` | Schulanteil | Schule |
|---|---|---|---|
| `rune_blade` | 60 % | 40 % (`lightning`, `fire` oder `chaos`, je Waffe) | `elemental_magic` bzw. `chaos_magic` |
| `blood_blade` | 60 % | 40 % `blood` | `blood_magic` |
| `elemental_blade` | 50 % | 50 % (`fire` / `frost` / `lightning`, wechselnd) | `elemental_magic` |

Folgeeffekte von Hybridwaffen (z. B. Runendetonationen) verursachen **reinen Schulschaden**, bleiben für Pfadressourcen aber **hybride** Treffer (Kind-Effekte erben die Klasse ihrer Wurzel, Kanon 8.4, DR C04). Welche Elemente eine Elementarklinge durchläuft, steuert der allgemeine Parameter `allowed_elements` (10.1).

### 2.5 Ressourcen und Waffen

- Treffer zählen für die Pfadressourcen nach `COMBAT_SYSTEM.md` Abschnitt 10: physische Waffen geben Kampfgeist (Steel) bzw. „physisch“ für Resonanz (Union), magische Waffen geben Mana (Arcane) bzw. „magisch“ für Resonanz, Hybridwaffen +2 Resonanz.
- Waffen kosten **kein Mana**. Einzige Waffen mit Kosten sind die Blutklingen (Leben, Schulressource der Blutmagie). Lebenskosten senken das Leben nie unter 1 (Kanon 8.4).

---

## 3. Balancing-Rahmen

### 3.1 Einzelziel-DPS auf Stufe 1

Maßstab ist der Kanon-Zielwert **20 Einzelziel-DPS bei 0:00** (Kanon 9.3). „ST-DPS“ in diesem Dokument ist der Schaden pro Sekunde gegen ein einzelnes, stillstehendes Ziel ohne Boni, inklusive 5 % Grund-Krit-Chance (Faktor 1,025) und Waffen-Kritbonus, ohne Statuseffekte.

| Waffenprofil | ST-DPS Stufe 1 | Begründung |
|---|---|---|
| Standard (Nahkampf mit Fläche, Fernkampf auf Einzelziel) | **17–21** | Referenz |
| Einzelziel-Spezialist (Armbrust, Krit-Dolch, Henker) | 19–23 | weniger Fläche, braucht Ziel |
| Flächen- oder Dauerwirkung (Umlauf, Beschwörung, Fächer) | 15–18 | deckt viel ab, trifft ein Ziel seltener |
| Defensiv (Schilde) | 11–14 | Rüstung, Konter, Kontrolle |

- Die Startwaffen der drei Startklassen liegen bei **18–20** ST-DPS und töten `swarm`-Gegner zu Beginn mit einem Treffer (Basisschaden ≥ 10, Kanon 9.4).
- **Keine Waffenseltenheit (entschieden – Q14, DR C15):** Waffen haben keine sichtbare Seltenheit. Jede Familie hat eine **Standardwaffe** (`base_weight` 100), eine **Variante** (70) und eine **Meisterwaffe** (45). Seltener angebotene Waffen sind spezialisierter oder komplexer, nicht stärker: ihr ST-DPS liegt höchstens 5 % über dem Familienkorridor.

### 3.2 Abgleich mit der Referenzkurve (Kanon 9.3)

| Zeit | Annahme Referenz-Build | Waffenanteil ST-DPS | Ziel gesamt |
|---|---|---|---|
| 0:00 | Startwaffe Stufe 1 | ~19 | 20 |
| 2:30 | Startwaffe Stufe 3 (L 1,25, Merkmal +10 %), 2. Waffe Stufe 1, Macht +10 % | (27,5 + 20) × 1,1 ≈ **52** | 60 (Rest: erste Fähigkeit) |
| 8:30 | 2 Waffen Stufe 5 (×2,7), 1 Waffe Stufe 4 (×1,9), Macht +40 %, Angriffstempo +25 % | (54 + 54 + 38) × 1,75 ≈ **255** | 350 (Rest: Fähigkeiten, Klassenfähigkeit) |

Waffen tragen damit etwa **70–75 %** des Referenzschadens; Fähigkeiten und Klasseneffekte den Rest. Das wird mit `MAGIC_SYSTEM.md` und `CLASS_SYSTEM.md` abgestimmt (Abschnitt 13).

### 3.3 Prüfregeln

- Keine Waffe ist in jedem Build die beste Wahl (Kanon 9.8). Jede Familie hat eine klare Schwäche (Abschnitte 5–7).
- Flächenschaden einer Waffe soll zur Spielmitte (4:30, ~40 Gegner auf dem Bildschirm) das **3- bis 8-Fache** ihres ST-DPS erreichen; Flächenwaffen am oberen, Einzelzielwaffen am unteren Ende. Zusammen mit Fähigkeiten ergibt das das Kanon-Ziel 5–15× (Kanon 9.3).
- Jede Wertänderung wird mit altem Wert, neuem Wert und Begründung dokumentiert (Changelog dieses Dokuments, wird bei der ersten Änderung angelegt).

---

## 4. Stufen und Evolutionen

### 4.1 Standard-Stufenschema

Waffenstufen haben **keine Seltenheit**; jede Stufe ist fest definiert (Kanon 8.9).

| Stufe | Änderung | Stufenfaktor `L` | Abklingzeit |
|---|---|---|---|
| 1 | Grundwerte | 1,00 | ×1,00 |
| 2 | Schaden +25 % | 1,25 | ×1,00 |
| 3 | **Merkmal A** (je Waffe, meist Reichweite/Fläche/Chance, ~+10 % Wirkung) | 1,25 | ×1,00 |
| 4 | Schaden +30 %, Abklingzeit −10 % | 1,55 | ×0,90 |
| 5 | Schaden +30 %, **Merkmal B** (Meisterschaft, ~+15–25 % Wirkung) | 1,85 | ×0,90 |
| Evolution | Evolutionsfaktor `Ev` 1,30, **Merkmal C** | 1,85 × 1,30 = 2,41 | ×0,90 |

- Schadensprozente sind additiv auf den Grundwert, `L` geht in den Basisschaden ein (`COMBAT_SYSTEM.md` 4.2), nicht in die Macht-Gruppe.
- Erwarteter ST-DPS: Stufe 5 ≈ **×2,7** von Stufe 1; Evolution ≈ **×3,5–4,0**.
- Merkmale A und B stehen in den Waffentabellen. „Familie“ heißt: Merkmal aus dem Familienprofil.

### 4.2 Evolutionen

Eigenes Modell von ABYSS: Die Evolution bindet eine Waffe nicht an ein bestimmtes Gegenstück, sondern an ein **Attribut**. Jede Familie hat ein **Partner-Attribut**; jedes Passiv, das dieses Attribut verändert, erfüllt die Bedingung. So bleibt der Build flexibel, und Spieler lernen eine einfache Regel statt einer Liste von Paaren.

| Regel | Inhalt |
|---|---|
| Bedingung | Waffe auf **Stufe 5** und mindestens **ein Passiv** (beliebige Stufe – entschieden, DECISIONS 4, WQ6) im Passiv-Slot, dessen Modifikatoren das Partner-Attribut der Familie verändern. Kanon 8.7 erlaubt als Partner **eine bestimmte ID oder ein Attribut** (W3 angenommen, DR C17); alle Waffen dieses Dokuments nutzen das Attribut. Relikte als Partner nur über den **reservierten** Thema-Tag `evolution_catalyst` (W5 zurückgestellt, Einführung bei Bedarf); derzeit kein Relikt-Partner. |
| Angebot | garantierte Option in der **nächsten** Level-up-Auswahl **oder Elite-Truhe** (Kanon 8.7). Sind mehrere Evolutionen bereit, wird pro Auswahl **höchstens eine** angeboten (Datenwert `max_evolutions_per_offer` = 1, `PROGRESSION_SYSTEM.md` 2.5.5); zuerst die des zuerst erworbenen Gegenstands (Waffe oder Fähigkeit, Erwerbsreihenfolge). Wird sie nicht gewählt, erscheint sie in der folgenden Auswahl erneut. |
| Wirkung | `Ev` = 1,30, Merkmal C kommt hinzu, Merkmale A und B bleiben, Slot bleibt gleich. Identität der Waffe bleibt erkennbar (gleiche Grundform, veränderte Optik). |
| Grenzen | Eine Evolution pro Waffe. Evolutionen haben keine Seltenheit. Eine Evolution ändert nie Kategorie, Schule oder Pfaderlaubnis. |
| Pfadregel | Steel-Evolutionen bleiben rein physisch (keine Schule, keine magischen Status). |

**Partner-Attribute je Familie:**

| Familie | Partner-Attribut | Familie | Partner-Attribut |
|---|---|---|---|
| `sword` | `crit_chance` | `crossbow` | `damage` |
| `greatsword` | `area` | `staff` | `area` |
| `dagger` | `crit_damage` | `wand` | `attack_speed` |
| `twin_blades` | `move_speed` | `arcane_focus` | `amount` |
| `axe` | `duration` | `summoning_catalyst` | `duration` |
| `spear` | `attack_speed` | `soul_focus` | `resource_gain` |
| `halberd` | `health_regen` | `rune_blade` | `area` |
| `hammer` | `max_health` | `blood_blade` | `life_steal` |
| `shield` | `armor` | `elemental_blade` | `cooldown_reduction` |
| `bow` | `projectile_speed` (Passiv z. B. `driving_wind`) | | |

**Evolutionen im MVP (entschieden – Abschlussrunde, PROGRESSION-Befund):** Die MVP-Passive sind laut `PROGRESSION_SYSTEM.md` 12 die 10 allgemeinen (`war_fervor`, `vital_ember`, `mending_ash`, `fleetfoot`, `quick_hands`, `clear_mind`, `wide_reach`, `keen_eye`, `lodestar`, `lingering`) plus bis zu 4 magische. Partner-Attribute bleiben **unverändert**; Waffen, deren Partner-Attribut im MVP-Passivpool fehlt, bieten **im MVP keine Evolution an** (Waffe bleibt auf Stufe 5, kein Ersatz, Evolution erscheint automatisch, sobald ein passendes Passiv im Pool ist):

| Waffe | Partner-Attribut | MVP-Status |
|---|---|---|
| `chaos_shard_focus` | `amount` | **Evolution nicht im MVP angeboten** (kein `amount`-Passiv im MVP) |
| `soulcatcher` | `resource_gain` | **Evolution nicht im MVP angeboten** (kein `resource_gain`-Passiv im MVP) |
| `yew_huntbow` (Hunter, Milestone 3) | `projectile_speed` | verfügbar, sobald `driving_wind` (oder ein anderes `projectile_speed`-Passiv) im Pool ist; Aufnahme in den Pool regelt PROGRESSION |
| `woodcutters_grief` | `duration` | im MVP über `lingering` |

Ein Datentest prüft für jede Waffe im Pool, ob ihr Partner-Attribut von mindestens einem Passiv im aktiven Pool verändert wird; sonst wird die Evolution ohne Fehler nicht angeboten (Hinweis im Debug-Log).

---

## 5. Physische Waffenfamilien

Gemeinsame Tags aller physischen Waffen: `weapon`, `physical_weapon`, Familien-Tag, `physical`, dazu die Form (`melee` oder `projectile`). Spalte **`base_weight`** in allen Waffentabellen: Angebotsgewicht (100 Standard / 70 Variante / 45 Meisterwaffe), ersetzt die frühere Spalte „Seltenheit“ (Q14, DR C15). Werte: Reichweiten und Radien in u, Zeiten in s, Knockback in u.

### 5.1 Schwerter (`sword`)

| Feld | Wert |
|---|---|
| Identität | ausgewogene Bogenhiebe; der verlässliche Allrounder |
| Angriffsform | `melee`, `arc` 120°, Seiten abwechselnd |
| Reichweite / Tempo | 110 / Abklingzeit 0,9 |
| Basisschaden / Art | 16 / `physical` |
| Durchschlag / Knockback | alle Ziele im Bogen (max. 40) / 30 |
| Zielverhalten | `facing` |
| Anzahl | `extra_swing`: zusätzlicher Hieb zur Gegenseite, `amount_efficiency` 0,60 |
| Tags | `weapon`, `physical_weapon`, `sword`, `melee`, `physical` |
| Stärken | sicherer Frontbereich, gute Mischung aus Fläche und Einzelziel |
| Schwächen | kein Schutz im Rücken, keine Statuseffekte ohne Upgrades |
| Merkmal A (Familie) | Reichweite +15, Bogen +20° |
| Merkmal B (Familie) | **Richthieb:** jeder 4. Hieb verursacht +100 % Schaden (`I` 2,0) und doppelten Knockback |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `ashen_longsword` – Aschenlangschwert | 100 | 16 / 0,9 / 120° / 110 | Familienstandard | 18,2 | Familie | Familie |
| `gravewarden_blade` – Klinge des Grabwächters | 70 | 14 / 0,85 / 150° / 105 | Jeder 3. Hieb wird von einem **Rückhieb** (180° hinter dem Spieler, 100 %) begleitet | 16,9 (+ Rückendeckung) | Familie | Familie |
| `crownsplinter` – Kronensplitter | 45 | 20 / 0,95 / 90° / 135, Krit +10 % | Schmal und weit; **kritische Treffer verursachen `bleed`** (100 %) | 22,6 | Familie | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `ashen_longsword` | `last_ember_blade` – Klinge der letzten Glut | Krits senden eine Klingenwelle (Projektil, 280 u, `I` 0,5, Durchschlag unbegrenzt), höchstens eine pro Angriff |
| `gravewarden_blade` | `barrow_lord_blade` – Klinge des Hügelfürsten | Rückhieb bei jedem 2. Hieb; Rückhiebe +25 % Krit-Chance |
| `crownsplinter` | `shattered_crown` – Zerbrochene Krone | Krits verursachen 2 Blutungsstapel; +25 % (bedingt) gegen Ziele mit ≥ 5 Blutungsstapeln |

### 5.2 Großschwerter (`greatsword`)

| Feld | Wert |
|---|---|
| Identität | langsame, weite Hiebe mit Wucht; räumt Gruppen und stößt sie weg |
| Angriffsform | `melee`, `arc` 200°, `active_time` 0,12 |
| Reichweite / Tempo | 150 / 1,6 |
| Basisschaden / Art | 32 / `physical` |
| Durchschlag / Knockback | alle Ziele (max. 40) / 80 |
| Zielverhalten | `facing` |
| Anzahl | `extra_swing` nach hinten, 0,60 |
| Tags | `weapon`, `physical_weapon`, `greatsword`, `melee`, `physical`; `shake_class: heavy` |
| Stärken | große Fläche, starker Knockback schafft Raum |
| Schwächen | langsam, Lücken zwischen Hieben, Knockback kann Gegner aus der nächsten Reichweite stoßen |
| Merkmal A | Bogen +20°, Knockback +30 |
| Merkmal B | **Gnadenstoß:** Gegner der Kategorie `normal` unter 15 % Leben sterben durch einen Treffer sofort |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `kingsfall` – Königsfall | 100 | 32 / 1,6 / 200° / 150 | Familienstandard | 20,5 | Familie | Familie |
| `soot_zweihander` – Rußzweihänder | 70 | 28 / 1,5 / 160° / 140 | Jeder Hieb schickt eine **Wuchtwelle** (Linie 30 breit) von 140 bis 400 u nach vorn, `I` 0,5, Durchschlag unbegrenzt; trifft nur außerhalb des Hiebs | 19,1 | Familie | Familie |
| `headsmans_mercy` – Henkersgnade | 45 | 36 / 1,8 / 120° / 160 | +60 % (bedingt) gegen Ziele unter 30 % Leben | 20,5 | Familie | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `kingsfall` | `fall_of_nhal` – Fall von Nhal | Jeder 3. Hieb ist ein 360°-Rundschlag mit ×1,5 Knockback |
| `soot_zweihander` | `ashstorm` – Aschesturm | Drei Wuchtwellen im Fächer (30°), je `I` 0,4 |
| `headsmans_mercy` | `last_mercy` – Letzte Gnade | Schwelle 30 → 40 %; Kills setzen die verbleibende Abklingzeit um 50 % zurück (höchstens 1×/s) |

### 5.3 Dolche (`dagger`)

| Feld | Wert |
|---|---|
| Identität | sehr schnell, kurz, kritlastig |
| Angriffsform | `melee`, `thrust` 75 × 24 |
| Reichweite / Tempo | 75 (`acquire_range` 120) / 0,35 |
| Basisschaden / Art | 6 / `physical`, Krit-Chance +10 % |
| Durchschlag / Knockback | alle Ziele in der Stoßlinie / 5 |
| Zielverhalten | `nearest`; ohne Ziel in 120 u: Stoß in Blickrichtung |
| Anzahl | `extra_target`: zusätzlicher Stich auf einen weiteren nahen Gegner, 1,00 |
| Tags | `weapon`, `physical_weapon`, `dagger`, `melee`, `physical`, `crit` |
| Stärken | höchste Trefferfrequenz (viele `on_hit`/`on_crit`-Auslöser, schneller Kampfgeist), starke Kritsynergien |
| Schwächen | winzige Reichweite, kaum Fläche, gefährlich nah am Gegner |
| Merkmal A | Krit-Chance +5 % |
| Merkmal B | **Nachstich:** Krits lösen sofort einen weiteren Stich aus (`I` 0,4, löst selbst keinen Nachstich aus) |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `rat_fang` – Rattenzahn | 100 | 6 / 0,35 / Krit +10 % | Familienstandard | 18,4 | Familie | Familie |
| `veil_stiletto` – Schleierstilett | 70 | 5 / 0,30 / Krit +15 % | **Krits verursachen `mark`** | 18,3 | Familie | Familie |
| `throatseeker` – Kehlschnitt | 45 | 9 / 0,5 / Krit +10 % | **Wurfdolch:** `projectile`, Reichweite 280, Tempo 950, Durchschlag 1, `bleed` 30 % | 19,4 | Familie | Nachstich als zweiter Wurfdolch |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `rat_fang` | `plague_fang` – Seuchenzahn | Jeder Stich trifft zwei Ziele (zweitnächstes, `I` 1,0); Krits verursachen `bleed` |
| `veil_stiletto` | `veilwhisper` – Schleierflüstern | Krits gegen markierte Ziele erhalten +0,5 Krit-Schaden (Deckel 4,0) |
| `throatseeker` | `throat_fan` – Kehlenfächer | Drei Dolche im Fächer (30°), je `I` 0,7, Durchschlag 2 |

### 5.4 Doppelklingen (`twin_blades`)

| Feld | Wert |
|---|---|
| Identität | Wirbel aus Doppelschlägen rund um den Spieler |
| Angriffsform | `melee`, `spin`, zwei Treffer pro Aktivierung im Abstand von 0,15 (zwei Instanzen) |
| Reichweite / Tempo | Radius 85 / 1,1 |
| Basisschaden / Art | 2 × 10 / `physical` |
| Durchschlag / Knockback | alle Ziele (max. 40) / 15 |
| Zielverhalten | `around` |
| Anzahl | `extra_hit`: ein weiterer Treffer in der Folge, 0,60 |
| Tags | `weapon`, `physical_weapon`, `twin_blades`, `melee`, `physical` |
| Stärken | volle 360°-Abdeckung, ideal zum Durchlaufen von Schwärmen |
| Schwächen | kleiner Radius, kein Fernschutz, wenig Knockback |
| Merkmal A | Radius +15 |
| Merkmal B | **Klingensturm:** jede 3. Aktivierung hat einen zusätzlichen Treffer (100 %) |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `twin_sickles` – Zwillingssicheln | 100 | 2 × 10 / 1,1 / r 85 | Familienstandard | 18,6 | Familie | Familie |
| `ash_whirl` – Aschenwirbel | 70 | 2 × 8 / 0,95 / r 80 | **+30 % Angriffstempo**, solange sich der Spieler bewegt | 17,3 (in Bewegung 22,4) | Familie | Familie |
| `sister_blades` – Schwesternklingen | 45 | 3 × 12 / 1,2 | Statt Wirbel: Doppelhieb nach vorn (`arc` 140°, r 105, 2 Treffer) und gleichzeitig ein Hieb nach hinten; `bleed` 25 % | 20,5 (vorn) | Familie (Reichweite +15) | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `twin_sickles` | `reaping_cyclone` – Schnitterzyklon | 3 Treffer pro Aktivierung, Radius +20 |
| `ash_whirl` | `cinder_dervish` – Aschenderwisch | Bewegungsbonus +30 → +60 % Angriffstempo (Gesamtdeckel +150 % bleibt) |
| `sister_blades` | `three_sisters` – Die drei Schwestern | Hinterhieb wird zum Doppelhieb; `bleed` 40 % |

### 5.5 Äxte (`axe`)

| Feld | Wert |
|---|---|
| Identität | Blutung, Spalt- und Wurfangriffe |
| Angriffsform | `melee`, `arc` 90° (Spalthieb) |
| Reichweite / Tempo | 120 / 1,2 |
| Basisschaden / Art | 22 / `physical`, `bleed` 40 % |
| Durchschlag / Knockback | alle Ziele im Bogen / 40 |
| Zielverhalten | `facing` |
| Anzahl | `extra_swing` versetzt um 30°, 0,60 |
| Tags | `weapon`, `physical_weapon`, `axe`, `melee`, `physical`, `status_bleed` |
| Stärken | stärkster Blutungsaufbau, gut gegen zähe Ziele |
| Schwächen | schmaler Bogen, Schaden kommt verzögert über Blutung |
| Merkmal A | Blutungschance +15 Prozentpunkte |
| Merkmal B | **Aufreißen:** Trifft die Axt ein Ziel mit ≥ 5 Blutungsstapeln, wird der verbleibende Blutungsschaden aller Stapel sofort ×1,5 ausgezahlt und die Stapel entfernt (DoT-Schaden, max. 1× pro Ziel und Sekunde) |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `woodcutters_grief` – Holzfällers Gram | 100 | 22 / 1,2 / 90° / 120 | Familienstandard | 18,8 (+ ~2,9 Blutung) | Familie | Familie |
| `ostrel_hatchet` – Ostrelisches Wurfbeil | 70 | 18 / 1,1 | **Wurfbeil:** `projectile` auf `random` (400), Tempo 600, Reichweite 400, Durchschlag 2, `bleed` 40 % | 16,8 | Familie | Familie |
| `karvath_cleaver` – Karvaths Spalter | 45 | 22 / 1,3 / 110° / 125 | `bleed` 50 %; +40 % (bedingt) gegen blutende Ziele | 17,3 (blutend 24,3) | Familie | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `woodcutters_grief` | `grief_of_the_wood` – Gram des Waldes | Spalthieb hinterlässt einen Riss (Zone, Linie 140 × 30, 1,5 s), der alle 0,5 s `bleed` (100 %) anwendet |
| `ostrel_hatchet` | `homecoming_hatchet` – Heimkehrendes Beil | Das Beil kehrt zum Spieler zurück und trifft auf dem Rückweg erneut (eigene Instanz, `I` 0,6) |
| `karvath_cleaver` | `karvath_bloodcleaver` – Karvaths Blutspalter | Aufreißen wirkt zusätzlich auf blutende Gegner im Umkreis von 80 u |

### 5.6 Speere (`spear`)

| Feld | Wert |
|---|---|
| Identität | Stoß in einer Linie mit Durchschlag; kontrolliert die Distanz |
| Angriffsform | `melee`, `thrust` 190 × 30 |
| Reichweite / Tempo | 190 / 1,0 |
| Basisschaden / Art | 19 / `physical` |
| Durchschlag / Knockback | alle Ziele in der Linie (max. 40) / 50 entlang der Stoßachse |
| Zielverhalten | `cursor` (mit Auto-Zielen: nächster Gegner) |
| Anzahl | `extra_thrust` im Fächer ±12°, 0,60 |
| Tags | `weapon`, `physical_weapon`, `spear`, `melee`, `physical` |
| Stärken | größte Nahkampfreichweite, ideal gegen Reihen und anstürmende Gegner |
| Schwächen | sehr schmal, verlangt Ausrichtung, schwach gegen Einkesselung |
| Merkmal A | Länge +30 |
| Merkmal B | **Rückzug:** Der Speer trifft beim Zurückziehen erneut (eigene Instanz, `I` 0,25) |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `veyrwald_pike` – Veyrwalder Pike | 100 | 19 / 1,0 / 190 × 30 | Familienstandard | 19,5 | Familie | Familie |
| `wyrmtooth` – Wyrmzahn | 70 | 17 / 0,95 / 180 × 30 | Jeder 3. Angriff **wirft** den Speer: `projectile`, 520 u, Tempo 900, Durchschlag unbegrenzt, 100 % | 18,3 | Familie | Familie (nur Stöße) |
| `impaler` – Pfähler | 45 | 24 / 1,25 / 210 × 26 | Das **erste** getroffene Ziel wird aufgespießt: `slow` 100 %, `bleed` 100 % | 19,7 | Familie | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `veyrwald_pike` | `thornwall` – Dornenwall | Drei parallele Stöße (Abstand 36 u), Seiten `I` 0,5 |
| `wyrmtooth` | `drakefang` – Drachenzahn | Wurf bei jedem 2. Angriff; geworfene Speere bleiben 2 s als Pfahl stecken (Zone r 50, `slow` 100 %) |
| `impaler` | `gallows_spear` – Galgenspeer | Aufgespießtes Ziel erhält doppelten Knockback; am Ende des Stoßes Fläche r 50 um das Ziel (`I` 0,5) |

### 5.7 Hellebarden (`halberd`)

| Feld | Wert |
|---|---|
| Identität | weiter Schwung im Wechsel mit Stoß; Kontrolle durch Verlangsamung |
| Angriffsform | abwechselnd `arc` 160° (r 150) und `thrust` 220 × 34 |
| Reichweite / Tempo | 150 / 220 / 1,4 |
| Basisschaden / Art | 26 / `physical`; Schwung: `slow` 40 % |
| Durchschlag / Knockback | alle Ziele (max. 40) / 70 |
| Zielverhalten | `facing` |
| Anzahl | `extra_swing` der jeweils anderen Form, 0,60 |
| Tags | `weapon`, `physical_weapon`, `halberd`, `melee`, `physical`, `status_slow` |
| Stärken | Kontrolle und Reichweite, guter Schutz nach vorn |
| Schwächen | langsam, Wechsel der Form macht den Schutz ungleichmäßig |
| Merkmal A | `slow`-Chance +25 Prozentpunkte |
| Merkmal B | **Kreuzschlag:** Jeder 3. Angriff führt beide Formen gleichzeitig aus (zweite Form `I` 0,5) |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `watch_halberd` – Wachhellebarde | 100 | 26 / 1,4 | Familienstandard | 19,0 | Familie | Familie |
| `harvest_halberd` – Erntehellebarde | 70 | 24 / 1,35 | Der Schwung **zieht** Gegner 40 u zum Spieler heran (statt Knockback) | 18,2 | Familie | Familie |
| `bannerbreaker` – Bannerbrecher | 45 | 30 / 1,6 | Der Stoß verursacht 2 Stapel `armor_break` | 19,2 | Familie | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `watch_halberd` | `last_watch` – Letzte Wache | Jeder Angriff führt Schwung **und** Stoß aus, je `I` 0,75 |
| `harvest_halberd` | `grim_harvest` – Grimme Ernte | Sog 40 → 80 u; herangezogene Ziele erhalten `slow` (100 %) |
| `bannerbreaker` | `fallen_standard` – Gefallenes Banner | Stoß verursacht 3 Stapel `armor_break`; +30 % (bedingt) gegen Ziele mit 5 Stapeln |

### 5.8 Hämmer (`hammer`)

| Feld | Wert |
|---|---|
| Identität | langsam, Fläche, Betäubung |
| Angriffsform | `aoe`, `circle` r 90, 70 u vor dem Spieler |
| Reichweite / Tempo | 70 + 90 / 1,8 |
| Basisschaden / Art | 36 / `physical`; `stun` 25 %, `stagger_power` 200 (Skala `COMBAT_SYSTEM.md` 7.6, DR C06; vorher 15) |
| Durchschlag / Knockback | alle Ziele (max. 40) / 90 nach außen |
| Zielverhalten | `facing` |
| Anzahl | `extra_slam` an der Position eines anderen nahen Gegners, 0,60 |
| Tags | `weapon`, `physical_weapon`, `hammer`, `aoe`, `physical`, `status_stun`; `shake_class: heavy` |
| Stärken | Betäubung und Stagger gegen Bosse, kräftige Fläche |
| Schwächen | langsamste Waffe, kurze Wirkdistanz, verschwendet Schaden an Einzelzielen |
| Merkmal A | Radius +15 |
| Merkmal B | **Nachbeben:** 0,5 s nach dem Schlag trifft eine zweite Welle die gleiche Stelle (Radius ×1,2, `I` 0,25) |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `pyrrhen_forgehammer` – Pyrrhenischer Schmiedehammer | 100 | 36 / 1,8 / r 90 | Familienstandard | 20,5 | Familie | Familie |
| `bellstriker` – Glockenschläger | 70 | 30 / 1,7 / r 90 | Nach 0,3 s folgt ein **Ring** (r 90–170, `I` 0,5), der nur Ziele außerhalb des Schlags trifft | 18,1 | Familie | Familie |
| `headstone_maul` – Grabsteinbrecher | 45 | 48 / 2,4 / r 110 | `stun` 40 %, `stagger_power` 200 (Familie; vorher 25 – die höhere `stun`-Chance macht sie schneller), `armor_break` 1 Stapel (100 %) | 20,5 | Familie | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `pyrrhen_forgehammer` | `anvil_of_pyrrhen` – Amboss von Pyrrhen | Drei Nachbeben-Ringe nach außen (90–160, 160–230, 230–300) im Abstand von 0,2 s, je `I` 0,4 |
| `bellstriker` | `grave_toll` – Grabgeläut | Ein dritter Ring (170–250, `I` 0,4); Ringe betäuben mit 30 % |
| `headstone_maul` | `mausoleum_maul` – Mausoleumshammer | `stun` 60 %, `stagger_power` 200 (vorher 40; erster Stagger am R1-Boss nach ca. 14 s, Playtest); +25 % (bedingt) gegen betäubte Ziele |

### 5.9 Schilde (`shield`)

| Feld | Wert |
|---|---|
| Identität | Schutz, Konter, Schildstoß |
| Angriffsform | `cone` 90°, Reichweite 85 (Schildstoß) |
| Reichweite / Tempo | 85 / 1,5 |
| Basisschaden / Art | 20 / `physical`; `stun` 15 %, `stagger_power` 280 (Skala `COMBAT_SYSTEM.md` 7.6, DR C06), `weaken` 35 % |
| Durchschlag / Knockback | alle Ziele im Kegel / 120 |
| Zielverhalten | `facing` |
| Ausrüstungswert | solange ausgerüstet: **`armor` +8** (`equip_modifiers`) |
| Konter | Erleidet der Spieler einen Treffer, folgt sofort ein Schildstoß mit `I` 2,0 (interne Abklingzeit 3 s, unabhängig vom normalen Takt) |
| Anzahl | `extra_bash` in Gegenrichtung, 0,60 |
| Tags | `weapon`, `physical_weapon`, `shield`, `cone`, `physical`, `defense`, `on_damaged` |
| Stärken | Rüstung, Schwächung, Konter belohnt Nahkampf; schiebt Gegner weg |
| Schwächen | niedrigster Schaden aller Familien |
| Merkmal A | Rüstung +4, Knockback +30 |
| Merkmal B | **Vergeltung:** Konter-Abklingzeit 3 → 1,5 s, Konter betäubt immer (`stun` 100 %) |
| Pfade | Steel, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `ysmar_wardshield` – Ysmarischer Wachschild | 100 | 20 / 1,5 / Rüstung +8 | Familienstandard | 13,7 | Familie | Familie |
| `thornback_shield` – Dornrückenschild | 70 | 16 / 1,4 / Rüstung +8 | **Dornen:** Kontaktschaden am Spieler wird mit 200 % des Schildschadens an den Angreifer zurückgegeben (kein Krit, `bleed` 50 %) | 11,7 (+ Dornen) | Familie | Familie |
| `last_chapel_bastion` – Bastion der letzten Kapelle | 45 | 22 / 1,8 / Rüstung +12 | Der Stoß errichtet für 1,2 s eine **Barriere** (`arc` 100°, r 90), die zerstörbare Gegnerprojektile auflöst (`destroys_projectiles`) | 12,5 | Familie | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `ysmar_wardshield` | `tide_bulwark` – Gezeitenbollwerk | Konter löst zusätzlich eine Schockwelle aus (r 140, `I` 1,0, Knockback 150) |
| `thornback_shield` | `thornward` – Dornenwehr | Dornen 200 → 350 %, treffen auch Gegner im Umkreis von 80 u um den Angreifer |
| `last_chapel_bastion` | `sanctum_wall` – Mauer des Refugiums | Barriere hält 2,5 s und stößt Gegner bei Berührung zurück (Knockback 100) |

### 5.10 Bögen (`bow`)

| Feld | Wert |
|---|---|
| Identität | Distanz, schnelle Projektile |
| Angriffsform | `projectile`, Radius 6 |
| Reichweite / Tempo | 520 (Tempo 900) / 0,7 |
| Basisschaden / Art | 13 / `physical` |
| Durchschlag / Knockback | 0 / 10 |
| Zielverhalten | `nearest` |
| Anzahl | `extra_projectile`, Streuung 10°, 1,00 |
| Tags | `weapon`, `physical_weapon`, `bow`, `projectile`, `physical` |
| Stärken | sicherer Abstand, verlässlicher Einzelzielschaden, schnelle Treffer |
| Schwächen | kaum Fläche ohne Upgrades, schwach bei Einkesselung |
| Merkmal A | Durchschlag +1 |
| Merkmal B | **Salve:** Jeder 5. Schuss feuert 2 zusätzliche Pfeile (Streuung 10°) |
| Pfade | nur Steel |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `yew_huntbow` – Eibenjagdbogen | 100 | 13 / 0,7 / 520 | Familienstandard | 19,0 | Familie | Familie |
| `mist_string` – Nebelsehne | 70 | 3 × 8 / 0,8 / 420 | **Fächer** aus 3 Pfeilen (24°); auf kurze Distanz treffen mehrere dasselbe Ziel | ~20 (2 Treffer im Mittel) | Familie | Familie |
| `crowcall_bow` – Krähenruf | 45 | 15 / 0,8 / 520 | Pfeile **prallen** einmal ab (`bounce` 1, 220 u, `I` 0,7); `mark` 20 % | 19,2 | Familie | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `yew_huntbow` | `elder_yew` – Uralte Eibe | Durchschlag +2; jeder 5. Schuss löst am Ziel einen Pfeilregen aus (`aoe` r 90, `I` 1,5) |
| `mist_string` | `fogbank_string` – Nebelbank | Fächer aus 5 Pfeilen (36°) |
| `crowcall_bow` | `crow_swarm` – Krähenschwarm | Abpraller 1 → 3 |

### 5.11 Armbrüste (`crossbow`)

| Feld | Wert |
|---|---|
| Identität | Distanz, langsame, durchschlagende Bolzen |
| Angriffsform | `projectile`, Radius 8 |
| Reichweite / Tempo | 600 (Tempo 1100) / 1,4 |
| Basisschaden / Art | 29 / `physical` |
| Durchschlag / Knockback | 4 / 60 |
| Zielverhalten | `nearest` |
| Anzahl | `extra_projectile`, Streuung 8°, 1,00 |
| Tags | `weapon`, `physical_weapon`, `crossbow`, `projectile`, `physical` |
| Stärken | hoher Einzeltreffer, Durchschlag durch Reihen, größte Reichweite |
| Schwächen | langsamer Takt, schlechte Reaktion auf plötzliche Nähe |
| Merkmal A | Durchschlag +2 |
| Merkmal B | **Durchschlagskraft:** +15 % (bedingt) je bereits durchschlagenem Gegner, max. +60 % |
| Pfade | nur Steel |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `siege_arbalest` – Belagerungsarbaleste | 100 | 29 / 1,4 / Durchschlag 4 | Familienstandard | 21,2 | Familie | Familie |
| `rattle_repeater` – Rasselrepetierer | 70 | 3 × 9 / 1,4 / Durchschlag 1 | **Salve** aus 3 Bolzen im Abstand von 0,1 s | 19,8 | Familie | Familie |
| `stake_thrower` – Pfahlwerfer | 45 | 48 / 2,3 / Durchschlag unbegrenzt | Tempo 900, Radius 14, Knockback 160 | 21,4 | Knockback +40 (statt Durchschlag, der bereits unbegrenzt ist) | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `siege_arbalest` | `rampart_breaker` – Wallbrecher | Bolzen explodieren am Ende ihres Fluges (`aoe` r 70, `I` 0,6) |
| `rattle_repeater` | `death_rattle` – Todesrasseln | Salve aus 5 Bolzen |
| `stake_thrower` | `bloodlands_stake` – Pfahl der Blutlande | Die Flugbahn hinterlässt für 1,5 s eine Zone (Linie, 30 breit), die alle 0,5 s `slow` und `bleed` (je 100 %) anwendet |

---

## 6. Magische Waffenfamilien

Gemeinsame Tags: `weapon`, `magic_weapon`, Familien-Tag, Schadensart (bei Elementen zusätzlich `elemental`), Schul-Tag, Form. Feld `school` ist gesetzt.

### 6.1 Stäbe (`staff`)

| Feld | Wert |
|---|---|
| Identität | starke Geschosse mit Flächenwirkung |
| Angriffsform | `projectile` (Kugel, Radius 12, `explode_on_hit`) → `aoe` r 70 |
| Reichweite / Tempo | 480 (Tempo 450) / 1,4 |
| Basisschaden / Art | 26 / je Waffe (`fire`, `frost`, `lightning`); Schule `elemental_magic` |
| Durchschlag / Knockback | Explosion trifft alle Ziele im Radius / 30 |
| Zielverhalten | `nearest` |
| Anzahl | `extra_projectile` auf ein anderes Ziel, 1,00 |
| Tags | `weapon`, `magic_weapon`, `staff`, `projectile`, `aoe`, `elemental`, `elemental_magic` + Element |
| Stärken | Flächenschaden auf Distanz, Elementstatus |
| Schwächen | langsame Kugeln verfehlen schnelle Gegner, Explosion erst beim Aufprall |
| Merkmal A | Explosionsradius +20 |
| Merkmal B | **Nachglut:** Explosionen hinterlassen 2 s eine Zone des Elements (Tick 0,5, `I` 0,08; gleiche Zonen stapeln nicht) |
| Pfade | nur Arcane |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `cinder_staff` – Aschenstab | 100 | 26 / 1,4 / `fire` | Familienstandard; `burn` 40 % | 19,0 (+ Brand) | Familie | Familie |
| `rimefrost_staff` – Raureifstab | 70 | 22 / 1,4 / `frost` | `chill` 100 %; die Explosion verstreut 4 Frostsplitter (160 u, `I` 0,3, gemeinsame Registry) | 16,1 | Familie | Familie |
| `stormcrown_staff` – Sturmkronenstab | 45 | Zap 5 / Endexplosion 20 / 2,0 / `lightning` | Langsame Kugel (Tempo 220, 420 u) trifft alle 0,3 s bis zu 2 Gegner im Umkreis von 100 u (`shock` 15 %), explodiert am Ende (r 80) | ~20,5 (Ziel nahe der Bahn) | Zap-Radius +20 | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `cinder_staff` | `pyre_of_pyrrhen` – Scheiterhaufen von Pyrrhen | Explosionsradius +40 %; stirbt ein Ziel mit Brand dieser Waffe, springt der Brand auf einen Gegner im Umkreis von 150 u |
| `rimefrost_staff` | `winters_heart` – Herz des Winters | 8 statt 4 Frostsplitter, Splitter verursachen `chill` (100 %) |
| `stormcrown_staff` | `crown_of_thunder` – Donnerkrone | Die Kugel trifft bis zu 4 Ziele pro Zap |

### 6.2 Zauberstäbe (`wand`)

| Feld | Wert |
|---|---|
| Identität | schnelle, schwache Geschosse |
| Angriffsform | `projectile`, Radius 6 |
| Reichweite / Tempo | 450 (Tempo 800) / 0,45 |
| Basisschaden / Art | 8 / je Waffe |
| Durchschlag / Knockback | 0 / 0 |
| Zielverhalten | `nearest` |
| Anzahl | `extra_projectile` auf ein anderes Ziel, 1,00 |
| Tags | `weapon`, `magic_weapon`, `wand`, `projectile` + Schadensart + Schule |
| Stärken | häufige Treffer (Mana, Resonanz, Auslöser), sehr zuverlässig |
| Schwächen | geringer Schaden pro Treffer, keine Fläche |
| Merkmal A | +1 Geschoss auf ein anderes Ziel (100 %) |
| Merkmal B | **Splitter:** Geschosse, die töten, zerfallen in 2 Splitter auf nahe Ziele (`I` 0,5) |
| Pfade | Arcane, Union (Schulfilter beachten) |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Pfade | Merkmal A / B |
|---|---|---|---|---|---|---|
| `shadow_rod` – Schattenrute | 100 | 8 / 0,45 / `shadow`, Schule `shadow_magic` | `curse` 10 % | 18,2 | Arcane, Union | Familie |
| `blood_quill` – Blutgriffel | 70 | 9 / 0,5 / `blood`, Schule `blood_magic` | `bleed` 25 % | 18,5 | Arcane, Union | Familie |
| `bone_wand` – Knochengriffel | 70 | 7 / 0,45 / `necrotic`, Schule `necromancy` | `rot` 20 %, Durchschlag 1 | 15,9 (+ Durchschlag) | **nur Arcane** | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `shadow_rod` | `nightfall_rod` – Nachtfall | Durchschlag 1, `curse` 25 % |
| `blood_quill` | `vein_scribe` – Aderschreiber | `bleed` 50 %; Kills an blutenden Zielen heilen 0,5 Leben (max. 3 Leben/s) |
| `bone_wand` | `marrow_scepter` – Markzepter | `rot` 40 %, Durchschlag 3 |

### 6.3 Arkane Foki (`arcane_focus`)

| Feld | Wert |
|---|---|
| Identität | umkreisende oder gezielte Entladungen |
| Angriffsform | `orbit` oder `aoe` an Zielposition (je Waffe) |
| Reichweite / Tempo | je Waffe |
| Basisschaden / Art | je Waffe; `chaos`, `lightning` oder `frost` |
| Zielverhalten | `around` (Umlauf) bzw. `random` (Einschlag) |
| Anzahl | `extra_instance`: +1 Umlaufobjekt / +1 Einschlag / +1 Eiszapfen, 1,00 |
| Tags | `weapon`, `magic_weapon`, `arcane_focus`, `orbit` oder `aoe` + Schadensart + Schule |
| Stärken | arbeitet ohne Ausrichtung, schützt den Nahbereich (Umlauf) oder trifft verstreute Ziele |
| Schwächen | geringer Einzelzielschaden (Umlauf), zufällige Ziele (Einschlag) |
| Pfade | Arcane, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `chaos_shard_focus` – Chaossplitter-Fokus | 100 | 12 je Treffer / Umlaufzeit 1,6 / Schule `chaos_magic` | 2 Splitter umkreisen den Spieler (r 95); Wiedertreffer 0,5; Chaos-Status 10 % (Liste: `MAGIC_SYSTEM.md`) | 15,4 | Umlaufradius +15, Umlaufzeit −10 % | **Entladung:** Alle 6 s detonieren alle Splitter (`aoe` r 70, `I` 1,0) und erscheinen sofort neu |
| `storm_eye_focus` – Gewitterauge | 70 | 20 / 1,1 / `lightning`, Schule `elemental_magic` | Einschlag auf einen zufälligen Gegner in 420 u (`aoe` r 45), `shock` 35 % | 18,6 | Radius +15, `shock` +15 Prozentpunkte | **Doppelschlag:** jeder 4. Einschlag trifft ein zweites Mal (`I` 0,6) |
| `rimecrown_focus` – Raureifkrone | 45 | 16 je Zapfen / Nachwachsen 2,4 / `frost`, Schule `elemental_magic` | 3 Eiszapfen kreisen (r 70); ist ein Gegner innerhalb von 220 u, feuert ein Zapfen auf ihn (Tempo 700, `chill` 100 %) und wächst nach 2,4 s nach | 20,5 | Feuerreichweite +40 | Zapfen durchschlagen 1 |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `chaos_shard_focus` | `maelstrom_core` – Mahlstromkern | 4 Splitter; die Bahn pulsiert zwischen r 70 und r 140 (Periode 2 s) |
| `storm_eye_focus` | `eye_of_the_tempest` – Auge des Unwetters | Jeder Einschlag springt als Kette auf 2 weitere Ziele (`falloff` 0,7) |
| `rimecrown_focus` | `glacial_halo` – Gletscherhalo | Zapfen durchschlagen 2 und verursachen 2 Stapel `chill` |

### 6.4 Beschwörungskatalysatoren (`summoning_catalyst`)

| Feld | Wert |
|---|---|
| Identität | erzeugt kurzlebige Beschwörungen als Angriff |
| Angriffsform | `ally` mit `ally_type: summon`; Beschwörung hat einen eigenen Angriffsbaustein |
| Takt | Beschwörungsintervall je Waffe (`attack_speed` verkürzt nur dieses Intervall) |
| Lebensdauer | je Waffe, skaliert mit `duration` |
| Basisschaden / Art | je Waffe; `necrotic`, `soul` oder `shadow` |
| Zielverhalten | Beschwörungen suchen selbst Ziele (`nearest` ab ihrer Position) |
| Anzahl | `extra_summon`: +1 Beschwörung pro Auslösung und +1 maximal aktiv |
| Tags | `weapon`, `magic_weapon`, `summoning_catalyst`, `summon` + Schadensart + Schule |
| Besonderheiten | Waffen-Beschwörungen sind nicht angreifbar (`targetable: false`), zählen als Waffentreffer (Mana), Kills zählen als Spielerkills (Kanon 8.7) |
| Stärken | Schaden ohne Positionierung, verteilt sich selbst |
| Schwächen | Anlaufzeit, Schaden schwankt mit der Laufzeit der Beschwörungen |
| Pfade | nur Arcane |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `bone_bell` – Knochenglocke | 100 | Biss 9 alle 0,7 / Intervall 3,0 / Lebensdauer 5 / max. 3 / `necrotic`, Schule `necromancy` | Beschwört einen **Knochenkriecher** (Tempo 260), der Gegner anspringt; `rot` 15 % | ~18 | max. aktiv +1 | `rot` 30 % |
| `soul_lantern` – Seelenlaterne | 70 | 26 / Intervall 1,6 / Lebensdauer 4 / `soul`, Schule `soul_magic` | Ein **Irrlicht** (zielsuchend, Tempo 300) explodiert bei Kontakt (`aoe` r 55), `soul_mark` 100 % | 16,7 | Intervall −10 % | Explosionsradius +20 |
| `shade_effigy` – Schattenbildnis | 45 | 9 alle 0,6 / Intervall 6,0 / Lebensdauer 6 / max. 1 / `shadow`, Schule `shadow_magic` | Ein **Schatten** bewegt sich zur dichtesten Gegnergruppe in 250 u (Tempo 180) und schlägt um sich (`spin` r 90); `fear` 5 % | 15,4 (Fläche) | Lebensdauer +2 | Schlagradius +20, `fear` 10 % |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `bone_bell` | `ossuary_bell` – Beinhausglocke | max. aktiv 5; Kriecher explodieren beim Ablaufen (`aoe` r 60, `I` 1,0) |
| `soul_lantern` | `lantern_of_the_lost` – Laterne der Verlorenen | Explodierende Irrlichter teilen sich in 2 kleine Irrlichter (`I` 0,4) |
| `shade_effigy` | `shade_twin` – Schattenzwilling | 2 Schatten (max. aktiv 2) |

### 6.5 Seelenfoki (`soul_focus`)

| Feld | Wert |
|---|---|
| Identität | Seelengeschosse, die Seelen sammeln |
| Angriffsform | `projectile`, zielsuchend (`homing` 180°/s), Radius 8 |
| Reichweite / Tempo | 480 (Tempo 520) / 0,75 |
| Basisschaden / Art | 14 / `soul`; Schule `soul_magic`; `soul_mark` 100 % |
| Durchschlag / Knockback | 1 / 0 |
| Zielverhalten | `nearest` |
| Anzahl | `extra_projectile` auf ein anderes Ziel, 1,00 |
| Tags | `weapon`, `magic_weapon`, `soul_focus`, `projectile`, `soul`, `soul_magic`, `status_soul_mark` |
| Stärken | trifft fast immer, versorgt Seelenmagie mit `souls` |
| Schwächen | ohne Seelenklasse nur durchschnittlicher Schaden; langsame Geschosse |
| Merkmal A / B | je Waffe |
| Pfade | Arcane, Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A | Merkmal B |
|---|---|---|---|---|---|---|
| `soulcatcher` – Seelenfänger | 100 | 14 / 0,75 / Durchschlag 1 | Familienstandard | 19,1 | Durchschlag +1 | +15 % (bedingt) gegen Ziele mit `soul_mark` |
| `whisper_reliquary` – Reliquiar des Flüsterns | 70 | 4 × 10 / Salve alle 2,0 | Sammelt alle 0,5 s ein Geschoss (max. 4, kreisen um den Spieler) und feuert alle 2,0 s eine **Salve** auf bis zu 4 Ziele | 20,5 | Speicher +1 | Salve alle 1,6 s |
| `deathcandle` – Totenkerze | 45 | 16 / 0,9 / Durchschlag 0 | Tötet ein Treffer ein Ziel mit `soul_mark`, fliegt ein **Geistergeschoss** zum nächsten Gegner (`I` 0,7), bis zu 3× hintereinander | 18,2 | Kette +1 | Geistergeschosse `I` 1,0 |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `soulcatcher` | `soul_harvester` – Seelenernter | Durchschlag 3; Kills an Zielen mit `soul_mark` feuern ein Gratisgeschoss (interne Abklingzeit 0,2 s) |
| `whisper_reliquary` | `reliquary_of_voices` – Reliquiar der tausend Stimmen | Speicher 6 Geschosse |
| `deathcandle` | `requiem_candle` – Requiemkerze | Kette bis zu 6×, Geistergeschosse durchschlagen 1 |

---

## 7. Hybride Waffenfamilien

Nur Union. Gemeinsame Tags: `weapon`, `hybrid_weapon`, Familien-Tag, `melee`, `physical` + Schulart + Schule. Feld `school` ist gesetzt. Treffer geben +2 Resonanz (`COMBAT_SYSTEM.md` 10).

### 7.1 Runenklingen (`rune_blade`)

| Feld | Wert |
|---|---|
| Identität | Klinge, die bei Treffern Runen legt |
| Angriffsform | `melee`, `arc` 120°; Kind-Baustein `trap` (Rune) |
| Reichweite / Tempo | 115 / 1,1 |
| Basisschaden / Art | Hieb 13 (60 % `physical` / 40 % Schulart); Rune 9 (100 % Schulart) |
| Rune | an der Position des ersten getroffenen Ziels, scharf nach 1,0 s, detoniert dann (`aoe` r 60); max. 4 aktive Runen (älteste verfällt) |
| Durchschlag / Knockback | alle Ziele im Bogen / 25 |
| Zielverhalten | `facing` |
| Anzahl | `extra_swing` 0,60 (Zusatzhiebe legen keine Runen) |
| Tags | `weapon`, `hybrid_weapon`, `rune_blade`, `melee`, `trap`, `rune`, `physical` + Schulart + Schule |
| Stärken | Schaden in zwei Takten, Flächenwirkung am Boden, kombiniert gut mit Runen-Zaubern |
| Schwächen | verzögerte Detonation verfehlt schnelle Gegner |
| Merkmal A | max. Runen +2, Runenradius +10 |
| Merkmal B | Runenschaden +40 % |
| Pfade | nur Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A / B |
|---|---|---|---|---|---|
| `warden_runeblade` – Runenklinge des Wächters | 100 | 13 + 9 / 1,1 / `lightning`, Schule `elemental_magic` | Runen verursachen `shock` 25 % | 20,5 | Familie |
| `emberglyph_blade` – Glutglyphenschwert | 70 | 13 + 9 / 1,1 / `fire`, Schule `elemental_magic` | Detonierte Runen hinterlassen 1,5 s eine Glutzone (r 60), die alle 0,5 s `burn` (100 %) anwendet | 20,5 (+ Brand) | Familie |
| `chaosglyph_edge` – Chaosglyphen-Schneide | 45 | 12 + 7 / 1,1 / `chaos`, Schule `chaos_magic` | Runen detonieren ein zweites Mal nach 0,4 s (`I` 0,6); Chaos-Status 15 % | 21,6 | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `warden_runeblade` | `thunder_warden` – Donnerwächter | Runendetonationen springen als Kette auf 2 weitere Ziele (`falloff` 0,7) |
| `emberglyph_blade` | `brandglyph_blade` – Brandglyphe | Glutzone 3 s, max. 6 Runen |
| `chaosglyph_edge` | `glyph_of_unmaking` – Glyphe der Auflösung | Dritte Detonation nach weiteren 0,4 s (`I` 0,4) |

### 7.2 Blutklingen (`blood_blade`)

| Feld | Wert |
|---|---|
| Identität | Klinge, die Leben kostet und Blut entzieht |
| Angriffsform | `melee`, `arc` 110° |
| Reichweite / Tempo | 105 / 0,8 |
| Basisschaden / Art | 15 (60 % `physical` / 40 % `blood`); Schule `blood_magic`; `bleed` 30 % (Art `blood`) |
| Kosten | **1 % `max_health` pro Angriff** (Baustein `resource`); senkt nie unter 1 Leben |
| Heilung | 0,5 Leben pro Treffer an einem blutenden Ziel, max. 3 Leben/s (Heilmultiplikator gilt) |
| Durchschlag / Knockback | alle Ziele im Bogen / 20 |
| Zielverhalten | `facing` |
| Anzahl | `extra_swing` 0,60 (Zusatzhiebe kosten nichts) |
| Tags | `weapon`, `hybrid_weapon`, `blood_blade`, `melee`, `physical`, `blood`, `blood_magic`, `status_bleed`, `heal` |
| Stärken | schnell, hält sich im Getümmel über Blutung selbst am Leben |
| Schwächen | kostet ständig Leben; ohne blutende Ziele (Einzelziel, wenig Gegner) ein Nettoverlust; schwach unter Heilungsreduktion (Verderbnis, Shadowheart) |
| Merkmal A | `bleed` +15 Prozentpunkte |
| Merkmal B | **Blutrausch:** +30 % (bedingt) gegen Ziele mit ≥ 5 Blutungsstapeln |
| Pfade | nur Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A / B |
|---|---|---|---|---|---|
| `vein_cutter` – Aderschnitt | 100 | 15 / 0,8 / Kosten 1 % | Familienstandard | 19,2 | Familie |
| `chalice_saber` – Kelchsäbel | 70 | 17 / 0,8 / Kosten 2 % | +35 % (bedingt), solange der Spieler unter 50 % Leben hat | 21,8 (unter 50 %: 29,4) | Familie |
| `bloodmoon_sickle` – Blutmondsichel | 45 | 14 / 0,9 / Kosten 1 % | `spin` r 95 statt Bogen; jeder 4. Angriff sendet einen **Blutring** (`ring` 95–220, `I` 0,6) | 15,9 (Fläche) | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `vein_cutter` | `heartvein` – Herzader | Heilung 0,5 → 1,0 pro Treffer, Deckel 3 → 5 Leben/s |
| `chalice_saber` | `brimming_chalice` – Überlaufender Kelch | Schwelle 50 → 70 % Leben |
| `bloodmoon_sickle` | `crimson_eclipse` – Blutrote Finsternis | Blutring bei jedem 2. Angriff |

### 7.3 Elementarklingen (`elemental_blade`)

| Feld | Wert |
|---|---|
| Identität | Klinge mit wechselndem Elementschaden |
| Angriffsform | `melee`, `arc` 130° |
| Reichweite / Tempo | 115 / 0,95 |
| Basisschaden / Art | 18 (50 % `physical` / 50 % Element); Schule `elemental_magic` |
| Elementwechsel | Jeder Hieb wechselt das Element: `fire` → `frost` → `lightning` → … Status des aktuellen Elements 25 % (`burn` / `chill` / `shock`) |
| Durchschlag / Knockback | alle Ziele im Bogen / 30 |
| Zielverhalten | `facing` |
| Anzahl | `extra_swing` mit dem nächsten Element, 0,60 |
| Tags | `weapon`, `hybrid_weapon`, `elemental_blade`, `melee`, `physical`, `elemental`, `fire`, `frost`, `lightning`, `elemental_magic` |
| Stärken | deckt drei Statuseffekte ab, ideal für Elementreaktionen (`MAGIC_SYSTEM.md`) |
| Schwächen | kein Element wird verlässlich aufgebaut; Resistenzen schwanken je Hieb |
| Merkmal A | Statuschance +10 Prozentpunkte |
| Merkmal B | **Elementarschlag:** Jeder 3. Hieb löst zusätzlich eine Elementexplosion des aktuellen Elements aus (`aoe` r 80, `I` 0,6, nur Elementschaden) |
| Pfade | nur Union |

| Waffe | `base_weight` | Werte Stufe 1 | Verhalten | ST-DPS | Merkmal A / B |
|---|---|---|---|---|---|
| `tristorm_blade` – Dreisturmklinge | 100 | 18 / 0,95 | Familienstandard | 19,4 | Familie |
| `changeling_edge` – Wechselbalgschneide | 70 | 18 / 0,95 | Das Element folgt dem **zuletzt gewirkten Zauber** des Spielers mit `fire`, `frost` oder `lightning`; dann Statuschance 40 %. Ohne solchen Zauber: normaler Wechsel | 19,4 | Familie |
| `skyrend_blade` – Himmelsriss | 45 | 14 / 1,0 | Jeder Hieb feuert zusätzlich ein Elementgeschoss in Blickrichtung (360 u, Tempo 700, Durchschlag 1, `I` 0,5, nur Elementschaden) | 21,5 | Familie |

| Waffe | Evolution | Merkmal C |
|---|---|---|
| `tristorm_blade` | `turning_of_elements` – Wende der Elemente | Jeder Hieb trifft mit allen drei Elementen (Elementanteil zu gleichen Teilen geteilt), Statuschance 25 % für alle drei |
| `changeling_edge` | `spellmirror_edge` – Zauberspiegel | Solange das Element einem Zauber folgt, sendet jeder Hieb eine Elementwelle (250 u, Durchschlag unbegrenzt, `I` 0,5) |
| `skyrend_blade` | `heavens_wound` – Himmelswunde | Drei Elementgeschosse im Fächer (20°) |

---

## 8. Synergien

ABYSS kopiert keine festen Waffenkombinationen anderer Spiele. Synergien entstehen aus Tags, Attributen und Pfadmechaniken:

| Synergie | Mechanik | Beispiel |
|---|---|---|
| **Tag-Boni** | Passive und Relikte mit tag-gebundenen Boni (Macht-Gruppe, `COMBAT_SYSTEM.md` 4.3) | „+20 % Schaden mit `melee`“ stärkt Schwert, Axt und Hybridklingen |
| **Evolutions-Attribut** | Partner-Attribut der Familie (4.2) | Axt + jedes `duration`-Passiv |
| **Statusketten** | Waffe baut Status auf, eine andere nutzt ihn | Karvaths Spalter (Blutung) + Kronensplitter (Krit-Blutung); Bannerbrecher (`armor_break`) + Pfahlwerfer |
| **Resonanz (Union)** | physische und magische Treffer abwechselnd (Kanon 8.4) | Schwert + Seelenfokus; Hybridklinge als gleichmäßiger Grundfluss |
| **Kampfgeist (Steel)** | schnelle Treffer füllen Kampfgeist | Dolch oder Doppelklingen als „Kampfgeist-Motor“ neben einem langsamen Hammer |
| **Mana (Arcane)** | magische Waffentreffer +1 Mana | Zauberstab versorgt manahungrige Zauber |
| **Mischung (Weaponmaster)** | Bonus für verschiedene Familien | Regel in `CLASS_SYSTEM.md` |
| **Verderbnis** | `synergy_tags` der Verbesserungen | Broken Oath (`weapon`, `physical_weapon`, `magic_weapon`, `hybrid_weapon`), Bloodlust (`status_bleed`), Abyss Gaze (`crit`) |

Neue Tags sind für dieses Dokument **nicht** nötig; alle verwendeten Tags stammen aus Kanon 8.11.

---

## 9. Freischaltung (grob)

Details, Kosten und Bedingungen: `PROGRESSION_SYSTEM.md` (Kanon 10.2: Waffen über Lichtscherben und Bedingungen).

| Stufe | Inhalt (Vorschlag) |
|---|---|
| **Von Beginn an im Pool** | `ashen_longsword`, `woodcutters_grief`, `veyrwald_pike`, `pyrrhen_forgehammer`, `yew_huntbow` (Steel/Union-Nahkampf); `cinder_staff`, `shadow_rod`, `chaos_shard_focus`, `soulcatcher` (Arcane/Union); `tristorm_blade` (Union) |
| **Mit der Klasse** | Wird eine Klasse freigeschaltet, kommt ihre Startwaffe in den Pool (z. B. Knight → `ysmar_wardshield`, Assassin → `rat_fang`). |
| **Lichtscherben** | übrige Standardwaffen (`base_weight` 100); Varianten (70) nach einer einfachen Bedingung (z. B. „Gewinne einen Run mit einer Waffe der Familie“) |
| **Bedingungen** | Meisterwaffen (45) über Herausforderungen derselben Familie (z. B. „Erreiche mit einer Axt eine Evolution“) |

**Angebot im Run (Richtung, entschieden – Q14, DR C15):** Neue Waffen werden nur angeboten, wenn ein Waffen-Slot frei ist und Pfad- sowie Schulfilter erfüllt sind. Das Angebotsgewicht ist **`base_weight`** der Waffe (100 / 70 / 45), multipliziert mit den Faktoren aus `PROGRESSION_SYSTEM.md` 2.5.4 (z. B. Leitfamilie ×2, Weaponmaster-Regel `class_weight_rule`, DR C25). Es gibt **keine** Waffenseltenheit nach Kanon 8.9: keine Seltenheitsfarbe, kein Wurf über `luck` (Annahme; endgültig PROGRESSION). Stufen und Evolutionen bereits vorhandener Waffen haben ebenfalls keine Seltenheit.

---

## 10. Datenmodell einer Waffe

Das Schema legt `TECHNICAL_ARCHITECTURE.md` fest; fachlich nötig sind diese Felder. Angriffe bestehen aus Effekt-Bausteinen nach `COMBAT_SYSTEM.md` Abschnitt 12.

| Feld | Bedeutung |
|---|---|
| `id` | Waffen-ID (`snake_case`, z. B. `ashen_longsword`) |
| `family` | Familien-ID (Kanon 8.14) |
| `category` | `physical` \| `magical` \| `hybrid` (aus der Familie abgeleitet, zur Validierung gespeichert) |
| `school` | Magieschule oder leer (physisch) |
| `base_weight` | Angebotsgewicht: 100 (Standard), 70 (Variante), 45 (Meisterwaffe). Ersetzt das frühere Feld `rarity` (entschieden – Q14, DR C15; W1 abgelehnt). Keine Anzeige, keine Seltenheitsfarbe. |
| `complexity` | optional, 1–3 (1 = Standard, 2 = Variante, 3 = Meisterwaffe); nur für Hinweise in UI und Einsteiger-Gewichtung (PROGRESSION), keine Machtwirkung |
| `allowed_paths` | aus Familie und Schule abgeleitet; Validierungstest prüft gegen Kanon 8.14 und 8.2.5 |
| `name_key`, `description_key`, `flavor_key` | Lokalisierungsschlüssel |
| `tags` | Kanon-Tags (Objektart, Kategorie, Familie, Form, Schadensart, Schule, Status) |
| `synergy_tags` | für Verderbnis-Angebote und Upgrade-Gewichtung |
| `cooldown` | Abklingzeit Stufe 1 |
| `targeting` | `{ mode, acquire_range, no_target, target_priority? }` (`target_priority`: `COMBAT_SYSTEM.md` 12.5) |
| `allowed_elements` | optional; Teilmenge von `[fire, frost, lightning]`, auf die `element_cycle` bzw. `element_mode` beschränkt ist (z. B. Magic Swordsman `[fire, lightning]`) |
| `element_mode` | optional: `fixed` (Standard: Element der Waffe) \| `cycle` (Wechsel je Hieb, `element_cycle`) \| `follow_spell` (letzter Zauber mit Element, z. B. `changeling_edge`) \| `class_state` (Element folgt einem Klassenzustand, z. B. Leitelement des Elementalist) |
| `hit_class` | abgeleitet aus `category`: `physical` / `magical` / `hybrid` (Trefferklasse, `COMBAT_SYSTEM.md` 10); wird an Kind-Bausteine vererbt |
| `attack` | Liste von Effekt-Bausteinen inkl. `damage { base, components }`, `statuses`, `knockback`, `stagger_power`, Formmaße, `pierce`, `max_targets`, `children` |
| `element_cycle` | optional, z. B. `[fire, frost, lightning]` |
| `crit_chance_bonus`, `crit_damage_bonus` | Quellenboni |
| `amount_mode`, `amount_efficiency` | Verhalten zusätzlicher Instanzen |
| `equip_modifiers` | Werte, solange ausgerüstet (z. B. Schild `armor` +8), mit `bonus_group` falls Schaden |
| `costs` | z. B. Blutklinge: `{ resource: health, amount: 0.01, of: max_health, min_health: 1 }` |
| `levels` | Stufen 2–5: Liste von Änderungen (Schadensprozent, Abklingzeit, Merkmal A/B als Baustein-Änderungen) |
| `evolution` | `{ id, name_key, partner_attribute, evolution_factor: 1.3, changes }` |
| `vfx_key`, `sfx_key`, `shake_class`, `icon_key` | Darstellung (Art, Audio) |
| `unlock` | Freischaltbedingung (Progression) |
| `start_pool` | `true`, wenn von Beginn an im Pool |

### 10.1 Allgemeine Waffenparameter für Klassenmerkmale (neu, DR C01)

Klassenmerkmale und Spezialisierungen dürfen auf Waffen **nur** diese Parameter setzen; alle anderen Werte bleiben die der Waffe:

| Parameter | Gilt für | Beispiel |
|---|---|---|
| `allowed_elements` | Waffen mit Element (`elemental_blade`, Elementar-`staff`, Elementar-`arcane_focus`); **ein** Element = feste Elementvorgabe (Schadensart und Status der Waffe wechseln mit) | Magic Swordsman `[fire, lightning]`, Spellguard `[frost, lightning]`, Storm Knight `[lightning]`, Elementalist `[<Leitelement>]` |
| `element_mode` | dieselben | `cycle` / `fixed` / `follow_spell`; `class_state` reserviert (Elementalist nutzt stattdessen `allowed_elements` mit einem Element) |
| `target_priority` | alle Waffen | Duelist `class_target`, Arcane Duelist `highest_health` (300 u) |

Weitere Klassenwirkungen (Runen am Einschlag, Paladin-Licht, Runen als eigene Runen) sind Effekte des Klassenmerkmals mit Auslöser (`on_hit` usw.), keine Waffenänderung. Ein Datentest prüft, dass Klassendaten keine anderen Waffenfelder überschreiben.

**Validierungsregeln (Datentest):** eindeutige IDs – **global eindeutig** über alle Inhaltsobjekte (Kanon 8.1, DR C09); Familie existiert; Kategorie passt zur Familie; Schule nur bei magisch/hybrid und für die Pfade erlaubt; physische Waffen nur mit physischen Status; Hybridanteile summieren sich auf 1,0; Abklingzeit ≥ 0,15; Stufen 2–5 vollständig; ST-DPS Stufe 1 im Korridor (3.1), berechnet von einem Testskript.

---

## 11. MVP-Auswahl

Kanon 11: je Pfad 4–5 Waffen.

| Pfad | Waffen |
|---|---|
| Way of Steel | `ashen_longsword` (Start Warrior), `woodcutters_grief`, `veyrwald_pike`, `pyrrhen_forgehammer`, `yew_huntbow` |
| Arcane Power | `cinder_staff` (Start Elementalist), `rimefrost_staff`, `shadow_rod`, `chaos_shard_focus`, `soulcatcher` |
| Union | `tristorm_blade` (Start Magic Swordsman), `ashen_longsword`, `shadow_rod`, `chaos_shard_focus`, `warden_runeblade` |

Diese Auswahl deckt alle Bausteinarten des Kampfkerns ab: `arc`, `thrust`, `aoe`, `projectile`, `orbit`, `trap`, Hybridschaden und Elementwechsel. **Startwaffen entschieden (DR C01, 1.4):** `ashen_longsword` (Warrior), `cinder_staff` (Elementalist, Leitelement über das Klassenmerkmal), `tristorm_blade` mit `allowed_elements: [fire, lightning]` (Magic Swordsman).

- Die erste spielbare Version ist der MVP aus `GAME_DESIGN.md` 11 (entschieden – Q21 a); die 11 MVP-Waffen werden in Milestone 2 umgesetzt. Die Vollversion umfasst **57 Waffen**, drei je Familie (entschieden – Q21 d).

---

## 12. Testkriterien

- **Datenvalidierung:** alle Regeln aus Abschnitt 10.
- **Pfad- und Schulfilter:** Steel bekommt keine magische/hybride Waffe; Arcane keine physische; Union keine Bögen, Armbrüste, Stäbe, Katalysatoren und keine `bone_wand`.
- **Stufen:** Stufenfaktoren 1,00 / 1,25 / 1,25 / 1,55 / 1,85; Abklingzeit ab Stufe 4 ×0,9; Max. Stufe 5.
- **Evolution:** wird nur bei Stufe 5 und vorhandenem Partner-Passiv angeboten; erscheint in der nächsten Auswahl garantiert; belegt denselben Slot; ändert Kategorie und Schule nicht.
- **Evolutionspartner im Pool (Abschnitt 4.2):** für jede Waffe im aktiven Pool wird geprüft, ob ihr Partner-Attribut von mindestens einem Passiv im aktiven Passivpool verändert wird; sonst wird die Evolution ohne Fehler nicht angeboten (Debug-Hinweis). MVP: `chaos_shard_focus` und `soulcatcher` bieten keine Evolution an, `woodcutters_grief` über `lingering`.
- **Angebotsgewicht:** `luck` verändert `base_weight` nicht; Waffenangebote sind unabhängig vom Glückswert.
- **Slots:** 3 Standard, Weaponmaster 4, Broken Oath +1; kein Ablegen im Run.
- **Verhalten:** jede Familie erzeugt ihre eigene Angriffsform (Snapshot-Tests der erzeugten Bausteine); Zusatzinstanzen aus `amount` mit korrektem `amount_efficiency`.
- **Blutklinge:** Kosten senken nie unter 1 Leben; Heilung respektiert Sekunden-Deckel und Heilmultiplikator.
- **Zielverhalten:** `nearest` und `random` warten ohne Ziel; `facing`, `cursor`, `around` greifen immer an; `random` ist mit Seed reproduzierbar.
- **Balancing-Simulation:** ST-DPS Stufe 1 und Stufe 5 jeder Waffe gegen den Korridor; Referenzkurve 3.2 mit Toleranz ±15 %.
- **`base_weight`:** jede Waffe hat 100, 70 oder 45; je Familie genau eine Waffe je Wert; kein Feld `rarity` (Q14).
- **Startwaffen (1.4):** 28 Einträge, jede ID existiert, Familie und Schule passen zum Pfad der Klasse; Klassendaten setzen nur Parameter aus 10.1.
- **Allgemeine Parameter:** `allowed_elements` beschränkt den Elementwechsel (Magic Swordsman nie `frost`); `target_priority` wählt ein Vorrangziel, sonst Standardziel.
- **Stagger:** `pyrrhen_forgehammer` Stufe 3 erreicht die Nachweiswerte aus `COMBAT_SYSTEM.md` 7.6.
- **Globale ID-Eindeutigkeit:** keine Waffen- oder Evolutions-ID kommt als Passiv, Fähigkeit, Relikt, Klassenmerkmal oder Funkenbaum-Knoten vor (Kanon 8.1; bekannter Fall `soul_lantern`, 13).

---

## 13. Annahmen über andere Systeme

| System | Annahme |
|---|---|
| `CLASS_SYSTEM.md` | Startwaffen der Klassen sind die IDs aus 1.4 (entschieden – DR C01; Arbeits-IDs entfallen). Sonderverhalten (Leitelement, Runen, Zielvorrang) liegt im Klassenmerkmal und nutzt nur die Parameter aus 10.1. Weaponmaster-Bonus für gemischte Familien wird dort geregelt. Union-Klassen starten mit Waffe **und** Schulfähigkeit (Kanon 8.2.5). |
| `PROGRESSION_SYSTEM.md` | Der Passiv-Pool enthält für **jedes Partner-Attribut** (4.2) mindestens ein Passiv: `crit_chance`, `crit_damage`, `area`, `move_speed`, `duration`, `attack_speed`, `health_regen`, `max_health`, `armor`, `projectile_speed`, `damage`, `amount`, `resource_gain`, `life_steal`, `cooldown_reduction`. Angebotsgewicht über **`base_weight`** (100 / 70 / 45) statt Waffenseltenheit (Q14, DR C15; Hinweis in PROGRESSION 2.5.4); **`luck` wirkt nicht auf `base_weight`** (Annahme, Abschlussrunde; `luck` verschiebt laut PROGRESSION nur Seltenheitswürfe für Upgrades und Relikte sowie Dropchancen). Im MVP-Passivpool (PROGRESSION 12) fehlen `amount` und `resource_gain`; die betroffenen Evolutionen werden im MVP nicht angeboten (4.2). Evolutionen als garantierte Option in Level-up-Auswahl oder Elite-Truhe. |
| `MAGIC_SYSTEM.md` | Waffen und Zauber teilen Effekt-Bausteine (Namen: `COMBAT_SYSTEM.md` 12.2); Waffen machen etwa 70–75 % des Referenzschadens aus, Fähigkeiten den Rest (3.2). Chaos-Statusliste und Elementreaktionen gelten auch für Waffentreffer. `changeling_edge` braucht das Event „Zauber mit Element gewirkt“. **ID-Kollision `soul_lantern` (DR C09):** Die Waffe behält die ID; das gleichnamige Passiv in MAGIC wird umbenannt (Vorschlag `soul_beacon`, Auftrag an magic-ability-specialist). Angriffe magischer und hybrider Waffen sind aktive Magie, aber keine Zauber (DR C18). |
| `ENEMY_BOSS_DESIGN.md` | `swarm`-Leben 10 bei 0:00 und ≤ ~20 bei 2:00; Gegnerprojektile mit `destructible` für Schildbarrieren und `blocked_by_obstacles` (Q20 a); Gegnerrüstung gegen alle Schadensarten (Q20 b); `knockback_resist` je Rolle; Stagger-Schwellen passend zur Skala in `COMBAT_SYSTEM.md` 7.6 (DR C06). |
| `ART_DIRECTION.md` / `AUDIO_DESIGN.md` | Eigene Waffengrafiken und Klänge je Waffe (`vfx_key`, `sfx_key`, `icon_key`); Evolutionen mit sichtbar veränderter Optik derselben Grundform. |
| `TECHNICAL_ARCHITECTURE.md` | Waffendaten als typisierte Datendateien mit Validierung; ID-Präfix `weapon:` für Waffen, `weapon_family:` für Familien. |

---

## 14. Kanon-Änderungsvorschläge

An den Project Director zur Weitergabe an den Game Designer (Kanon 8.17). **Ergebnis (DR 3.3, Stand 2026-12-02):** W1 **abgelehnt** (DR C15, Q14: keine Waffenseltenheit, stattdessen `base_weight`); W2 angenommen (Kanon 8.14); W3 angenommen als „ID **oder** Attribut“ (Kanon 8.7, DR C17); W4 angenommen (Kanon 8.4); W5 zurückgestellt (`evolution_catalyst` reserviert, DECISIONS 4). Die Tabelle bleibt als Begründung erhalten.

| # | Fundstelle | Problem | Vorschlag |
|---|---|---|---|
| W1 | Kanon 8.9 | Seltenheit ist für „Upgrades, Relikte“ definiert; Waffenstufen haben keine. Offen ist, ob eine **Waffe als Ganzes** eine Seltenheit hat. | Ergänzen: „Waffen haben eine feste Seltenheit, die nur ihr Angebotsgewicht bestimmt, nicht ihre Stärke. Waffenstufen bleiben ohne Seltenheit.“ |
| W2 | Kanon 8.14 / 8.2.5 | Union darf `wand` nutzen, aber keine Nekromantie; eine nekrotische Waffe wäre widersprüchlich. | Regel ergänzen: „Eine magische oder hybride Waffe ist nur für Pfade verfügbar, die ihre Schule nutzen dürfen.“ |
| W3 | Kanon 8.7 Evolution | „Partner (Passiv oder Relikt)“ ist offen formuliert. | Bestätigen, dass der Partner über ein **Attribut** (beliebiges Passiv, das es verändert) bestimmt wird (4.2). |
| W4 | Kanon 8.4 Blutmagie | Unklar, ob **Waffen** Schulressourcen (Leben) kosten dürfen. | Bestätigen: Hybridwaffen der Blutmagie dürfen Leben kosten (nie unter 1). |
| W5 | Kanon 8.11 Tags | Relikte als Evolutionspartner brauchen eine Kennzeichnung. | Optional Thema-Tag `evolution_catalyst` aufnehmen, sobald Relikte als Partner gewünscht sind. Bis dahin nur Passive als Partner. |

Neue Tags der Kategorien „Waffenfamilie“ und „Form“ werden **nicht** benötigt.

---

## 15. Offene Fragen

**Stand 2026-12-02: keine offene Frage.** Die Tabelle bleibt als Nachweis.

| # | Frage | Ergebnis |
|---|---|---|
| WQ1 | Sind **drei Waffen pro Familie** (57 insgesamt) für das volle Spiel richtig? | **Entschieden – siehe DECISIONS Q21 (d):** drei je Familie, 57 Waffen; MVP nutzt 11 |
| WQ2 | Soll die Seltenheit einer Waffe **nur** das Angebotsgewicht bestimmen (siehe W1)? | **Entschieden – siehe DECISIONS Q14 / DR C15:** keine sichtbare Waffenseltenheit; Angebotsgewicht über `base_weight` 100 / 70 / 45 |
| WQ3 | Speere mit `cursor` statt `facing`? | **Entschieden – DECISIONS 4:** `cursor` |
| WQ4 | Darf ein Schild als Waffe dauerhaft **Rüstung** geben (`equip_modifiers`)? | **Entschieden – DECISIONS 4:** ja, +8 bis +12 |
| WQ5 | Element der Elementarklinge **pro Hieb** oder im Zeittakt wechseln? | **Entschieden – DECISIONS 4:** pro Hieb (eingeschränkt durch `allowed_elements`) |
| WQ6 | Evolution mit Passiv **beliebiger** Stufe oder erst ab Passivstufe 3? | **Entschieden – DECISIONS 4:** beliebige Stufe |
| WQ7 | Sollen Nahkampfwaffen mit `facing` auch ohne Gegner schwingen? | **Entschieden – DECISIONS 4:** schwingen |

---

## 16. Änderungsprotokoll

| Datum | Änderung | Grund |
|---|---|---|
| 2026-12-02 | Status „Entscheidungen eingearbeitet“; „px“ → Welteinheiten `u` | DR C05, Kanon 8.1 |
| 2026-12-02 | Spalte „Seltenheit“ in allen 19 Waffentabellen durch `base_weight` ersetzt (`common` → 100, `rare` → 70, `epic` → 45); Feld `rarity` → `base_weight`, optional `complexity`; Abschnitte 3.1 und 9 angepasst | Q14, DR C15 (W1 abgelehnt) |
| 2026-12-02 | Neu 1.4: Startwaffe je Klasse (28 Klassen, echte IDs, identisch mit CLASS 3.3); neu 10.1: allgemeine Parameter `allowed_elements`, `element_mode`, `target_priority`; Feld `hit_class` | DR C01, Kanon 8.14 |
| 2026-12-02 | `stagger_power`: Hammer 15 → 200, `headstone_maul` 25 → 200, `mausoleum_maul` 40 → 200, Schild neu 280 (neue Skala, deterministische Punkte) | DR C06, `COMBAT_SYSTEM.md` 7.6 |
| 2026-12-02 | Evolution: Partner ID oder Attribut, Angebot auch in Elite-Truhe, `evolution_catalyst` reserviert | DR C17, Kanon 8.7, W3/W5 |
| 2026-12-02 | ID-Kollision `soul_lantern` dokumentiert (Waffe behält ID, Passiv wird umbenannt); globale ID-Eindeutigkeit im Datentest | DR C09 |
| 2026-12-02 | Kanon-Vorschläge W1–W5 mit Ergebnis, offene Fragen WQ1–WQ7 als entschieden markiert; Testkriterien und Annahmen ergänzt (Q20, Q21) | DR 3.3, DECISIONS 2/4 |
| 2026-12-04 | Abschlussrunde: Bogen-Partner `projectile_speed` (z. B. `driving_wind`); Evolutionen im MVP ohne passendes Passiv nicht angeboten (`chaos_shard_focus`, `soulcatcher`); Datentest Evolutionspartner; Annahme `luck` wirkt nicht auf `base_weight` | Abschlussrunde (project-director) |
| 2026-12-06 | 4.2 „Angebot“: mit PROGRESSION 2.5.5 abgeglichen – höchstens 1 Evolution pro Auswahl (`max_evolutions_per_offer`), Reihenfolge nach Erwerb (Waffe oder Fähigkeit) | Widerspruch PROGRESSION 2.5.5 (2) ↔ WEAPON 4.2 (1); Entscheidung game-designer |
