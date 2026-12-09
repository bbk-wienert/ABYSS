# Progressionssystem

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Fortschritt innerhalb eines Runs und über viele Runs hinweg. Besitzer: **roguelite-progression-specialist**.

Dieses Dokument baut auf dem Kanon in `GAME_DESIGN.md` (Abschnitt 8) und auf `CORRUPTION_SYSTEM.md` auf. Begriffe, IDs, Attribute, Seltenheiten, Währungen, Slots und Tags stammen von dort. Bei einem Widerspruch gilt der Kanon.

Kennzeichnungen:
- **Startwert** – Zahl als Ausgangspunkt für das Balancing. Sie wird in den Datendateien gepflegt, nie im Code.
- **Vorschlag** – Erfindung dieses Dokuments, die mit dem Game Designer oder dem Projektinhaber abzustimmen ist.
- **Annahme** – Erwartung an ein anderes System; gesammelt in Abschnitt 14.
- **Entschieden** – durch den Projektinhaber bestätigt oder als Standardentscheidung festgelegt; Verweis auf `DECISIONS.md` (Qxx, Zx, Abschnitt 4) oder `DESIGN_REVIEW.md` (Cxx). Grundlage dieser Fassung: `DECISIONS.md` Abschnitte 2, 4, 5 und 7, `DESIGN_REVIEW.md` Abschnitte 3 und 5, Kanon inkl. 8.18.

Abkürzungen: **LS** = Lichtscherben (`lightshards`), **FK** = Funkenkerne (`spark_cores`).

Abgrenzung: Welche Waffen, Zauber, Techniken, Klassenfähigkeiten und Spezialisierungen es gibt, legen `WEAPON_SYSTEM.md`, `MAGIC_SYSTEM.md` und `CLASS_SYSTEM.md` fest. Dieses Dokument regelt, **wie** diese Inhalte angeboten, freigeschaltet und gespeichert werden. Die Darstellung aller Dialoge und Bildschirme regelt `UI_UX_GUIDELINES.md`.

---

## Inhalt

1. Grundsätze
2. Run-Progression
3. Passive Upgrades
4. Relikte
5. Meta-Progression
6. Achievements
7. Geheimnisse
8. Endgame
9. Ökonomie
10. Speicherstand
11. Datenmodell (Felder)
12. MVP-Umfang
13. Testkriterien
14. Annahmen über andere Systeme
15. Kanon-Änderungsvorschläge
16. Offene Fragen

---

## 1. Grundsätze

1. **Strikte Trennung.** Run-Progression (XP, Level, Upgrades, Relikte, Spezialisierung, Verderbnis) wird am Run-Ende verworfen. Meta-Progression (Währungen, Freischaltungen, Funkenbaum, Meisterschaft, Achievements, Statistik) wird gespeichert.
2. **Möglichkeiten vor Grundwerten.** Meta-Progression erweitert vor allem den Pool und die Auswahl. Grundwerte steigen über den Funkenbaum insgesamt um höchstens **≈ +35 % effektive Stärke** (Kanon 9.6). Jeder Funkenbaum-Knoten hat einen ausgewiesenen Stärkebeitrag (5.2).
3. **Können bleibt entscheidend.** Kein Meta-Inhalt ersetzt Ausweichen, Positionieren oder Build-Entscheidungen. Alle Funkenbaum-Knoten lassen sich abschalten (Herausforderung aus eigenem Antrieb).
4. **Jeder Run zählt.** Auch ein verlorener Run nach 3 Minuten bringt LS, Meisterschaft und Statistik-Fortschritt (Säule 5).
5. **Alles ist Daten.** XP-Kurve, Gewichte, Kosten, Bedingungen, Belohnungen stehen in Datendateien. Bedingungen sind immer `Typ + Parameter` (5.3).
6. **Deterministisch testbar.** Jede Zufallsentscheidung nutzt einen injizierbaren, geseedeten Zufallsgenerator. Für Angebote gibt es einen eigenen Zufallsstrom (`offer_rng`), damit Kampf-Zufall die Angebote nicht verschiebt.
7. **Kein Shop im Run.** Es gibt keine Währung, die im Run ausgegeben wird (Kanon 8.10).

---

## 2. Run-Progression

### 2.1 Essenz und Pickups

| Pickup | ID | Wert / Wirkung (Startwert) | Quelle |
|---|---|---|---|
| Essenzkugel klein | `essence_orb` (Größe `small`) | 1 Essenz (Grundwert, 2.3.1) | `swarm`, Boss-Adds |
| Essenzkugel mittel | `essence_orb` (Größe `medium`) | 2 Essenz (Grundwert, 2.3.1) | `ranged`, `charger`, `support`, `brute` (2 Stück) |
| Essenzkugel groß | `essence_orb` (Größe `large`) | 10 Essenz (Grundwert, 2.3.1) | Elites, Abgrundbote, Regionswächter |
| Lichtscherbe | `lightshard` | 1 LS × Regionsfaktor (gerundet, mind. 1) | 2 % pro normalem Kill; Elite 5 Stück; Regionswächter 15 Stück |
| Heilphiole | `heal_vial` | heilt 25 % max. Leben (Kanon) | 0,4 % pro Kill, mind. 20 s Abstand zwischen zwei Phiolen |
| Funkensog | `spark_lure` | zieht alle Essenz und Pickups auf dem Bildschirm an | 0,1 % pro Kill, höchstens 1 pro 60 s |

- **Essenz wird sofort zu XP:** `xp_gained = essence × (1 + xp_gain)`. Die Obergrenze von `xp_gain` ist +100 % (Kanon 8.3). Ruhelose Tote (`restless_dead`, +35 %) wirkt über `xp_gain` und unterliegt derselben Grenze.
- **Dropchancen und Glück:** Dropchancen von `lightshard`, `heal_vial` und `spark_lure` werden mit `(1 + luck / 200)` multipliziert (bei Glück 100 also ×1,5).
- **Regionsfaktor für LS-Pickups:** R1 1,0 · R2 1,2 · R3 1,4 · R4 1,6 · R5 1,8 · R6 2,0.
- **Zusammenführung (Performance):** Liegen mehr als 150 Essenzkugeln in der Welt, verschmilzt jede neue Kugel mit der nächstgelegenen Kugel im Umkreis von 200 u. Die Kugel trägt die Summe. Die Größe ist nur Darstellung: Summe < 2 klein, 2 bis < 10 mittel, ab 10 groß. Essenz geht nie verloren.
- **Ernte bei Sieg:** 10 s lang werden alle Pickups automatisch eingesammelt (Kanon 7.2).
- **Magnet (Sammelradius und Flug; entschieden 2026-12-06, game-designer):** Startwerte als Daten (`magnet`):

| Wert | Startwert | Begründung |
|---|---|---|
| Sammelradius | 60 u je 1,00 `pickup_radius` (Kanon 8.3; Obergrenze 4,00 = 240 u) | Kanon |
| Starttempo | 250 u/s | über dem Grundtempo des Spielers (200 u/s): Die Kugel springt sichtbar auf den Spieler zu, auch wenn er wegläuft |
| Beschleunigung | 1 500 u/s² | Höchsttempo nach ≈ 0,43 s. Grundradius: ≈ 0,13 s im Stand, ≈ 0,21 s bei Flucht mit 200 u/s, ≈ 0,29 s mit 320 u/s. Radius 240 u: ≈ 0,41 s |
| Höchsttempo | 900 u/s | über dem höchsten Lauftempo (200 × 1,6 = 320 u/s) und über dem Dash (800 u/s): Keine angezogene Kugel lässt sich abhängen. Funkensog vom Bildrand: ≈ 1,2 s (seitlich, 960 u) bis ≈ 1,4 s (Ecke, ≈ 1 100 u) – sichtbarer Sog ohne Wartezeit |
| Einsammeldistanz | 16 u (Mitte zu Mitte) | knapp unter dem Kollisionsradius des Spielers (18 u): Die Kugel verschwindet in der Figur, nicht davor |

**Magnet-Regeln:** Eine angezogene Kugel bleibt angezogen, bis sie eingesammelt ist, auch wenn der Spieler den Radius verlässt. Sie fliegt in jedem Bild direkt auf die aktuelle Spielerposition (kein Kreisen). Sie gilt als eingesammelt, sobald der Abstand ≤ 16 u ist **oder** der Schritt dieses Bildes die Einsammeldistanz erreicht (kein Überschießen bei großem `dt`, `maxStep` 0,1 s laut `TECHNICAL_ARCHITECTURE.md`). Der Flug läuft in Spielzeit (steht bei Pause und Hit-Stop). Funkensog und Ernte bei Sieg ziehen mit denselben Flugwerten an.

- **Zuständigkeit (entschieden – DR C11):** Die Essenzmengen je Kugelgröße und je Rolle sowie das Essenz-Budget legt **dieses Dokument** fest (2.3). `ENEMY_BOSS_DESIGN.md` weist jedem Gegner nur eine Größenklasse oder eine Liste von Größen zu (`essence_drop`) und stimmt die Spawnraten so ab, dass das Budget ±15 % trifft.
- Längenangaben in diesem Dokument sind Welteinheiten (px = u, Kanon 8.1).

### 2.2 XP-Formel

**Formel** (Parameter in den Daten):

```
xp_to_next(L) = round( a + b·(L − 1) + c·(L − 1)² )
Startwerte: a = 5, b = 5, c = 0,15
```

- Überschüssige XP werden ins nächste Level übertragen. Mehrere Level-ups auf einmal sind möglich (siehe 2.4).
- Es gibt **kein Maximallevel**. Die Formel gilt unbegrenzt.
- Die Kurve ist in **allen Regionen gleich**. Unterschiede im Tempo entstehen nur durch das Essenz-Angebot.

**Kontrolltabelle** (Ziel-Zeitpunkte aus Kanon 9.2 fett):

| Level | XP bis nächstes | XP gesamt bis Level erreicht | Ziel-Zeitpunkt |
|---|---|---|---|
| 1 | 5 | 0 | 0:00 |
| 2 | 10 | 5 | ≤ 0:10 |
| 3 | 16 | 15 | |
| 4 | 21 | 31 | |
| **5** | 27 | **52** | **1:00** |
| 6 | 34 | 79 | |
| 7 | 40 | 113 | |
| 8 | 47 | 153 | |
| 9 | 55 | 200 | |
| **10** | 62 | **255** | **2:30** |
| 11 | 70 | 317 | |
| 12 | 78 | 387 | |
| 13 | 87 | 465 | |
| 14 | 95 | 552 | |
| **15** | 104 | **647** | **4:00** (Spezialisierung) |
| 16 | 114 | 751 | |
| 17 | 123 | 865 | |
| 18 | 133 | 988 | |
| 19 | 144 | 1121 | |
| **20** | 154 | **1265** | **5:45** |
| 21 | 165 | 1419 | |
| 22 | 176 | 1584 | |
| 23 | 188 | 1760 | |
| 24 | 199 | 1948 | |
| **25** | 211 | **2147** | **7:15** |
| 26 | 224 | 2358 | |
| 27 | 236 | 2582 | |
| 28 | 249 | 2818 | |
| 29 | 263 | 3067 | |
| **30** | 276 | **3330** | **8:30** (Boss, Ziel 28–32) |
| 31 | 290 | 3606 | |
| 32 | 304 | 3896 | **9:00** (Abgrund-Boss, Ziel 30–34) |
| 33 | 319 | 4200 | |
| 34 | 333 | 4519 | |

### 2.3 Essenzmengen und Essenz-Budget (Schnittstelle zu `ENEMY_BOSS_DESIGN.md`; entschieden – DR C11)

Damit die Level-Kurve aus 2.2 die Ziele aus Kanon 9.2 trifft, legt dieses Dokument die **Essenzmengen** (2.3.1–2.3.3) und das **Budget** pro Minute (2.3.4, 2.3.5) verbindlich fest. `ENEMY_BOSS_DESIGN.md` liefert nur Größenklassen (`essence_drop`) und Spawnraten. Alle Werte sind Startwerte in den Daten.

#### 2.3.1 Essenz je Kugelgröße

| Größe | Grundwert (Essenz) |
|---|---|
| `small` | 1 |
| `medium` | 2 |
| `large` | 10 |

- Essenz und XP werden intern als **Dezimalzahl** geführt (wegen der Faktoren in 2.3.3). Angezeigt wird abgerundet.

#### 2.3.2 Essenz je Rolle (verbindlicher Standard für `essence_drop`)

| Rolle (Kanon 8.15) | `essence_drop` (Standard) | Essenz (Grundwert) | Zeitfaktor / Regionsfaktor (2.3.3) | im Budget |
|---|---|---|---|---|
| `swarm` (auch schnelle Variante) | `small` | 1 | ja / ja | ja |
| `ranged` | `medium` | 2 | ja / ja | ja |
| `charger` | `medium` | 2 | ja / ja | ja |
| `support` | `medium` | 2 | ja / ja | ja |
| `brute` | [`medium`, `medium`] | 4 | ja / ja | ja |
| `elite` | 4 × `large` | 40 | nein / nein | ja |
| `miniboss` (Regionswächter) | 12 × `large` | 120 | nein / nein | ja |
| `boss` | – (Sieg beendet den Run) | 0 | – | – |
| Boss-Adds (ENEMY E9) | `small` | 1 | ja / ja | nein |
| `abyss_herald` (Abgrundbote) | 4 × `large` | 40 | nein / nein | nein (Verderbnis-Bonus) |
| `revenant` (Wiedergänger) | doppelte Liste des Originals | 2 × Original | wie Original | nein (Verderbnis-Bonus) |

- ENEMY darf einzelnen Gegnern **innerhalb ihrer Rolle** eine andere Größe geben (z. B. ein besonders zäher `ranged` = `brute`-Liste), wenn das Budget ±15 % bleibt.
- Horde-Ereignisse (`encircle`) geben die normale Essenz ihrer Gegner und sind im Budget enthalten.
- Der Ersatzdrop eines Elites über der Truhen-Obergrenze (2.8: große Essenzkugel) kommt zu den 40 hinzu.

#### 2.3.3 Faktoren

| Faktor | ID (Daten) | Wert (Startwert) | gilt für |
|---|---|---|---|
| Zeitfaktor | `essence_time_mult` | 0:00–5:59 ×1,0 · 6:00–6:59 ×1,25 · ab 7:00 ×1,5 | normale Gegner und Adds (Zeitpunkt des Kills) |
| Regionsfaktor | `essence_region_mult` | 1 ÷ Dichte der Region: R1 1,0 · R2 0,91 · R3 0,83 · R4 0,77 · R5 0,71 · R6 0,67 | normale Gegner und Adds |
| Blutmond (R3) | Regionsereignis | ×1,3 für 40 s | alle Gegner; **gewollte Ausnahme** vom Budget (DR C11) |
| `xp_gain` | Attribut | +0 bis +100 % | Umrechnung Essenz → XP (2.1), nicht Teil des Budgets |

Begründung Zeitfaktor: Die Kills pro Minute steigen von Minute 1 bis Minute 8 nur etwa um das 2,5-Fache, das Budget um mehr als das 6-Fache. Der Rollenmix (mehr `brute`, `ranged`, `charger`) trägt einen Teil, der Zeitfaktor den Rest. So bleibt die Kugelgröße pro Gegner fest (lesbar), und ENEMY muss keine zeitabhängigen Drops pflegen.

#### 2.3.4 Budget Standard-Run (R1–R5)

Ein Referenz-Build (ohne `xp_gain`) sammelt pro Minute etwa folgende Essenz. Toleranz: ±15 %. Elites und Regionswächter sind enthalten.

| Minute | 0–1 | 1–2 | 2–3 | 3–4 | 4–5 | 5–6 | 6–7 | 7–8 | 8:00–8:30 |
|---|---|---|---|---|---|---|---|---|---|
| Soll-Essenz | 52 | 135 | 198 | 261 | 353 | 412 | 588 | 857 | 473 (= ~950/min) |
| davon Elites / Regionswächter | – | – | 40 | – | 120 | 40 | – | 80 (Paar) | – |
| Ø Essenz je Kill normaler Gegner (R1, Rollenmix ENEMY 8.6 × Zeitfaktor) | 1,00 | 1,13 | 1,25 | 1,61 | 1,68 | 1,73 | 2,16 | 2,72 | 2,72 |
| **Soll-Kills normaler Gegner (R1, Richtwert)** | ≈ 50 | ≈ 120 | ≈ 125 | ≈ 180 (inkl. Horde 42) | ≈ 140 | ≈ 215 | ≈ 270 | ≈ 285 | ≈ 175 (bis 8:15 plus Restgegner im Vorboten) |
| Level-up-Takt (ca.) | 12 s | 18 s | 18 s | 18 s | 21 s | 18 s | 15 s | 15 s | 15 s |

- Summe Soll-Kills bis 8:30: **≈ 1 550–1 650** normale Gegner (R1). In späteren Regionen steigt die Zahl mit der Dichte (Regionsfaktor gleicht aus).
- **Abgleich mit dem Wellenplan** (`ENEMY_BOSS_DESIGN.md` 8.5, Überschlag „Kills ≈ wirksame Spawnrate“): Alle Minuten liegen innerhalb ±15 %, **außer 3:00–4:00 (≈ +25 %)**. ENEMY senkt dort die Rate (III-a/III-b) oder weist einzelnen Gegnern `small` statt `medium` zu. Die Gesamtschätzung in ENEMY 8.5 (1 800–2 300 Kills) ist an die Soll-Kills anzugleichen. Der frühere Überschuss von +38 % in Minute 7–8 (DR C11) ist mit den neuen Mengen behoben.
- Das Budget gilt für **alle Regionen gleich**. Höhere Gegnerdichte (Kanon 9.6) wird über den Regionsfaktor ausgeglichen.
- Um 8:30 lösen sich normale Gegner in der Arena ohne Beute auf (ENEMY 6.1). Ab dem Bosskampf gibt es keine normalen Spawns mehr. Level-ups im Bosskampf sind selten und kommen nur aus Adds.

#### 2.3.5 Budget Abgrund (R6, Boss um 9:00)

Bis 8:00 gilt das Budget aus 2.3.4 unverändert (Q18a: Abgrund-Run ca. 12 Minuten; Zeitleiste ENEMY 8.7: Abschnitt V bis 8:45, zusätzliche Horde um 8:00, Vorbote 8:45).

| Minute | 0–8 | 8:00–9:00 |
|---|---|---|
| Soll-Essenz | wie 2.3.4 (kumuliert 2 856) | **1 040** (Level 30 → 32) |
| Ø Essenz je Kill normaler Gegner (Rollenmix V × 1,5 × 0,67) | wie 2.3.4 × 0,67 | 1,81 |
| Soll-Kills normaler Gegner | wie 2.3.4 × 1,5 | ≈ 575 (inkl. Horde 50 und Restgegner im Vorboten) |

- Ziel am Abgrund-Boss: **Level 32** um 9:00 (Toleranz 30–34). Die Level-Kurve (2.2) bleibt unverändert.

#### 2.3.6 Abnahme

- Simulation oder Playtest zeigt Level 15 bei 4:00 ± 0:20, Level 28–32 bei 8:30 (R1–R5) und Level 30–34 bei 9:00 (Abgrund).
- Gemessen wird die **eingesammelte** Essenz des Referenz-Builds. Blutmond, Abgrundbote und Wiedergänger werden für die Abnahme abgeschaltet.

### 2.4 Level-up-Ablauf

1. Essenz wird eingesammelt und als XP gutgeschrieben.
2. Erreicht die XP `xp_to_next`, steigt das Level, der Überschuss bleibt erhalten, und ein **Level-up-Eintrag** kommt in die Warteschlange. Ein Einsammeln kann mehrere Einträge erzeugen.
3. Sobald kein anderer Dialog offen ist, **pausiert** das Spiel (Kanon 2.4) und der erste Eintrag wird abgearbeitet:
   - Ist es **Level 15**, erscheint zuerst die **Spezialisierungswahl** (2.7), danach die normale Auswahl dieses Levels.
   - Sonst erscheint die **Upgrade-Auswahl** (2.5).
4. Der Spieler wählt eine Option, nutzt eine Auswahlhilfe (2.6) oder nimmt eine Ersatzbelohnung. Die Wahl wird sofort angewendet.
5. Ist die Warteschlange nicht leer, folgt direkt der nächste Dialog. Sonst läuft das Spiel weiter.
6. Anforderung an die UI: Eingaben werden in den ersten **0,4 s** eines Dialogs ignoriert (Schutz vor versehentlicher Wahl im Kampf).
7. Ein Level-up heilt **nicht** (Startwert). Effekte mit dem Auslöser `on_level_up` werden beim Abschluss jedes Eintrags ausgelöst.

Events (Namen legt `TECHNICAL_ARCHITECTURE.md` fest): Level-up erreicht, Angebot erstellt, Option gewählt, Auswahlhilfe genutzt, Spezialisierung gewählt.

### 2.5 Upgrade-Auswahl

#### 2.5.1 Anzahl der Optionen

- Standard: **3** Optionen.
- Hollow Crown (`hollow_crown`): +1. Abgrundkompass (`abyssal_compass`, verderbtes Relikt): −1.
- Untergrenze 2, Obergrenze 4.

#### 2.5.2 Kandidaten

Ein Kandidat ist ein **Upgrade** im Sinne des Kanons (8.7):

| Art | Bedingung |
|---|---|
| neue Waffe | Waffe freigeschaltet und im Pool aktiv (5.6), Pfadfilter erfüllt, freier Waffen-Slot |
| Stufe einer eigenen Waffe | Stufe < 5 |
| neue Fähigkeit (`auto`) | Fähigkeit freigeschaltet und aktiv, Pfadfilter erfüllt, freier Fähigkeits-Slot |
| Stufe einer eigenen Fähigkeit | Stufe < 5 |
| neues Passiv | Passiv im Pool, freier Passiv-Slot |
| Stufe eines eigenen Passivs | Stufe < Maximalstufe des Passivs |
| Stufe der Klassenfähigkeit | Stufe 2 ab Level 6, Stufe 3 ab Level 16 (Startwerte) |
| Stufe der Ultimate | Stufe 2 ab Level 10, Stufe 3 ab Level 20 (Startwerte) |
| klassenspezifisches Upgrade | laut `CLASS_SYSTEM.md`; nach der Spezialisierung aus dem Pool der Spezialisierung |
| Evolution | siehe 2.5.6 |

#### 2.5.3 Filter (harte Regeln)

Ein Kandidat wird entfernt, wenn eine dieser Regeln zutrifft:

1. **Pfadregel** (Kanon 8.2):
   - Steel: keine Kandidaten mit Tag `spell`, `summon`, gesetzter `school` oder Mana- bzw. Schulressourcen-Kosten. Nur physische Waffenfamilien. Nur Techniken als Fähigkeiten.
   - Arcane: keine physischen oder hybriden Waffenfamilien, keine Techniken, kein `physical`-Schaden.
   - Union: keine Familien `bow`, `crossbow`, `staff`, `summoning_catalyst`; keine Schulen `necromancy`, `corruption_magic`; keine `summon` und keine `companion` (bestätigt – DECISIONS Q13).
   - Geprüft werden nur `tags`, `school` und Kosten, **nie `synergy_tags`** (Kanon 8.2.1, 8.11; DR C09). Zusätzlich gilt das Datenfeld `paths`: Ein Kandidat wird nur Pfaden angeboten, die in `paths` stehen (z. B. magische Passive aus `MAGIC_SYSTEM.md` 13).
   - `corruption`-Schaden aus Verderbnis-Verbesserungen, Klassenreaktionen auf Pakte und verderbten Relikten ist für Steel erlaubt (Kanon 8.2.2; entschieden – DR C13).
2. **Klassenfilter:** Kandidaten mit `class_only` oder `specialization_only` nur für die passende Klasse bzw. Spezialisierung.
3. **Slot-Limit:** neue Waffen, Fähigkeiten, Passive nur bei freiem Slot (Kanon 8.8, inkl. Weaponmaster und Broken Oath).
4. **Maximalstufe** erreicht.
5. **Voraussetzungen** (`requires`) nicht erfüllt oder **Ausschlüsse** (`excludes`) verletzt.
6. **Mindestlevel** (`min_level`) nicht erreicht.
7. **Verbannt** (2.6) in diesem Run.
8. **Keine Duplikate** innerhalb eines Angebots.

#### 2.5.4 Gewichte

`Gewicht = base_weight × alle zutreffenden Faktoren` (Startwerte):

| Faktor | Wert | Bedingung |
|---|---|---|
| `base_weight` | Daten, Standard 100 | jeder Kandidat. Waffen: 100 / 70 / 45 laut `WEAPON_SYSTEM.md` (ersetzt die Waffenseltenheit; entschieden – DECISIONS Q14, DR C15) |
| Stufe eines eigenen Gegenstands | ×1,5 | Waffe, Fähigkeit, Passiv im Besitz |
| Zauberschule (Kanon 8.12) | ×3 / ×2 / ×0,5 | neuer Zauber der Primär- / Sekundär- / einer anderen pfad-erlaubten Schule |
| Leitwaffe der Klasse | ×2 | neue Waffe einer Leitwaffenfamilie der Klasse (Annahme A3). Entfällt, wenn die Klasse eine `class_weight_rule` für Waffen hat |
| Klassenregel (`class_weight_rule`) | laut Klassendaten (`CLASS_SYSTEM.md`) | ersetzt eine Standardregel dieser Tabelle für eine Klasse. **Weaponmaster:** keine Leitfamilien; eine neue Waffe einer Familie, die er **noch nicht ausgerüstet** hat, erhält ×2 (entschieden – DR C25, CLASS A-P5). Weitere Klassenregeln nur als Daten mit Bedingung und Faktor (Faktor 0,5–3) |
| Synergie | ×1,25 | mindestens ein Tag der Kategorien Schadensart, Schule, Form, Status oder Thema aus `tags` **oder** `synergy_tags` des Kandidaten stimmt mit einem `tag` eines Gegenstands im Build überein (nicht stapelnd; Kanon 8.11). Objektart-Tags in `synergy_tags` zählen ebenfalls (`spell`, `technique`, `summon`, `companion`), außer `class_ability` und `ultimate` (immer im Build) |
| Evolutionspartner | ×1,5 | Passiv ist Evolutionspartner einer eigenen, noch nicht entwickelten Waffe oder Fähigkeit |
| Spezialisierung frisch | ×1,5 | Upgrades der gewählten Spezialisierung in den 3 Level-ups nach der Wahl |
| Wiederholungsbremse | ×0,7 | Kandidat war im direkt vorherigen Angebot sichtbar und wurde nicht gewählt |

#### 2.5.5 Ziehung und Garantien

Die Ziehung erfolgt **ohne Zurücklegen** nach Gewicht. Dabei gelten diese Regeln, in dieser Reihenfolge:

1. **Evolution zuerst:** Ist eine Evolution bereit, belegt sie einen Platz. **Höchstens 1 Evolution pro Angebot** (Datenwert `max_evolutions_per_offer` = 1; entschieden 2026-12-06, game-designer, gleichlautend mit `WEAPON_SYSTEM.md` 4.2). Sind mehrere bereit, kommt die Evolution des **zuerst erworbenen** Gegenstands (Waffe oder Fähigkeit, Erwerbsreihenfolge) zuerst. Die übrigen bleiben garantiert und folgen in den nächsten Angeboten (Level-up oder Elite-Truhe). Begründung: Pro Angebot wird nur eine Option gewählt, eine zweite Evolution beschleunigt also nichts. Bei 3 Optionen verdrängt sie aber die einzige freie Wahl neben G2, und bei 2 Optionen (Abgrundkompass) füllte sie das ganze Angebot.
2. **Aufbaugarantie (G1):** Bis einschließlich Level 5 ist mindestens eine Option eine **neue Waffe oder Fähigkeit**, sofern ein solcher Kandidat existiert.
3. **Upgrade-Garantie (G2):** Besitzt der Spieler mindestens einen stufbaren Gegenstand, ist mindestens eine Option eine **Stufe eines eigenen Gegenstands** (inkl. Klassenfähigkeit und Ultimate).
4. **Waffen-Mitleidsregel (G3):** Wurde in den letzten 6 Angeboten keine neue Waffe gezeigt, obwohl ein Waffen-Slot frei war und Level < 15 ist, enthält das nächste Angebot eine neue Waffe.
5. **Vielfalt (G4):** Höchstens 2 Optionen derselben Art (Waffe / Fähigkeit / Passiv / klassenspezifisch). Ausnahme: Es gibt keine anderen Kandidaten.
6. Garantien werden erfüllt, indem der jeweilige Platz zuerst aus der passenden Teilmenge gezogen wird. Danach werden die übrigen Plätze aus allen restlichen Kandidaten gezogen.
7. **Zu wenige Kandidaten:** Reichen die Kandidaten nicht, werden die freien Plätze mit **Ersatzbelohnungen** gefüllt (Kanon 8.8): „25 % Leben heilen“ (`fallback_heal`) und „15 Lichtscherben“ (`fallback_shards`). Jede Ersatzbelohnung höchstens einmal pro Angebot. Die Auswahl stürzt nie ab und enthält nie leere Plätze.

#### 2.5.6 Evolutionen

- Bedingung (Kanon 8.7): Waffe oder Fähigkeit auf Stufe 5 **und** ihr Partner im Besitz. Partner ist eine bestimmte Passiv-ID **oder** ein Attribut (jedes Passiv aus 3.3, das dieses Attribut verändert; Stufe egal – DECISIONS Abschnitt 4, WEAPON WQ6). Relikte nur über den reservierten Thema-Tag `evolution_catalyst` (DR C17; Abschnitt 4 W5). Ausnahme: Relikt Funkenamboss (Stufe 4 genügt).
- Die Evolution erscheint als **garantierte Option** im nächsten Level-up-Angebot **oder** in der nächsten Elite-Truhe, je nachdem, was zuerst kommt.
- Wählt der Spieler sie nicht, bleibt sie garantiert, bis sie gewählt wird.
- Pro Angebot höchstens **eine** Evolution; mehrere bereite Evolutionen folgen nacheinander in Erwerbsreihenfolge (2.5.5 Regel 1).
- Evolutionen können nicht verbannt werden.
- Die erste Entdeckung einer Evolution wird im Codex gespeichert. Danach zeigt der Codex das Rezept (10.2).

#### 2.5.7 Seltenheit bei Passiven

Bei jedem **Passiv**-Kandidaten (neu oder Stufe) wird beim Erstellen des Angebots eine Seltenheit gewürfelt. Sie multipliziert den Wert der gewählten Stufe (Kanon 8.9):

| Seltenheit | Faktor |
|---|---|
| `common` | ×1,0 |
| `rare` | ×1,3 |
| `epic` | ×1,6 |
| `legendary` | ×2,0 |

- Erwartungswert bei Glück 0: ×1,14 pro Stufe.
- **Ganzzahlige Attribute** (`amount`, `revives`): Der Wert wird als Dezimalzahl aufsummiert. Wirksam ist der abgerundete Gesamtwert (z. B. 1,6 + 1,0 = 2,6 → +2). Kanon 8.9 (K4 angenommen, 8.18-12).
- Waffen- und Fähigkeitsstufen haben keine Seltenheit (Kanon).

#### 2.5.8 Glücksformel

Glück (`luck`, 0–100) verschiebt alle Seltenheitswürfe für Upgrades und Relikte:

```
w_common    = 65
w_rare      = 25 × (1 + L / 100)
w_epic      =  8 × (1 + 2·L / 100)
w_legendary =  2 × (1 + 3·L / 100)
L = min(150, luck + Quellenbonus)
```

Quellenbonus: Elite-Truhe +25, Relikt-Truhe +20 (2.8). Er darf die Attributgrenze von 100 überschreiten, aber nie 150.

| L | Gewöhnlich | Selten | Episch | Legendär |
|---|---|---|---|---|
| 0 | 65,0 % | 25,0 % | 8,0 % | 2,0 % |
| 25 | 58,2 % | 28,0 % | 10,7 % | 3,1 % |
| 50 | 52,6 % | 30,4 % | 13,0 % | 4,0 % |
| 100 | 44,2 % | 34,0 % | 16,3 % | 5,4 % |
| 150 | 38,1 % | 36,7 % | 18,8 % | 6,5 % |

`corrupted` wird nie gewürfelt (Kanon 8.9).

### 2.6 Auswahlhilfen: Neu würfeln, Verbannen, Überspringen

Ladungen pro Run kommen ausschließlich aus dem Funkenbaum (Startwert 0, max. je 3, Kanon 10.3). Sie gelten in Level-up-Angeboten, Elite-Truhen und Relikt-Truhen, **nicht** an Verderbnis-Altären und nicht bei der Spezialisierungswahl.

| Hilfe | ID | Wirkung |
|---|---|---|
| Neu würfeln | `reroll` | Alle Optionen außer Evolutionen werden neu gezogen. Die bisherigen Optionen erhalten für diese Ziehung Gewicht ×0,25. Garantien gelten erneut. |
| Verbannen | `banish` | Eine **neue** Option (nicht im Besitz, keine Evolution) wird für den Rest des Runs aus dem Pool entfernt, inklusive aller ihrer Stufen. Der Platz wird sofort neu gezogen. |
| Überspringen | `skip` | Das Angebot wird ohne Wahl geschlossen. Belohnung: +10 LS. Nützlich, um Slots für später frei zu halten. |

- Abgrundkompass sperrt `reroll` (4.4).
- Verbleibende Ladungen sind in der UI immer sichtbar.

### 2.7 Spezialisierungswahl (Level 15)

Entschieden – DECISIONS Q8 (Wahl im Run auf Level 15) und DR C22 (Dialog immer, A wählbar, B als Umriss); erste Spezialisierung mit der Klasse (Kanon 8.7, K6 angenommen).

- Beim Abarbeiten des Level-15-Eintrags erscheint der Dialog **vor** der normalen Auswahl (Kanon 8.7).
- Angeboten werden alle **freigeschalteten** Spezialisierungen der Klasse (Startwert: 2 pro Klasse). Gesperrte Spezialisierungen erscheinen als Umriss mit ihrer Freischaltbedingung (Motivation, keine Wahl möglich).
- Die erste Spezialisierung jeder Klasse ist mit der Klasse freigeschaltet (5.5). Es gibt also immer mindestens eine Option.
- Die Wahl ist **endgültig** für den Run. Kein Überspringen, kein Neu würfeln.
- Folgen: Klassenfähigkeit, Klassenmerkmal und klassenspezifischer Upgrade-Pool wechseln laut `CLASS_SYSTEM.md`. Bereits erreichte Stufen der Klassenfähigkeit bleiben erhalten und werden auf die Variante der Spezialisierung übertragen.
- Wird Level 15 erst im Bosskampf erreicht, findet die Wahl trotzdem statt.

### 2.8 Truhen und Belohnungen im Run

| Truhe | Quelle | Inhalt | Zusatz |
|---|---|---|---|
| Elite-Truhe (`chest_elite`) | jedes Elite | Upgrade-Auswahl (1 aus 3) mit Glück +25; G2 gilt; bereite Evolution hat Vorrang | Elite lässt 5 LS fallen (2.1) |
| Relikt-Truhe (`chest_relic`) | Regionswächter (garantiert); Elite mit Chance (s. u.) | Relikt (1 aus 3) mit Glück +20 | Regionswächter lässt 15 LS fallen (2.1) |
| Verderbte Truhe (`chest_corrupted`) | Abgrundbote | verderbtes Relikt (1 aus 2), 25 % Chance auf 1 FK (`CORRUPTION_SYSTEM.md` 9.1) | – |

Truhen-IDs: Kanon 8.10 (K2 angenommen, 8.18-13); `chest` ist der Oberbegriff.

Regeln:
- **Elite → Relikt-Truhe:** Jede Elite-Truhe wird mit `15 % × (1 + luck / 200)` Chance zur Relikt-Truhe. Höchstens 1 solche Umwandlung pro Run.
- **Truhen-Obergrenze:** höchstens **6** Elite- und Relikt-Truhen pro Run (Kanon 8.8: 3–6). Weitere Elites lassen stattdessen eine große Essenzkugel und 10 LS fallen. Verderbte Truhen zählen nicht zur Obergrenze.
- **Relikt-Ziehung:** pro Option wird eine Seltenheit gewürfelt (2.5.8), dann ein Relikt dieser Seltenheit aus dem freigeschalteten, pfad-erlaubten, noch nicht besessenen Pool. Gibt es keins, wird die nächstniedrigere, danach die nächsthöhere Seltenheit genommen. Gibt es insgesamt weniger als 3 Relikte, werden weniger angeboten; Ersatz: 25 LS.
- **Volle Relikt-Slots (6):** Der Spieler kann ein vorhandenes Relikt ersetzen oder ablehnen (+25 LS).
- Truhen pausieren das Spiel (Kanon 2.4).
- Ein Bonus-Altar aus einem Elite (`CORRUPTION_SYSTEM.md` 5.2) ersetzt die Truhe nicht.

### 2.9 Boss-Belohnungen und Run-Ende

Mit dem Bosssieg endet der Run nach der Ernte. Boss-Belohnungen sind daher **Meta-Belohnungen**:

| Belohnung | Erster Sieg über diesen Boss | Jeder weitere Sieg |
|---|---|---|
| Siegbonus LS (Kanon 7.4) | 150 × Regionsstufe | 150 × Regionsstufe |
| Funkenkerne | 3 | 1 |
| Verderbnis-Bonus FK | +1 bei dauerhaftem Pegel ≥ 75, +2 bei 100 | wie links |
| Krone(n) | ja (Blood Judge: zwei) | – |
| Boss-Relikt im Pool | ja (4.3) | – |
| Lore-Eintrag | ja | – |
| Region freigeschaltet | nächste Region (Kanon 4.2) | – |

**Auszahlung am Run-Ende** (gilt für Sieg, Niederlage und Aufgabe; Siegbonus nur bei Sieg):

```
Grundbetrag   = eingesammelte LS-Pickups (inkl. Truhen-, Widerstehen-, Überspringen-LS)
              + Funkenrest: 2 × erreichtes Level × Regionsfaktor
Siegbonus     = 150 × Regionsstufe (nur Sieg)
Multiplikator = (1 + 0,15 × Nachtgrad + shard_sense) × Verderbnis-Multiplikator
LS gesamt     = round((Grundbetrag + Siegbonus) × Multiplikator)
```

- Verderbnis-Multiplikator: `1 + corruption_permanent / 100`, max. ×2,0 (`CORRUPTION_SYSTEM.md` 8.2).
- **Erstlauf-Garantie:** Der allererste Run eines Spielstands zahlt mindestens **50 LS** (aufgefüllt). So ist nach dem ersten Run immer eine Funkenbaum-Stufe bezahlbar (Kanon 10.4).
- Klassen-Meisterschaft, Achievements und Statistik werden im selben Schritt verbucht (5.5, 6).

---

## 3. Passive Upgrades

### 3.1 Regeln

Entschieden – DR C09 (Kanon 8.7, 8.1, 8.11, 11).

- Passive verändern Attribute oder fügen eine Auslöserregel hinzu, **ohne eigene Wirkungsinstanz** (Kanon 8.7).
- **Der Passiv-Pool hat drei Quellen:**

| Quelle | Besitzer der Inhalte | Pfade | Kennzeichen in den Daten |
|---|---|---|---|
| **allgemeine Passive** (22, Abschnitt 3.2) | dieses Dokument | alle (pfadneutral) | `paths`: alle; kein `school`, kein `spell` in `tags` |
| **magische Passive** (Abschnitt 3.3) | `MAGIC_SYSTEM.md` 13 | laut `paths` (nie Steel) | Bezüge auf Zauber, Schulen oder Mana nur in `synergy_tags`; kein `school` |
| **klassenexklusive Passive** | `CLASS_SYSTEM.md` | nur die Klasse bzw. Spezialisierung | `class_only` bzw. `specialization_only` (CLASS A-P2) |

- **Dieses Dokument führt die Gesamtliste** (3.3) und die Angebotsregeln (2.5) für alle drei Quellen. Die Inhalte (Werte, Wirkungen) der magischen und klassenexklusiven Passive bleiben bei ihren Besitzern.
- **`tags` und `synergy_tags`** (Kanon 8.11): `tags` beschreiben, was das Passiv **ist** (Objektart `passive`, Form, Thema, Auslöser). Bezüge auf **andere** Objekte (z. B. „stärkt die Ultimate“, „stärkt Zauber“) stehen in `synergy_tags`. Nur `tags` zählen für Pfadfilter und aktive Magie (2.5.3).
- **IDs sind global eindeutig** über alle Inhaltsobjekte (Kanon 8.1): Waffen, Fähigkeiten, Evolutionen, Passive, Relikte, Verderbnis-Verbesserungen, Klassenmerkmale, Spezialisierungen, Funkenbaum-Knoten. Ein Validierungstest prüft das (13).
- 4 Passiv-Slots (Kanon 8.8) für alle drei Quellen zusammen. Maximalstufe 5 ist eine Obergrenze (K5 angenommen, Kanon 8.8); `multitude` hat 3 Stufen.
- Die Werte gelten **pro Stufe** bei Seltenheit `common`. Die gewürfelte Seltenheit multipliziert den Wert dieser einen Stufe (2.5.7). Das gilt für alle drei Quellen.
- Attributgrenzen aus Kanon 8.3 gelten immer. Überschüsse verfallen.
- Evolutionspartner werden in `WEAPON_SYSTEM.md` und `MAGIC_SYSTEM.md` über die Passiv-ID oder über ein Attribut referenziert (Kanon 8.7, DR C17). Attribut-Partner sind die allgemeinen Passive aus 3.2 (MAGIC A8).

### 3.2 Allgemeine Passive (22)

Spalte „Tags“: `tags`; nach „Syn.:“ folgen `synergy_tags`.

| # | ID | Name | Wirkung pro Stufe (`common`) | Max. Stufe | Summe 5× `common` | Mindestlevel | `base_weight` | Tags | MVP |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `war_fervor` | Kampfeifer | `damage` +5 % | 5 | +25 % | 1 | 100 | `passive` | ✓ |
| 2 | `vital_ember` | Lebensfunke | `max_health` +12 | 5 | +60 | 1 | 100 | `passive`, `defense` | ✓ |
| 3 | `mending_ash` | Heilende Asche | `health_regen` +0,3/s | 5 | +1,5/s | 1 | 90 | `passive`, `heal` | ✓ |
| 4 | `iron_skin` | Eisenhaut | `armor` +2 | 5 | +10 | 1 | 90 | `passive`, `defense` | |
| 5 | `fleetfoot` | Leichtfuß | `move_speed` +0,04 | 5 | +0,20 | 1 | 100 | `passive`, `movement` | ✓ |
| 6 | `quick_hands` | Flinke Hände | `attack_speed` +6 % | 5 | +30 % | 1 | 100 | `passive` | ✓ |
| 7 | `clear_mind` | Klarer Geist | `cooldown_reduction` +4 % | 5 | +20 % | 1 | 100 | `passive` | ✓ |
| 8 | `wide_reach` | Weite | `area` +7 % | 5 | +35 % | 1 | 100 | `passive`, `aoe` | ✓ |
| 9 | `multitude` | Vielzahl | `amount` +1 | **3** | +3 (bei 3 Stufen) | 8 | 60 | `passive`, `projectile` | |
| 10 | `lingering` | Nachhall | `duration` +8 % | 5 | +40 % | 1 | 90 | `passive`, `zone` | ✓ |
| 11 | `driving_wind` | Rückenwind | `projectile_speed` +10 % | 5 | +50 % | 1 | 70 | `passive`, `projectile` | |
| 12 | `keen_eye` | Scharfes Auge | `crit_chance` +3 % | 5 | +15 % | 1 | 100 | `passive`, `crit` | ✓ |
| 13 | `cruel_edge` | Grausamkeit | `crit_damage` +12 Prozentpunkte | 5 | +60 Pp. | 5 | 80 | `passive`, `crit` | |
| 14 | `lodestar` | Leitstern | `pickup_radius` +0,25 | 5 | +1,25 | 1 | 80 | `passive`, `pickup` | ✓ |
| 15 | `insight` | Einsicht | `xp_gain` +6 % | 5 | +30 % | 1 | 80 | `passive` | |
| 16 | `omen` | Vorzeichen | `luck` +6 | 5 | +30 | 1 | 70 | `passive` | |
| 17 | `thirst` | Durst | `life_steal` +0,4 % | 5 | +2,0 % | 5 | 70 | `passive`, `heal` | |
| 18 | `kindling` | Zunder | `spark_gain` +10 % | 5 | +50 % | 1 | 80 | `passive` · Syn.: `ultimate` | |
| 19 | `wellspring` | Quell | `resource_gain` +8 % | 5 | +40 % | 1 | 80 | `passive`, `resource` | |
| 20 | `second_wind` | Zweiter Atem | `on_damaged`: 2 s lang +4 % `move_speed` und +4 % `damage` | 5 | +20 % / +20 % | 3 | 70 | `passive`, `on_damaged`, `movement` | |
| 21 | `executioner` | Henkersgriff | +6 % Schaden gegen Ziele unter 30 % Leben | 5 | +30 % | 5 | 70 | `passive` | |
| 22 | `momentum` | Schwung | `on_dash`: 1,5 s lang +6 % `damage` | 5 | +30 % | 3 | 70 | `passive`, `on_dash`, `movement` | |

Hinweise:
- Bedingte Schadensboni (20–22) gehören zu der Schadensgruppe, die `COMBAT_SYSTEM.md` für bedingte Boni festlegt (Annahme A5).
- `iron_skin`-Werte setzen eine Rüstungsformel voraus, in der 10 Rüstung im frühen Spiel etwa 10 % Schadensreduktion bedeuten (Annahme A4).
- Theoretisches Maximum eines Passivs: 5 legendäre Stufen = ×2,0 der Summe. Das ist bei 2 % Grundchance praktisch ausgeschlossen, bleibt aber unter den Kanon-Obergrenzen (z. B. `cooldown_reduction` 40 % < 50 %).
- Umbenennung wegen globaler ID-Eindeutigkeit (Kanon 8.1, DR C09): Nr. 11 hieß bisher `tailwind` und kollidierte mit dem Spezialisierungs-Passiv `tailwind` (Storm Knight, `CLASS_SYSTEM.md`). Neue ID: `driving_wind`. Es gibt noch keine gespeicherten Daten, daher ist kein Alias nötig.

### 3.3 Gesamtliste des Passiv-Pools

Diese Liste ist die verbindliche Übersicht (DR C09). Die Daten erzeugen sie automatisch; ein Test prüft, dass jede Passiv-ID genau einmal vorkommt und genau einer Quelle angehört.

**Allgemeine Passive (3.2):** 22 IDs, alle Pfade.

**Magische Passive (`MAGIC_SYSTEM.md` 13, Stand 2026-12-02):**

| ID | Pfade | MVP | Hinweis |
|---|---|---|---|
| `spell_weave` | Arcane, Union | ✓ | `spell` → `synergy_tags` (DR C09) |
| `mana_overflow` | Arcane | ✓ | `spell` → `synergy_tags` |
| `mana_ward` | Arcane | | |
| `resonant_edge` | Union | ✓ | `spell` → `synergy_tags` |
| `prism_heart` | Arcane, Union | ✓ | |
| `grave_tending` | Arcane | | |
| `vein_bond` | Arcane, Union | | |
| `soul_beacon` (Seelenfanal) | Arcane, Union | | früher `soul_lantern`; umbenannt wegen der Waffe `soul_lantern` (entschieden – DR C09, MAGIC 13) |
| `chaos_anchor` | Arcane, Union | | |
| `umbral_mantle` | Arcane, Union | | |
| `abyss_conduit` | Arcane | | |

- Schulbezüge der magischen Passive (z. B. `soul_magic`, `blood_magic`) stehen in `synergy_tags`. Der Pfadfilter läuft über `paths`. Maßgeblich sind Werte und IDs in `MAGIC_SYSTEM.md`.

**Klassenexklusive Passive (`CLASS_SYSTEM.md`):** je Klasse die mit `class_only` gekennzeichneten Passive (z. B. `veterans_grit`, `tempered_guard`, `scar_tissue`) und je Spezialisierung die mit `specialization_only` gekennzeichneten (z. B. `breach_momentum`, `tailwind`; `min_level` 15). Sie erscheinen nur in Angeboten der passenden Klasse bzw. Spezialisierung und zählen nicht zu den MVP-Obergrenzen der allgemeinen und magischen Passive.

**MVP (Kanon 11):** 10 allgemeine Passive (Spalte MVP in 3.2) + bis zu **4 magische** Passive (`spell_weave`, `mana_overflow`, `resonant_edge`, `prism_heart`; DECISIONS Q21c, MAGIC M8) + die klassenexklusiven Passive der drei Startklassen und ihrer Spezialisierung A.

---

## 4. Relikte

### 4.1 Regeln

- Relikte sind einzigartig, haben eine **feste Seltenheit** und **keine Stufen** (Kanon 8.7, 8.9).
- **6 Relikt-Slots** pro Run. Jedes Relikt höchstens einmal pro Run.
- **Pfadfilter:** über das Datenfeld `paths` (Spalte „Pfade“). Relikte, deren Wirkung nur mit Mana, Zaubern oder einer Schule nützt, haben `paths` ohne Steel. Relikte mit `physical`-Bezug haben `paths` ohne Arcane. Ressourcengebundene Relikte nur für den passenden Pfad. Solche Bezüge stehen in `synergy_tags`, nicht in `tags` (Kanon 8.11, DR C09). Spalte „Tags“: `tags`; nach „Syn.:“ folgen `synergy_tags`.
- **Schutz-Deckel:** Relikte, die erlittenen Schaden senken, nutzen den Kampf-Modifikator `damage_reduction` und unterliegen dessen Deckel von 40 % (Kanon 8.3, COMBAT K4; DR C21).
- Relikteffekte haben **keine Schule** und sind damit keine aktive Magie (Kanon 8.2.1). Lichtschaden (`radiant`) ist für alle Pfade erlaubt.
- **Fundorte:** Relikt-Truhe (Regionswächter, umgewandelte Elite-Truhe), verderbte Truhe (nur verderbte Relikte), Start-Relikt (5.2, Knoten `relic_cradle`).
- **Pool:** Nur freigeschaltete Relikte werden angeboten. Startpool: 7 Relikte (5.7). Erweiterung über das Reliquiar (5.7).
- **Start-Relikt:** nur Relikte mit `startable = ja` (gewöhnlich oder selten). Es belegt einen Relikt-Slot.
- **Keine versteckte Verderbnis:** Kein Relikt verändert den Verderbnispegel (`CORRUPTION_SYSTEM.md` 12.1).
- Skalierende Werte mit „× Level“ nutzen das aktuelle Spielerlevel.

### 4.2 Gewöhnliche und seltene Relikte

| # | ID | Name | Seltenheit | Effekt (Startwert) | Tags | Pfade | Fundort / Freischaltung | Start | MVP |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `ashen_locket` | Aschenes Medaillon | `common` | +15 `max_health`. Heilphiolen heilen zusätzlich 10 % max. Leben. | `relic`, `heal`, `defense` | alle | Startpool | ✓ | ✓ |
| 2 | `pilgrim_soles` | Pilgersohlen | `common` | +0,05 `move_speed`. Nach jedem Ausweichen 1,5 s lang +15 % Bewegungstempo. | `relic`, `movement`, `on_dash` | alle | Startpool | ✓ | ✓ |
| 3 | `veyrwald_whetstone` | Wetzstein von Veyrwald | `common` | +12 % `physical`-Schaden. | `relic`, `physical` | Steel, Union | Startpool | ✓ | ✓ |
| 4 | `cracked_hourglass` | Gesprungene Sanduhr | `common` | +10 % `duration`, +4 % `cooldown_reduction`. | `relic`, `timed` | alle | Startpool | ✓ | ✓ |
| 5 | `lantern_wick` | Laternendocht | `common` | +0,4 `pickup_radius`. Alle 90 s erscheint ein Funkensog in 300 px Entfernung. | `relic`, `pickup` | alle | Startpool | ✓ | ✓ |
| 6 | `tallow_candle` | Talgkerze | `common` | +10 % `spark_gain`. Der Funke startet den Run bei 30 statt 0. | `relic` · Syn.: `ultimate` | alle | Startpool | ✓ | ✓ |
| 7 | `rusted_bell` | Rostige Glocke | `common` | Jeder 8. erlittene Treffer löst einen Stoß aus: Gegner im Umkreis von 200 px werden zurückgestoßen und erleiden 30 + 5 × Level `radiant`-Schaden. | `relic`, `on_damaged`, `radiant`, `aoe` | alle | Reliquiar, 100 LS | ✓ | |
| 8 | `bleeding_thorn` | Blutdorn | `common` | Waffentreffer haben 8 % Chance, 1 Stapel `bleed` zu verursachen. | `relic`, `on_hit`, `status_bleed` | Steel, Union | Reliquiar, 100 LS | ✓ | |
| 9 | `hunters_tally` | Kerbholz des Jägers | `rare` | Je 150 Kills in diesem Run +1 % `damage`, max. +15 %. | `relic`, `on_kill` | alle | Startpool | ✓ | ✓ |
| 10 | `lucky_knucklebone` | Knöchelwürfel | `rare` | +15 `luck`. Die Umwandlungschance Elite → Relikt-Truhe steigt um +10 Prozentpunkte. | `relic`, `pickup` | alle | Reliquiar, 200 LS | ✓ | |
| 11 | `oath_ring` | Eidring | `rare` | Solange Kampfgeist ≥ 80: +12 % `damage`, +10 % `attack_speed`. | `relic`, `resource` | Steel | Reliquiar, 200 LS | ✓ | |
| 12 | `mana_lens` | Manalinse | `rare` | +15 % `resource_gain`. Solange Mana ≥ 80: Zauber +10 % Schaden. | `relic`, `resource` · Syn.: `spell` | Arcane | Reliquiar, 200 LS | ✓ | |
| 13 | `tuning_fork` | Doppelstimmgabel | `rare` | Einklang (`attunement`) dauert +2 s. Nach dem Einklang startet Resonanz bei 20 statt 0. | `relic`, `resource` | Union | Reliquiar, 200 LS | ✓ | |
| 14 | `vigil_lamp` | Wachlampe | `rare` | Nach 4 s ohne erlittenen Treffer: Regeneration von 1,5 % max. Leben pro Sekunde bis zum nächsten Treffer. | `relic`, `heal`, `defense` | alle | Reliquiar, 200 LS (im MVP im Startpool) | ✓ | ✓ |
| 15 | `tide_glass` | Gezeitenglas | `rare` | +12 % `area`. Flächentreffer, die mindestens 10 Gegner gleichzeitig treffen, geben +1 Funke (max. 1 pro Sekunde). | `relic`, `aoe` | alle | Geheimnis `drowned_bell` (7) | ✓ | |
| 16 | `warden_horn` | Wächterhorn | `rare` | Erscheint ein Elite oder Regionswächter: 6 s lang +20 % `attack_speed` und +10 % Bewegungstempo. | `relic`, `timed`, `movement` | alle | Bedingung: 5 Regionswächter insgesamt besiegt | ✓ | |

### 4.3 Epische und legendäre Relikte

| # | ID | Name | Seltenheit | Effekt (Startwert) | Tags | Pfade | Fundort / Freischaltung | MVP |
|---|---|---|---|---|---|---|---|---|
| 17 | `ember_heart` | Glutherz | `epic` | Alle 8 s entlädt der nächste Waffentreffer eine Lichtwelle: 60 + 8 × Level `radiant`-Schaden im Umkreis von 180 px (skaliert mit `damage` und `area`). | `relic`, `radiant`, `timed`, `on_hit`, `aoe` | alle | Reliquiar, 400 LS | ✓ |
| 18 | `bone_king_signet` | Siegel des Knochenkönigs | `epic` | +1 `amount`, −8 % `damage`. | `relic`, `projectile` | alle | erster Sieg über `bone_king` | ✓ |
| 19 | `queens_tear` | Träne der Königin | `epic` | Fällt das Leben unter 30 %: 4 s lang `damage_reduction` +40 % (Deckel 40 %, Kanon 8.3) und +20 % Bewegungstempo. Abklingzeit 45 s. (Bisher 3 s / −50 %; geändert wegen DR C21.) | `relic`, `defense`, `on_damaged` | alle | erster Sieg über `fallen_queen` | |
| 20 | `judges_scale` | Waage des Richters | `epic` | +20 % Schaden gegen Elites, Regionswächter und Bosse; −10 % gegen alle anderen Gegner. | `relic` | alle | erster Sieg über `blood_judge` | |
| 21 | `devourers_tooth` | Zahn des Verschlingers | `epic` | Jeder 40. Kill erzeugt einen Sog, der alle Pickups im Umkreis von 500 px anzieht. Jede so eingesammelte Essenzkugel gibt +0,2 Funke. | `relic`, `pickup`, `on_kill` | alle | erster Sieg über `devourer` | |
| 22 | `choir_silence` | Stille des Chors | `legendary` | +8 % `cooldown_reduction`. Jede 5. Auslösung einer automatischen Fähigkeit verkürzt die laufende Abklingzeit der Klassenfähigkeit um 2 s. | `relic`, `timed` · Syn.: `class_ability` | alle | erster Sieg über `silent_choir` | |
| 23 | `last_ember_of_nhal` | Letzte Glut von Nhal | `legendary` | +1 `revives`. Beim Wiederaufstehen: 1000 + 50 × Level `radiant`-Schaden im Umkreis von 400 px, Funke wird auf 100 gesetzt. | `relic`, `radiant`, `defense` | alle | erster Sieg über `the_origin` | |
| 24 | `seventh_flame` | Siebte Flamme | `legendary` | +8 % `damage`, +8 % `area`, +8 % `attack_speed`, +5 % `cooldown_reduction`, +0,05 `move_speed`. | `relic` | alle | Achievement `three_ways` | |
| 25 | `sparkforge_anvil` | Funkenamboss | `legendary` | Evolutionen sind bereits ab Stufe 4 verfügbar. Entwickelte Waffen und Fähigkeiten +10 % Schaden. | `relic` | alle | Geheimnis `cold_forge` (7) | |

Hinweis: `revives` ist auf 2 gedeckelt (Kanon). `last_ember_of_nhal` plus Funkenbaum `second_spark` erreicht genau die Obergrenze.

### 4.4 Verderbte Relikte

Entschieden – DECISIONS Abschnitt 4 (CORRUPTION V3 / PROGRESSION P6): Verderbte Relikte haben **Vorteil und Nachteil**, aber **keinen Verderbniswert**, und stehen **allen Pfaden** offen. Sie verändern den Pegel nie. `corruption`-Schaden aus verderbten Relikten ist auch für Steel erlaubt (Kanon 8.2.2; K3 angenommen; DR C13).

Regeln:
- Seltenheit `corrupted`, Tag `relic`. Sie werden nie gewürfelt und erscheinen **nur** in verderbten Truhen (`chest_corrupted`).
- Sie belegen normale Relikt-Slots. Sie sind nicht als Start-Relikt wählbar.
- Der Nachteil verändert den Spielstil auf einer Achse (wie `CORRUPTION_SYSTEM.md` 11.1). Vorteil und Nachteil werden gemeinsam angewendet und gemeinsam entfernt.
- Zeitbasierter Lebensentzug endet bei 10 % max. Leben, Lebenskosten töten nie (`CORRUPTION_SYSTEM.md` 12).
- Jeder aktive Nachteil hat ein HUD-Element.

| # | ID | Name | Vorteil | Nachteil | Achse | Pfade | Freischaltung |
|---|---|---|---|---|---|---|---|
| 26 | `hollow_chalice` | Hohler Kelch | +1,5 % `life_steal` (Kanon-Grenze 3 %) | Heilphiolen erscheinen nicht mehr (stattdessen große Essenzkugel). `health_regen` wirkt nur zur Hälfte. | Heilung nur durch Angriff | alle | erster Abgrundbote besiegt |
| 27 | `abyssal_compass` | Abgrundkompass | +30 % `xp_gain` | Level-up- und Truhenauswahlen zeigen eine Option weniger (mind. 2). `reroll` ist gesperrt. | weniger Build-Kontrolle | alle | erster Abgrundbote besiegt |
| 28 | `black_tallow` | Schwarzer Talg | +50 % `spark_gain`, Ultimate +25 % Schaden (Syn.: `ultimate`) | Die Ultimate ist nur auslösbar, solange das Leben ≤ 50 % ist. | Risiko-Momente | alle | 3 Abgrundboten insgesamt besiegt |
| 29 | `chain_of_the_damned` | Kette der Verdammten | +1 `amount`, +15 % `area` | −12 % Bewegungstempo; Abklingzeit des Ausweichens +1 s. | weniger Mobilität | alle | Abgrundbote bei Verderbnisstufe 4 besiegt |
| 30 | `gravebloom` | Grabblüte | Kills haben 10 % Chance auf eine Verderbnisblüte: 40 + 6 × Level `corruption`-Schaden im Umkreis von 150 px. | Gegner, die im Umkreis von 120 px um den Spieler sterben, glühen 0,8 s violett auf und platzen dann: 6 % max. Leben Schaden am Spieler (angekündigt, nicht tödlich unter 10 %). | Distanzzwang | alle (DR C13) | Boss besiegt, während ein verderbtes Relikt getragen wird |

- Die erste verderbte Truhe eines Spielstands (vom ersten besiegten Abgrundboten) schaltet `hollow_chalice` und `abyssal_compass` frei und bietet genau diese beiden an.
- `gravebloom` verursacht direkten `corruption`-Schaden, nie `taint` (`CORRUPTION_SYSTEM.md` 7.6). `taint` bleibt ausschließlich Verderbnismagie (DR C13).
- Verderbte Truhen gehören zum MVP (Milestone 3), weil der Abgrundbote im MVP ist (DECISIONS Q21b). Im MVP sind `hollow_chalice` und `abyssal_compass` erreichbar.
- Wechselwirkung `abyssal_compass` + Hollow Crown: 3 + 1 − 1 = 3 Optionen. Das ist gewollt (Vorteil gegen Nachteil), kein Aufheben eines Pakt-Nachteils.

---

## 5. Meta-Progression

### 5.1 Refugium (`sanctum`)

Das Refugium ist der Hub zwischen den Runs. Es besteht aus Stationen, die nach und nach erscheinen, damit Einsteiger nicht überfordert werden. Gestaltung und Navigation: `UI_UX_GUIDELINES.md`.

| Station | ID | Inhalt | Sichtbar ab |
|---|---|---|---|
| Funkenbaum | `spark_tree` | permanente Verbesserungen (5.2) | Start |
| Halle der Echos | `hall_of_echoes` | Klassen, Spezialisierungen, Meisterschaft (5.4, 5.5) | Start |
| Waffenkammer | `armory` | Waffen freischalten, Pool verwalten (5.6) | nach Run 2 |
| Archiv | `archive` | Zauber und Techniken freischalten, Pool verwalten (5.6) | nach Run 2 |
| Reliquiar | `reliquary` | Relikt-Pool, Start-Relikt (5.7) | erstes Relikt gefunden |
| Paktaltar | `pact_altar` | Verderbnis-Verbesserungen ansehen und freischalten (5.8) | Verderbnis freigeschaltet |
| Kranz der Flammen | `flame_ring` | Kronen, entzündete Flammen, Lore (5.9) | erste Krone |
| Chronik | `chronicle` | Achievements, Statistik, Geheimnis-Hinweise, Codex (6, 7) | Start |
| Nachtpforte | `night_gate` | Nachtgrade, Herausforderungen, Tagesglut (8) | erste Herausforderung frei / erster Sieg über The Origin |
| Wiederaufbau | `restoration` | kosmetischer Ausbau der Kapelle (5.10) | erste Krone |

### 5.2 Funkenbaum (`spark_tree`)

Der Funkenbaum (**Vorschlag** aus Kanon 10.2) besteht aus drei **Ringen**. Kosten in LS. Kosten pro Stufe steigen geometrisch.

**Ring-Freischaltung:** Ring 1 ab Start. Ring 2 ab **1 Krone**. Ring 3 ab **4 Kronen** (nach dem Blood Judge).

| Ring | Knoten-ID | Name | Wirkung pro Stufe | Stufen | Maximaleffekt | Kosten je Stufe (LS) | Summe | Stärkebeitrag (max.) |
|---|---|---|---|---|---|---|---|---|
| 1 | `might` | Glut der Macht | `damage` +2 % | 4 | +8 % | 40 / 70 / 130 / 235 | 475 | 8,0 % |
| 1 | `vigor` | Lebensglut | `max_health` +5 | 4 | +20 | 30 / 55 / 95 / 175 | 355 | 4,0 % |
| 1 | `stride` | Leichter Schritt | `move_speed` +0,02 | 3 | +0,06 | 40 / 80 / 160 | 280 | 2,0 % |
| 1 | `far_grasp` | Weiter Griff | `pickup_radius` +0,10 | 3 | +0,30 | 25 / 50 / 100 | 175 | 0,5 % |
| 1 | `wisdom` | Erinnerung des Funkens | `xp_gain` +3 % | 3 | +9 % | 40 / 80 / 160 | 280 | 1,5 % |
| 1 | `shard_sense` | Scherbenspur | LS am Run-Ende +5 % | 4 | +20 % | 50 / 100 / 200 / 400 | 750 | 0 % (nur Meta) |
| 1 | `reroll_charges` | Zweiter Blick | +1 Ladung `reroll` | 3 | 3 | 80 / 160 / 320 | 560 | 0,5 % |
| 2 | `ward` | Funkenwehr | `armor` +1 | 3 | +3 | 150 / 270 / 485 | 905 | 1,5 % |
| 2 | `mend` | Glimmende Heilung | `health_regen` +0,1/s | 3 | +0,3/s | 150 / 270 / 485 | 905 | 1,5 % |
| 2 | `haste` | Schneller Takt | `attack_speed` +2 % | 3 | +6 % | 200 / 360 / 650 | 1210 | 3,5 % |
| 2 | `focus` | Ruhiger Geist | `cooldown_reduction` +2 % | 3 | +6 % | 200 / 360 / 650 | 1210 | 2,5 % |
| 2 | `precision` | Klarer Blick | `crit_chance` +1 % | 3 | +3 % | 180 / 325 / 585 | 1090 | 1,5 % |
| 2 | `fortune` | Glücksfunke | `luck` +3 | 3 | +9 | 150 / 270 / 485 | 905 | 0,5 % |
| 2 | `banish_charges` | Bann | +1 Ladung `banish` | 3 | 3 | 200 / 360 / 650 | 1210 | 0,5 % |
| 2 | `skip_charges` | Geduld | +1 Ladung `skip` | 3 | 3 | 120 / 215 / 390 | 725 | 0 % |
| 2 | `relic_cradle` | Reliktwiege | Start-Relikt wählbar | 1 | 1 Relikt | 1000 | 1000 | 1,5 % |
| 3 | `spark_glow` | Funkenglut | `spark_gain` +5 % | 3 | +15 % | 400 / 640 / 1025 | 2065 | 1,0 % |
| 3 | `flow` | Fließender Geist | `resource_gain` +4 % | 3 | +12 % | 400 / 640 / 1025 | 2065 | 1,0 % |
| 3 | `second_spark` | Zweiter Funke | `revives` +1 | 1 | +1 | 3000 | 3000 | 3,5 % |
| | | **Summe** | | **56 Stufen** | | | **19 165 LS** | **35,0 %** |

**Stärkebeitrag (Messregel):** Offensive Boni zählen mit ihrem Anteil am Referenz-DPS (`damage` 1 : 1, `attack_speed` × 0,6, weil nur Waffen; `cooldown_reduction` × 0,4, weil nur Fähigkeiten; Krit nach erwartetem Schaden). Defensive Boni zählen halb (zusätzliches effektives Leben ÷ 2), weil Ausweichen den größten Teil des Überlebens trägt. Komfort und Auswahlhilfen sind geschätzt. Die Summe ist der Deckel aus Kanon 9.6. **Neue Knoten dürfen nur hinzukommen, wenn die Summe ≤ 35 % bleibt.**

Regeln:
- **Kostenloses Zurücksetzen** (bestätigt – DECISIONS Q19d, DR C22): Der Funkenbaum kann jederzeit im Refugium vollständig zurückgesetzt werden, 100 % Erstattung.
- **Abschalten** (bestätigt – DECISIONS Q19d): Jeder Knoten kann für kommende Runs auf eine niedrigere Stufe gestellt werden (auch 0), ohne Kosten. Abgeschaltete Stufen bleiben bezahlt.
- **Knoten-IDs** sind global eindeutig (Kanon 8.1, DR C09). Umbenannt: `reach` → `far_grasp` (Kollision mit dem Klassenmerkmal `reach` des Spearmaster), `charge` → `spark_glow` (Verwechslungsgefahr mit dem Gegnerbaustein `charge`). Noch keine gespeicherten Daten, daher kein Alias nötig.
- Funkenbaum-Werte werden zu Beginn des Runs auf die Grundwerte der Klasse aufgeschlagen und gelten als Teil der Basis (Schadensgruppe: `COMBAT_SYSTEM.md`).

### 5.3 Freischaltbedingungen als Daten

Jede Freischaltung hat die Form:

```
unlock = { conditions: [ { type, params } … ], cost: { lightshards?, spark_cores? } }
```

- Alle Bedingungen müssen erfüllt sein (UND). Für ODER gibt es den Typ `any_of`.
- Sind die Bedingungen erfüllt, wird die Freischaltung **kaufbar** (mit Kosten) oder **sofort freigeschaltet** (ohne Kosten). Es gibt eine Meldung am Ergebnisbildschirm.
- Fortschritt wird angezeigt, wo messbar (z. B. „3 412 / 5 000 Kills“).

| Typ | Parameter | Beispiel |
|---|---|---|
| `start` | – | Startinhalt |
| `runs_completed` | `count`, `min_seconds?` | 1 Run ≥ 300 s (Verderbnis) |
| `run_survived` | `seconds`, `region?`, `path?`, `class?` | 360 s überleben |
| `reach_level` | `level`, `path?`, `class?` | Level 15 |
| `miniboss_defeated` | `count?`, `region?`, `path?` | Regionswächter mit Steel |
| `boss_defeated` | `boss`, `path?`, `class?`, `corruption_tier_min?`, `corruption_max?`, `night_tier_min?`, `max_boss_seconds?`, `no_damage?`, `max_dashes?` | `bone_king` mit Union |
| `crowns_count` | `count` | 6 Kronen |
| `region_reached` | `region` | `eternal_ash` |
| `kills_total` | `count`, `path?` | 5 000 Kills mit Arcane |
| `kills_in_run` | `count` | 1 200 |
| `run_stat` | `stat`, `min`, `path?` | `crits` ≥ 500; `attunements` ≥ 10; `soul_fragments` ≥ 150 |
| `elite_killed_fast` | `seconds` | Elite in < 6 s |
| `no_damage_streak` | `seconds` | 60 s ohne Treffer |
| `weapons_max_in_run` | `count`, `path?` | 3 Waffen auf Stufe 5 |
| `evolution_obtained` | `count?`, `path?`, `id?` | erste Evolution mit Arcane |
| `corruption_tier_reached` | `tier` | Stufe 3 |
| `corruption_boon_chosen` | `id?`, `distinct_count?` | alle 10 je einmal |
| `abyss_herald_defeated` | `count?`, `corruption_tier_min?` | 3 insgesamt |
| `relics_in_run` | `count`, `corrupted_min?` | 6 Relikte |
| `relics_discovered` | `count` oder `all` | alle |
| `class_mastery` | `class`, `rank` | Rang 3 |
| `classes_unlocked` | `count` | 28 |
| `achievement` | `id` | `three_ways` |
| `secret_found` | `id` | `cold_forge` |
| `night_tier_cleared` | `tier`, `region?` | Grad 5 |
| `challenge_completed` | `id?`, `count?` | 8 |
| `daily_runs` | `count`, `streak?` | 7 |
| `any_of` | `conditions` | eine von mehreren |

Run-bezogene Typen werden am Run-Ende geprüft. Freischaltungen wirken frühestens ab dem nächsten Run.

### 5.4 Klassenfreischaltungen (Vorschlag, abzustimmen mit `CLASS_SYSTEM.md`)

Startklassen: `warrior`, `elementalist`, `magic_swordsman` (Kanon 8.13; bestätigt – DECISIONS Q7). **Hunter** wird nach dem ersten Run ≥ 6:00 frei (bestätigt – DECISIONS Q7); in den Daten als `run_survived: 360` – erfüllt, sobald ein Run 6:00 erreicht (DECISIONS 5.2). Die Verderbnis wird vorher frei (Run ≥ 5:00, 5.8); diese Reihenfolge ist gewollt (DECISIONS 7 Nr. 11). Die übrigen 25 Klassen:

| Pfad | Klasse | Bedingung (Typ: Parameter) | Kosten | Phase (Ziel) |
|---|---|---|---|---|
| Steel | `knight` | `miniboss_defeated`: path `steel` | – | Runs 2–5 |
| Steel | `hunter` | `run_survived`: 360 s (Q7) | – | Runs 2–6 |
| Steel | `berserker` | `boss_defeated`: `bone_king`, path `steel` | 2 FK | 1–3 h |
| Steel | `assassin` | `run_stat`: `crits` ≥ 500, path `steel` | 2 FK | 2–5 h |
| Steel | `duelist` | `elite_killed_fast`: 6 s | 2 FK | 2–5 h |
| Steel | `spearmaster` | `kills_total`: 5 000, path `steel` | 2 FK | 3–6 h |
| Steel | `paladin` | `boss_defeated`: `fallen_queen`, path `steel` | 3 FK | 5–10 h |
| Steel | `gladiator` | `kills_in_run`: 1 200 | 3 FK | 5–10 h |
| Steel | `weaponmaster` | `weapons_max_in_run`: 3, path `steel` | 4 FK | 8–15 h |
| Arcane | `runemage` | `miniboss_defeated`: path `arcane` | – | Runs 2–5 |
| Arcane | `druid` | `boss_defeated`: `bone_king`, path `arcane` | 2 FK | 1–3 h |
| Arcane | `necromancer` | `kills_total`: 5 000, path `arcane` | 2 FK | 3–6 h |
| Arcane | `illusionist` | `no_damage_streak`: 60 s | 2 FK | 3–8 h |
| Arcane | `warlock` | `corruption_tier_reached`: 3 | 3 FK | 4–10 h |
| Arcane | `arcanist` | `evolution_obtained`: path `arcane` | 3 FK | 4–10 h |
| Arcane | `summoner` | `boss_defeated`: `fallen_queen`, path `arcane` | 3 FK | 5–10 h |
| Arcane | `soul_mage` | `boss_defeated`: `blood_judge`, path `arcane` | 4 FK | 10–18 h |
| Union | `storm_knight` | `miniboss_defeated`: path `union` | – | Runs 2–5 |
| Union | `runeknight` | `boss_defeated`: `bone_king`, path `union` | 2 FK | 1–3 h |
| Union | `battlemage` | `run_stat`: `attunements` ≥ 10 | 2 FK | 2–6 h |
| Union | `arcane_duelist` | `boss_defeated`: `fallen_queen`, path `union` | 3 FK | 5–10 h |
| Union | `shadowblade` | `abyss_herald_defeated`: 1 | 3 FK | 6–12 h |
| Union | `bloodblade` | `boss_defeated`: `blood_judge` | 3 FK | 10–18 h |
| Union | `dragon_knight` | `boss_defeated`: `devourer`, path `union` | 4 FK | 15–25 h |
| Union | `soul_warrior` | `boss_defeated`: `silent_choir` | 4 FK | 20–30 h |
| | | **Summe** | **58 FK** | |

- Vier Klassen sind kostenlos, damit in den ersten 1–2 Stunden ohne Bosssieg Neues kommt (Kanon 10.4).
- Bedingungen und Kosten darf der Class System Specialist im Rahmen dieses Modells anpassen. Die Summe sollte zwischen 50 und 70 FK bleiben (siehe Ökonomie 9).

### 5.5 Spezialisierungen und Klassen-Meisterschaft

**Spezialisierungen** (Startwert: 2 pro Klasse, Inhalte in `CLASS_SYSTEM.md`; Wahl im Run bei Level 15, 2.7 – DECISIONS Q8, DR C22; erste Spezialisierung mit der Klasse – Kanon 8.7, K6 angenommen):

| Spezialisierung | Freischaltung |
|---|---|
| erste (A) | automatisch mit der Klasse |
| zweite (B) | `class_mastery`: Rang 3 **und** 2 FK |
| weitere (falls `CLASS_SYSTEM.md` mehr vorsieht) | `class_mastery`: Rang 5 **und** 3 FK |

**Klassen-Meisterschaft** (**Vorschlag** aus Kanon 7.4): Punkte pro Klasse, am Run-Ende verbucht.

| Quelle | Punkte |
|---|---|
| je volle Minute aktiver Spielzeit | +1 (max. 13) |
| je 250 Kills | +1 (max. 6) |
| Regionswächter besiegt | +3 |
| Boss besiegt | +6 |
| Verderbnisstufe am Run-Ende | +1 je Stufe |
| Nachtgrad | +1 je 2 Grade |

Ein Sieg ohne Verderbnis bringt etwa 22 Punkte, eine Niederlage nach 6 Minuten etwa 9.

| Rang | Punkte gesamt | Belohnung |
|---|---|---|
| 1 | 10 | Lore-Eintrag der Klasse |
| 2 | 35 | Farbvariante der Klasse (kosmetisch) |
| 3 | 75 | Spezialisierung B kaufbar |
| 4 | 130 | Titel der Klasse, Rahmen in der Halle der Echos |
| 5 | 200 | Meisterschaftsabzeichen, Achievement `master_of_one`, weitere Spezialisierungen kaufbar |

Meisterschaft gibt **keine Werte**. `CLASS_SYSTEM.md` darf an Rang 2–5 weitere klassenbezogene Inhalte hängen (z. B. alternative Startwaffe), solange sie Möglichkeiten statt Werte erweitern. Festgelegt (DECISIONS Abschnitt 4): Farbvarianten ab Rang 2 (CLASS O8), freie Startwaffe des Weaponmaster ab Rang 4 (CLASS O7).

### 5.6 Waffen und Fähigkeiten

Inhalte: `WEAPON_SYSTEM.md`, `MAGIC_SYSTEM.md`. Hier gilt das Freischaltmodell.

| Stufe | Anteil am Inhalt (Richtwert) | Freischaltung |
|---|---|---|
| Startpool | ca. 35 % (mind. 4 Waffen und 6 Fähigkeiten pro Pfad, Kanon 11) | `start` |
| Kaufbar I | ca. 30 % | 150 LS |
| Kaufbar II | ca. 20 % | 350 LS, oft mit Bedingung (z. B. `region_reached`) |
| Kaufbar III | ca. 10 % | 600 LS mit Bedingung (z. B. `boss_defeated`) |
| Bedingung | ca. 5 % | nur Bedingung (Achievement, Geheimnis) |

- Jede Waffe und Fähigkeit trägt ein Feld `unlock` nach 5.3.
- **Pool-Verwaltung:** In Waffenkammer und Archiv kann der Spieler freigeschaltete Inhalte für kommende Runs deaktivieren. Pro Pfad bleiben mindestens 4 Waffen und 6 Fähigkeiten aktiv. Das verhindert, dass neue Freischaltungen den Pool verwässern.
- **Codex:** Entdeckte Evolutionen werden mit Rezept gespeichert. Unentdeckte zeigen nur „?“ und die Ausgangswaffe.

### 5.7 Relikt-Pool (Reliquiar)

| Seltenheit | Kaufpreis (falls kaufbar) |
|---|---|
| `common` | 100 LS |
| `rare` | 200 LS |
| `epic` | 400 LS |
| `legendary` | nie kaufbar, nur über Bedingung |

- Startpool: `ashen_locket`, `pilgrim_soles`, `veyrwald_whetstone`, `cracked_hourglass`, `lantern_wick`, `tallow_candle`, `hunters_tally`. Arcane kann `veyrwald_whetstone` nicht erhalten und hat damit 6 nutzbare Startrelikte; das reicht für eine Relikt-Truhe mit 3 Optionen.
- Auch Relikte können im Reliquiar deaktiviert werden (mind. 6 aktive pro Pfad).
- Das **Start-Relikt** (`relic_cradle`) wird vor dem Run in der Charakterauswahl gewählt (Kanon 7.1).
- Verderbte Relikte werden nur über Bedingungen freigeschaltet (4.4).

### 5.8 Verderbnis-Verbesserungen

Freischaltung der Verderbnis selbst: erster Run ≥ 5:00 (`runs_completed`: 1, `min_seconds` 300; `CORRUPTION_SYSTEM.md` 5.1; bestätigt – DECISIONS Q18c). Verderbnis im Run ist endgültig, keine Läuterung (DECISIONS Q18b). Startpool: Bloodlust, Shadowheart, Madness, Soul Hunger. Weitere Verbesserungen:

| ID | Bedingung | Kosten |
|---|---|---|
| `hollow_crown` | `corruption_tier_reached`: 1 | 200 LS |
| `restless_dead` | `boss_defeated` mit `corruption_tier_min` 1 | 250 LS – **erste Meta-Freischaltung der Verderbnis in der ersten spielbaren Version** (MVP, Milestone 3) |
| `broken_oath` | `weapons_max_in_run`: 3 | 250 LS |
| `cinder_veins` | `region_reached`: `eternal_ash` | 300 LS |
| `abyss_gaze` | `corruption_tier_reached`: 3 | 300 LS |
| `black_covenant` | `abyss_herald_defeated`: 1 | 400 LS |

### 5.9 Regionen, Kronen und Story

| Region | Freischaltung (Daten) |
|---|---|
| `lost_forest` | `start` |
| `sunken_kingdom` | `boss_defeated`: `bone_king` |
| `bloodlands` | `boss_defeated`: `fallen_queen` |
| `eternal_ash` | `boss_defeated`: `blood_judge` |
| `damnation` | `boss_defeated`: `devourer` |
| `abyss` | `crowns_count`: 6 |

**Kronen** (`crowns`, keine Währung, Kanon 8.10). IDs folgen den Königreichen (Namen bestätigt – DECISIONS Q17a; P8 erledigt):

| Krone | ID | Quelle | Folgen |
|---|---|---|---|
| Krone von Veyrwald | `crown_veyrwald` | `bone_king` | Flamme 1 im Refugium, Lore, Funkenbaum Ring 2 |
| Krone von Ysmar | `crown_ysmar` | `fallen_queen` | Flamme 2, Lore |
| Krone von Karvath | `crown_karvath` | `blood_judge` | Flamme 3, Lore |
| Krone von Ostrel | `crown_ostrel` | `blood_judge` | Flamme 4, Lore, Funkenbaum Ring 3 (4 Kronen) |
| Krone von Pyrrhen | `crown_pyrrhen` | `devourer` | Flamme 5, Lore |
| Krone von Auralis | `crown_auralis` | `silent_choir` | Flamme 6, Lore, Abgrund frei |
| Krone von Nhal | `crown_nhal` | `the_origin` | Flamme 7, Lore, Nachtgrade, Endtext |

**Lore-Einträge** (`lore`): je Krone 1, je Klasse 1 (Meisterschaft Rang 1), je Region 1 (erstes Betreten), Geheimnisse (7), Flüstern des Abgrunds (7 Fragmente; jeder Abgrundbote hat 15 % Chance auf das nächste noch fehlende Fragment – entschieden, DECISIONS Abschnitt 4: CORRUPTION V7 / P7). Texte: Game Designer.

### 5.10 Wiederaufbau des Refugiums (kosmetisch)

Später LS-Abfluss ohne Spielstärke. Jede Stufe verändert das Bild der Kapelle (Licht, Bänke, Fenster, Glocke, Garten) und schaltet eine Inschrift frei.

| Stufe | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Kosten (LS) | 500 | 1 000 | 1 500 | 2 500 | 3 500 | 5 000 | 7 000 |
| Bedingung | 1 Krone | 2 Kronen | 3 Kronen | 4 Kronen | 5 Kronen | 6 Kronen | 7 Kronen |

Summe: 21 000 LS.

---

## 6. Achievements

- Fortschritt wird aus der Statistik abgeleitet (10.2). Bedingungen nutzen die Typen aus 5.3.
- Belohnungen sind LS, FK, Freischaltungen, Kosmetik oder Titel. **Keine** reinen Werteboni.
- Versteckte Achievements zeigen bis zur Erfüllung nur „???“ und einen Hinweis.

| # | ID | Name | Bedingung | Belohnung |
|---|---|---|---|---|
| 1 | `first_light` | Erstes Licht | `runs_completed`: 1 | 25 LS |
| 2 | `awakened` | Erwacht | `reach_level`: 15 | 50 LS |
| 3 | `warden_felled` | Wächter gefallen | `miniboss_defeated`: 1 | 50 LS |
| 4 | `crown_of_bones` | Krone aus Knochen | `boss_defeated`: `bone_king` | 1 FK |
| 5 | `tide_turned` | Die Flut gewendet | `boss_defeated`: `fallen_queen` | 1 FK |
| 6 | `judgment_passed` | Das Urteil gesprochen | `boss_defeated`: `blood_judge` | 1 FK |
| 7 | `hunger_sated` | Gestillter Hunger | `boss_defeated`: `devourer` | 1 FK |
| 8 | `silence_broken` | Gebrochene Stille | `boss_defeated`: `silent_choir` | 1 FK |
| 9 | `last_spark` | Der Letzte Funke | `boss_defeated`: `the_origin` | 3 FK, Kosmetik „Funkenkrone“ |
| 10 | `three_ways` | Drei Wege | `boss_defeated`: `the_origin` mit jedem Pfad (`steel`, `arcane`, `union`) | Relikt `seventh_flame` |
| 11 | `first_pact` | Der erste Pakt | `corruption_boon_chosen`: 1 | 50 LS |
| 12 | `all_pacts` | Alle Pakte | `corruption_boon_chosen`: `distinct_count` 10 | 2 FK |
| 13 | `abyss_touched` | Vom Abgrund berührt | `corruption_tier_reached`: 4 | Kosmetik „Ascheschweif“ |
| 14 | `touched_victory` | Sieg im Schatten | `boss_defeated`: `corruption_tier_min` 4 | 2 FK |
| 15 | `pure_flame` | Reine Flamme | `boss_defeated`: Region ≥ 3, `corruption_max` 0 | 1 FK |
| 16 | `herald_slayer` | Botenjäger | `abyss_herald_defeated`: 1 | 100 LS |
| 17 | `first_evolution` | Verwandlung | `evolution_obtained`: 1 | 100 LS |
| 18 | `full_arsenal` | Volles Arsenal | `weapons_max_in_run`: 3 | 100 LS |
| 19 | `thousand_dead` | Tausend Tote | `kills_in_run`: 1 000 | 75 LS |
| 20 | `legion_of_ash` | Legion aus Asche | `kills_total`: 100 000 | Titel „Aschenbringer“ |
| 21 | `untouched_crown` | Unberührt | `boss_defeated`: `no_damage` (im Bosskampf) | 1 FK, Titel |
| 22 | `relic_keeper` | Reliktwahrer | `relics_in_run`: 6 | 150 LS |
| 23 | `reliquary_complete` | Volles Reliquiar | `relics_discovered`: alle nicht verderbten | Kosmetik „Reliquienschrein“ |
| 24 | `master_of_one` | Meister eines Echos | `class_mastery`: beliebige Klasse, Rang 5 | Titel |
| 25 | `hall_of_echoes` | Halle der Echos | `classes_unlocked`: 28 | 2 FK, Kosmetik |
| 26 | `swift_judgment` | Schnelles Urteil | `boss_defeated`: `max_boss_seconds` 45 | Titel |
| 27 | `restraint` (versteckt) | Ohne zu weichen | `boss_defeated`: `max_dashes` 0 (ganzer Run) | 1 FK |
| 28 | `night_walker` | Nachtwandler | `night_tier_cleared`: 5 | 2 FK |
| 29 | `endless_dark` | Endlose Dunkelheit | `night_tier_cleared`: 10 | Titel, Kosmetik |
| 30 | `daily_devotion` | Tägliche Glut | `daily_runs`: 7 | 1 FK |
| 31 | `trial_master` | Meister der Prüfungen | `challenge_completed`: alle 8 | 2 FK |
| 32 | `black_spark` (versteckt) | Der Schwarze Funke | Geheimnis `black_spark` (Kanon 10.6) | Kosmetik „Schwarzer Funke“ |

Summe der FK aus Achievements: **22**.

---

## 7. Geheimnisse

Geheimnisse sind versteckte Inhalte. In der Chronik erscheint pro Region nach dem ersten Betreten ein **rätselhafter Hinweis** (Inschrift). Die Lösung steht nur in diesem Dokument und in den Daten (`hidden: true`, `hint_key`). Belohnungen sind Lore, Kosmetik und wenige Relikte, nie reine Werte.

| # | ID | Region | Hinweis im Spiel (Entwurf) | Lösung (nur intern) | Belohnung |
|---|---|---|---|---|---|
| 1 | `root_grave` | `lost_forest` | „Wenn der Nebel sich schließt, öffnet sich ein Grab.“ | Während der Nebelwand erscheint für 20 s ein Geheimschrein am Rand des Rings. Interagieren. | Lore, Kosmetik „Wurzelkrone“ |
| 2 | `drowned_bell` | `sunken_kingdom` | „Die Glocke läutet nur für den, der im Wasser wartet.“ | Während der Flut 5 s auf der Ruine des Glockenturms (Kartenmarke) stehen bleiben. | Relikt `tide_glass`, Lore |
| 3 | `third_verdict` | `bloodlands` | „Wer kein Urteil empfängt, spricht das dritte.“ | Blood Judge besiegen, ohne von einer Urteilszone getroffen zu werden. | Titel „Unbescholten“, Lore |
| 4 | `cold_forge` | `eternal_ash` | „Ein Hunger, der nichts findet, lässt die Schmiede erkalten.“ | Devourer besiegen, bevor er ein einziges Pickup verschlungen hat. | Relikt `sparkforge_anvil` |
| 5 | `silent_note` | `damnation` | „Zum Totengeläut tanzt nur, wer still steht.“ | Die Totenglocke überleben, ohne auszuweichen. | Lore, Kosmetik „Stummer Chor“ |
| 6 | `herald_whispers` | alle | „Die Boten des Abgrunds flüstern. Hör sieben Mal zu.“ | Alle 7 Fragmente „Flüstern des Abgrunds“ sammeln (5.9). | Lore, Kosmetik „Augen der Leere“ |
| 7 | `black_spark` | `abyss` | „Manche tragen das Licht. Manche werden die Nacht.“ | The Origin bei **dauerhaftem** Verderbnispegel 100 besiegen (Kanon 10.6). | Ende „Der Schwarze Funke“, Achievement, Kosmetik |

- Das geheime Ende **„Der Schwarze Funke“** ist eingeplant (bestätigt – DECISIONS Z1). Lesart „dauerhafter Pegel 100“ (nicht temporäre Verderbnis) bleibt mit `GAME_DESIGN.md` 10.6 abzugleichen; dort steht nur „Verderbnispegel 100“.
- Geheimnisse 1, 2 und 5 brauchen einen **Geheimschrein** (`secret_shrine`, Kanon 8.10; K1 angenommen) oder eine **Kartenmarke** in der Region (Annahme A7).
- Hinweise werden erst angezeigt, wenn die Region betreten wurde. Lösungen werden nie im Spiel erklärt.
- Geheimnisse sind in Herausforderungen und Tagesglut-Runs ebenfalls lösbar, nicht aber in Seed-Runs (8.4).

---

## 8. Endgame

Das gesamte Endgame (Nachtgrade, Herausforderungen, Tagesglut, Seed-Runs, Endlose Nacht) kommt **nach der ersten spielbaren Version** (bestätigt – DECISIONS Q19a, Q21a).

### 8.1 Nachtgrade (`night_tier` 1–10, Vorschlag aus Kanon 10.5; Umfang bestätigt – DECISIONS Q19a)

- **Freischaltung:** Grad 1 in allen Regionen nach dem ersten Sieg über The Origin.
- **Pro Region:** Grad *n* + 1 in einer Region wird frei, wenn Grad *n* in **dieser** Region besiegt wurde **und** das Nachtsiegel für Grad *n* + 1 einmalig gekauft ist.
- **Nachtsiegel** (einmalig, global, FK; bestätigt – DECISIONS Q19b): Grad 2: 1 · 3: 1 · 4: 2 · 5: 2 · 6: 2 · 7: 3 · 8: 3 · 9: 3 · 10: 4 = **21 FK**.
- **Belohnung:** +15 % LS pro Grad (Kanon). Erster Sieg auf Grad 3, 6 und 9 in einer Region: +1 FK. Meisterschaft +1 pro 2 Grade.
- Die Modifikatoren sind **kumulativ**:

| Grad | Name | Modifikator (Startwert) |
|---|---|---|
| 1 | Dämmerung | Gegner +10 % Leben |
| 2 | Kalte Stunde | Gegner +8 % Bewegungstempo |
| 3 | Dünnes Licht | Heilphiolen heilen 50 % weniger |
| 4 | Doppelte Wacht | Elite 1 und Elite 2 erscheinen als Paar |
| 5 | Dichte Nacht | Gegnerdichte +15 % (innerhalb der Leistungsgrenze) |
| 6 | Karge Wahl | Auswahlhilfen: je −1 Ladung |
| 7 | Hungrige Dunkelheit | Gegnerschaden +15 % |
| 8 | Echo der Tiefe | Bosse haben immer das Abgrundecho (`CORRUPTION_SYSTEM.md` 9.3, nur die Angriffsvariante, nicht +15 % Leben) |
| 9 | Kein Atemholen | Ruhephasen nach Höhepunkten um die Hälfte verkürzt |
| 10 | Ewige Nacht | Mitternacht (Enrage) 60 s früher; Gegner weitere +15 % Leben |

### 8.2 Herausforderungen (`challenge`)

Runs mit festen Sonderregeln. Freischaltung: nach 3 Kronen. Jede Herausforderung zählt, wenn der Boss einer beliebigen Region ab R2 besiegt wird. Normale Belohnungen gelten zusätzlich.

| ID | Name | Regel | Erstbelohnung |
|---|---|---|---|
| `bare_spark` | Nackter Funke | Funkenbaum vollständig abgeschaltet, kein Start-Relikt | 2 FK, Titel |
| `single_edge` | Eine Klinge | keine weiteren Waffen außer der Startwaffe | 1 FK |
| `no_respite` | Keine Rast | keine Heilphiolen, `health_regen` wirkungslos | 1 FK |
| `glass_spark` | Gläserner Funke | max. Leben −50 %, `damage` +25 % | 1 FK |
| `bound_pact` | Gebundener Pakt | Widerstehen am Altar nicht möglich | 1 FK |
| `veiled_choice` | Verhüllte Wahl | Level-up-Optionen zeigen nur ihre Art (Waffe, Fähigkeit, Passiv), nicht den Inhalt | 1 FK |
| `relicless` | Ohne Reliquien | keine Relikte, Relikt-Truhen geben 50 LS | 1 FK |
| `swarm_tide` | Schwarmflut | Gegnerdichte ×1,4 (innerhalb der Leistungsgrenze), Essenz pro Kill ×0,8 | 1 FK |

### 8.3 Tagesglut (`daily_ember`)

- Ein Run pro Kalendertag (lokales Datum) mit **Seed aus dem Datum**. Klasse und Region werden mit dem Seed aus den freigeschalteten Inhalten gewählt, dazu ein **Tagesmodifikator** aus einer Liste von 12 (z. B. „Essenz ×1,3, Heilphiolen ×0“, „alle Elites lassen Relikt-Truhen fallen“).
- Freischaltung: nach 1 Krone.
- Nur der **erste** Versuch des Tages zählt für die Belohnung: LS ×1,5, Tagesserie +1. Weitere Versuche sind als Übung möglich und zahlen normal.
- Lokale Bestenliste: Zeit bis zum Bosssieg, Kills, Level. **Kein Server**, keine Online-Rangliste (entschieden – DECISIONS Abschnitt 4, P4; externe Dienste nur mit Zustimmung des Projektinhabers).
- Achievement `daily_devotion` bei 7 gewerteten Tagen (nicht zwingend am Stück).

### 8.4 Seed-Runs (`seeded_run`)

- Freischaltung: nach dem ersten Sieg über The Origin.
- Der Spieler gibt einen Seed ein. Angebote, Truhen und Spawns sind damit reproduzierbar.
- Belohnungen: normale LS, **keine** FK, keine Kronen, keine Geheimnisse, Achievements nur aus Statistik (z. B. Kills). So sind Seeds zum Üben und Teilen da, nicht zum Ausnutzen (entschieden – DECISIONS Abschnitt 4, P5).

### 8.5 Endlose Nacht (`endless_night`, nach MVP)

Kanon 10.5; bestätigt für die Zeit nach der ersten spielbaren Version (DECISIONS Q19a). Vorschlag für die Progression: keine FK, LS = 15 pro überlebter Minute × Regionsfaktor, Meilensteine (15/20/30 min) mit Titeln, lokale Bestenliste. Details nach dem MVP.

---

## 9. Ökonomie

### 9.1 Einnahmen pro Run (LS, ohne Verderbnis, ohne Nachtgrad, ohne `shard_sense`)

Annahmen: ca. 70 LS aus Pickups bei vollem Run (R1), 4 Elites à 5 LS, Regionswächter 15 LS, Level 30 (R6: 32).

| Region | Faktor | Sieg | Niederlage bei 6:00 | Niederlage bei 3:00 | Sieg mit dauerhaftem Pegel 50 (×1,5) | FK pro Sieg (erster / weitere) |
|---|---|---|---|---|---|---|
| R1 `lost_forest` | 1,0 | ≈ 315 | ≈ 107 | ≈ 42 | ≈ 470 | 3 / 1 |
| R2 `sunken_kingdom` | 1,2 | ≈ 500 | ≈ 128 | ≈ 50 | ≈ 750 | 3 / 1 |
| R3 `bloodlands` | 1,4 | ≈ 680 | ≈ 150 | ≈ 59 | ≈ 1 020 | 3 / 1 |
| R4 `eternal_ash` | 1,6 | ≈ 865 | ≈ 171 | ≈ 67 | ≈ 1 300 | 3 / 1 |
| R5 `damnation` | 1,8 | ≈ 1 050 | ≈ 193 | ≈ 76 | ≈ 1 570 | 3 / 1 |
| R6 `abyss` | 2,0 | ≈ 1 270 | ≈ 214 | ≈ 84 | ≈ 1 900 | 3 / 1 |

Zusätzliche FK: Verderbnis +1/+2 pro Sieg, Abgrundbote 25 %, Achievements 22 insgesamt, Nachtgrade 18 insgesamt (3 pro Region).

### 9.2 Ausgaben (Senken)

| Senke | Währung | Summe | Anmerkung |
|---|---|---|---|
| Funkenbaum | LS | 19 165 | +35 % Stärke (Deckel) |
| Waffen | LS | ≈ 10 000 | Annahme: ca. 30 kaufbare Waffen |
| Fähigkeiten | LS | ≈ 11 000 | Annahme: ca. 35 kaufbare Zauber und Techniken |
| Relikte | LS | 1 600 | 8 kaufbare Relikte |
| Verderbnis-Verbesserungen | LS | 1 700 | 6 |
| Wiederaufbau | LS | 21 000 | rein kosmetisch, später Abfluss |
| Klassen | FK | 58 | 21 von 25 kosten FK |
| Spezialisierungen B | FK | 56 | 28 × 2 |
| Nachtsiegel | FK | 21 | Grad 2–10 |

### 9.3 Zielkurve

Annahmen: 5 Runs pro Stunde; Siegquote steigt von ca. 20 % (erste Stunden) auf ca. 50 % (ab 10 h); durchschnittlicher dauerhafter Verderbnispegel ab 5 h ca. 25.

| Spielzeit | Runs (ca.) | LS verdient (kumuliert) | Ereignis (Ziel) |
|---|---|---|---|
| Run 1 | 1 | ≥ 50 | erste Funkenbaum-Stufe bezahlbar (Kanon 10.4) |
| Run 1–3 | 3 | ≈ 200 | Verderbnis frei (Run ≥ 5:00), erste kostenlose Klasse (Regionswächter) |
| 0,5–1,5 h | 3–8 | ≈ 600–1 200 | Bone King → Krone 1, Region 2, Ring 2, 4 FK → 1–2 Klassen |
| 2 h | 10 | ≈ 1 800 | Ring 1 fast voll, erste gekaufte Waffe und Fähigkeit, 4–6 Klassen |
| 5 h | 25 | ≈ 7 500 | Region 3, Reliktwiege, 7–9 Klassen, erste Spezialisierung B |
| 10 h | 50 | ≈ 22 000 | Blood Judge → 4 Kronen → Ring 3, Region 4, ca. 12 Klassen |
| 15 h | 75 | ≈ 38 000 | Region 5, Funkenbaum ca. 80 %, Großteil der Waffen und Fähigkeiten |
| 20–35 h | 100–175 | ≈ 50 000–110 000 | Abgrund, erster Sieg über The Origin; Funkenbaum voll |
| 40–60 h | 200–300 | – | alle 28 Klassen (Kanon 9.7) |
| 80+ h | 400+ | – | Nachtgrad 10 in mindestens einer Region |

Kontrollrechnungen:
- FK bis 60 h: ca. 18 (erste Siege) + ca. 110 (weitere Siege) + ca. 30 (Verderbnis) + ca. 10 (Abgrundbote) + 22 (Achievements) ≈ **190 FK**. Bedarf für Klassen und Spezialisierungen: 114 FK. Puffer für Nachtsiegel: ausreichend.
- Inhalts-LS (ohne Wiederaufbau) ≈ 43 500. Sie sind etwa bei 15–18 h ausgegeben (bestätigt – DECISIONS Q19c). Danach ist der Fortschritt bis zum Origin-Sieg reines Können und Wissen; LS fließen in Wiederaufbau und Endgame. Das ist gewollt (Grundsatz 2).
- **Stellschrauben** (in dieser Reihenfolge): Kosten der Waffen und Fähigkeiten, LS-Dropchance, Funkenrest-Faktor. Der Siegbonus bleibt wie im Kanon.

---

## 10. Speicherstand

### 10.1 Grundsätze

- Speicherung **lokal im Browser** (Kanon 2.2). Technik und Schlüsselnamen bestätigt `TECHNICAL_ARCHITECTURE.md` (Annahme A9: `localStorage`).
- Gespeichert wird **nur Meta-Progression**. Ein laufender Run wird nicht gespeichert (Ausnahme: Run-Quittung, 10.4).
- **Einstellungen** liegen in einem eigenen Schlüssel mit eigener Version und gehören nicht zum Progressionsstand.
- Kein Anti-Cheat. Eine Prüfsumme erkennt nur beschädigte Daten.

### 10.2 Inhalt

| Bereich | Inhalt |
|---|---|
| Kopf | `schema_version` (Ganzzahl), `game_version`, `created_at`, `updated_at`, `checksum` |
| Profil | Profil-ID, Spielzeit, gestartete Runs |
| Währungen | `lightshards`, `spark_cores` (Ganzzahlen ≥ 0) |
| Kronen | Liste der Kronen-IDs |
| Freischaltungen | je Typ eine Liste: Klassen, Spezialisierungen, Waffen, Fähigkeiten, Relikte, Verderbnis-Verbesserungen, Regionen, Herausforderungen, Kosmetik, Titel |
| Pool-Verwaltung | deaktivierte Waffen, Fähigkeiten, Relikte |
| Funkenbaum | **beides** je Knoten: gekaufte Stufe **und** eingestellte (aktive) Stufe (≤ gekaufte Stufe); nötig für Zurücksetzen und Abschalten (5.2, Q19d; `UI_UX_GUIDELINES.md` 8.4) |
| Vorauswahl | zuletzt gewählte Klasse, Region, Start-Relikt, Nachtgrad |
| Meisterschaft | Punkte je Klasse |
| Achievements | je ID: freigeschaltet am, Belohnung abgeholt |
| Statistik | Zähler für alle Bedingungstypen: Kills (gesamt, je Pfad, je Klasse), Runs, Siege je Region/Klasse/Pfad, Bestzeiten, höchste Verderbnisstufe, besiegte Abgrundboten, Regionswächter, gewählte Verbesserungen (distinct), Evolutionen, gefundene Relikte, Nachtgrade je Region |
| Entdeckungen | Codex (Evolutionen), gesehene Relikte, Lore-Einträge, Geheimnisse, Flüster-Fragmente |
| Endgame | Nachtsiegel, freigeschaltete Grade je Region, Herausforderungen je Region, Tagesglut (letztes Datum, Anzahl, Serie, lokale Bestwerte) |
| Flags | Verderbnis freigeschaltet, Erstlauf erledigt, gesehene Erklärungen |
| Run-Verlauf | Zusammenfassung der letzten 20 Runs (Klasse, Region, Dauer, Ausgang, LS) |
| Run-Quittung | offene Quittung eines laufenden Runs oder leer (10.4) |

Erwartete Größe: unter 100 KB.

### 10.3 Schreiben, Laden, Sicherung

- **Schreiben** am Run-Ende, nach jedem Kauf, nach Änderungen im Funkenbaum oder Pool und bei Achievements. Mehrere Änderungen innerhalb von 1 s werden zusammengefasst.
- Vor jedem Schreiben wird der zuletzt erfolgreich geladene Stand als **Sicherung** (zweiter Schlüssel) behalten.
- **Laden:** lesen → JSON prüfen → Prüfsumme prüfen → gegen das Schema der gespeicherten Version validieren → schrittweise migrieren → gegen das aktuelle Schema validieren → verwenden.
- **Fehlerfall:** Ist der Stand defekt, wird die Sicherung geladen. Ist auch sie defekt, wird der Rohtext unter einem Fehler-Schlüssel mit Zeitstempel aufbewahrt, ein neuer Stand begonnen und der Spieler informiert. Nichts wird stillschweigend gelöscht.
- **Neuere Version** als das Spiel kennt: Der Stand wird **nicht** überschrieben. Das Spiel meldet, dass eine neuere Version nötig ist, und startet nur im Nur-Lese-Modus oder mit einem neuen Profil nach Bestätigung.
- **Ein Spielstand** (entschieden – DECISIONS Abschnitt 4, UI O8).
- **Export und Import** als Datei (JSON) in der Chronik – **nach der ersten spielbaren Version** (UI O8). Import durchläuft denselben Ladeweg.

### 10.4 Run-Quittung

- Während eines Runs wird alle 30 s und bei jedem Wechsel des Browser-Tabs eine **Quittung** geschrieben: Klasse, Region, Zeit, eingesammelte LS, Level, Statistik-Zuwachs.
- Wird das Spiel geschlossen, ohne dass der Run endet, wird die Quittung beim nächsten Start als **Aufgabe** verbucht (Kanon 7.3: wie Niederlage). So geht kein Fortschritt verloren.
- Wird ein Run normal beendet, wird die Quittung gelöscht.
- Wird der Tab verborgen oder verliert das Fenster den Fokus, pausiert das Spiel (Kanon 2.4, Auto-Pause bei Fokusverlust; UI K5 angenommen). Ist die Auto-Pause abgeschaltet, sichert die Quittung beim Tabwechsel trotzdem den Stand.

### 10.5 Versionierung und Migration

- `schema_version` beginnt bei 1. Jede Formatänderung erhöht sie um 1.
- Für jede Version gibt es eine **reine Migrationsfunktion** `vN → vN+1`. Sie werden nacheinander angewendet. Jede Migration hat einen Test mit einem gespeicherten Beispielstand (Fixture).
- **Umbenannte IDs:** Die Daten führen eine Alias-Tabelle (alte ID → neue ID). Sie wird bei jeder Migration angewendet.
- **Entfernte Inhalte:** Wurde ein gekaufter Inhalt entfernt, werden seine Kosten erstattet. Wurde ein Funkenbaum-Knoten gekürzt, werden überzählige Stufen erstattet. Unbekannte IDs ohne Alias werden mit Erstattung entfernt und protokolliert.
- **Neue Inhalte:** Neue Felder erhalten Standardwerte. Neue Inhalte mit erfüllten Bedingungen werden beim Laden sofort freigeschaltet (Bedingungsprüfung über die Statistik).
- **Kostenänderungen** wirken nur auf künftige Käufe. Keine rückwirkende Erstattung oder Nachforderung.
- Änderungen am Speicherformat werden in jedem Bericht des Besitzers hervorgehoben.

---

## 11. Datenmodell (Felder)

Datenschema und Typen legt `TECHNICAL_ARCHITECTURE.md` fest. Fachlich nötig sind:

**Upgrade-Angebot (Feld an Waffen, Fähigkeiten, Passiven, Klassen-Upgrades):** `id`, `kind` (`weapon`, `ability`, `passive`, `class_ability_stage`, `ultimate_stage`, `class_upgrade`, `evolution`), `paths`, `class_only?`, `specialization_only?`, `base_weight`, `min_level`, `max_stage`, `requires`, `excludes`, `tags`, `synergy_tags`, `school?`, `evolution_partner?` (ID oder Attribut), `unlock`.

**Passiv:** zusätzlich `stat` oder `rule`, `value_per_stage`, `integer_stat` (ja/nein), `source` (`general`, `magic`, `class`).

**Klassen-Gewichtsregel** (an der Klasse bzw. Spezialisierung): `class_weight_rule[]` mit `replaces?` (z. B. `lead_weapon`), `condition` (z. B. `weapon_family_not_equipped`), `factor`.

**Essenz:** `essence_orb_values` (`small`, `medium`, `large`), `essence_by_role`, `essence_time_mult[]` (ab Sekunde, Faktor), `essence_region_mult` je Region, Budget-Tabellen für Simulationen (2.3); Magnet `magnet` (`radius_per_pickup_radius`, `start_speed`, `acceleration`, `max_speed`, `collect_distance`; 2.1).

**Relikt:** `id`, `name_key`, `description_key`, `flavor_key`, `rarity`, `paths`, `tags`, `synergy_tags`, `effects` (Effekt-Bausteine), `drawback_effects?` (nur verderbt), `sources` (`relic_chest`, `chest_corrupted`, `start`), `startable`, `unlock`, `hud_elements?`.

**Funkenbaum-Knoten:** `id`, `ring`, `stat` oder `rule`, `value_per_rank`, `costs[]`, `strength_budget`.

**Freischaltung:** `conditions[]` (`type`, `params`), `cost` (`lightshards?`, `spark_cores?`), `hidden?`, `hint_key?`.

**Achievement:** `id`, `name_key`, `conditions[]`, `rewards[]` (`lightshards`, `spark_cores`, `unlock`, `cosmetic`, `title`), `hidden`.

**Nachtgrad, Herausforderung, Tagesmodifikator:** `id`, `modifiers[]` (gemeinsame Effekt-Bausteine), `rewards`.

**Progressionsparameter:** XP-Formel (`a`, `b`, `c`), Optionenzahl, `max_evolutions_per_offer` (2.5.5), Gewichtsfaktoren aus 2.5.4, Garantie-Schwellen, Seltenheitsgewichte und Glücksformel, Truhenregeln, Drop-Chancen, Auszahlungsformel, Meisterschaftspunkte und Ränge.

---

## 12. MVP-Umfang

Abgestimmt auf Kanon 11. Die erste spielbare Version ist der MVP, erreicht in **Milestone 2** (Run-Progression) und **Milestone 3** (Meta, Refugium, Relikte, Verderbnis) – bestätigt, DECISIONS Q21a.

| Bereich | MVP | Milestone |
|---|---|---|
| XP und Level-up | XP-Kurve, Essenzmengen und Budget R1 (2.2–2.4), Upgrade-Auswahl mit Gewichten und Garantien (2.5) | M2 |
| Spezialisierung | Wahl bei Level 15 (Q8), je Startklasse eine Spezialisierung (A) | M2 |
| Passive | 10 allgemeine: `war_fervor`, `vital_ember`, `mending_ash`, `fleetfoot`, `quick_hands`, `clear_mind`, `wide_reach`, `keen_eye`, `lodestar`, `lingering`; bis zu 4 magische: `spell_weave`, `mana_overflow`, `resonant_edge`, `prism_heart` (Q21c, 3.3); klassenexklusive Passive der Startklassen | M2 |
| Elite-Truhe | Upgrade-Auswahl (`chest_elite`) | M2 |
| Auswahlhilfen | `reroll`, `banish`, `skip` (Ladungen nur über den Funkenbaum) | M3 |
| Relikte | 10: Nr. 1–6, 9, 17, 18 aus 4.2/4.3 sowie `vigil_lamp` (ohne Kauf, im Startpool); Relikt-Truhe (`chest_relic`) | M3 |
| Verderbnis | Freischaltung nach Run ≥ 5:00 (Q18c), 4 Verbesserungen; erste Meta-Freischaltung `restless_dead` (5.8); 15 % Lore-Fragment beim Abgrundboten (5.9); verderbte Truhe mit `hollow_chalice` und `abyssal_compass` (Abgrundbote im MVP, Q21b) | M3 |
| Funkenbaum | 10 Knoten: Ring 1 (7) + `ward`, `mend`, `haste`; Zurücksetzen und Abschalten (Q19d) | M3 |
| Meta | Refugium (Stationen aus 5.1, soweit Inhalte vorhanden), LS, FK, Krone von Veyrwald, Freischaltung Region 2 vorbereitet, Hunter als erste freischaltbare Klasse (`run_survived: 360`, Q7), Speichern und Laden mit Version 1 und Migrationsgerüst, ein Spielstand | M3 |
| Achievements | 1–4, 11, 16–19 | M3 |
| nicht im MVP | Nachtgrade, Endlose Nacht, Herausforderungen, Tagesglut, Seed-Runs (Q19a), Wiederaufbau, Geheimnisse, Export/Import (UI O8), Zauberfusionen (Q9) | später |

- **Evolutionspartner im MVP:** `lingering` (`duration`) ersetzt `insight` (`xp_gain`) in der MVP-Liste. Ohne `duration`-Passiv wären `winter_crown` (`frost_ring`) und die Axt-Evolution (`woodcutters_grief`) im MVP unerreichbar. `xp_gain` kommt im MVP über den Funkenbaum-Knoten `wisdom` und `restless_dead`. Weiterhin **ohne MVP-Partner**: `amount` (Familie `arcane_focus`, `chaos_shard_focus`) und `resource_gain` (Familie `soul_focus`, `soulcatcher`); Abstimmung mit WEAPON offen (MVP-Waffe tauschen oder Evolution im MVP nicht anbieten).
- In Milestone 2 gibt es noch keine Meta-Währung. Ersatzbelohnung „15 Lichtscherben“ (`fallback_shards`) und `skip` werden in M2 nur gezählt und erst ab M3 ausgezahlt bzw. angeboten.

---

## 13. Testkriterien

Für den QA & Test Engineer und für die eigenen Unit-Tests. Alle Zufallstests mit festem Seed.

**XP und Level-up**
- `xp_to_next` liefert die Werte der Tabelle 2.2 (Level 1–32).
- Überschuss-XP wird übertragen; ein großer Essenzschub erzeugt mehrere Level-up-Einträge in richtiger Reihenfolge.
- `xp_gain` wird bei +100 % gedeckelt.
- Essenz: Kugelwerte 1 / 2 / 10, Rollenwerte aus 2.3.2, Zeitfaktor an den Grenzen 5:59 / 6:00 / 6:59 / 7:00, Regionsfaktor R1–R6; Zusammenführung erhält die Summe exakt (Dezimal).
- Budget-Simulation (Referenz-Build, fester Seed): Level 15 bei 4:00 ± 0:20, Level 28–32 bei 8:30, Abgrund Level 30–34 bei 9:00; Essenz je Minute innerhalb ±15 % von 2.3.4/2.3.5.
- Spezialisierungsdialog erscheint genau einmal, bei Level 15, vor der Auswahl von Level 15, auch wenn Level 15 innerhalb eines Mehrfach-Level-ups erreicht wird. Er erscheint immer (mindestens Spezialisierung A wählbar), gesperrte Spezialisierungen als nicht wählbarer Umriss (DR C22).

**Upgrade-Auswahl** (Eigenschaftstests über 10 000 Seeds und zufällige Build-Zustände)
- Immer 2–4 Optionen gemäß 2.5.1, alle unterschiedlich, alle gültig.
- Nie ein Pfadverstoß: Steel erhält nie `spell`, `summon`, Schule oder Mana; Union nie `necromancy`, `corruption_magic`, `bow`, `crossbow`, `staff`, `summoning_catalyst`; Arcane nie physische oder hybride Waffen oder Techniken. Kandidaten erscheinen nur für Pfade in `paths`.
- `synergy_tags` lösen nie einen Pfadfilter aus (z. B. allgemeines Passiv mit Syn.: `spell` bleibt für Steel erlaubt, wenn `paths` Steel enthält); `gravebloom` wird Steel angeboten.
- Weaponmaster: neue Waffe einer nicht ausgerüsteten Familie erhält ×2, einer ausgerüsteten ×1; der Leitwaffen-Faktor greift für ihn nie (`class_weight_rule`).
- Passiv-Pool aus drei Quellen: magische Passive nur laut `paths`, klassenexklusive nur für die passende Klasse bzw. Spezialisierung; zusammen nie mehr als 4 Passiv-Slots.
- Nie eine neue Waffe, Fähigkeit oder ein neues Passiv bei vollem Slot; nie eine Stufe über dem Maximum.
- Garantien G1–G4 werden eingehalten, wenn passende Kandidaten existieren.
- Bereite Evolution erscheint garantiert und bleibt garantiert, bis sie gewählt wird.
- Mehrere bereite Evolutionen: Jedes Angebot (Level-up, Elite-Truhe) enthält genau eine, die des zuerst erworbenen Gegenstands.
- Magnet (2.1): Eine Kugel am Rand des Grund-Sammelradius erreicht einen Spieler, der mit 320 u/s oder per Dash flieht; nach einem Bild mit `dt` = 0,1 s liegt keine Kugel hinter dem Spieler (kein Überschießen).
- Leerer Pool: Ersatzbelohnungen, kein Absturz, keine leeren Plätze.
- Seltenheitsverteilung über 100 000 Würfe weicht bei Glück 0, 50, 100 um höchstens 0,5 Prozentpunkte von Tabelle 2.5.8 ab.
- Ganzzahl-Akkumulation von `amount`: 1,6 + 1,0 → wirksam 2.

**Auswahlhilfen**
- `reroll`, `banish`, `skip` verbrauchen genau eine Ladung; ohne Ladung nicht nutzbar.
- Verbannte Inhalte erscheinen im Run nie wieder; eigene Gegenstände und Evolutionen sind nicht verbannbar.
- Abgrundkompass sperrt `reroll`.

**Truhen und Relikte**
- Höchstens 6 Elite- und Relikt-Truhen pro Run; höchstens 1 Umwandlung Elite → Relikt-Truhe.
- Relikt-Truhe bietet nur freigeschaltete, pfad-erlaubte, nicht besessene Relikte; Seltenheits-Rückfall nach 2.8.
- Verderbte Relikte erscheinen nur in verderbten Truhen und verändern den Verderbnispegel nie.
- Volle Relikt-Slots: Ersetzen oder Ablehnen (+25 LS).

**Run-Ende und Meta**
- Auszahlungsformel für die Beispiele aus 9.1 (Toleranz ±1 LS).
- Erstlauf-Garantie 50 LS.
- Verderbnis-Multiplikator nutzt nur den dauerhaften Pegel.
- Funkenbaum: Summe der Stärkebeiträge ≤ 35 %; Zurücksetzen erstattet 100 %; abgeschaltete Stufen wirken nicht.
- Jede Freischaltbedingung jedes Typs aus 5.3 wird mit positivem und negativem Fall geprüft.
- Datenvalidierung: alle Inhalts-IDs **global eindeutig** über alle Inhaltsarten und Dokumente (Kanon 8.1: Waffen, Fähigkeiten, Evolutionen, Passive aller drei Quellen, Relikte, Verderbnis-Verbesserungen, Klassenmerkmale, Spezialisierungen, Funkenbaum-Knoten), alle Referenzen (Partner, Bedingungen, Belohnungen) existieren, alle Werte in den Kanon-Grenzen.
- `queens_tear` zusammen mit anderen `damage_reduction`-Quellen überschreitet nie 40 %.

**Speicherstand**
- Speichern → Laden ergibt einen gleichen Stand.
- Migration v1 → aktuelle Version mit Fixture für jede Version.
- Defekter Stand → Sicherung wird geladen; beide defekt → neuer Stand, Rohtext aufbewahrt.
- Neuere Version wird nicht überschrieben.
- Alias-Tabelle und Erstattung entfernter Inhalte.
- Run-Quittung wird nach Neustart als Aufgabe verbucht und danach gelöscht.

---

## 14. Annahmen über andere Systeme

| # | System | Annahme | Status |
|---|---|---|---|
| A1 | `ENEMY_BOSS_DESIGN.md` | ~~liefert das Essenz-Budget und Essenzwerte pro Rolle~~ → ENEMY weist nur Größenklassen (`essence_drop`) zu und stimmt Spawnraten auf das Budget ±15 % ab; Mengen, Rollenwerte und Budget stehen in 2.3 | **entschieden – DR C11** (Zuständigkeit); offen bei ENEMY: Rate in Abschnitt III (3:00–4:00) und Gesamtschätzung der Kills angleichen |
| A2 | `ENEMY_BOSS_DESIGN.md` | Mechaniken, auf die Geheimnisse 3–5 zählen, sind messbar: Urteilszonen-Treffer (Blood Judge), verschlungene Pickups (Devourer), Totenglocke | offen |
| A3 | `CLASS_SYSTEM.md` | jede Klasse nennt Leitwaffenfamilien (Gewicht ×2) oder eine `class_weight_rule`, Primär- und Sekundärschule, klassenspezifische Upgrades mit `min_level`, Spezialisierung A ohne Kosten, Klassen-Freischaltungen im Modell aus 5.4 | Spezialisierung A mit der Klasse: **entschieden – Kanon 8.7 (K6)**; Weaponmaster-Regel: **entschieden – DR C25**; Rest offen |
| A4 | `COMBAT_SYSTEM.md` | Rüstungsformel, bei der 10 Rüstung früh etwa 10 % Schadensreduktion bedeuten; sonst werden `iron_skin` und `ward` angepasst | offen (Q20b: Gegnerrüstung gegen alle Schadensarten betrifft nur Gegner) |
| A5 | `COMBAT_SYSTEM.md` | Schadensgruppen für Funkenbaum-Basis, Passive, bedingte Boni (`executioner`, `second_wind`, `momentum`) und Relikte; `damage_reduction` als Kampf-Modifikator mit Deckel 40 % | Deckel: **entschieden – Kanon 8.3 (8.18-9), DR C21**; Schadensgruppen offen |
| A6 | `WEAPON_SYSTEM.md`, `MAGIC_SYSTEM.md` | jede Waffe und Fähigkeit trägt `unlock`, `base_weight`, `min_level`, `tags`, `synergy_tags` und `evolution_partner` (ID oder Attribut, Abschnitt 3 oder 4); Startpool mind. 4 Waffen und 6 Fähigkeiten pro Pfad | `base_weight` statt Waffenseltenheit: **entschieden – DECISIONS Q14, DR C15**; Partnermodell: **Kanon 8.7, DR C17**; `synergy_tags`: **Kanon 8.11, DR C09** |
| A7 | `ENEMY_BOSS_DESIGN.md`, Gameplay Developer | Geheimschreine (`secret_shrine`) und Kartenmarken können pro Region platziert werden | ID: **entschieden – Kanon 8.10 (K1)**; Platzierung offen |
| A8 | `UI_UX_GUIDELINES.md` | Dialoge: Level-up (2–4 Optionen, Seltenheit, Stufe, „Neu“, Evolution), Spezialisierung (immer bei Level 15, A wählbar, B als Umriss), Truhe, Relikt ersetzen; Eingabesperre 0,4 s; Refugium-Stationen; Funkenbaum mit kostenlosem Zurücksetzen und Abschalten; Fortschrittsanzeigen für Bedingungen | Spezialisierungsdialog und Reset: **entschieden – DR C22, DECISIONS Q8, Q19d** (UI zieht nach) |
| A9 | `TECHNICAL_ARCHITECTURE.md` | `localStorage`, zwei Schlüssel (Stand, Sicherung), Event-Namen, Schema-Validierung an der Grenze | offen (TA T9) |
| A10 | Gameplay Developer | Spiel pausiert, wenn der Tab verborgen wird oder der Fokus verloren geht | **entschieden – Kanon 2.4 (UI K5)** |
| A11 | `CORRUPTION_SYSTEM.md` | Abgrundbote lässt `chest_corrupted` fallen; Widerstehen +10 LS; Meta-Multiplikator wie 8.2 | offen (keine Abweichung bekannt) |
| A12 | `MAGIC_SYSTEM.md`, `CLASS_SYSTEM.md` | Passiv-IDs der magischen und klassenexklusiven Passive sind global eindeutig; das Passiv `soul_lantern` heißt jetzt `soul_beacon` (Seelenfanal); Schulbezüge stehen in `synergy_tags` | **entschieden – DR C09**; MAGIC umgesetzt; `tailwind` (CLASS) vs. früheres allgemeines `tailwind` hier durch `driving_wind` gelöst |

---

## 15. Kanon-Änderungsvorschläge

An den Project Director bzw. Game Designer (Kanon 8.17). **Alle sieben angenommen** (DR 3.6) und im Kanon umgesetzt; in diesem Dokument eingearbeitet.

| # | Fundstelle | Problem | Vorschlag | Status |
|---|---|---|---|---|
| K1 | Kanon 8.10 (Pickups / Interaktionsobjekte) | Geheimnisse brauchen ein versteckbares Interaktionsobjekt. Kanon 2.3 erwähnt „Schrein“, es gibt aber keine ID. | Interaktionsobjekt `secret_shrine` (Geheimschrein) ergänzen. | angenommen – Kanon 8.10 (8.18-13) |
| K2 | Kanon 8.10, `chest` | Es gibt Elite-, Relikt- und verderbte Truhen, aber nur `chest` und `chest_corrupted` als IDs. | Unter-IDs `chest_elite`, `chest_relic`, `chest_corrupted` festlegen. | angenommen – Kanon 8.10 (8.18-13) |
| K3 | Kanon 8.2.2 | Steel darf `corruption`-Schaden nur über Verderbnis-Verbesserungen verursachen. Verderbte Relikte (z. B. `gravebloom`) sind keine Verbesserungen. | Entweder „Verderbnis-Verbesserungen **und verderbte Relikte**“ erlauben, oder es bleibt beim Pfadfilter. | angenommen (Variante 1) – Kanon 8.2.2 (8.18-8), DR C13; `gravebloom` für alle Pfade |
| K4 | Kanon 8.9 / 8.3 | Seltenheitsfaktor auf ganzzahligen Attributen (`amount`) ist undefiniert. | Regel aufnehmen: Ganzzahlige Attribute werden als Dezimalwert summiert, wirksam ist der abgerundete Wert. | angenommen – Kanon 8.9 (8.18-12), auch `revives` |
| K5 | Kanon 8.8 | „Max. Stufe 5“ für Passive. `multitude` hat nur 3 Stufen. | Klarstellen: 5 ist die Obergrenze, einzelne Passive dürfen weniger haben. | angenommen – Kanon 8.8 (8.18-12) |
| K6 | Kanon 8.7, Spezialisierung | „Freischaltung über Meta“ – unklar, ob die erste Spezialisierung kostenlos mit der Klasse kommt. | Klarstellen: erste Spezialisierung mit der Klasse, weitere über Meta. | angenommen – Kanon 8.7 (8.18-11) |
| K7 | Kanon 8.11, Thema-Tags | Relikte und Passive mit Pickup-, Funken- oder Ultimate-Bezug nutzen `pickup` bzw. den Objektart-Tag `ultimate` als Synergie-Tag. | Bestätigen, dass Objektart-Tags (`ultimate`) als Synergie-Tags an Passiven und Relikten erlaubt sind. | angenommen, aber nur in `synergy_tags` – Kanon 8.11 (8.18-14), DR C09 |

Keine neuen Kanon-Änderungsvorschläge in dieser Fassung.

---

## 16. Offene Fragen

**Alle Fragen P1–P10 sind entschieden.** Zurzeit ist keine Frage offen.

| # | Frage | Ergebnis | Status |
|---|---|---|---|
| P1 | Soll ein Level-up heilen (z. B. 5 % max. Leben)? | nein | entschieden – siehe DECISIONS Abschnitt 4 (Standardentscheidung) |
| P2 | Ist **kostenloses Zurücksetzen** und **Abschalten** des Funkenbaums gewünscht? | ja | entschieden – siehe DECISIONS Q19d / DR C22 |
| P3 | Ist die **Pool-Verwaltung** (Inhalte deaktivieren) gewünscht oder zu komplex für Einsteiger? | ja, Station erscheint erst nach Run 2 | entschieden – siehe DECISIONS Abschnitt 4 |
| P4 | **Tagesglut** nur lokal (ohne Server) – reicht das? | ja, kein externer Dienst | entschieden – siehe DECISIONS Abschnitt 4 |
| P5 | Seed-Runs ohne FK und Kronen – fair genug? | ja | entschieden – siehe DECISIONS Abschnitt 4 |
| P6 | Verderbte Relikte mit Vor- und Nachteil, ohne Verderbniswert (`CORRUPTION_SYSTEM.md` V3)? | ja, für alle Pfade | entschieden – siehe DECISIONS Abschnitt 4 / DR C13 |
| P7 | Abgrundbote mit 15 % Chance auf Lore-Fragment (`CORRUPTION_SYSTEM.md` V7)? | ja | entschieden – siehe DECISIONS Abschnitt 4 |
| P8 | Kronen-IDs nach Königreichen (`crown_veyrwald` …) hängen an Kanon F2. | Königreichsnamen bleiben | entschieden – siehe DECISIONS Q17a |
| P9 | Sollen Nachtsiegel FK kosten oder allein über Siege freigeschaltet werden? | FK | entschieden – siehe DECISIONS Q19b |
| P10 | Ist ein Inhalts-LS-Bestand, der bei ca. 15–18 h ausgeschöpft ist, gewünscht, oder soll Meta länger tragen? | ja; danach Wiederaufbau und Endgame | entschieden – siehe DECISIONS Q19c |

**Offene Abstimmungen (keine Fragen an den Projektinhaber):**
- ENEMY: Spawnrate Abschnitt III (3:00–4:00) und Gesamtschätzung der Kills an 2.3.4 angleichen (DR C11).
- WEAPON: MVP-Evolutionen ohne Partner-Passiv im MVP (`amount`, `resource_gain`; 12).
- GDD 10.6: „Verderbnispegel 100“ als **dauerhafter** Pegel lesen (7).
- CLASS: `class_weight_rule` in den Klassendaten des Weaponmaster anlegen (2.5.4).

---

## Änderungsprotokoll

| Datum | Änderung | Grundlage |
|---|---|---|
| 2026-12-02 | Status „Entwurf – Entscheidungen eingearbeitet“; Kennzeichnung „Entschieden“ | DECISIONS 2, 4, 5, 7 |
| 2026-12-02 | 2.1/2.3: Essenzmengen je Kugelgröße (1 / 2 / 10) und je Rolle verbindlich; Zeitfaktor und Regionsfaktor; Budget mit Soll-Kills; Abgrund-Budget bis 9:00 (Level 32); 2.2 um Level 33–34 ergänzt; Zusammenführung nach Summe | DR C11, DECISIONS Q18a |
| 2026-12-02 | 2.5.3/2.5.4: Pfadfilter nur über `tags`/`school`/Kosten und `paths`, nie `synergy_tags`; `class_weight_rule` (Weaponmaster ×2 für nicht ausgerüstete Familie); `base_weight` statt Waffenseltenheit; Synergie wertet `synergy_tags` aus | DR C09, C25, C15; DECISIONS Q14 |
| 2026-12-02 | 2.5.6: Evolutionspartner ID oder Attribut, Relikte nur über `evolution_catalyst` | DR C17; DECISIONS 4 (WQ6, W5) |
| 2026-12-02 | 2.7, 5.2, 5.5: Spezialisierungsdialog und Funkenbaum-Reset/Abschalten als entschieden markiert | DECISIONS Q8, Q19d; DR C22 |
| 2026-12-02 | 2.8: Truhen-IDs `chest_elite`, `chest_relic` | Kanon 8.10 (K2) |
| 2026-12-02 | 3.1 neu: Passiv-Pool aus drei Quellen, `tags`/`synergy_tags`, globale ID-Eindeutigkeit; 3.3 neu: Gesamtliste; `kindling` → Syn.: `ultimate`; `tailwind` → `driving_wind` | DR C09; Kanon 8.1, 8.11 |
| 2026-12-02 | 4: Pfadfilter über `paths`, `synergy_tags` an `tallow_candle`, `mana_lens`, `choir_silence`, `black_tallow`; `queens_tear` 4 s / `damage_reduction` +40 % (vorher 3 s / −50 %); `gravebloom` für alle Pfade; verderbte Relikte als entschieden | DR C21, C13, C09; DECISIONS 4 (V3/P6) |
| 2026-12-02 | 5.2: Knoten `reach` → `far_grasp`, `charge` → `spark_glow` | Kanon 8.1, DR C09 |
| 2026-12-02 | 5.4, 5.8, 5.9, 7, 8: Hunter (`run_survived: 360`), Verderbnis nach Run ≥ 5:00, Kronen-Namen, Lore-Chance 15 %, Schwarzer Funke, Nachtgrade/Nachtsiegel/Endlose Nacht nach der ersten spielbaren Version als entschieden markiert | DECISIONS Q7, Q17a, Q18b/c, Q19a/b, Z1, 4 (P4, P5, P7) |
| 2026-12-02 | 9.3, 10: Meta-Ende 15–18 h bestätigt; ein Spielstand, Export/Import nach MVP; Auto-Pause bei Fokusverlust | DECISIONS Q19c, 4 (UI O8); Kanon 2.4 |
| 2026-12-02 | 11: Felder `synergy_tags`, `source`, `class_weight_rule`, Essenz-Parameter | DR C09, C11, C25 |
| 2026-12-02 | 12: MVP nach Milestone 2 / 3 aufgeteilt; 10 allgemeine + bis zu 4 magische Passive; verderbte Truhe im MVP | DECISIONS Q21a–c; Kanon 11 |
| 2026-12-02 | 13–16: neue Testkriterien; Annahmen mit Status (A12 neu); K1–K7 angenommen; P1–P10 entschieden | DR 3.6, 5; DECISIONS |
| 2026-12-03 | Nachzug aus anderen Korrekturen: Passiv `soul_beacon` (Seelenfanal) statt `soul_lantern`; `restless_dead` als erste Meta-Freischaltung der Verderbnis im MVP; Hunter als erste freischaltbare Klasse in Milestone 3; Speicherstand mit gekaufter **und** aktiver Stufe je Funkenbaum-Knoten; MVP-Passiv `lingering` (`duration`) statt `insight`, damit `winter_crown` und die Axt-Evolution im MVP erreichbar sind | MAGIC 13, CORRUPTION, CLASS, UI 8.4, MAGIC 15.1, WEAPON 4.2 |
| 2026-12-06 | 2.5.5/2.5.6: höchstens **1** Evolution pro Angebot (vorher 2), Datenwert `max_evolutions_per_offer`; bei mehreren bereiten Evolutionen zuerst die des zuerst erworbenen Gegenstands; 2.1: Magnetwerte festgelegt (Start 250 u/s, 1 500 u/s², max. 900 u/s, Einsammeldistanz 16 u) mit Regeln zu Dauerhaftigkeit, Überschießen und Spielzeit; 11 und 13 ergänzt | Widerspruch zu WEAPON 4.2, Vorschlag J1 (MILESTONE_2_PLAN); Entscheidung game-designer, DESIGN_REVIEW Änderungsprotokoll |
