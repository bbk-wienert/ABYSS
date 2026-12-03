# Gegner- und Bossdesign

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Gegnertypen, Gegnerrollen, Verhalten, Regionswächter, Bosse, Sondergegner der Verderbnis, Spawn-System, Wellenpläne und Gegner-KI von **ABYSS – THE LAST SPARK**. Besitzer: **enemy-boss-designer**.

Dieses Dokument baut auf dem Kanon in `GAME_DESIGN.md` (Abschnitt 8) und auf `CORRUPTION_SYSTEM.md` (Abschnitt 9) auf. Rollen-IDs, Regionen, Boss-IDs, Schadensarten, Statuseffekte und Tags stammen von dort. Bei Widerspruch gilt der Kanon.

**Verbindliche Grundlage dieser Fassung:** `DECISIONS.md` (Abschnitt 2: Q1–Q22, Z1–Z5; Abschnitt 4: vorläufige Standardentscheidungen; Abschnitte 5 und 7) und `DESIGN_REVIEW.md` (Abschnitte 3 und 5). Wichtigste Folgen für dieses Dokument: **The Silent Choir** ist der sechste Boss (Q3); feste Sichtfläche **1920 × 1080 u** (Q4, DR C05); `dash` mit 1 Ladung und 3 s Abklingzeit, jeder Angriff bleibt ohne `dash` vermeidbar (Q6); Blut stilisiert und abschaltbar (Q10); Runs ca. 10 Minuten, Abgrund ca. 12 Minuten (Q18 a); Gegnerprojektile werden von Hindernissen blockiert, Gegnerrüstung wirkt gegen alle Schadensarten (Q20); MVP-Gegner = Region 1 plus Abgrundbote und Wiedergänger (Q21 b); globaler Zeitfaktor (Q22). Querverweise: „DECISIONS Qxx“ = `DECISIONS.md`, „DR Cxx“ = `DESIGN_REVIEW.md`.

Kennzeichnungen:
- **Startwert** – Ausgangspunkt für das Balancing. Alle Zahlen in diesem Dokument sind Startwerte, sofern nicht anders angegeben. Sie werden in den Gegner- und Wellendaten gepflegt, nicht im Code.
- **Vorschlag** – Erfindung dieses Dokuments, die über die Vorgaben in `GAME_DESIGN.md` hinausgeht und bestätigt werden muss.
- **MVP** – gehört zum Gegnerumfang der ersten spielbaren Version (DECISIONS Q21 b): Region 1 (`lost_forest`: 7 Gegner, 2 Elites, Regionswächter `barrow_warden`, Boss `bone_king` inkl. Abgrundecho-Variante), Abgrundbote, Wiedergänger, dazu Spawn-System, Wellenplan R1 und Gegner-KI (Abschnitte 8–9). Alles andere folgt nach dem MVP.
- **Einheiten:** Alle Längen sind **Welteinheiten** (`u`); die Angabe „px“ in diesem Dokument bedeutet immer `u` (Kanon 8.1, DR C05). Sichtbare Weltfläche fest **1920 × 1080 u** (halbe Breite 960 u, halbe Höhe 540 u, halbe Diagonale ≈ 1 100 u). Spieler-Grundtempo **200 u/s**. 1 Art-Pixel = 3 u (`ART_DIRECTION.md` 2.3).
- **Zeiten** laufen über die zentrale Spielzeit mit globalem Zeitfaktor (DECISIONS Q22). Alle Zeitangaben und Mindestdauern beziehen sich auf Spielzeit bei Faktor 1,0; eine Option „Spieltempo“ gibt es in der ersten spielbaren Version nicht.
- Zahlen im Text mit Dezimalkomma; in den Daten als Dezimalzahl (0,15 → `0.15`), Zeiten in Sekunden (Kanon 8.1).

---

## Inhalt

1. Designprinzipien
2. Skalierung und Fairness-Obergrenzen
3. Datenmodell der Gegner
4. Gegnerrollen
5. Gegner pro Region
6. Bosse
7. Sondergegner der Verderbnis
8. Spawn-System und Wellen
9. Gegner-KI
10. Testkriterien
11. Annahmen über andere Systeme
12. Kanon-Änderungsvorschläge
13. Offene Fragen

---

## 1. Designprinzipien

### 1.1 Leitsätze

1. **Eine Rolle pro Gegner.** Jeder Gegner hat genau eine Rolle aus dem Kanon (8.15). Die Rolle bestimmt Zweck, Werte-Spanne und Spawn-Gewichtung. Ein Gegner, dessen Rolle man nicht in einem Satz erklären kann, wird nicht gebaut.
2. **Einfache Gegner, komplexe Mischung.** Normale Gegner haben genau ein Bewegungsverhalten und höchstens einen eigenen Angriff. Die Komplexität entsteht aus der Kombination der Rollen in einer Welle, nicht aus dem einzelnen Gegner.
3. **Silhouette vor Detail.** Jede Rolle hat eine eigene, regionsübergreifende Silhouettensprache (Abschnitt 1.2). Ein Spieler erkennt die Rolle eines neuen Gegners sofort, auch in einer unbekannten Region.
4. **Jeder gefährliche Angriff ist angekündigt** (Abschnitt 1.3). Unangekündigt ist nur Kontaktschaden und der Treffer langsamer, sichtbarer Projektile; beide sind gedeckelt (Abschnitt 2.4).
5. **Druck in Wellen.** Gegnerdichte und Gefahr steigen in Wellen, nicht linear (Kanon 7.2). Nach jedem Höhepunkt folgt eine Atempause.
6. **Bosse lehren, dann prüfen.** Phase 1 eines Bosses zeigt das Grundvokabular. Jede weitere Phase fügt höchstens **eine** neue Mechanik hinzu.
7. **Eigene Entwürfe.** Alle Gegner und Bosse sind für ABYSS entworfen. Keine Namen, Figuren oder unverwechselbaren Mechaniken anderer Spiele.

### 1.2 Lesbarkeit

| Rolle | Silhouette und Bewegung (Richtung für `ART_DIRECTION.md`) |
|---|---|
| `swarm` | klein (Radius 12–16 px), niedrig, in Gruppen; flinke, gleichförmige Bewegung |
| `brute` | groß (Radius 26–34 px), breite Schultern, langsam, schwere Schritte |
| `ranged` | mittelgroß, aufrecht, deutlich sichtbare Waffe oder Geschossquelle; bleibt auf Abstand |
| `charger` | gestreckt, nach vorn geneigt; vor dem Ansturm deutliches Zurückziehen und Scharren |
| `support` | mittelgroß, leuchtendes Element (Laterne, Glocke, Trommel), sichtbare Verbindungslinien zu verstärkten Gegnern |
| `elite` | 1,5-fache Größe der Grundform, eigener Umriss-Schimmer, Lebensleiste über dem Kopf |
| `miniboss` | 2- bis 2,5-fache Größe, Namensbanner und Lebensleiste am oberen Bildrand |
| `boss` | eigene Größe, Bossleiste mit Phasenmarken am oberen Bildrand |

Regeln:
- Gegnerische Angriffsankündigungen werden **über** allen Spielereffekten gezeichnet (Kanon 1.3, Säule 4).
- Die Warnfarbe für Ankündigungen ist exklusiv für Gegnerangriffe reserviert (Token: `ART_DIRECTION.md`).
- Gegner-Buffs (Abschnitt 3.3) zeigen sich als sichtbare Verbindung zwischen Unterstützer und Ziel, nie nur als Zahl.
- Gegner, die einen Buff tragen, bekommen ein kleines, rollenunabhängiges Symbol über dem Kopf.

### 1.3 Telegraph-Regeln (Angriffsankündigungen)

| Klasse | ID | Mindestdauer | Verwendung | Darstellung | Ton |
|---|---|---|---|---|---|
| Klein | `minor` | **0,6 s** | Angriffe normaler Gegner, kleine Angriffe von Elites und Bossen | Aufleuchten des Gegners + Bodenmarke, die sich füllt | nur für die 3 nächsten Gegner gleichzeitig |
| Groß | `major` | **1,0 s** | Boss-Großangriffe, Schwerangriffe von Elites, Regionswächtern und Abgrundbote | Bodenmarke mit Füllanzeige + Kontur, Gegner-Pose | immer |
| Kritisch | `critical` | **1,5 s** | Angriffe, die mehr als 25 % der Arena abdecken oder nur über eine Sicherheitszone vermeidbar sind | wie `major`, zusätzlich Bildrandhinweis | immer, eigener Klang |

Verbindliche Regeln:
1. Die Mindestdauern aus `GAME_DESIGN.md` 9.5 (0,6 s normal, 1,0 s Boss-Großangriff) sind Untergrenzen. Die Dauer ist ein Datenwert pro Angriff (`telegraph.duration`) und wird beim Laden gegen die Klasse geprüft.
2. **Tempo-Modifikatoren verkürzen Ankündigungen nie.** Mitternacht, Totenglocke, Verderbnisstufen, Wiedergänger-Bonus und Gegner-Buffs wirken auf Bewegung, Abklingzeiten und Erholung, nicht auf `telegraph.duration`. Verlangsamungen eines Gegners dürfen Ankündigungen verlängern. Auch ein Takt (`region_beat`, `boss_beat`) wird durch diese Modifikatoren nie beschleunigt (5.5, 6.6). Der globale Zeitfaktor (DECISIONS Q22) skaliert die gesamte Spielzeit gleichmäßig und ist kein Tempo-Modifikator in diesem Sinn.
3. **Form = Trefferzone.** Die Bodenmarke zeigt exakt die Form des Angriffs. Die tatsächliche Trefferzone ist **90 %** der Markengröße (Gnadenrand).
4. Die Füllanzeige erreicht 100 % genau im Moment des Treffers.
5. **Betäubung oder Erstarren** eines Gegners während der Ankündigung **bricht den Angriff ab**. Die Marke verblasst sichtbar innerhalb von 0,2 s.
6. Ankündigungen von Bossen der Klassen `major` und `critical` melden Beginn und Ende als Event (für Madness-Regel, `CORRUPTION_SYSTEM.md` 6.3, und für Audio).
7. Höchstens **64** Bodenmarken gleichzeitig (Abschnitt 8.9). Ist das Budget voll, wird der Angriff eines normalen Gegners **verschoben**, nie ohne Marke ausgeführt.
8. Projektile normaler Gegner: Die Ankündigung ist das Aufleuchten des Schützen (≥ 0,6 s). Das Projektil selbst ist langsam (≤ 260 px/s) und gut sichtbar.
9. **Taktgebundene Ankündigungen** (R5 und Silent Choir) dauern ganze Schläge und erfüllen die Mindestdauern bei jedem verwendeten Tempo: `minor` ≥ 1 Schlag, `major` ≥ 2 Schläge, `critical` ≥ 3 Schläge (Nachweis 5.5 und 6.6; DR C12).

### 1.4 Fairness-Regeln

1. **Kanon 8.6:** Der Spieler wird **nie** betäubt (`stun`), erstarrt (`freeze`) oder in Furcht versetzt (`fear`). Gegner verursachen am Spieler nur die Status `bleed`, `burn`, `chill` (max. −40 %), `slow` (insgesamt max. −50 %), `rot` und `curse`.
2. **Kein Rückstoß gegen den Spieler.** Gegner stoßen den Spieler **nie** weg (Kanon 8.6; entschieden – DR C07, K4 angenommen; `COMBAT_SYSTEM.md` 7.5). Erlaubt sind nur **angekündigte Zugeffekte** (Sog oder Drift) bis höchstens **120 u/s** (60 % des Spieler-Grundtempos). Ergänzende Regeln dieses Dokuments:
   - **Summe:** Wirken mehrere Zugeffekte gleichzeitig (z. B. Leerezone + `gravity_well` + Bossog), wird ihre Vektorsumme auf **120 u/s** gedeckelt.
   - **Bei Verlangsamung:** Der wirksame Zug beträgt höchstens **60 % des aktuellen Spielertempos**. So bleibt auch mit −30 % Verlangsamung (140 u/s → Zug ≤ 84 u/s) immer ein Fluchtweg.
   - Unangekündigte Zugeffekte gibt es nur als dauerhaft sichtbare Umgebung (Leerezonen) oder Aura (`gravity_well`), beide ≤ 40 u/s.
3. **Ohne Ausweichen vermeidbar.** Jeder angekündigte Angriff ist durch Gehen mit Grundtempo (ohne `dash`, mit bis zu −30 % Verlangsamung) vermeidbar. Der `dash` (1 Ladung, 3 s Abklingzeit, 0,25 s Unverwundbarkeit; entschieden – DECISIONS Q6) ist eine Hilfe, nie eine Pflicht (wichtig für Hollow Crown, `CORRUPTION_SYSTEM.md` 6.5, und den Dash-Sperre-Nachteil `dash_lock`, `COMBAT_SYSTEM.md` 12.4). Prüfmaß für Planer und Datentest: **Fluchttempo 126 u/s** (Grundtempo × 0,7 × 0,9) innerhalb der Ankündigungsdauer (9.3).
4. **Ringe haben Lücken.** Sich ausdehnende Ringwellen haben mindestens eine Lücke von 50° oder enden innerhalb einer erreichbaren Distanz.
5. **Spawnschutz:** Neu erschienene Gegner verursachen 0,4 s lang keinen Kontaktschaden. Spawns innerhalb des Sichtfelds (Horde, Grabausbruch, Riss) haben eine Ankündigung von mindestens 0,6 s und erscheinen mindestens 220 px vom Spieler entfernt.
6. **Kein Beschuss von außerhalb:** Fernkämpfer feuern nur, wenn sie mindestens 40 px innerhalb des sichtbaren Bereichs stehen. Deshalb liegt jeder `keep_range`-Korridor bei höchstens **500 u** (halbe Sichthöhe 540 u − 40 u).
6a. **Deckung (entschieden – DECISIONS Q20 a):** Gegnerprojektile (`projectile`) werden von Hindernissen blockiert (`blocked_by_obstacles: true`, `COMBAT_SYSTEM.md` 7.7). Bodenangriffe (Kreise, Linien, Ringe, Strahlen, Bodenwürfe `lob`) werden nicht blockiert, außer der Angriff ist ausdrücklich als blockierbar markiert (z. B. `bone_wave`, 6.2). Fernkämpfer mit Projektilen feuern nur mit freier Schusslinie, sonst wechseln sie die Position (`keep_range` sucht eine freie Linie).
7. **Höchstens zwei gleichzeitige Großangriffe** (`major`/`critical`) eines Bosses, und es bleibt immer eine erreichbare sichere Fläche.
8. **Lesbare Gruppen:** Höchstens 20 % der aktiven Gegner sind Fernkämpfer, höchstens 6 Ansturm-Gegner kündigen gleichzeitig an (Abschnitt 8.6).
9. **Unverwundbarkeit:** Jeder Treffer gegen den Spieler löst die kanonischen 0,5 s Unverwundbarkeit aus. Daraus folgt eine Obergrenze von etwa 2 Treffern pro Sekunde; der „Stillstand-Test“ (Abschnitt 2.5) baut darauf auf.

---

## 2. Skalierung und Fairness-Obergrenzen

### 2.1 Formeln

Werte werden **beim Spawn** festgelegt (Schnappschuss) und danach nicht mehr verändert, außer durch Buffs, Status und Verderbnisstufen.

```
health = base_health × health_curve(t_spawn) × region.health_mult × modifier_health
damage = base_damage × (1 + damage_per_minute × t_spawn_minutes) × region.damage_mult × modifier_damage
damage_final = min(damage, fairness_cap(attack_class, region, t))
```

- `health_curve` gilt für `swarm`, `brute`, `ranged`, `charger`, `support`, `elite`, `abyss_herald` und `revenant` (über das Original).
- `miniboss` und `boss` skalieren **nicht** mit der Zeit. Ihre Werte sind feste Endwerte pro Region (Regionsmultiplikator eingerechnet).
- `modifier_health`: Verderbnisstufe 2+ ×1,15 (`CORRUPTION_SYSTEM.md` 4.1), Abgrundecho ×1,15 (nur Bosse), Elite-Paar ×0,8, Nachtgrade (Hook, Werte in `PROGRESSION_SYSTEM.md`).
- `damage_per_minute` ist pro Gegner gesetzt: `swarm` 0,25, alle anderen 0,19 (Startwerte).
- **Rüstung** der Gegner wirkt gegen Treffer **aller Schadensarten**, nicht gegen DoT-Ticks (entschieden – DECISIONS Q20 b; Formel `COMBAT_SYSTEM.md` 4.6). Time-to-Kill-Rechnungen in diesem Dokument rechnen deshalb mit dem effektiven DPS `DPS × (1 − A)`, `A = armor / (armor + 100)`.

### 2.2 Zeitkurve Leben (`health_curve`)

Stützpunkte, dazwischen linear:

| Zeit | 0:00 | 1:00 | 2:00 | 3:00 | 4:00 | 5:00 | 6:00 | 7:00 | 8:00 | 9:00 | 10:00 | danach |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Faktor | 1,0 | 1,6 | 2,5 | 3,6 | 5,0 | 7,0 | 9,5 | 12,0 | 15,0 | 17,0 | 19,0 | +2,0 / min |
| Faktor `swarm` (`health_curve_swarm`) | 1,0 | 1,5 | 2,0 | 3,4 | 5,0 | ab 4:00 wie oben | | | | | | |

Die Kurve folgt dem Referenz-DPS aus `GAME_DESIGN.md` 9.3 mit etwa 5 % Abschlag, damit die Time-to-Kill über den Run konstant bleibt.

**Schwarmkurve:** Kanon 9.4 verlangt, dass `swarm` bis 2:00 mit **einem** Treffer der Startwaffe fällt. Die Startwaffen treffen auf Stufe 2 mit etwa 20 (`COMBAT_SYSTEM.md`, Annahme an ENEMY: `swarm`-Leben bei 2:00 ≤ ~20). Mit der allgemeinen Kurve hätte `rootling` um 2:00 25 Leben. Deshalb gilt für `swarm` bis 4:00 eine flachere Kurve (2:00: 10 × 2,0 = 20). TTK `swarm` um 2:30 (×2,7, DPS 60): 0,45 s – im Ziel.

### 2.3 Regionsmultiplikatoren (Kanon 9.6)

| Region | ID | Leben × | Schaden × | Dichte × |
|---|---|---|---|---|
| 1 Verlorener Wald | `lost_forest` | 1,0 | 1,0 | 1,0 |
| 2 Versunkenes Königreich | `sunken_kingdom` | 1,3 | 1,2 | 1,1 |
| 3 Blutlande | `bloodlands` | 1,6 | 1,4 | 1,2 |
| 4 Ewige Asche | `eternal_ash` | 1,9 | 1,6 | 1,3 |
| 5 Verdammnis | `damnation` | 2,2 | 1,8 | 1,4 |
| 6 Abgrund | `abyss` | 2,6 | 2,0 | 1,5 |

Normale Gegner und Elites werden in Abschnitt 5 mit **Basiswerten** angegeben (vor Region und Zeit). Regionswächter und Bosse mit **Endwerten**.

### 2.4 Fairness-Obergrenzen (`fairness_cap`)

`GAME_DESIGN.md` 9.5 begrenzt Treffer relativ zum maximalen Leben des Referenz-Builds. Bezugsgröße ist die folgende Referenzkurve des maximalen Lebens (entschieden – Kanon 9.5, DR C07, K2 angenommen; Startwert, mit `PROGRESSION_SYSTEM.md` und `CLASS_SYSTEM.md` zu prüfen, Annahme A3). Die Deckel haben **Vorrang vor allen Multiplikatoren** (Region, Zeit, Nachtgrad, Verderbnis, Mitternacht, Sättigung des Devourer, Gegner-Verstärkungen):

```
reference_max_health(region, t) = (100 + 6,25 × t_minutes) × (1 + 0,07 × (region_index − 1))
```

| Region | Ref.-Leben 0:00 | Ref.-Leben 8:30 (R6: 9:00) | 15 %-Deckel bei 8:30 | 40 %-Deckel bei 8:30 |
|---|---|---|---|---|
| R1 | 100 | 153 | 23 | 61 |
| R2 | 107 | 164 | 25 | 65 |
| R3 | 114 | 175 | 26 | 70 |
| R4 | 121 | 186 | 28 | 74 |
| R5 | 128 | 196 | 29 | 78 |
| R6 | 135 | 211 | 31 | 84 |

| Angriffsklasse | Deckel |
|---|---|
| Kontaktschaden, Projektile ohne Bodenmarke, Zonen-Ticks | **15 %** von `reference_max_health(region, t)` |
| `minor` | 25 % |
| `major`, `critical` | **40 %** |
| unter Mitternacht (Enrage) | **60 %** für `major`/`critical` (entschieden – Kanon 9.5, DR C07, K3 angenommen); kein Sofort-Tod |

Der Deckel wird beim Spawn angewendet, bei Bossen zusätzlich, wenn Mitternacht oder Sättigung den Schaden verändert. In R1–R3 greift er praktisch nie; in R5–R6 begrenzt er den Regions-Schadensmultiplikator für Kontaktschaden. Kontrolle Mitternacht: Der größte Bossangriff (Endwert × 1,5) liegt bei 45–48 % der Referenzkurve um 11:30 (Abgrund 13:30), also unter 60 %.

### 2.5 Kontrollrechnungen

**Time-to-Kill normaler Gegner (R1, Referenz-DPS aus 9.3, Einzelziel):**

| Rolle | Basisleben | 0:00 (DPS 20) | 2:30 (×3,05, DPS 60) | 4:30 (×6,0, DPS 130) | 7:00 (×12, DPS 250) | 8:00 (×15, DPS ~317) | Ziel |
|---|---|---|---|---|---|---|---|
| `swarm` | 10 | 0,50 s | 0,51 s | 0,46 s | 0,48 s | 0,47 s | ≤ 0,5 s (bis 2:00 ≤ 1 Treffer) |
| `ranged` | 30 | 1,5 s | 1,5 s | 1,4 s | 1,4 s | 1,4 s | 1–3 s |
| `support` | 35 | 1,8 s | 1,8 s | 1,6 s | 1,7 s | 1,7 s | 1–3 s |
| `charger` | 40 | 2,0 s | 2,0 s | 1,8 s | 1,9 s | 1,9 s | 1–3 s |
| `brute` | 55 | 2,8 s | 2,8 s | 2,5 s | 2,6 s | 2,6 s | 1–3 s |
| `brute` mit Rüstung 10 (A 9 %) | 55 | – | – | 2,7 s | 2,9 s | 2,9 s | 1–3 s |
| `elite` | 220 | – | 11,2 s | (5:45: 10,3 s) | 10,6 s | – | 8–15 s |
| `elite` mit Rüstung 25 (A 20 %) | 220 | – | 14,0 s | (12,9 s) | 13,3 s | – | 8–15 s |

Rüstung gilt gegen alle Schadensarten (DECISIONS Q20 b). Damit `brute` im Zielfenster bleibt, trägt der R1-Tank `hollow_woodsman` Rüstung 10 (vorher 15); Tanks späterer Regionen mit Rüstung 30 liegen bewusst über 3 s und sind das Ziel von `armor_break` (Simulation).

**Stillstand-Test (R1, 5:00):** Ein stillstehender Spieler mit etwa 130 Leben wird von dichten Gegnern mit bis zu 2 Treffern pro Sekunde getroffen (Unverwundbarkeit 0,5 s). Kontaktschaden um 5:00: Schwarm 9, Standard 15,6; Mischung etwa 12 im Mittel, plus Projektile → 24–26 Schaden pro Sekunde → Tod nach **5,0–5,4 s**; mit leichter Rüstung 6–7 s. Liegt im Ziel 5–8 s.

---

## 3. Datenmodell der Gegner

Datenschema und Typen legt `TECHNICAL_ARCHITECTURE.md` fest. Fachlich gelten diese Felder.

### 3.1 Gegnerdefinition (`EnemyDefinition`)

| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | string | eindeutige ID (`snake_case`), z. B. `rootling` |
| `role` | Union | `swarm` \| `brute` \| `ranged` \| `charger` \| `support` \| `elite` \| `miniboss` \| `boss` \| `abyss_herald` \| `revenant` (Kanon 8.15) |
| `sub_role` | Union, optional | nur bei `elite`: Grundrolle, auf der das Elite aufbaut (z. B. `brute`); bei `swarm`: `fast` für schnelle Schwarmvarianten |
| `region_id` | Union | Region aus Kanon 8.16; `null` für regionsübergreifende Gegner (Abgrundbote) |
| `kin` | Union | Gegnerart (Abschnitt 3.4): `undead`, `beast`, `plant`, `spirit`, `construct`, `cursed_mortal`, `abyssal` |
| `name_key`, `description_key` | string | Lokalisierungsschlüssel |
| `base_health` | number | Basisleben (vor Kurve und Region); bei `miniboss`/`boss` Endwert |
| `time_scaling` | boolean | `true` für alle außer `miniboss`, `boss` |
| `move_speed` | number | u/s (Kanon 8.1: Spieler-Grundtempo 200 u/s) |
| `radius` | number | Kollisionsradius in u |
| `mass` | number | 0–1, Widerstand gegen Rückstoß (0 = voll, 1 = immun) |
| `armor` | number | Rüstungswert, gleiche Skala wie beim Spieler (Formel: `COMBAT_SYSTEM.md` 4.6); wirkt gegen Treffer aller Schadensarten, nicht gegen DoT-Ticks (DECISIONS Q20 b); Ziel von `armor_break` |
| `resistances` | Map<DamageType, number> | −0,5 … 0,5 (normal/Elite), −0,5 … 0,25 (Regionswächter, Bosse); positiv = weniger Schaden; `radiant` nie > 0 |
| `status_modifiers` | Map<StatusId, number> | Dauer-Multiplikator pro Status (0 = immun); siehe 3.5 |
| `contact_damage` | number | Basis-Kontaktschaden |
| `contact_damage_type` | DamageType | Schadensart des Kontakts |
| `damage_per_minute` | number | Zeitwachstum des Schadens (2.1) |
| `movement` | BehaviorRef | Bewegungsbaustein + Parameter (Abschnitt 9.1) |
| `attacks` | AttackDefinition[] | 0–1 bei normalen Gegnern, 2–3 bei Elites, Regionswächter und Bosse über `phases` |
| `buffs_granted` | EnemyBuffRef[] | nur `support` und einzelne Elites (3.3) |
| `phases` | PhaseDefinition[] | nur `miniboss`/`boss` (Abschnitt 6.1) |
| `on_death` | EffectRef, optional | z. B. Todesexplosion (`death_burst`) |
| `essence_drop` | `small` \| `medium` \| `large` \| Liste | Größe der Essenzkugeln. Standard je Rolle verbindlich aus `PROGRESSION_SYSTEM.md` 2.3.2 (`swarm` `small`; `ranged`, `charger`, `support` `medium`; `brute` 2 × `medium`; `elite` 4 × `large`; `miniboss` 12 × `large`; Boss-Adds `small`; Abgrundbote 4 × `large`; Wiedergänger doppelte Liste). Mengen und Zeit-/Regionsfaktor: PROGRESSION 2.3 (entschieden – DR C11). Alle Gegner dieses Dokuments nutzen den Rollenstandard. |
| `targetable_allies` | boolean | darf Verbündete des Spielers als Ziel wählen (Zielmodell 9.5); `true` für normale Gegner und Elites, `false` für Regionswächter, Bosse, Abgrundbote |
| `drop_table_id` | string, optional | Truhe, Heilphiole, Lichtscherben (Tabellen: `PROGRESSION_SYSTEM.md`) |
| `spark_value` | number | Funke für den Spieler (Kanon 8.4: 0,5 / 10 / 25) |
| `threat_cost` | number | Gewicht für das Spawn-Budget (Abschnitt 8) |
| `spawn_pattern_hint` | Union, optional | bevorzugtes Spawnmuster |
| `max_alive` | number, optional | Obergrenze gleichzeitig aktiver Exemplare dieses Typs |
| `sprite_key`, `vfx_keys`, `sfx_keys` | string | Darstellung, Abstimmung mit Art und Audio |

### 3.2 Angriffsdefinition (`AttackDefinition`)

| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | string | eindeutige ID innerhalb der Angriffe |
| `shape` | Union | `circle_self`, `circle_target`, `cone`, `line`, `ring`, `lanes`, `half_arena`, `projectile`, `lob`, `beam`, `zone`, `summon`, `pull` |
| `shape_params` | object | Radius, Winkel, Länge, Breite, Lückenanzahl, Anzahl … |
| `damage` | number | Basisschaden (bzw. Endwert bei Bossen) |
| `damage_type` | DamageType | aus Kanon 8.5; Gegner nutzen nie `radiant` |
| `status_on_hit` | {`id`, `chance`, `stacks`}, optional | nur die am Spieler erlaubten Status (1.4) |
| `telegraph` | {`class`, `duration` \| `beats`, `duration_by_distance`, `marker_key`, `sfx_key`} | Abschnitt 1.3. `beats` statt `duration` bei taktgebundenen Angriffen (5.5, 6.6). `duration_by_distance` (optional): {`speed`: 126, `extra`: s} verlängert die Ankündigung auf `max(duration, Fluchtweg ÷ speed + extra)` (z. B. `split_sentence`, 6.4) |
| `active_time` | number | Dauer der Trefferphase |
| `recovery` | number | Erholung nach dem Angriff (Strafzeitfenster für den Spieler) |
| `cooldown` | number | Abklingzeit |
| `conditions` | object | Reichweite, Sichtlinie, Phase, „nur auf Bildschirm“ |
| `staggerable` | boolean | nur Bosse/Regionswächter: kann durch volle Stagger-Leiste abgebrochen werden. Standard `true`; `false` bei `critical` (Datentest erzwingt das) und während Phasenwechseln (entschieden – DR C06, `COMBAT_SYSTEM.md` 7.6; ersetzt `stagger_immune`) |
| `blocked_by_obstacles` | boolean | Standard `true` bei `shape: projectile` (DECISIONS Q20 a), sonst `false`; Abweichungen nur dokumentiert (z. B. `bone_wave` `true`) |
| `hits_enemies` | boolean | Angriff trifft auch Gegner (z. B. Erbfeinde 5.3, `split_sentence` 6.4); Standard `false`. Ausnahme zur Regel „Gegner-Effekte treffen nie Gegner“ (`COMBAT_SYSTEM.md` 3, Schritt 2) – mit COMBAT abzustimmen |
| `projectile` | object, optional | Tempo, Lebensdauer, Zielsuche (Wendegeschwindigkeit), Durchschlag |
| `zone` | object, optional | Dauer, Tick, Wirkung (Schaden, `slow`), trifft auch Gegner ja/nein |
| `summon` | object, optional | `enemy_id`, Anzahl, Muster, `max_alive` |

### 3.3 Gegner-Verstärkungen (`enemy_buff`)

Verstärkungen, die Unterstützer oder Elites auf andere Gegner legen. Sie sind **keine Statuseffekte** im Sinne von Kanon 8.6 (keine `status_`-Tags, nicht vom Spieler nutzbar). Entschieden – Kanon 8.6 (DR 3.5, K5 angenommen).

| ID | Quelle | Wirkung (Startwert) | Stapelung |
|---|---|---|---|
| `fog_veil` | `fog_weaver` | −25 % erlittener Schaden | nicht stapelbar |
| `toll_haste` | `bell_ringer` | +25 % Bewegungstempo, 3 s | auffrischen |
| `war_drum` | `war_drummer` | +20 % verursachter Schaden | nicht stapelbar |
| `slag_shield` | `smelter_priest` | Schild in Höhe von 30 % des max. Lebens, 6 s | nicht stapelbar |
| `hymn_mend` | `hymnist` | heilt 3 % max. Leben pro Sekunde | nicht stapelbar |
| `void_tether` | `void_tender` | −40 % erlittener Schaden, solange die Verbindung besteht | nicht stapelbar |
| `sanctify` | `faceless_bishop` | −40 % erlittener Schaden in der Zone | nicht stapelbar |
| `standard_rally` | `ostrel_champion` | +20 % Bewegungstempo in der Zone | nicht stapelbar |

Regeln: Unterstützer verstärken weder sich selbst noch andere Unterstützer derselben Art. Bosse und Regionswächter sind nie Ziel von Verstärkungen. Stirbt die Quelle, endet die Verstärkung nach 0,5 s.

### 3.4 Gegnerarten (`kin`) und Lichtschaden

`GAME_DESIGN.md` 8.5 verweist für die Wirkung von `radiant` gegen bestimmte Gegnertypen auf dieses Dokument. Die Gegnerart ist ein internes Datenfeld; sie wird über Resistenzen wirksam.

| `kin` | Beispiele | `radiant`-Resistenz (Startwert) |
|---|---|---|
| `undead` | Skelette, Ertrunkene, Gefallene | −0,25 (+25 % Lichtschaden) |
| `spirit` | Irrlichter, Seelen, Geister | −0,25 |
| `abyssal` | Kreaturen des Abgrunds, Abgrundbote, The Origin | −0,25 |
| `cursed_mortal` | verfluchte Lebende (Soldaten, Priester) | −0,10 |
| `plant`, `beast`, `construct` | Wurzelwesen, Hunde, Golems | 0 |

Kein Gegner hat eine positive `radiant`-Resistenz (Kanon: niemand ist immun).

### 3.5 Statuseffekte auf Gegnern

Die Statuswerte legt `COMBAT_SYSTEM.md` fest. Dieses Dokument legt nur die Empfänglichkeit pro Rang fest (`status_modifiers`):

| Rang | `stun` | `freeze` | `fear` | `slow`, `chill` | DoTs, `curse`, `mark` usw. |
|---|---|---|---|---|---|
| normal | voll | voll | voll | voll | voll |
| `elite`, `abyss_herald` | Dauer ×0,5 | Dauer ×0,5 | Dauer ×0,5 | Wirkung ×0,75 | voll |
| `miniboss` | nur Stagger-Leiste (wie Boss) | −30 % Tempo statt Erstarren | immun | Wirkung ×0,5 | voll |
| `boss` | nur Stagger-Leiste (Kanon) | −30 % Tempo (Kanon) | immun (Kanon) | Wirkung ×0,5 | voll |

Die Regeln für `elite`, `abyss_herald` und `miniboss` sind **entschieden** – Kanon 8.6, DR C16 (K1 angenommen), `COMBAT_SYSTEM.md` 6.2 angeglichen; `fear` auf Elites ×0,5 (DECISIONS 4, MAGIC M10).

**Stagger-Leiste** (`stagger`, Bosse und Regionswächter; Mechanik: `COMBAT_SYSTEM.md` 7.6, entschieden – DR C06): Treffer von Instanzen mit `stun` geben deterministisch `stagger_power × stun-Chance` Punkte; `freeze` und andere Status geben keine. Ist die Leiste voll, wird ein laufender Angriff mit `staggerable: true` abgebrochen und der Gegner ist **2,0 s** handlungsunfähig (+15 % erlittener Schaden). Danach fällt die Leiste auf 0 und die Schwelle steigt um **×1,5** (`stagger_escalation`, auch über Phasenwechsel); keine Sperre. Abbau nach 4 s ohne Punkte mit 5 % der Schwelle pro Sekunde. Während Phasenwechseln und `critical`-Angriffen ist der Gegner nicht staggerbar; eine volle Leiste löst dann direkt danach aus.

**Schwellen (`stagger_threshold`, Skala COMBAT 7.6):** Bezug ist der Referenz-Betäubungsbuild (eine Hammer- oder Schildwaffe Stufe 3–5) mit etwa **22–25 Punkten/s in R1**. In späteren Regionen steigt die Punktrate durch Meta, Angriffstempo und zweite Betäubungsquellen; angenommen werden +8 % je Region (R6 ≈ 35 Punkte/s, mit COMBAT/WEAPON per Simulation zu prüfen). Ziel: erster Stagger nach etwa 24–27 s, zweiter nach weiteren 36–40 s (Eskalation).

| Gegner | R1 | R2 | R3 | R4 | R5 | R6 |
|---|---|---|---|---|---|---|
| Regionswächter (Kampf 25–40 s) | 300 | 325 | 350 | 375 | 400 | 420 |
| Boss | `bone_king` 600 | `fallen_queen` 650 | `blood_judge` 700 | `devourer` 750 | `silent_choir` 800 | `the_origin` 850 |

Nachweis R1 (Werte aus COMBAT 7.6, 80 % Trefferquote): `pyrrhen_forgehammer` Stufe 3–5 = 22,2–24,7 Punkte/s → Bone King: 1. Stagger nach 24–27 s, 2. nach weiteren 36–41 s; im Bosskampf von etwa 80 s also 2 Stagger, im Mittel alle 25–35 s (Kanon 8.6). `barrow_warden` (300) bei Stufe 3: 1. Stagger nach ~14 s, 2. nach weiteren ~20 s – ein bis zwei Stagger pro Kampf. Ohne Betäubungsquelle: nie. Die Schwellen späterer Regionen sind gegenüber dem Entwurf gesenkt (vorher 700–1 200 bzw. 350–550), weil die Bosskämpfe dort länger dauern und die Eskalation sonst nur einen Stagger zuließe.

---

## 4. Gegnerrollen

Die Rollen-IDs sind kanonisch (8.15). Startwerte sind Basiswerte für R1 bei 0:00; konkrete Gegner weichen um höchstens ±20 % ab.

| Rolle | ID | Zweck im Kampf | Verhalten | Leben | Tempo (px/s) | Kontakt | Eigener Angriff | Typische Schadensart |
|---|---|---|---|---|---|---|---|---|
| Schwarm | `swarm` | Masse, Futter für Flächenschaden, Essenzquelle, Machtgefühl | läuft direkt auf den Spieler zu, in Gruppen | 10 (schnelle Variante 6–8) | 90–100 (schnell 120–140) | 4 | keiner | `physical` oder Regionsart |
| Tank | `brute` | verstopft Wege, zwingt zum Umgehen, Einzelziel-Prüfung | langsam direkt zum Spieler, schwerer Nahangriff | 55–65 | 55–65 | 8 | Nahschlag `minor` (0,7–0,9 s), Basis 14–17 | `physical` |
| Fernkämpfer | `ranged` | zwingt zur Bewegung, bestraft Stillstand und Kiten in einer Linie | hält Abstand 350–450 px, schießt nur auf dem Bildschirm | 28–32 | 75–80 | 6 | Projektil oder Bodenwurf `minor` (0,6–0,8 s), Basis 6–8 | Regionsart |
| Ansturm | `charger` | bricht Positionen auf, zwingt zu Seitwärtsbewegung | nähert sich, kündigt eine Linie an, stürmt, erholt sich verwundbar | 40–44 | 85–95 (Ansturm 480–560) | 8 | Ansturm `minor` (0,7–0,8 s), Basis 12–13 | `physical` |
| Unterstützer | `support` | Prioritätsziel, verstärkt andere | bleibt hinter seiner Gruppe, meidet den Spieler (≥ 250 px) | 35–42 | 70–75 | 6 | keiner (nur Verstärkung) | `physical` |
| Elite | `elite` | Höhepunkt, Mini-Prüfung, Elite-Truhe | Grundrolle verstärkt, 2 Angriffe | 200–230 | 70–90 | 12 | 2 Angriffe, Schwerangriff `major` | Regionsart |
| Regionswächter | `miniboss` | Zwischenprüfung bei 4:30, Relikt-Truhe | Zustandsmaschine, 3 Angriffe, Wut bei 50 % | 4 200 × Region × (1 − A) (Endwert, Rüstungsausgleich; R1 3 500) | 75–90 | 15 | 3 Angriffe | Regionsart |
| Boss | `boss` | Finale des Runs, Krone | Zustandsmaschine mit Phasen (Abschnitt 6) | 20 000 (R1) | eigen | 18–20 | eigen | eigen |

**Einführung im Run (alle Regionen):** Phase I nur `swarm`; Phase II zusätzlich `ranged` und `charger`; Phase III zusätzlich `brute` und `support`; ab Phase IV volle Mischung (Kanon 7.2).

**Schadenswachstum:** `swarm` 0,25 / min (4 → 12 bei 8:00), alle anderen 0,19 / min (8 → 20,2 bei 8:00), passend zu `GAME_DESIGN.md` 9.5.

---

## 5. Gegner pro Region

Format jeder Region: Umgebungsmechanik, Regionsereignis, normale Gegner (Tabelle mit Basiswerten), Verhalten im Detail, Elites, Regionswächter. Tempo in px/s. „Kontakt“ und „Angriff“ sind Basisschaden vor Zeit- und Regionsfaktor. Endwerte für Regionswächter stehen bei diesem.

**Regionswächter und Rüstung:** Weil Rüstung gegen alle Schadensarten wirkt (DECISIONS Q20 b), wird das Leben der Regionswächter mit `(1 − A)` ausgeglichen; so bleibt die Time-to-Kill gleich wie im Entwurf (R1 bei DPS 130: 32 s reine Zeit, mit Bewegung ~38 s; Ziel 25–40 s).

### 5.1 Verlorener Wald (`lost_forest`) – Region 1 · **MVP**

**Thema:** verfluchte Bäume, Wurzelgräber, Nebel, Irrlichter. Grundlagen lernen. Gesamte Region inkl. Elites, `barrow_warden` und `bone_king` gehört zum MVP (DECISIONS Q21 b; Milestone 2).

**Umgebungsmechanik – Nebelbänke** (`fog_bank`, Vorschlag aus Kanon 4.3): 6–10 Nebelfelder (Radius 300–500 px) auf der Karte. Darin sinkt der Sichtradius des Spielers auf 70 % des Bildschirmradius; Gegner bleiben als Umriss sichtbar, Angriffsankündigungen und Projektile immer voll. Stapelt sich nicht mit Abyss Gaze (es gilt die stärkste Sichtreduktion).

**Regionsereignis – Nebelwand** (`fog_wall`, 6:00, 40 s): Ein Nebelring (Radius 1 100 px um die Spielerposition, weltfest; liegt knapp außerhalb der Sichtfläche und ist in den Bildecken sowie über den Bildrandhinweis sichtbar) erscheint mit 3 s Ankündigung und zieht sich in 30 s auf 500 px zusammen, danach löst er sich in 10 s auf. Gegner außerhalb werden mit 60 px/s nach innen geschoben; neue Spawns erscheinen am Nebelrand. Steht der Spieler im Nebel: `slow` (−30 %) und Sicht wie im Nebelfeld, **kein** Schaden.

| ID | Rolle | Aussehen (ein Satz) | Leben | Tempo | Kontakt | Angriff | Schadensart | Art |
|---|---|---|---|---|---|---|---|---|
| `rootling` | `swarm` | Kniehohes Geflecht aus Wurzeln mit einem moosbewachsenen Tierschädel als Kopf. | 10 | 95 | 4 | – | `physical` | `plant` |
| `bog_wisp` | `swarm` (`fast`) | Bleiches Irrlicht mit einem flackernden Gesicht im Inneren, das in Schwärmen tanzt. | 6 | 135 | 3 | – | `soul` | `spirit` |
| `barrow_skeleton` | `swarm` | Wurzelumschlungenes Skelett eines Veyrwalder Jägers, das aus dem Grabhügel bricht. | 14 | 85 | 5 | – | `physical` | `undead` |
| `hollow_woodsman` | `brute` | Riesiger Holzfäller, dessen Haut zu Rinde geworden ist, mit einer in die Hand gewachsenen Axt. | 55 | 62 | 8 | `axe_chop` 14 | `physical` | `cursed_mortal` |
| `thorn_spitter` | `ranged` | Aufgeblähte Dornenknolle, die auf Wurzelbeinen staksend Abstand hält. | 30 | 78 | 6 | `thorn_shot` 6 | `physical` | `plant` |
| `antler_hound` | `charger` | Ausgemergelter Jagdhund mit einem Hirschgeweih, das aus seinem Rücken wächst. | 40 | 90 | 8 | `antler_charge` 12 | `physical` | `beast` |
| `fog_weaver` | `support` | Verhüllte, mottenflügelige Gestalt, die Nebelfäden zwischen den Bäumen spinnt. | 35 | 75 | 6 | – (`fog_veil`) | – | `spirit` |

Verhalten im Detail:
- `rootling`: `seek` (direkter Weg). Grundfutter des Runs.
- `bog_wisp`: `flock` in Gruppen zu 6–8 mit Wellenbewegung (`weave`, Amplitude 40 px); schnell, aber zerbrechlich. Erscheint ab 0:40.
- `barrow_skeleton`: `seek`; erscheint über das Muster `grave_burst` (Bodenriss, Ankündigung 0,6 s, ≥ 220 px vom Spieler). Auch als Beschwörung des Regionswächters und des Bone King.
- `hollow_woodsman`: `seek`; `axe_chop`: Kegel 110 px / 70°, `minor` 0,8 s, Erholung 0,8 s, Abklingzeit 3 s. Rüstung 10 (vorher 15, wegen DECISIONS Q20 b, siehe 2.5), Masse 0,6.
- `thorn_spitter`: `keep_range` 360–460 px; `thorn_shot`: Projektil 220 px/s, Ankündigung `minor` 0,6 s (Knolle schwillt an), Abklingzeit 2,5 s. Max. 3 eigene Projektile.
- `antler_hound`: `seek` bis 420 px; `antler_charge`: Linie 450 × 50 px, `minor` 0,7 s (Scharren, Kopf gesenkt), Ansturm 500 px/s für 0,8 s, danach 1,0 s Erholung (steht still, verwundbar), Abklingzeit 4 s.
- `fog_weaver`: `follow_allies` (Schwerpunkt der nächsten Gruppe, hält ≥ 250 px zum Spieler); `fog_veil` auf alle Gegner im Radius 180 px. Max. 4 gleichzeitig.

**Elites:**

| ID | Grundrolle | Aussehen | Leben | Tempo | Kontakt | Angriffe |
|---|---|---|---|---|---|---|
| `rotbark_colossus` | `brute` | Ein wandelnder, hohler Baumstumpf, in dessen Innerem ein Grabhügel voller Knochen glimmt. | 220 | 70 | 12 | `root_slam`: Kreis 200 px um sich, `major` 1,0 s, 25 `physical`. `root_lines`: 3 Wurzellinien (Fächer ±25°, 500 × 60 px) zum Spieler, `major` 1,0 s, 18 `physical`, `slow` 2 s. Rüstung 25. |
| `wisp_matron` | `ranged` | Hagere Laternenträgerin, deren Laterne aus einem Käfig voller Irrlichter besteht. | 200 | 85 | 10 | `wisp_brood`: beschwört 6 `bog_wisp` (alle 8 s, max. 12 eigene). `cold_lantern`: Fächer aus 5 Lichtkugeln, 200 px/s, `minor` 0,8 s, 10 `soul`. Hält 400 px Abstand. |

**Regionswächter – `barrow_warden` (Hüter der Wurzelgräber):** Ein mannshoher Ritter in moosbedeckter Rüstung, aus deren Fugen Wurzeln wachsen, mit einer Laterne gefangener Irrlichter.

| Wert | Endwert |
|---|---|
| Leben | **3 500** (vorher 4 200; Rüstungsausgleich; TTK bei DPS 130 × 0,83: 32 s) |
| Tempo / Kontakt | 80 / 15 `physical` |
| Rüstung / Resistenzen | 20 / `radiant` −0,25 (`undead`) |
| Stagger-Schwelle | 300 (geprüft gegen COMBAT 7.6) |

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `lantern_sweep` | Kegel 260 px / 180° vor ihm | `major` 1,0 s | 28 `soul` | 6 s | hinter ihn laufen oder Abstand > 260 px |
| `grave_call` | beschwört 8 `barrow_skeleton` im Ring (Radius 300 px um den Spieler, Lücke 60°) | `minor` 0,8 s (Bodenrisse) | – | 15 s | durch die Lücke, Flächenschaden |
| `root_snare` | 3 Kreise (Radius 80 px) am Spieler und in Laufrichtung | `major` 1,0 s | 15 `physical` + `slow` 2 s | 7 s | Richtung wechseln |
| Wut (≤ 50 %) | `lantern_sweep` schwingt zweimal (hin und zurück, 2. Schwung mit eigener Ankündigung 0,6 s) | | | | |

Belohnung: Relikt-Truhe, Heilphiole, +25 Funke (Kanon 8.4).

---

### 5.2 Versunkenes Königreich (`sunken_kingdom`) – Region 2

**Thema:** überflutete Kathedralen, schwarzes Wasser, Glocken unter Wasser. Neue Anforderung: Raumkontrolle.

**Umgebungsmechanik – Flachwasser** (`shallow_water`, Kanon 4.3): Wasserflächen (etwa 20 % der Karte) verlangsamen Spieler und Gegner um 15 %. Ausnahme: Gegner der Art `undead` aus dieser Region sind im Wasser nicht verlangsamt. Die Verlangsamung zählt zur kanonischen Obergrenze von −50 %.

**Regionsereignis – Flut** (`flood`, 6:00, 30 s): Drei Kartensektoren (Kreissegmente von je 60° um die Spielerposition, weltfest, mit Lücken dazwischen) werden mit 3 s Ankündigung (steigende Wasserlinie) überflutet. Im Flutwasser gilt `slow` (−30 %) für Spieler und Gegner, für Gegner der Region nur −10 %. Kein Schaden. Spawns in dieser Zeit +20 % aus den Flutsektoren.

| ID | Rolle | Aussehen (ein Satz) | Leben | Tempo | Kontakt | Angriff | Schadensart | Art |
|---|---|---|---|---|---|---|---|---|
| `drowned_acolyte` | `swarm` | Aufgedunsener Novize in triefender Kutte, aus dessen Mund schwarzes Wasser rinnt. | 11 | 90 | 4 | – | `frost` (10 % `chill`) | `undead` |
| `brine_leech` | `swarm` (`fast`) | Unterarmlanger, glänzender Egel mit kreisrundem Zahnmaul, der in Sätzen springt. | 7 | 120 | 3 | – | `blood` (20 % `bleed`) | `beast` |
| `barnacle_brute` | `brute` | Ertrunkener Ritter, dessen Rüstung unter Seepocken und Muscheln verschwunden ist. | 60 | 58 | 8 | `anchor_slam` 15 | `physical` | `undead` |
| `tide_caller` | `ranged` | Schmale Priesterin mit einer Muschelkrone, die Wasserkugeln aus der Luft formt. | 30 | 78 | 6 | `brine_orb` 8 | `frost` | `undead` |
| `deepcoil` | `charger` | Aalartige Schlange mit Laternenaugen, die sich vor dem Sprung zusammenrollt. | 42 | 85 | 8 | `coil_lunge` 13 | `physical` | `beast` |
| `bell_ringer` | `support` | Gebeugter Küster mit einer gesprungenen, grünspanigen Glocke auf dem Rücken. | 38 | 72 | 6 | – (`toll_haste`) | – | `undead` |

Verhalten im Detail:
- `drowned_acolyte`: `seek`. Grundfutter; im Wasser unverlangsamt.
- `brine_leech`: `hop` – springt alle 1,2 s 160 px Richtung Spieler, dazwischen kurze Pause. Gruppen zu 5.
- `barnacle_brute`: `seek`; `anchor_slam`: Kreis 140 px um sich, `minor` 0,9 s, Abklingzeit 3,5 s. Rüstung 30, Resistenz `physical` 0,25, Masse 0,7.
- `tide_caller`: `keep_range` 380–460 px; `brine_orb`: Bodenwurf auf die Spielerposition, Kreis 70 px, `minor` 0,8 s; hinterlässt 4 s eine Pfütze mit `slow` (−30 %) für den Spieler. Max. 2 eigene Pfützen.
- `deepcoil`: `seek` bis 450 px; `coil_lunge`: Linie 500 × 60 px, `minor` 0,8 s (Einrollen, Kielwasserlinie), 550 px/s für 0,7 s, Erholung 1,0 s.
- `bell_ringer`: `follow_allies`; alle 6 s `toll_haste` auf Gegner im Radius 220 px, Ankündigung 0,6 s (Glockenschwung + Ton). Max. 4.

**Elites:**

| ID | Grundrolle | Aussehen | Leben | Tempo | Kontakt | Angriffe |
|---|---|---|---|---|---|---|
| `hullbreaker` | `brute` | Ein Hüne aus verrottetem Schiffsholz, der einen Anker an rostiger Kette schleift. | 230 | 65 | 12 | `anchor_throw`: Linie 520 × 70 px, `major` 1,0 s, 22 `physical`; die Linie bleibt sichtbar, nach 0,8 s zieht er den Anker auf derselben Linie zurück (zweiter Treffer 16, Füllanzeige erneut 0,8 s). `keel_slam`: Kreis 180 px, `major` 1,0 s, 26 `physical`. |
| `abbess_of_brine` | `ranged` | Äbtissin mit einem Schleier aus Seetang, die über dem Wasser schwebt. | 210 | 80 | 10 | `tidal_rings`: Ringwelle von ihr aus bis 500 px, 2 Lücken à 60°, `major` 1,0 s, 18 `frost`, 1 Stapel `chill`. `brine_rain`: 5 Kreise (70 px) um den Spieler, `minor` 0,8 s, 12 `frost`. |

**Regionswächter – `tide_warden` (Gezeitenwächter):** Ein ertrunkener Hauptmann der Küstenwache in Korallenrüstung mit einem Dreizack aus Treibholz.

| Wert | Endwert |
|---|---|
| Leben | **4 370** (4 200 × 1,3 × 0,80; vorher 5 460) |
| Tempo / Kontakt | 85 / 18 `physical` |
| Rüstung / Resistenzen | 25 / `frost` 0,25, `radiant` −0,25 |
| Stagger-Schwelle | 325 (vorher 350) |

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `trident_thrust` | Linie 600 × 80 px | `major` 1,0 s | 30 `physical` | 5 s | seitlich ausweichen |
| `riptide_ring` | Ringwelle bis 650 px, 1 Lücke 70° | `major` 1,2 s | 24 `frost` + `slow` 2 s | 9 s | in die Lücke laufen |
| `call_of_the_deep` | beschwört 6 `drowned_acolyte` (Muster `cluster`) | `minor` 0,8 s | – | 14 s | Flächenschaden |
| Wut (≤ 50 %) | Um ihn entstehen 3 Flachwasserflächen (Radius 160 px, 12 s), in denen er +20 % Tempo hat | | | | aus dem Wasser locken |

---

### 5.3 Blutlande (`bloodlands`) – Region 3

**Thema:** Schlachtfelder, Pfähle, zerbrochene Banner, blutroter Mond. Neue Anforderung: aggressive Gegner, Bestrafungen.

**Darstellung (entschieden – DECISIONS Q10, E6):** Blut und Leichen sind stilisiert; mit der Option „Blut aus“ (`blood_display`) werden Blutlachen, Blutspuren und Bluteffekte zu schwarzem Ichor. Alle Mechaniken (Lachen, Blutmond, Pfähle) bleiben in beiden Einstellungen gleich gut lesbar.

**Umgebungsmechanik – Blutlachen** (`blood_pool`, Kanon 4.3): 15–25 Blutlachen (Radius 80–160 px). Gegner, die darin stehen, verursachen +15 % Schaden; sie glühen dabei sichtbar rot. Kein Effekt auf den Spieler.

**Regionsereignis – Blutmond** (`blood_moon`, 6:00, 40 s, Kanon 4.3): +30 % Gegnerdichte und +30 % Essenz. Der Mond färbt sich mit 3 s Ankündigung rot. `war_drummer` erhält in dieser Zeit doppeltes Spawn-Gewicht (Rollenobergrenze bleibt).

| ID | Rolle | Aussehen (ein Satz) | Leben | Tempo | Kontakt | Angriff | Schadensart | Art |
|---|---|---|---|---|---|---|---|---|
| `fallen_conscript` | `swarm` | Halb verwester Fußsoldat in den zerfetzten Farben Karvaths oder Ostrels. | 12 | 95 | 5 | – | `physical` | `undead` |
| `carrion_crow` | `swarm` (`fast`) | Krähe mit Knochenschnabel und blutverklebten Federn. | 6 | 140 | 4 | – | `physical` | `beast` |
| `stake_bearer` | `brute` | Hüne mit Kettenhemd, der einen angespitzten Pfahl wie einen Spieß trägt. | 62 | 60 | 8 | `impale` 16 | `physical` (25 % `bleed`) | `cursed_mortal` |
| `war_archer` | `ranged` | Skelettschütze mit zerbrochenem Helm und einem Köcher voller schwarzer Pfeile. | 28 | 78 | 6 | `arrow_volley` 7 | `physical` | `undead` |
| `blood_hound` | `charger` | Kriegshund in Stachelgeschirr, mit Blut statt Speichel am Maul. | 40 | 95 | 8 | `twin_charge` 12 | `blood` (25 % `bleed`) | `beast` |
| `war_drummer` | `support` | Skelettjunge mit einer Kriegstrommel aus gespannter Tierhaut (DECISIONS 5.1, E6). | 40 | 70 | 6 | – (`war_drum`) | – | `undead` |

Verhalten im Detail:
- `fallen_conscript`: `seek`; 25 % erscheinen im Muster `line` (Phalanx aus 6 nebeneinander).
- `carrion_crow`: `flock` zu 8; `dive`: Einzeltier stoppt (`minor` 0,6 s, Kreischen) und stößt 250 px vor. Höchstens 2 Tauchgänge gleichzeitig pro Schwarm.
- `stake_bearer`: `seek`; `impale`: Linie 170 × 50 px, `minor` 0,8 s, Abklingzeit 3 s. Rüstung 20.
- `war_archer`: `keep_range` 400–480 px; `arrow_volley`: 3 Bodenkreise (60 px) um die Spielerposition, `minor` 0,8 s, Abklingzeit 3,5 s.
- `blood_hound`: `twin_charge`: Ansturm wie `antler_hound` (`minor` 0,7 s), danach 0,4 s Pause und ein **zweiter** Ansturm mit eigener Ankündigung 0,6 s auf die neue Spielerposition; Erholung 1,2 s.
- `war_drummer`: `follow_allies`, bleibt 300 px hinter der Gruppe; `war_drum` im Radius 250 px. Max. 3.

**Elites (Erbfeinde):**

| ID | Grundrolle | Aussehen | Leben | Tempo | Kontakt | Angriffe |
|---|---|---|---|---|---|---|
| `karvath_champion` | `brute` | Gefallener Champion Karvaths in schwarzroter Plattenrüstung mit einer gewaltigen Doppelaxt. | 230 | 70 | 12 | `whirl`: dreht sich 2,0 s und bewegt sich dabei mit 60 px/s auf den Spieler zu, Kreis 150 px, Ankündigung `major` 1,0 s, 10 Schaden pro 0,5 s `physical`. `cleave`: Kegel 220 px / 100°, `major` 1,0 s, 26 `physical`. |
| `ostrel_champion` | `charger` | Gefallene Lanzenreiterin Ostrels auf einem skelettierten Pferd, mit zerrissenem Banner. | 210 | 90 | 12 | `lance_charge`: Linie 700 × 80 px, `major` 1,0 s, 24 `physical`. `standard_rally`: rammt das Banner in den Boden, Zone 250 px, 8 s, `standard_rally` für Gegner darin (Ankündigung 0,6 s). |

**Paar-Regel „Erbfeinde“** (entschieden – DECISIONS 4, E5; gilt für Elite 3 um 7:00): Die beiden Champions treffen sich gegenseitig mit ihren Angriffen (50 % Schaden; Angriffe mit `hits_enemies: true` nur gegen den Rivalen, Ausnahme zu `COMBAT_SYSTEM.md` 3). Stirbt einer, erhält der andere `grudge`: +25 % Angriffstempo bis zum Tod (sichtbar durch rote Aura). Gegenstrategie: einen Champion in die Angriffe des anderen locken.

**Regionswächter – `field_headsman` (Scharfrichter des Feldes):** Der Henker des Blood Judge, gesichtslos unter einer Kapuze aus Kettenringen, mit einem Richtbeil an langer Kette.

| Wert | Endwert |
|---|---|
| Leben | **5 380** (4 200 × 1,6 × 0,80; vorher 6 720) |
| Tempo / Kontakt | 85 / 20 `physical` |
| Rüstung / Resistenzen | 25 / `blood` 0,25 |
| Stagger-Schwelle | 350 (vorher 400) |

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `headsman_arc` | zwei Kegel 240 px / 120° nacheinander (2. mit eigener Ankündigung 0,6 s) | `major` 1,0 s | 2 × 26 `physical` | 5 s | nach dem ersten Schlag hinter ihn |
| `chain_axe` | Linie 650 × 60 px hin und zurück | `major` 1,0 s | 24 `physical` (25 % `bleed`) | 7 s | Linie verlassen und nicht zurückkehren |
| `execution_block` | Kreis 140 px auf dem Spieler | `critical` 1,5 s | 40 `physical` | 12 s | Kreis verlassen |
| Wut (≤ 50 %) | `execution_block` setzt zwei Kreise (Spieler + vorhergesagte Laufposition) | | | | stehen bleiben oder Richtung wechseln |

---

### 5.4 Ewige Asche (`eternal_ash`) – Region 4

**Thema:** erloschene Schmieden, Ascheregen, glimmende Risse. Neue Anforderung: Flächenschaden und Bewegung.

**Umgebungsmechanik – Glutrisse** (`ember_crack`, Kanon 4.3): dauerhaft sichtbar glühende Risslinien (Breite 40–70 px). Wer darauf steht, Spieler wie Gegner, erleidet 8 `fire` pro 0,5 s (Basis, mit Regions- und Zeitfaktor, Deckel 15 %) und `burn`. Gegner meiden Risse, außer `construct`.

**Regionsereignis – Glutsturm** (`ember_storm`, 6:00, 30 s, Kanon 4.3): Alle 1,5 s fallen 3 Aschesäulen (Kreis 90 px) in der Nähe des Spielers (eine auf die aktuelle Position, zwei in 150–350 px Abstand), Ankündigung `major` 1,2 s, 20 `fire` + `burn`. Säulen treffen auch Gegner (Schaden 50 × Zeitfaktor).

| ID | Rolle | Aussehen (ein Satz) | Leben | Tempo | Kontakt | Angriff | Schadensart | Art |
|---|---|---|---|---|---|---|---|---|
| `ember_husk` | `swarm` | Verkohlte Schmiedegesellen-Hülle, in deren Brust noch Glut pocht. | 12 | 88 | 4 | `death_burst` 6 | `fire` | `undead` |
| `slag_crawler` | `swarm` (`fast`) | Käfergroßer Klumpen erkalteter Schlacke mit glühenden Beinen. | 8 | 125 | 4 | – | `fire` | `construct` |
| `forge_golem` | `brute` | Ambossförmiger Golem aus geschmolzenem Eisen mit Blasebalg-Lungen. | 65 | 56 | 8 | `anvil_slam` 16 | `fire` | `construct` |
| `slag_lobber` | `ranged` | Buckliger Schmied mit einem Tiegel auf dem Rücken, der flüssige Schlacke schleudert. | 30 | 76 | 6 | `molten_lob` 8 | `fire` (`burn`) | `cursed_mortal` |
| `cinder_hound` | `charger` | Hund aus Asche und Draht, dessen Fell beim Laufen Funken sprüht. | 42 | 92 | 8 | `cinder_dash` 12 | `fire` | `construct` |
| `smelter_priest` | `support` | Priester Pyrrhens mit einer Maske aus Gussform und einer Kelle voll glühender Schlacke. | 40 | 72 | 6 | – (`slag_shield`) | – | `cursed_mortal` |

Verhalten im Detail:
- `ember_husk`: `seek`; `death_burst`: beim Tod Kreis 60 px, `minor` 0,6 s, dann 6 `fire` + `burn`. Trifft nur den Spieler. Gegenstrategie: Nahkämpfer weichen nach dem Kill kurz zurück.
- `slag_crawler`: `seek` in Gruppen zu 6.
- `forge_golem`: `seek`; `anvil_slam`: Kreis 150 px, `minor` 0,9 s, hinterlässt 2 s brennenden Boden (Radius 120 px, Tick 0,5 s, 4 `fire`). Rüstung 30, Resistenz `fire` 0,5, `frost` −0,25.
- `slag_lobber`: `keep_range` 380–460 px; `molten_lob`: Bodenkreis 70 px, `minor` 0,8 s, Zone 3 s mit `burn`.
- `cinder_hound`: Ansturm wie `antler_hound` (`minor` 0,7 s, 520 px/s), hinterlässt 2 s eine Feuerspur (Breite 40 px, 4 `fire` pro 0,5 s).
- `smelter_priest`: `follow_allies`; alle 7 s `slag_shield` auf einen Gegner im Radius 300 px (bevorzugt `brute`/`elite`), sichtbarer Gussstrahl 0,6 s. Max. 3.

**Elites:**

| ID | Grundrolle | Aussehen | Leben | Tempo | Kontakt | Angriffe |
|---|---|---|---|---|---|---|
| `forgemaster_husk` | `brute` | Die ausgebrannte Hülle eines Schmiedemeisters, der seinen Hammer nie losgelassen hat. | 230 | 68 | 12 | `forge_strike`: 3 Kreise (110 px) in einer Linie zum Spieler, nacheinander im Abstand 0,3 s, je `major` 1,0 s, 22 `fire`. `quench`: Dampfkegel 260 px / 70°, `major` 1,0 s, 18 `fire` + `slow` 2 s. |
| `magma_matriarch` | `ranged` | Aufgedunsene Mutter der Schlackekäfer mit einem Rücken voller glühender Eier. | 210 | 75 | 10 | `brood_burst`: setzt 6 `slag_crawler` frei (alle 9 s, max. 12). `eruption`: 4 Kreise (90 px) um den Spieler, `major` 1,0 s, 20 `fire`, 3 s brennender Boden. |

**Regionswächter – `crucible_guardian` (Tiegelwächter):** Ein wandelnder Schmelztiegel auf vier Säulenbeinen, aus dessen Rand flüssiges Metall tropft und in dem ein Gesicht aus Schlacke treibt.

| Wert | Endwert |
|---|---|
| Leben | **5 910** (4 200 × 1,9 × 0,74; vorher 7 980) |
| Tempo / Kontakt | 75 / 20 `fire` |
| Rüstung / Resistenzen | 35 / `fire` 0,25 |
| Stagger-Schwelle | 375 (vorher 450) |

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `pour_line` | gießt eine Metalllinie (600 × 80 px), die über 1,5 s um 90° schwenkt; die gesamte überstrichene Fläche ist vorher markiert | `major` 1,2 s | 28 `fire` + 4 s Zone `burn` | 8 s | auf die Seite gegen die Schwenkrichtung |
| `fire_ring` | Ringwelle bis 600 px, 2 Lücken à 55° | `major` 1,0 s | 24 `fire` | 9 s | in eine Lücke |
| `slag_spill` | 5 Kreise (100 px) zufällig im Radius 400 px | `minor` 0,8 s | 16 `fire` + 6 s Zone | 6 s | Zonen meiden |
| Wut (≤ 50 %) | Glutrisse in der Nähe (Radius 500 px) glühen heller: doppelter Rissschaden | | | | Kampf vom Riss weg verlagern |

---

### 5.5 Verdammnis (`damnation`) – Region 5

**Thema:** verfallene Kathedralen, Käfige voller Seelen, gefallene Heilige. Neue Anforderung: Rhythmus und Muster lesen.

**Choraltakt** (`region_beat`; entschieden – DR C12, DECISIONS 4 AF11): Die Region hat einen festen Takt von **72 Schlägen pro Minute, 4/4** (0,83 s pro Schlag, 3,33 s pro Takt). Der **Spiellogik-Takt führt**; die Musik folgt über das Event `region_beat` (`AUDIO_DESIGN.md` 3.3.5, 8.6). Gegner mit `beat_sync` bewegen sich und greifen auf Schläge an. Der Takt ist sichtbar (pulsierende Glockentürme, leichtes Pulsieren der Bodenmarken) und hörbar; ohne Ton bleibt er vollständig lesbar (Kanon 8.6). Ankündigungen dauern immer ganze Schläge: `minor` 1 Schlag = 0,83 s ≥ 0,6 s; `major` 2 Schläge = 1,67 s ≥ 1,0 s; `critical` 3 Schläge = 2,5 s ≥ 1,5 s. Totenglocke, Mitternacht und Gegner-Buffs ändern das Tempo nie (1.3.2).

**Umgebungsmechanik – Glockentürme** (`bell_tower`, Kanon 4.3): 5–8 Türme auf der Karte. Jeder Turm läutet alle **4 Takte** (13,3 s, auf Schlag 1): Ringwelle bis 400 px, Ankündigung `major` 2 Schläge (1,67 s, Turm glüht), 15 `soul`, 1 Lücke 60°. Trifft auch Gegner (Schaden 40 × Zeitfaktor; Umgebung, Kill-Regel Kanon 8.7).

**Regionsereignis – Totenglocke** (`death_knell`, 6:00, 20 s, Kanon 4.3): Nach 3 Glockenschlägen Ankündigung (3 Schläge = 2,5 s) bewegen sich alle Gegner 20 s lang +25 % schneller. Ankündigungsdauern und Takt bleiben unverändert (Regel 1.3.2).

| ID | Rolle | Aussehen (ein Satz) | Leben | Tempo | Kontakt | Angriff | Schadensart | Art |
|---|---|---|---|---|---|---|---|---|
| `caged_soul` | `swarm` | Flackernde Seele, an deren Hals noch ein Stück des Käfigs hängt. | 11 | 100 (Takt) | 4 | – | `soul` | `spirit` |
| `flagellant` | `swarm` (`fast`) | Ausgemergelter Büßer, der sich im Laufen mit einer Dornengeißel schlägt. | 8 | 120 | 4 | – | `blood` (10 % `bleed`) | `cursed_mortal` |
| `fallen_saint` | `brute` | Kolossale Heiligenstatue mit zerbrochenem Heiligenschein und weinenden Steinaugen. | 65 | 55 | 8 | `halo_slam` 17 | `shadow` | `construct` |
| `censer_bearer` | `ranged` | Ministrant mit verbundenen Augen, der ein qualmendes Weihrauchfass schwingt. | 32 | 76 | 6 | `incense_orb` 8 | `shadow` (30 % `curse`) | `cursed_mortal` |
| `penitent_knight` | `charger` | Ritter in Büßerrüstung mit eingeschweißtem Visier und einem Schwert, das mit Ketten an seiner Hand hängt. | 44 | 85 | 8 | `downbeat_charge` 13 | `physical` | `undead` |
| `hymnist` | `support` | Sängerin ohne Mund, deren Lied als goldene Fäden aus ihrer Kehle steigt. | 40 | 70 | 6 | – (`hymn_mend`) | – | `spirit` |

Verhalten im Detail:
- `caged_soul`: `beat_step` – bewegt sich in Schlag 1–3 vorwärts (130 px/s), auf Schlag 4 hält sie an (Mittel ≈ 100 px/s). Lesbarer Puls der Masse.
- `flagellant`: `seek` in Gruppen zu 6.
- `fallen_saint`: `seek`; `halo_slam`: Kreis 160 px, Ankündigung 2 Schläge (1,67 s), Treffer auf dem nächsten Schlag 1. Rüstung 30.
- `censer_bearer`: `keep_range` 380–460 px; `incense_orb`: Bodenkreis 80 px, Ankündigung 1 Schlag (0,83 s), Zone 3 s (`curse`).
- `penitent_knight`: `seek` bis 450 px; `downbeat_charge`: Ankündigung über Schlag 3–4 (1,67 s), Ansturm auf Schlag 1 (520 px/s, 0,8 s), Erholung 1 Takt (3,33 s). Sehr lesbar, aber gefährlich in Gruppen.
- `hymnist`: `follow_allies`; `hymn_mend` im Radius 220 px. Max. 3. Prioritätsziel.

**Elites:**

| ID | Grundrolle | Aussehen | Leben | Tempo | Kontakt | Angriffe |
|---|---|---|---|---|---|---|
| `bell_inquisitor` | `ranged` | Inquisitor mit einem Käfig als Kopf, in dem eine kleine Glocke ohne Klöppel hängt. | 210 | 78 | 10 | `knell_lines`: 3 parallele Bahnen (100 px breit, 700 px lang) Richtung Spieler, Ankündigung 2 Schläge, 20 `soul`. `chain_bell`: Ringwelle bis 450 px auf Schlag 1, 1 Lücke 60°, Ankündigung 2 Schläge, 18 `shadow`. |
| `faceless_bishop` | `support` | Bischof mit einer glatten Porzellanmaske ohne Gesicht und einem Hirtenstab aus Rippen. | 220 | 65 | 10 | `sanctify`: Zone 300 px um sich (wandert mit), `sanctify`-Verstärkung für Gegner darin; die Zone erlischt 3 s lang, wenn der Bischof Schaden über 10 % seines Lebens in 2 s erleidet. `excommunicate`: Strahl 600 × 50 px, Ankündigung 2 Schläge, 22 `shadow` + `curse`. |

**Regionswächter – `the_reliquary` (Der Reliquienschrein):** Ein mannshoher, goldbeschlagener Schrein auf Knochenbeinen, dessen Türen sich öffnen und Reihen gefangener Seelen zeigen.

| Wert | Endwert |
|---|---|
| Leben | **6 850** (4 200 × 2,2 × 0,74; vorher 9 240) |
| Tempo / Kontakt | 70 / 20 `soul` |
| Rüstung / Resistenzen | 35 / `soul` 0,25, `radiant` −0,10 |
| Stagger-Schwelle | 400 (vorher 500) |

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `relic_beam` | 2 gegenüberliegende Strahlen (700 × 60 px), die sich pro Schlag um 30° drehen, 8 Schläge lang (6,7 s); Drehrichtung vorher als Pfeil sichtbar | `major` 2 Schläge (1,67 s) | 26 `soul` pro Treffer | 14 s | mit dem Strahl mitlaufen |
| `release_souls` | öffnet die Türen: 10 `caged_soul` (Muster `cluster`) | `minor` 1 Schlag | – | 16 s | Flächenschaden |
| `ossuary_slam` | Kreis 220 px um sich, auf Schlag 1 | `major` 2 Schläge | 32 `physical` | 6 s | Abstand |
| Wut (≤ 50 %) | `relic_beam` mit 3 Strahlen (120° Abstand) | | | | |

---

### 5.6 Abgrund (`abyss`) – Region 6

**Thema:** schwebende Trümmer, Leere, verdrehte Schwerkraft, Augen in der Dunkelheit. Neue Anforderung: alles zusammen.

**Umgebungsmechanik – Leerezonen** (`void_zone`, Kanon 4.3): 6–10 sichtbar verzerrte Bereiche (Radius 250–400 px), die Spieler und Gegner mit 40 px/s zur Mitte ziehen (20 % des Spieler-Grundtempos). Kein Schaden.

**Regionsereignis – Riss** (`rift`, 6:00, 30 s, Kanon 4.3): Zwei sich kreuzende Risslinien teilen das Gebiet um den Spieler (weltfest) in 4 Zonen. Jede Zone zieht abwechselnd 5 s lang zur Risslinie (50 px/s) oder lässt sanft davon wegtreiben (Drift 30 px/s). Der Wechsel wird 1,0 s vorher durch Pfeilpartikel angekündigt. Beides sind angekündigte Zugeffekte der Umgebung, **kein Rückstoß** (Kanon 8.6).

**Zug-Summe in R6:** Leerezonen, `gravity_well`, `gravity_slam`, `gravity_shift` und der Riss können sich überlagern. Es gilt die Summenregel aus 1.4.2 (höchstens 120 u/s und höchstens 60 % des aktuellen Spielertempos).

| ID | Rolle | Aussehen (ein Satz) | Leben | Tempo | Kontakt | Angriff | Schadensart | Art |
|---|---|---|---|---|---|---|---|---|
| `void_mote` | `swarm` | Schwebender Klumpen Dunkelheit mit einem einzelnen blinzelnden Auge. | 10 | 100 | 4 | – | `corruption` | `abyssal` |
| `abyss_crawler` | `swarm` (`fast`) | Vielbeiniges Wesen aus Schattensträngen, das über Boden und Trümmer huscht. | 8 | 130 | 4 | – | `corruption` | `abyssal` |
| `null_behemoth` | `brute` | Massiger Körper aus verschmolzenen Trümmern, um den sich die Luft sichtbar krümmt. | 66 | 55 | 8 | `null_slam` 16 | `shadow` | `abyssal` |
| `watcher_eye` | `ranged` | Wagenradgroßes Auge mit Lidern aus Stein, das langsam über dem Boden treibt. | 30 | 70 | 6 | `void_ray` 9 | `shadow` | `abyssal` |
| `rift_stalker` | `charger` | Hagere Gestalt ohne Gesicht, deren Körper an den Rändern wie Glas zersplittert. | 42 | 85 | 8 | `blink_strike` 13 | `corruption` | `abyssal` |
| `void_tender` | `support` | Schwebende, gekrümmte Gestalt mit langen Fingern, aus denen dunkle Fäden wachsen. | 42 | 70 | 6 | – (`void_tether`) | – | `abyssal` |

Verhalten im Detail:
- `void_mote`: `hover_seek` (schwebt mit leichter Drift auf den Spieler zu); ignoriert Leerezonen.
- `abyss_crawler`: `seek_offset` (Flanke ±30°) in Gruppen zu 6.
- `null_behemoth`: `seek`; passiv `gravity_well`: zieht den Spieler im Radius 220 px mit 25 px/s an (sichtbare Verzerrung). `null_slam`: Kreis 160 px, `minor` 0,9 s. Rüstung 30.
- `watcher_eye`: `keep_range` 420–500 px; `void_ray`: Linie 600 × 40 px, `minor` 0,9 s (Lid öffnet sich, Linie füllt sich), 0,3 s aktiv. Abklingzeit 4 s.
- `rift_stalker`: `seek` bis 600 px; `blink_strike`: markiert einen Kreis (90 px) neben dem Spieler (in Laufrichtung versetzt), `minor` 0,8 s, teleportiert und trifft dort. Abklingzeit 5 s.
- `void_tender`: `follow_allies`; `void_tether` auf bis zu 3 Gegner im Radius 300 px. Die Fäden sind sichtbar. Max. 3.

**Elites:**

| ID | Grundrolle | Aussehen | Leben | Tempo | Kontakt | Angriffe |
|---|---|---|---|---|---|---|
| `crownless_knight` | `brute` | Ritter der Thronwache von Nhal, dessen Kopf durch einen schwebenden, leeren Kronenreif ersetzt ist. | 230 | 72 | 12 | `gravity_slam`: zieht 0,8 s lang an (60 px/s, Radius 350 px), dann Kreis 220 px, gesamt `major` 1,2 s, 26 `shadow`. `void_cleave`: Kegel 240 px / 90°, `major` 1,0 s, 24 `corruption`. |
| `eye_of_nhal` | `ranged` | Ein gewaltiges, blutunterlaufenes Auge, getragen von einem Kranz aus Händen. | 210 | 60 | 10 | `sweeping_gaze`: Strahl 700 × 60 px, schwenkt 60° über 1,2 s (überstrichene Fläche vorher markiert), `major` 1,0 s, 22 `shadow`. `summon_motes`: 6 `void_mote` (alle 10 s, max. 12). |

**Regionswächter – `hollow_throne` (Der leere Thron):** Der Thron von Nhal selbst, aus dem Boden gerissen, auf Ketten schwebend, mit einer Lehne voller geschlossener Augen.

| Wert | Endwert |
|---|---|
| Leben | **8 090** (4 200 × 2,6 × 0,74; vorher 10 920) |
| Tempo / Kontakt | 65 / 22 `corruption` |
| Rüstung / Resistenzen | 35 / `shadow` 0,25, `radiant` −0,25 |
| Stagger-Schwelle | 420 (vorher 550) |

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `throne_gaze` | alle Augen öffnen sich: 4 Strahlen (700 × 50 px) im Kreuz, drehen sich 45° über 2 s | `major` 1,2 s | 28 `shadow` | 12 s | zwischen die Strahlen, mitdrehen |
| `chain_lash` | Linie 650 × 70 px | `major` 1,0 s | 26 `physical` | 5 s | seitlich |
| `gravity_shift` | Zug zur Thronmitte 3 s (70 px/s, Radius 600 px), danach Kreis 200 px | `major` 1,2 s (Sog) + Kreis-Ankündigung 1,0 s während des Sogs | 30 `corruption` | 15 s | gegen den Sog laufen |
| Wut (≤ 50 %) | ruft alle 20 s 6 `void_mote` | | | | |

---

## 6. Bosse

### 6.1 Gemeinsame Regeln

**Arena:** Um 8:30 (Abgrund 9:00) bildet sich um die Spielerposition ein Runenring mit Radius **900 px** (Kanon 4.4), Aufbau 2,0 s. Hindernisse der Karte innerhalb des Rings werden ausgeblendet und durch das **Arena-Layout** des Bosses ersetzt (Daten relativ zum Mittelpunkt). Normale Gegner im Ring lösen sich in 1,5 s auf (ohne Beute), Gegner außerhalb werden entfernt. Ein noch stehender Verderbnis-Altar verschwindet (`CORRUPTION_SYSTEM.md` 5.2).

Bei der Sichtfläche 1920 × 1080 u ist die Arena (Ø 1 800 u) in der Breite fast ganz, in der Höhe zu etwa 60 % sichtbar; Angriffe, die die ganze Arena betreffen, sind deshalb mindestens `critical` mit Bildrandhinweis.

**Auftritt:** Der Boss erscheint 450 px vom Spieler entfernt mit einem **Auftritt von 3,0 s** (unverwundbar, kein Angriff, Name und Lore-Zeile). Danach beginnt Phase 1.

**Phasen:** Schwellen bei 66 % und 33 % (3 Phasen) bzw. 50 % (2 Phasen), Kanon 5. Schaden über eine Schwelle hinaus verfällt; das Leben bleibt an der Schwelle stehen, bis der Wechsel abgeschlossen ist. **Phasenwechsel:** 2,5 s unverwundbar, laufende Ankündigungen werden abgebrochen, die neue Mechanik wird mit einer eigenen Geste und einem Ton vorgestellt. Jede Phase führt höchstens **eine** neue Mechanik ein; Wertänderungen bekannter Angriffe (Abklingzeit, Anzahl) zählen nicht als neue Mechanik.

**Angriffsplanung:** Gewichtete Auswahl mit Abklingzeiten, nie derselbe Großangriff zweimal hintereinander, nach jeweils 3 Angriffen eine **Atempause** von 1,5 s, höchstens 2 gleichzeitige `major`/`critical`-Ankündigungen (Abschnitt 9.3).

**Beschworene Gegner (Adds):** Nur durch Bossmechaniken (Kanon 7.2). Sie haben die Werte ihres Gegnertyps zum Zeitpunkt 8:30 (Zeitkurve), geben Funke 0,5 und kleine Essenz (`small`, 1 × Zeitfaktor; außerhalb des Budgets, PROGRESSION 2.3.2; entschieden – DECISIONS 4, E9), aber nie Lichtscherben oder Truhen. Beim Tod des Bosses sterben alle Adds.

**Mitternacht** (`midnight`, Kanon 7.2): Läuft der Bosskampf um 11:30 (Abgrund 13:30) noch, erhält der Boss +50 % Schaden und +25 % Tempo (Bewegung, Abklingzeiten, Erholung). Ankündigungsdauern und ein Bosstakt (6.6) bleiben unverändert (Regel 1.3.2). Add-Beschwörungen −25 % Abklingzeit. Deckel für angekündigte Angriffe 60 % der Referenzkurve (entschieden – Kanon 9.5, DR C07). Kein Sofort-Tod. Der Himmel wird schwarz, die Bossleiste glüht rot.

**Abgrundecho** (`abyss_echo`, `CORRUPTION_SYSTEM.md` 9.3): Bei Verderbnisstufe 4 beim Erscheinen: +15 % Leben. Bei Stufe 4 beim Erscheinen oder bei einem Phasenwechsel: eine **zusätzliche Angriffsvariante** pro Boss (unten bei jedem Boss), die ab dann im Angriffspool liegt.

**Belohnung (alle Bosse, Kanon 7.4):** Sieg mit 10 s Ernte, Siegbonus Lichtscherben (+150 × Regionsstufe), Funkenkerne (erster Sieg 3, danach 1, Verderbnis-Bonus laut `CORRUPTION_SYSTEM.md` 8.2), Krone beim ersten Sieg (Blood Judge: zwei), Lore-Eintrag. Freischalt-Hook `boss_defeated:<boss_id>` für `PROGRESSION_SYSTEM.md`.

**Time-to-Kill-Kontrolle** (Annahme A4: erwarteter Spieler-DPS bei Bossbeginn in Region n = 350 × Faktor durch Meta, Build und Können). Seit DECISIONS Q20 b wirkt die Bossrüstung gegen alle Schadensarten; das Leben ist deshalb mit `(1 − A)` ausgeglichen, die TTK bleibt wie im Entwurf. `armor_break` (5 Stapel = −50 % Rüstung) verkürzt die TTK um etwa 8–12 %.

| Boss | Region | Leben (Endwert) | vorher | Rüstung (A) | erwarteter DPS | effektiver DPS | reine TTK | mit ~85 % Trefferzeit | Ziel |
|---|---|---|---|---|---|---|---|---|---|
| `bone_king` | R1 | **20 000** | 24 000 | 20 (16,7 %) | 350 (×1,00) | 292 | 69 s | 81 s | 60–90 s |
| `fallen_queen` | R2 | **27 100** | 31 200 | 15 (13,0 %) | 400 (×1,15) | 348 | 78 s | 92 s | 75–120 s |
| `blood_judge` | R3 | **32 000** | 40 000 | 25 (20,0 %) | 455 (×1,30) | 364 | 88 s | 103 s | 75–120 s |
| `devourer` | R4 | **36 500** | 47 500 | 30 (23,1 %) | 510 (×1,45) | 392 | 93 s | 110 s | 75–120 s |
| `silent_choir` | R5 | **44 000** | 52 800 | 20 (16,7 %) | 560 (×1,60) | 467 | 94 s | 111 s | 75–120 s |
| `the_origin` | R6 | **83 200** | 104 000 | 25 (20,0 %) | 665 (380 × 1,75) | 532 | 156 s | 184 s | 150–210 s |

**Schaden:** Alle Boss-Schadenswerte unten sind **Endwerte** (Regionsfaktor eingerechnet) und liegen unter den Deckeln aus 2.4 (größter Angriff je Boss 35–38 % des Referenzlebens).

---

### 6.2 Bone King (`bone_king`) – Verlorener Wald · **MVP**

> *Der letzte König von Veyrwald schlief unter den Wurzeln, bis die Dunkelheit ihm eine Krone aus seinen eigenen Knochen schenkte.*

**Aussehen:** Ein vier Meter hohes Skelett, dessen Rippen von Wurzeln zusammengehalten werden, mit einem Szepter aus einem Oberschenkelknochen und einer Krone aus verwachsenen Fingerknochen.

**Arena – Wurzelgrab:** Radius 900 px, Boden aus Grabhügeln. **4 Wurzelsäulen** (Radius 50 px) auf 450 px vom Mittelpunkt, im Quadrat. Sie blockieren Bewegung und **halten Knochenwellen auf** (Deckung).

**Startwerte:** Leben 20 000 (vorher 24 000, Rüstungsausgleich 6.1) · Tempo 85 · Kontakt 18 `physical` · Rüstung 20 · Resistenzen `radiant` −0,25 · Stagger-Schwelle 600 (Eskalation ×1,5; geprüft gegen COMBAT 7.6) · 2 Phasen (Wechsel bei 50 %). `bone_wave` ist ausdrücklich `blocked_by_obstacles: true` (Wurzelsäulen als Deckung).

**Phase 1 (100–50 %) – Der König erwacht.** Grundvokabular: Linie, Kreis, Beschwörung.

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `bone_wave` | Linie 900 × 70 px vom Boss zum Spieler; Knochenstacheln brechen nacheinander hervor (700 px/s) | `major` 1,0 s (Bodenrisse) | 32 `physical` | 5 s | seitlich ausweichen oder hinter eine Säule |
| `marrow_slam` | Kreis 240 px um den Boss (nur wenn Spieler < 320 px) | `major` 1,2 s (Szepter hoch) | 55 `physical` | 8 s | aus dem Kreis laufen; danach 1,2 s Erholung = Strafzeitfenster |
| `raise_barrow` | 6 `barrow_skeleton` über `grave_burst` (≥ 220 px vom Spieler), max. 12 Adds | `minor` 0,8 s | – | 14 s | Flächenschaden, Adds vom König weg ziehen |

**Phase 2 (50–0 %) – Der kronenlose König.** Neue Mechanik: **Kronenwurf** (`crown_throw`).

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `crown_throw` | Die Krone fliegt auf einer Linie (700 × 90 px) hinaus und nach 1,5 s auf **derselben** Linie zurück; die Linie bleibt die ganze Zeit markiert | `major` 1,0 s; Rückweg erneut 1,0 s Füllanzeige | 40 `physical` je Durchgang | 12 s | die Linie meiden. **Solange die Krone unterwegs ist (3 s), ist der König „kronenlos“**: erleidet +25 % Schaden und nutzt `marrow_slam` nicht → Angriffsfenster |
| bekannte Angriffe | `bone_wave` Abklingzeit 4 s; `raise_barrow` 8 statt 6 Skelette | | | | |

**Abgrundecho – `black_marrow`:** Eine Knochenwelle, deren Stacheln 3 s als Abgrunddornen stehen bleiben (Zone 70 px breit, 8 `corruption` pro 0,5 s). Ankündigung wie `bone_wave`, violett eingefärbt. Abklingzeit 10 s.

**Gegenstrategie gesamt:** Säulen als Deckung gegen Wellen nutzen, nach `marrow_slam` angreifen, in Phase 2 den Kronenwurf provozieren und das Kronenlos-Fenster für Burst-Schaden nutzen. Adds früh mit Flächenschaden räumen.

**Belohnung:** Krone von Veyrwald, schaltet `sunken_kingdom` frei (Kanon 4.2), plus gemeinsame Belohnungen (6.1).

---

### 6.3 Fallen Queen (`fallen_queen`) – Versunkenes Königreich

> *Sie öffnete die Schleusen, um die Dunkelheit zu ertränken. Die Dunkelheit lernte zu schwimmen, die Königin nicht.*

**Aussehen:** Eine schwebende Frauengestalt in einem Kleid aus schwarzem Wasser, das ständig zu Boden rinnt, mit einer Krone aus korrodiertem Gold und dem Schwert ihres ertrunkenen Gemahls auf dem Rücken.

**Arena – Überflutetes Kirchenschiff:** Radius 900 px. **Flachwasser** (−15 % Tempo, wie Regionsmechanik) auf etwa 25 % der Fläche in vier Becken. **Zwei Reihen gebrochener Säulen** (je 3, Radius 40 px) als Deckung.

**Startwerte:** Leben 27 100 (vorher 31 200) · Tempo 110 (Phase 2 in der Klingenhaltung 150) · Kontakt 18 `frost` · Rüstung 15 · Resistenzen `frost` 0,25, `radiant` −0,15 · Stagger-Schwelle 650 (vorher 700) · 2 Phasen (Wechsel bei 50 %). `tide_lances` werden von den Säulen blockiert (Q20 a).

**Phase 1 (100–50 %) – Hof der Gezeiten.** Sie schwebt auf 450 px Abstand und kontrolliert den Raum.

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `tide_lances` | Fächer aus 3 Wasserlanzen (Projektile, 260 px/s) | `minor` 0,7 s | 16 `frost` + 1 Stapel `chill` | 3 s | zwischen die Lanzen |
| `drowning_pool` | Kreis 150 px auf dem Spieler; danach 8 s Becken (`slow` −30 %); max. 4 Becken | `major` 1,0 s | 22 `frost` | 6 s | Becken in Randzonen legen lassen |
| `tidal_wave` | Wasserwand quer über die ganze Arena vom Rand aus (450 px/s), **2 Lücken à 160 px**; eine Lücke liegt höchstens **180 u** seitlich vom Spieler (Fluchttempo 126 u/s, 1.4.3) | `critical` 1,5 s (Wand und Lücken sichtbar) | 45 `frost` | 14 s | zur nächsten Lücke laufen |

**Phase 2 (50–0 %) – Die Klinge des Gemahls.** Neue Mechanik: **Haltungswechsel** (`stance_shift`). Alle 15 s wechselt sie zwischen „Hof“ (Phase-1-Angriffe) und „Klinge“ (Nahkampf). Der Wechsel wird 1,0 s vorher angekündigt (sie zieht oder steckt das Schwert, eigener Ton).

| Angriff (Klinge) | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `undertow_cleave` | Kegel 220 px / 120° | `major` 1,0 s | 58 `physical` | 3,5 s | hinter sie oder raus; danach 1,0 s Erholung |
| Bewegung | verfolgt den Spieler mit 150 px/s, nutzt keine Fernangriffe | | | | Abstand halten in der Klingenhaltung, angreifen in der Hofhaltung |

Becken aus Phase 1 bleiben bestehen; in der Klingenhaltung entstehen keine neuen.

**Abgrundecho – `abyssal_undertow`:** Neue Becken werden zu Abgrundbecken, die 40 px/s zur Mitte ziehen (angekündigt durch Wirbel). Gilt für alle danach erzeugten Becken.

**Gegenstrategie gesamt:** In Phase 1 die Becken an den Rand lenken und die Säulen gegen Lanzen nutzen. In Phase 2 den Rhythmus lernen: In der Klingenhaltung kiten, in der Hofhaltung Druck machen.

**Belohnung:** Krone von Ysmar, schaltet `bloodlands` frei, plus gemeinsame Belohnungen.

---

### 6.4 Blood Judge (`blood_judge`) – Blutlande

> *Zwei Könige riefen ihn an, um ihren Krieg zu beenden. Er sprach sie beide schuldig, und das Urteil dauert bis heute an.*

**Aussehen:** Ein ausgemergelter Richter in einer bodenlangen, blutgetränkten Robe, mit einem Richterhammer aus einem Kriegsamboss und zwei Kronen, eine schwarzrot, eine silberblau, die an Ketten von seinen Schultern hängen.

**Arena – Richtplatz:** Radius 900 px. Eine sichtbare **Grenzlinie** (die alte Grenze zwischen Karvath und Ostrel) teilt die Arena in zwei Hälften. Zerbrochene Banner als Dekoration (keine Hindernisse).

**Startwerte:** Leben 32 000 (vorher 40 000) · Tempo 75 · Kontakt 20 `physical` · Rüstung 25 · Resistenzen `blood` 0,25 · Stagger-Schwelle 700 (vorher 800) · 3 Phasen (66 % / 33 %).

**Phase 1 (100–66 %) – Die Anklage.** Grundvokabular: Hammer, Pfähle, erstes Urteil.

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `gavel_strike` | Kreis 180 px auf der Spielerposition | `major` 1,0 s | 45 `physical` | 4,5 s | aus dem Kreis laufen |
| `blood_stakes` | 5 Kreise (60 px) um den Spieler; die Pfähle bleiben 10 s als Hindernisse (nur für den Spieler blockierend), max. 15 | `major` 1,0 s | 30 `blood` + `bleed` | 7 s | Pfähle als Wegsperren einplanen |
| `verdict_of_stillness` | **Urteil der Ruhe:** 1,5 s Verkündung (Symbol über dem Richter, Text, Ton), dann 8 s: Bewegt sich der Spieler länger als 0,75 s langsamer als 10 % seines Tempos, markiert ein Blutspeer seine Position (Kreis 90 px) | Speer: `major` 1,0 s | 40 `blood` | 20 s | während des Urteils in Bewegung bleiben |

**Phase 2 (66–33 %) – Das geteilte Urteil.** Neue Mechanik: **Verdammte Hälfte** (`split_sentence`). Der Richter hebt eine der beiden Kronen; die zugehörige Arenahälfte färbt sich. Nach der Ankündigung wird die ganze Hälfte getroffen (auch Adds und Pfähle).

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `split_sentence` | halbe Arena (`hits_enemies: true`) | `critical` mindestens 2,0 s, verlängert nach Abstand zur Grenzlinie: `max(2,0 s; Abstand ÷ 126 u/s + 0,3 s)` (`duration_by_distance`; bei 900 u ≈ 7,4 s) | 62 `blood` | 15 s | auf die andere Seite der Grenzlinie. Während der Ankündigung entstehen keine Pfähle im Abstand von 100 px zur Grenzlinie, damit der Weg frei bleibt. Ohne die Verlängerung wäre der Angriff aus der Arenamitte des verdammten Halbkreises nicht ohne `dash` vermeidbar (DECISIONS Q6) |

**Phase 3 (33–0 %) – Das Urteil der Flucht.** Neue Mechanik: **Urteil der Flucht** (`verdict_of_flight`). Wechselt sich mit dem Urteil der Ruhe ab (nie beide gleichzeitig). Verkündung 1,5 s, dann 8 s: Jedes Ausweichen (`dash`) hinterlässt am Endpunkt eine Marke (Kreis 90 px), aus der nach der Ankündigung ein Pfahl bricht.

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `verdict_of_flight` | Kreis 90 px am Ende jedes `dash` | `major` 1,0 s | 35 `blood` + `bleed` | 20 s (abwechselnd mit Ruhe) | während des Urteils laufen statt ausweichen, nach einem Ausweichen weiterlaufen |

**Abgrundecho – `sentence_of_the_abyss`:** Markiert den Spieler mit einem 3-s-Countdown (über dem Kopf sichtbar). Danach brechen an der aktuellen Position Pfähle im Ring (Radius 200 px, 2 Lücken à 60°) hervor. Ankündigung des Rings `major` 1,0 s am Ende des Countdowns. 34 `blood`. Abklingzeit 18 s.

**Gegenstrategie gesamt:** Urteile lesen und das eigene Verhalten anpassen. Pfähle so legen lassen, dass sie nicht die Grenzlinie blockieren. In Phase 3 Ausweichen sparsam einsetzen.

**Belohnung:** **Zwei Kronen** (Karvath und Ostrel, Kanon 3.3), schaltet `eternal_ash` frei, plus gemeinsame Belohnungen.

---

### 6.5 Devourer (`devourer`) – Ewige Asche

> *Er kroch aus dem Abgrund, fraß die Schmiedeflamme von Pyrrhen und hat seitdem nicht aufgehört zu fressen.*

**Aussehen:** Ein aufgeblähter, raupenartiger Körper aus Asche und Obsidian, dessen ganzer Vorderleib ein kreisrundes, glühendes Maul ist, und in dessen Bauch die gestohlene Schmiedeflamme durch die Haut scheint.

**Arena – Erloschene Großschmiede:** Radius 900 px. **3 Glutrisse** (Regionsmechanik) kreuzen die Arena. **4 Ambosse** (Radius 45 px) als Hindernisse.

**Startwerte:** Leben 36 500 (vorher 47 500) · Tempo 70 · Kontakt 20 `fire` · Rüstung 30 · Resistenzen `fire` 0,25, `radiant` −0,25 · Stagger-Schwelle 750 (vorher 900) · 3 Phasen.

**Sättigung** (`satiation`, bossinterner Wert): 0–10 Stapel. Jeder Stapel: +4 % Schaden, +4 % Größe (und Reichweite seiner Angriffe). Der Schaden bleibt unter den Deckeln aus 2.4 (z. B. `maw_snap` 66 × 1,4 = 92 wird in R4 auf 74 begrenzt). Er erhält einen Stapel pro gefressenem Add und pro 20 gefressenen Essenzkugeln. Alle 15 s verliert er einen Stapel. Anzeige: Ring um die Bossleiste.

**Phase 1 (100–66 %) – Der Hunger.** Grundvokabular: Biss, Atem, Brut. Er bewegt sich zum nächsten Add oder zur nächsten Essenzansammlung im Radius 400 px, sonst zum Spieler, und frisst bei Kontakt (0,5 s Kauen, verwundbar).

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `brood_vomit` | speit 5 `ember_husk` (Landestellen als Kreise markiert) | `minor` 0,8 s | – | 12 s | Adds schnell töten, bevor er sie frisst (Achtung `death_burst`) |
| `maw_lunge` | Linie 400 × 120 px (wächst mit Sättigung) | `major` 1,0 s | 50 `physical` | 6 s | seitlich |
| `ash_belch` | Kegel 300 px / 60°, danach 4 s brennender Boden | `major` 1,0 s | 30 `fire` + `burn` | 8 s | nicht vor das Maul stellen |

**Phase 2 (66–33 %) – Der Schlund.** Neue Mechanik: **Verschlingender Sog** (`devouring_inhale`).

| Angriff | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `devouring_inhale` | 3 s Sog im Radius 700 px, 110 px/s zum Maul (55 % des Spieler-Grundtempos; bei Verlangsamung höchstens 60 % des aktuellen Tempos, 1.4.2; seitliches Ausweichen aus dem Kegel wird vom Sog nicht gebremst); Adds und Essenz werden angezogen und gefressen; endet mit `maw_snap`: Kegel 250 px / 90° vor dem Maul | Sog: `major` 1,2 s (Windlinien); `maw_snap`: Kegel ist ab Sogbeginn markiert, Füllanzeige endet mit dem Sog | 66 `physical` | 18 s | vom Maul weglaufen; vorher Adds und Essenz räumen, damit er nicht wächst |

**Phase 3 (33–0 %) – Glutboden.** Neue Mechanik: **Glühender Boden** (`molten_aura`). Der Boden um ihn (Radius 200 px + 15 px pro Sättigungsstapel) pulsiert: 4 s aktiv, 3 s ruhig. Übergang zu aktiv: `major` 1,0 s (Risse glühen auf).

| Angriff | Form | Ankündigung | Schaden | Gegenstrategie |
|---|---|---|---|---|
| `molten_aura` | Zone um den Boss | `major` 1,0 s vor jeder aktiven Phase | 12 `fire` pro 0,5 s + `burn` | Nahkämpfer greifen in den ruhigen 3 s an; Sättigung niedrig halten, damit die Zone klein bleibt |

**Abgrundecho – `abyss_vomit`:** Er speit 3 schwarze Klumpen (Kreise 100 px, `major` 1,0 s, 28 `corruption`), die 6 s als Abgrundzonen liegen bleiben (`slow` −30 %). Frisst er einen Klumpen, erhält er 2 Sättigung. Abklingzeit 16 s.

**Gegenstrategie gesamt:** Den Hunger verweigern: Adds und Essenz zuerst, dann den Boss. Weniger Sättigung bedeutet kleinere Angriffe und kleineren Glutboden.

**Belohnung:** Krone von Pyrrhen, schaltet `damnation` frei, plus gemeinsame Belohnungen.

---

### 6.6 The Silent Choir (`silent_choir`) – Verdammnis

Bestätigter sechster Boss (entschieden – DECISIONS Q3, E1). Geteilter Lebenspool mit Solo-Regel (entschieden – DECISIONS 4, E4). Takt 72 / 84 / 96 BPM (entschieden – DR C12, DECISIONS 4 AF11; Nachweis unten).

> *Die Priester von Auralis sangen gegen die Dunkelheit, bis sie ihnen die Stimmen nahm. Jetzt singen sie ohne Ton, und die Welt bebt im Takt.*

**Aussehen:** Drei überlebensgroße, verschleierte Gestalten ohne Münder, die an goldenen Fäden über dem Boden hängen, als seien sie Teile eines einzigen Körpers.

**Körper:** `dirge_voice` (Grabgesang, tief), `lament_voice` (Klage, mittel), `requiem_voice` (Totenmesse, hoch). Sie teilen sich **einen gemeinsamen Lebenspool**. Die Körper treiben auf einem Kreis (Radius **350 px** um den Arenamittelpunkt, vorher 500) mit 40 px/s und halten 120° Abstand (≈ 600 u zwischen zwei Stimmen, alle gleichzeitig auf dem Bildschirm).

**Solo-Regel:** Immer eine Stimme singt das **Solo** (hell erleuchtet). Das Solo wechselt alle **4 Takte** im Uhrzeigersinn (Phase 1: 13,3 s, Phase 2: 11,4 s, Phase 3: 10,0 s; vorher 2 Takte); der Wechsel wird **1 Takt** vorher durch Aufleuchten der nächsten Stimme angekündigt. Die Solostimme erleidet vollen Schaden, die beiden anderen **20 %** (keine Immunität). So zählt Flächenschaden nicht dreifach. Kreis und Wechseltakt sind so gewählt, dass Nahkämpfer der Solostimme folgen können (≈ 3 s Laufweg pro Wechsel, statt vorher ≈ 4,3 s alle 6,4 s); Klassenziel ±20 % per Simulation prüfen (Kanon 9.8).

**Takt (`boss_beat`):** Die Spiellogik führt (DR C12); die Musik folgt über das Event `boss_beat` (`AUDIO_DESIGN.md` 3.4). Tempo fest je Phase, steht in den Bossdaten (`phases[].bpm`). Mitternacht und andere Tempo-Modifikatoren ändern das Tempo nie (1.3.2). Alle Ankündigungen dauern ganze Schläge.

| Phase | BPM | 1 Schlag | 1 Takt | `minor` (1 Schlag, ≥ 0,6 s) | `major` (2 Schläge, ≥ 1,0 s) | `critical` (≥ 3 Schläge, ≥ 1,5 s) |
|---|---|---|---|---|---|---|
| 1 Choral | 72 | 0,833 s | 3,33 s | 0,83 s ✓ | 1,67 s ✓ | 3 Schläge 2,50 s ✓ |
| 2 Kanon | 84 | 0,714 s | 2,86 s | 0,71 s ✓ | 1,43 s ✓ | 3 Schläge 2,14 s ✓ |
| 3 Tutti | 96 | 0,625 s | 2,50 s | 0,63 s ✓ | 1,25 s ✓ | `tutti` 4 Schläge 2,50 s ✓ |

Nachweis erbracht: Bei jedem Tempo erfüllen alle Ankündigungen die Mindestdauern aus Kanon 9.5 und 1.3. Damit gilt 72 / 84 / 96 BPM endgültig (Bedingung aus DECISIONS 4 AF11 erfüllt). Der Tempowechsel liegt im Phasenwechsel (2,5 s unverwundbar); die neue Phase beginnt auf Schlag 1.

**Arena – Verstummter Chor:** Radius 900 px, Steinboden mit eingelassenen Notenlinien, keine Hindernisse. Die Glockentürme der Region sind in der Arena still.

**Startwerte:** Leben 44 000 (gemeinsam; vorher 52 800) · Tempo 40 (Drift) · Kontakt 20 `soul` · Rüstung 20 · Resistenzen `soul` 0,25, `radiant` −0,25 · Stagger-Schwelle 800 (gemeinsame Leiste; Punkte von jeder Stimme zählen voll, vorher 900 nur Solostimme) · 3 Phasen. Ein Stagger lässt alle drei Stimmen 2,0 s verstummen; der Takt läuft weiter, der nächste Angriff setzt auf dem folgenden Schlag 1 ein.

**Phase 1 (100–66 %) – Der Choral.** Jede Stimme hat einen Angriff, den sie **nur im Solo** singt.

| Angriff | Stimme | Form | Ankündigung | Schaden | Takt | Gegenstrategie |
|---|---|---|---|---|---|---|
| `dirge_ring` | `dirge_voice` | Ringwelle von der Stimme bis 700 px, 2 Lücken à 60° | `major` 2 Schläge (1,67 s) | 40 `soul` | jeder Takt, Schlag 1 | in eine Lücke |
| `lament_lanes` | `lament_voice` | 3 parallele Bahnen (120 px breit) quer durch die Arena | `major` 2 Schläge (1,67 s) | 45 `soul` | jeder Takt, Schlag 3 | zwischen die Bahnen |
| `requiem_notes` | `requiem_voice` | 4 langsame Notenprojektile (180 px/s, Wendung 60°/s, 4 s Lebensdauer) | `minor` 1 Schlag (0,83 s) | 18 `soul` | jeder Takt, Schlag 2 | ausmanövrieren |

**Phase 2 (66–33 %) – Der Kanon** (84 BPM). Neue Mechanik: **Kanon** (`canon`). Jeder Soloangriff wird **einen Takt später** (2,86 s) von der nächsten Stimme exakt an derselben Stelle wiederholt. Die Wiederholung ist sofort als blasse Kontur sichtbar und wird 2 Schläge vor dem Treffer voll ausgefüllt.

**Phase 3 (33–0 %) – Tutti** (96 BPM). Neue Mechanik: **Tutti** (`tutti`). Alle 4 Takte (10 s) singen alle drei Stimmen gemeinsam: Die ganze Arena wird getroffen, außer **3 Pausenkreisen** (Radius 130 px), von denen mindestens einer mit dem Mittelpunkt höchstens **350 px** vom Spieler entfernt liegt (vorher 400; Fluchtweg ≤ 240 u bei 126 u/s ≈ 1,9 s < 2,5 s). Während des Tutti erleiden alle Stimmen 50 % Schaden.

| Angriff | Form | Ankündigung | Schaden | Gegenstrategie |
|---|---|---|---|---|
| `tutti` | Arena ohne Pausenkreise | `critical` **4 Schläge** (2,5 s bei 96 BPM; vorher 3 Schläge à 0,8 s) | 70 `soul` | in einen Pausenkreis; der Kanon setzt während des Tutti aus |

**Abgrundecho – `abyssal_chord`:** Zusätzliche Bahn (120 px), die **zwischen** zwei Schlägen trifft (Nachschlag), Ankündigung 2 Schläge (≥ 1,25 s), violett. 30 `corruption`. Einmal pro Takt.

**Gegenstrategie gesamt:** Den Takt lernen und Schaden auf die Solostimme bündeln. In Phase 2 auf Konturen achten, in Phase 3 die Pausenkreise rechtzeitig ansteuern.

**Belohnung:** Krone von Auralis. Mit dieser Krone sind alle sechs Kronen der Regionen 1–5 komplett, was den `abyss` freischaltet (Kanon 4.2); plus gemeinsame Belohnungen.

---

### 6.7 The Origin (`the_origin`) – Abgrund

> *Bevor es Licht gab, war sie da. Sie hat nicht gewartet, um zu siegen, sondern um alles zurückzuholen.*

**Aussehen:** Ein gewaltiger Strudel aus Dunkelheit in der Form einer zerbrochenen Krone, in dessen Mitte ein einzelnes Auge mit einer erloschenen Flamme als Pupille brennt. Aus dem Strudel greifen Arme aus Leere.

**Kern:** Der verwundbare Kern (Radius 140 px) steht im Arenamittelpunkt und bewegt sich nicht. Nahkämpfer erreichen ihn jederzeit.

**Arena – Herz des Abgrunds:** Radius 900 px um den Kern. Schwebende Trümmer am Rand (Dekoration). Die Arena verändert sich in Phase 2.

**Startwerte:** Leben 83 200 (vorher 104 000) · Tempo 0 (Kern) · Kontakt 22 `corruption` · Rüstung 25 · Resistenzen `corruption` 0,25, `radiant` −0,25 · Stagger-Schwelle 850 (vorher 1 200) · 3 Phasen. Boss erscheint um 9:00, Kampf 150–210 s, Run also ca. 12 Minuten (entschieden – DECISIONS Q18 a); Mitternacht um 13:30 (Kanon 7.2).

**Echo-Regel:** The Origin greift Mechaniken der früheren Bosse auf und verzerrt sie (Kanon 5). Diese **Echos** sind dem Spieler bereits bekannt und zählen nicht als neue Mechanik. Jede Phase hat genau eine **eigene** neue Mechanik.

**Phase 1 (100–66 %) – Das Erwachen.** Eigene Mechanik: **Leerenarme** (`void_lash`). Echos: Bone King, Fallen Queen.

| Angriff | Herkunft | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|---|
| `void_lash` | eigen | Kegel 400 px / 50° vom Kern zum Spieler | `major` 1,0 s | 50 `corruption` | 4 s | seitlich bleiben |
| `echo_bone_wave` | Bone King | Knochenwelle, die in einem **Bogen** statt gerade verläuft (Bogen vorher markiert) | `major` 1,0 s | 40 `physical` | 7 s | Bogen lesen |
| `echo_tide` | Fallen Queen | Wand aus Dunkelheit über die Arena, 2 Lücken à 150 px, die **während** der Welle 100 px seitlich wandern (Richtung als Pfeil sichtbar) | `critical` 1,5 s | 55 `shadow` | 14 s | mit der Lücke mitlaufen |

**Phase 2 (66–33 %) – Die zerbrechende Welt.** Eigene Mechanik: **Einsturz** (`shattered_ground`). Echos: Blood Judge, Devourer (ersetzen die Echos aus Phase 1; `void_lash` bleibt).

| Angriff | Herkunft | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|---|
| `shattered_ground` | eigen | 3 Arenasektoren (je 1/8 der Fläche, nie alle nebeneinander, nie der Kernbereich) stürzen ein und bleiben 12 s **brüchig**; ein Sektor, in dem der Spieler steht, wird nur gewählt, wenn er höchstens 280 u vom Sektorrand entfernt ist (Fluchttempo 126 u/s) | `critical` **2,5 s** (vorher 2,0 s) | beim Einsturz 45 `corruption`; danach 10 `corruption` pro 0,5 s im brüchigen Sektor | 20 s | Sektor vor dem Einsturz verlassen |
| `echo_verdict` | Blood Judge | Urteil der Ruhe (6 s), Speere 1,0 s | `major` 1,0 s | 40 `shadow` | 22 s | in Bewegung bleiben |
| `echo_inhale` | Devourer | Sog zum Kern 2,5 s, 100 px/s, endet mit Kreis 260 px um den Kern | `major` 1,2 s | 60 `corruption` | 20 s | weglaufen |

**Phase 3 (33–0 %) – Der Schattenfunke.** Eigene Mechanik: **Schattenfunke** (`hollow_spark`). Ein dunkles Abbild des Funkenträgers folgt **exakt dem Weg des Spielers mit 2,5 s Verzögerung**. Seine Spur ist als feine Linie sichtbar. Berührung: 30 `corruption` (Kontakt, unter dem 15-%-Deckel). Echos: Silent Choir. `void_lash` und `shattered_ground` (Abklingzeit 30 s) bleiben.

| Angriff | Herkunft | Form | Ankündigung | Schaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|---|
| `hollow_spark` | eigen | folgt der Spielerspur (Radius 30 px) | dauerhaft sichtbar, Spur 2,5 s voraus | 30 `corruption` | – | nicht auf dem eigenen Weg zurücklaufen; Kreise statt Hin-und-her |
| `echo_tutti` | Silent Choir | ganze Arena außer 3 Pausenkreisen (130 px), einer mit dem Mittelpunkt ≤ 350 u vom Spieler und nicht auf der Spur des Schattenfunkens | `critical` 2,5 s | 75 `soul` | 25 s | Pausenkreis ansteuern, dabei den Schattenfunken nicht kreuzen |

**Abgrundecho – `seven_crowns`:** Sieben Kronen der gefallenen Reiche fallen nacheinander auf die jeweils aktuelle Spielerposition (Kreise 100 px, je `major` 1,0 s, Abstand 0,4 s). 28 `corruption` je Treffer. Abklingzeit 20 s. Gegenstrategie: in Bewegung bleiben, die Kreise bilden eine Spur.

**Gegenstrategie gesamt:** Das Wissen aus allen Bossen anwenden; Phase 2 verlangt Raumplanung, Phase 3 saubere Laufwege.

**Belohnung:** Krone von Nhal (siebte Krone), Ende der Geschichte; bei dauerhaftem Verderbnispegel 100 das geheime Ende (`GAME_DESIGN.md` 10.6); schaltet Nachtgrade frei (Vorschlag, `PROGRESSION_SYSTEM.md`); plus gemeinsame Belohnungen.

---

## 7. Sondergegner der Verderbnis

Rahmen verbindlich aus `CORRUPTION_SYSTEM.md` Abschnitt 9. Hier stehen Werte und Verhalten.

### 7.1 Abgrundbote (`abyss_herald`) · **MVP** (Milestone 3, mit der Verderbnis)

**Aussehen:** Eine hochgewachsene, hagere Gestalt in einem Mantel aus Rauch, mit einer zerbrochenen Krone aus schwarzer Flamme über dem Kopf und einer Sense aus erstarrter Dunkelheit.

**Erscheinen** (Rahmen aus 9.1):
- Solange Verderbnisstufe 3 oder 4 aktiv ist: das erste Mal 10 s nach Erreichen der Stufe, danach alle 75 s. Höchstens 3 pro Run, nie während des Bosskampfs.
- 3 s vorher: eigener Ton und HUD-Hinweis mit Richtung (visuelles Gegenstück zum Ton, Kanon 8.6). Er erscheint außerhalb des Sichtfelds auf dem `edge_ring` (Sichtrand + 80 bis + 300 u, also 620–840 u ober- bzw. unterhalb oder 1 040–1 260 u seitlich; vorher 600–800 u, was bei 1920 × 1080 u seitlich im Bild läge, DR C05).
- **Ergänzende Regeln** (in `CORRUPTION_SYSTEM.md` 9.1 übernommen): Höchstens **1** Abgrundbote gleichzeitig; der 75-s-Takt startet nach seinem Tod neu. Kein neuer Abgrundbote ab 7:45 (Abgrund 8:15), damit er vor dem Boss besiegt werden kann. Ist ein Regionswächter aktiv, verschiebt sich das Erscheinen um bis zu 30 s. Lebt er noch, wenn sich die Arena schließt, verschwindet er ohne Beute.
- Er belegt einen reservierten Platz (Abschnitt 8.9) und erscheint deshalb auch bei vollem Gegnerlimit.

**Werte:**

| Wert | Startwert |
|---|---|
| Leben | 1,5 × Elite: 330 × `health_curve(t)` × Region (z. B. R1 bei 6:00: 3 135) |
| Tempo | 165 px/s (schneller als alle normalen Gegner, langsamer als der Spieler) |
| Kontakt | 12 `corruption`, Wachstum 0,19/min |
| Rüstung / Resistenzen | 20 / `corruption` 0,25, `radiant` −0,25 (`abyssal`) |
| Status | wie Elite (3.5) |
| Funke | +10 (wie Elite; entschieden – DECISIONS 4, E8) |
| Essenz | 4 × `large` = 40, außerhalb des Budgets (PROGRESSION 2.3.2) |
| Ziel | immer der Spieler; wählt keine Verbündeten, kein `target_lost` (9.5) |

**Angriffe** (alle mindestens `major`-nah angekündigt, Rahmen „alle Angriffe angekündigt“):

| Angriff | Form | Ankündigung | Basisschaden | Abklingzeit | Gegenstrategie |
|---|---|---|---|---|---|
| `herald_reap` | Kegel 160 px / 100° | 0,8 s (`minor`, verlängert) | 18 `corruption` | 2,5 s | aus dem Kegel, dann Gegenangriff in 0,8 s Erholung |
| `herald_shadowstep` | wenn Spieler > 500 px entfernt: Zielkreis (90 px) in Laufrichtung vor dem Spieler, dann Teleport und Schlag | `major` 1,0 s | 18 `corruption` | 8 s | Richtung wechseln |
| `herald_chains` | 3 Kettenlinien (Fächer ±20°, 500 × 40 px) | `major` 1,0 s | 10 `corruption` + `slow` 2 s | 10 s | zwischen die Linien |

**Verhalten:** `hunt` – folgt dem Spieler gezielt (kein Schwarmverhalten, ignoriert Separation gegenüber normalen Gegnern, schiebt sie leicht beiseite). Wird nie über die Leinenregel versetzt, sondern nutzt `herald_shadowstep`.

**Beute:** Verderbte Truhe (`chest_corrupted`): ein verderbtes Relikt (1 aus 2) und 25 % Chance auf 1 Funkenkern (Rahmen 9.1); 15 % Chance auf ein Lore-Fragment (DECISIONS 4, V7/P7); Meta-Freischaltung verderbter Relikte (`CORRUPTION_SYSTEM.md` 8.2).

### 7.2 Wiedergänger (`revenant`) · **MVP** (Milestone 3, mit der Verderbnis)

Nur aus **Restless Dead** (`CORRUPTION_SYSTEM.md` 6.6).

| Regel | Wert |
|---|---|
| Auslöser | 12 % der getöteten **normalen** Gegner (Rollen `swarm`, `brute`, `ranged`, `charger`, `support`), keine Elites, Regionswächter, Bosse, Adds von Bossen oder andere Wiedergänger |
| Aufstehen | nach 2,0 s; violettes Glühen am Boden über die ganze Zeit (Ankündigung), danach 0,4 s Spawnschutz |
| Werte | 50 % des **maximalen** Lebens des Originals, +20 % Tempo (Fairness-Deckel: höchstens 95 % des Spieler-Grundtempos, außer Ansturm/Teleport), gleicher Kontaktschaden, gleiche Angriffe und Ankündigungen |
| Darstellung | Original-Sprite mit violetter Färbung und dunklem Umriss |
| Beute | doppelte Essenz des Originals (doppelte `essence_drop`-Liste, außerhalb des Budgets, PROGRESSION 2.3.2); keine weiteren Drops |
| Ziel | wie das Original (normaler Gegner: Verbündete wählbar, `target_lost` möglich, 9.5) |
| Grenzen | erhebt sich nicht erneut; zählt zum Gegnerlimit; ist das Limit für normale Gegner erreicht, erhebt sich niemand; während des Bosskampfs keine Wiedergänger |
| Necromancer | beim zweiten Tod garantiert eine Leiche (`CORRUPTION_SYSTEM.md` 6.6) – Ereignis `enemy_killed` mit Merkmal `is_revenant` |
| Rolle in den Daten | `revenant`, Verweis auf `source_enemy_id` |

### 7.3 Abgrundecho

Die Boss-Varianten stehen bei jedem Boss (6.2–6.7). Zusammenfassung:

| Boss | Variante | Kurzbeschreibung |
|---|---|---|
| `bone_king` | `black_marrow` (**MVP**, Milestone 3) | Knochenwelle hinterlässt 3 s Abgrunddornen |
| `fallen_queen` | `abyssal_undertow` | neue Becken ziehen zur Mitte |
| `blood_judge` | `sentence_of_the_abyss` | Countdown-Mal, dann Pfahlring mit 2 Lücken |
| `devourer` | `abyss_vomit` | 3 Abgrundklumpen als Zonen, fressbar für +2 Sättigung |
| `silent_choir` | `abyssal_chord` | Bahn auf dem Nachschlag |
| `the_origin` | `seven_crowns` | 7 fallende Kronen als Spur |

Prüfung: beim Erscheinen (inkl. +15 % Leben) und bei jedem Phasenwechsel (nur Variante). Fällt Stufe 4 während des Kampfs weg, bleibt eine bereits hinzugefügte Variante bis zum nächsten Phasenwechsel aktiv.

---

## 8. Spawn-System und Wellen

### 8.1 Grundprinzip

Ein **Spawn-Direktor** pro Run liest den Wellenplan der Region (Daten) und hält die Zahl aktiver normaler Gegner in einem Zielkorridor. Feste **Ereignisse** (Elites, Horde, Regionswächter, Regionsereignis, Vorbote, Boss) liegen als Zeitpunkte im Plan. Spawns kommen nie aus Code-Konstanten.

### 8.2 Datenmodell

**Wellenabschnitt (`WaveSegment`):**

| Feld | Bedeutung |
|---|---|
| `id` | z. B. `lost_forest_ii_a` |
| `start_time`, `end_time` | aktive Spielzeit in s |
| `alive_min_start`, `alive_min_end` | Untergrenze aktiver normaler Gegner, linear über den Abschnitt (vor Regionsdichte) |
| `alive_max_start`, `alive_max_end` | Obergrenze aktiver normaler Gegner, linear |
| `spawn_rate` | Gegner pro Sekunde im Normalbetrieb |
| `refill_rate_max` | höchste Rate, wenn die Untergrenze unterschritten ist (Startwert 2 × `spawn_rate`) |
| `composition` | Liste {`enemy_id`, `weight`} |
| `role_caps` | Obergrenzen pro Rolle (Anteil oder absolut) |
| `patterns` | Liste {`pattern`, `weight`, `params`} |

**Ereignis (`SpawnEvent`):**

| Feld | Bedeutung |
|---|---|
| `id`, `time` | Zeitpunkt (oder Bedingung, z. B. `after:miniboss_killed`) |
| `type` | `elite`, `elite_pair`, `horde`, `miniboss`, `region_event`, `harbinger`, `boss`, `relief` |
| `payload` | Gegner-IDs, Anzahl, Muster, Modifikatoren |
| `spawn_rate_mult` | Multiplikator auf die normale Spawnrate während des Ereignisses |
| `duration` / `until` | Dauer oder Endbedingung |
| `relief_after` | {`duration`, `spawn_rate_mult`} Atempause danach |

**Regionsprofil (`RegionSpawnProfile`):** `region_id`, `density_mult` (Kanon 9.6), `segments`, `events`, `pattern_overrides`, `enemy_pool` (welcher Gegner welche Rolle füllt), `boss_time`, `midnight_time`.

### 8.3 Algorithmus des Direktors

Alle 0,25 s (nicht jeden Frame):

```
segment     = current segment at t
alive_min   = lerp(segment.alive_min_*) × region.density_mult × event_density_mult
alive_max   = lerp(segment.alive_max_*) × region.density_mult × event_density_mult
rate        = segment.spawn_rate × region.density_mult × event.spawn_rate_mult × relief_mult
if alive_normal < alive_min: rate = max(rate, segment.refill_rate_max)
budget     += rate × 0.25
while budget ≥ 1 and alive_normal < alive_max and alive_total < cap_normal:
    enemy   = weighted_pick(segment.composition) respecting role_caps and max_alive
    pattern = weighted_pick(segment.patterns)       // Gruppenmuster spawnen mehrere auf einmal
    spawn(enemy, pattern); budget -= group_size
```

- Zufall läuft über einen **Seed-RNG** des Runs (deterministisch testbar).
- Der Direktor liest die Zeit aus der zentralen Spielzeit (globaler Zeitfaktor, DECISIONS Q22); er hat keine eigene Uhr.
- Werte (Leben, Schaden) werden beim Spawn mit `t` als Schnappschuss berechnet (2.1).
- `budget` wird bei 2 × `rate` gedeckelt, damit nach Pausen keine Lawine entsteht.

### 8.4 Spawnmuster

| ID | Beschreibung | Regeln |
|---|---|---|
| `edge_ring` | einzelner Gegner auf einem Band knapp außerhalb des Sichtfelds | Abstand: Sichtrand + 80 u bis Sichtrand + 300 u, gemessen am Rechteck 1920 × 1080 u (seitlich 1 040–1 260 u, ober-/unterhalb 620–840 u vom Spieler; DR C05); 60 % in Laufrichtung des Spielers (±60°), sonst gleichverteilt; nicht in Hindernissen |
| `cluster` | Gruppe von 4–8 an einem Punkt des Rings | Gruppe hat gemeinsame Startrichtung |
| `flock` | Gruppe mit Anführer und festen Versätzen (z. B. `bog_wisp`, `carrion_crow`) | Nur der Anführer berechnet Steuerung; Folger übernehmen sie mit Versatz |
| `line` | Phalanx aus 6 nebeneinander (Abstand 40 px), senkrecht zur Richtung zum Spieler | R3 |
| `encircle` | voller Ring um den Spieler, Radius **500 u** (halbe Sichthöhe − 40 u, damit der ganze Ring sichtbar ist; vorher 410 u bei 1600 × 900), eine Lücke von 30° (≈ 260 u Bogen) | nur Horde-Ereignis; Ankündigung: Bodenrisse 1,0 s, Gegner erscheinen mit 0,6 s Spawnanimation |
| `grave_burst` | Erscheinen aus dem Boden im Sichtfeld | nur `swarm`; Ankündigung 0,6 s; ≥ 220 px vom Spieler; max. 8 gleichzeitig |
| `beat_edge` | wie `edge_ring`, aber nur auf Schlag 1 eines Takts | R5 |
| `rift_tear` | Riss knapp innerhalb des Sichtrands (40 px), Ankündigung 1,0 s, 3–6 Gegner | R6, ≥ 300 px vom Spieler |

**Leinenregel (Recycling):** Ein normaler Gegner, der länger als 3 s weiter als 1,6 × Sichtradius (Sichtradius = halbe Diagonale ≈ 1 100 u, also **1 760 u**; vorher ≈ 1 470 u) vom Spieler entfernt ist, wird an eine neue `edge_ring`-Position in Laufrichtung versetzt (Leben bleibt erhalten). Elites werden genauso versetzt, aber mit sichtbarem Erscheinen. Das vermeidet Gegnerfriedhöfe hinter dem Spieler und hält die Dichte dort, wo gespielt wird.

### 8.5 Wellenplan Region 1 (`lost_forest`) · **MVP**

Entlang der Zeitleiste aus `GAME_DESIGN.md` 7.2 (Run ca. 10 Minuten, entschieden – DECISIONS Q18 a). Gegnerzahlen sind aktive **normale** Gegner (ohne Elites, Regionswächter, Abgrundbote). Dichte R1 = 1,0. Raten an das Essenz-Budget aus `PROGRESSION_SYSTEM.md` 2.3 angepasst (DR C11; vorherige Raten in Klammern).

| # | Abschnitt | Zeit | aktiv min → max | Rate/s | Zusammensetzung (Gewichte) | Muster | Rollen-Obergrenzen |
|---|---|---|---|---|---|---|---|
| 1 | I-a Erwachen | 0:00–0:40 | 8–20 → 15–25 | 1,0 | `rootling` 100 | `edge_ring` 100 | – |
| 2 | I-b Erwachen | 0:40–1:30 | 15–25 → 30–45 | 1,9 (1,8) | `rootling` 70, `bog_wisp` 30 | `edge_ring` 70, `flock` 30 | – |
| 3 | II-a Andrang | 1:30–2:30 | 35–50 → 45–65 | 2,6 (2,5) | `rootling` 55, `bog_wisp` 20, `thorn_spitter` 13, `antler_hound` 12 | `edge_ring` 70, `cluster` 20, `flock` 10 | `ranged` ≤ 8, `charger` ≤ 6 |
| 4 | II-b Andrang | 2:30–3:00 | 45–65 → 50–70 | 2,6 (2,5) | wie II-a | wie II-a | wie II-a |
| 5 | III-a Schwarmflut | 3:00–3:45 | 55–75 → 75–100 | 3,2 (3,5) | `rootling` 40, `barrow_skeleton` 15, `bog_wisp` 12, `hollow_woodsman` 13, `thorn_spitter` 10, `antler_hound` 10 | `edge_ring` 60, `cluster` 20, `flock` 10, `grave_burst` 10 | `ranged` ≤ 12, `charger` ≤ 8, `brute` ≤ 10 |
| 6 | III-b Schwarmflut | 3:45–4:30 | 75–100 → 85–110 | 3,8 (4,0) | wie III-a + `fog_weaver` 4 | wie III-a | + `support` ≤ 4 |
| 7 | IV-a Belagerung | 5:00–6:00 | 85–110 → 100–120 | 4,6 (4,5) | `rootling` 35, `barrow_skeleton` 12, `bog_wisp` 12, `hollow_woodsman` 15, `thorn_spitter` 12, `antler_hound` 10, `fog_weaver` 4 | wie III-a | `ranged` ≤ 20 %, `charger` ≤ 12, `brute` ≤ 18, `support` ≤ 4 |
| 8 | IV-b Belagerung | 6:00–7:00 | 100–120 → 110–130 | 5,2 (5,0) | wie IV-a | wie IV-a | wie IV-a |
| 9 | V Letzte Finsternis | 7:00–8:15 | 115–135 → 130–150 | 6,6 (6,0) | `rootling` 33, `barrow_skeleton` 12, `bog_wisp` 10, `hollow_woodsman` 17, `thorn_spitter` 14, `antler_hound` 10, `fog_weaver` 4 | `edge_ring` 55, `cluster` 25, `flock` 10, `grave_burst` 10 | wie IV-a |
| 10 | Vorbote | 8:15–8:30 | 0 → 0 | 0 | – | – | – |

**Ereignisse Region 1:**

| Zeit | Ereignis | Inhalt | Spawnrate | Danach |
|---|---|---|---|---|
| 2:00 | Verderbnis-Altar 1 | (`CORRUPTION_SYSTEM.md`) | – | – |
| 2:30 | Elite 1 | `rotbark_colossus` (`edge_ring`, sichtbares Erscheinen) | ×0,8 bis zum Tod | Atempause 15 s, ×0,6 |
| 3:45 | Horde | `encircle`: 36 `rootling` + 6 `barrow_skeleton`, Radius Sichtrand − 40 px | ×0,5 während 10 s | Atempause 15 s, ×0,5 |
| 4:30 | Regionswächter | `barrow_warden` | ×0,3 (Kanon) | Atempause 20 s, ×0,6 (vorher ×0,5); danach Altar 2 (spätestens 5:30) |
| 5:45 | Elite 2 | `wisp_matron` | ×0,8 | Atempause 15 s, ×0,6 |
| 6:00 | Regionsereignis | Nebelwand (40 s) | ×1,0, Spawns am Nebelrand | – |
| 6:30 | Verderbnis-Altar 3 | | | |
| 7:00 | Elite 3 (Paar) | `rotbark_colossus` + `wisp_matron`, je Leben ×0,8 | ×0,7 | Atempause 15 s, ×0,6 |
| 7:45 | Verderbnis-Altar 4 | | | |
| 8:15 | Vorbote | Spawns stoppen, Himmel verdunkelt sich, Warnton | 0 | – |
| 8:30 | Boss | Arena, `bone_king` | 0 | – |

Regeln:
- Endet der Regionswächterkampf nach 5:00, beginnt Abschnitt 7 nach der Atempause ab der aktuellen Zeit (er wird nicht nachgeholt).
- **Wut des Regionswächters:** Lebt er nach 90 s noch, steigt die Spawnrate auf ×1,0, und er erhält +25 % Angriffstempo (nicht Ankündigungen). Hinhalten lohnt sich nicht.
- Elites lassen eine Elite-Truhe fallen (Kanon 7.2), mit 10 % Chance zusätzlich einen Bonus-Altar (`CORRUPTION_SYSTEM.md` 5.2).

**Erwartete Spawnzahlen** (für Tests, Seed-Simulation, ± 15 %):

| Abschnitt | Dauer | Simulation „alles stirbt sofort“ (Rate bzw. Nachfüllrate) | Simulation „nichts stirbt“ (bis Obergrenze) |
|---|---|---|---|
| I-a | 40 s | 40–80 | 25 |
| I-b | 50 s | 95–190 | 45 |
| II-a + II-b | 90 s | 234–468 (abzgl. Elite-Phase) | 70 |
| III-a | 45 s | 144–288 | 100 |
| Horde | – | 42 | 42 (zusätzlich, über Obergrenze bis zum Gegnerlimit) |
| III-b | 45 s | 171–342 (abzgl. Atempause) | 110 |
| Regionswächter (≈ 35 s) | 35 s | 40–80 | 110 |
| IV-a + IV-b | 120 s | 588–1 176 | 130 |
| V | 75 s | 495–990 | 150 |
| **Summe bis 8:15** | | **≈ 1 850–3 650** | – |

**Essenz-Abgleich R1** (entschieden – DR C11; Mengen und Budget: `PROGRESSION_SYSTEM.md` 2.3, Rollenwerte `swarm` 1, `ranged`/`charger`/`support` 2, `brute` 4, Zeitfaktor ab 6:00 ×1,25, ab 7:00 ×1,5). Modell: Referenz-Build tötet alles, was über der Mitte des Zielkorridors `alive_min…alive_max` liegt; Ereignis-Multiplikatoren wie oben; Elite-TTK ~11 s, Regionswächter ~35 s; im Vorboten wird die Hälfte des Restbestands getötet; Pickups vollständig eingesammelt.

| Minute | 0–1 | 1–2 | 2–3 | 3–4 | 4–5 | 5–6 | 6–7 | 7–8 | 8:00–8:30 | Summe |
|---|---|---|---|---|---|---|---|---|---|---|
| Kills normaler Gegner (Soll PROGRESSION) | 56 (50) | 113 (120) | 123 (125) | 184 (180) | 122 (140) | 193 (215) | 279 (270) | 306 (285) | 152 (175) | **≈ 1 530** (1 550–1 650) |
| Essenz inkl. Elites/Wächter (Soll) | 56 (52) | 130 (135) | 194 (198) | 268 (261) | 196 (353) | 491 (412) | 597 (588) | 901 (857) | 407 (473) | ≈ 3 240 (3 329) |
| Abweichung kumuliert | +8 % | 0 % | −1 % | 0 % | −15 % | −5 % | −3 % | −1 % | −3 % | |

- Level 15 bei **4:00**, Level 20 bei 5:54, Level 25 bei 7:18, Level 29 bei 8:30 – Abnahme PROGRESSION 2.3.6 erfüllt (Level 15 bei 4:00 ± 0:20, Level 28–32 bei 8:30).
- Minute 3–4 (DR C11, PROGRESSION: vorher ≈ +25 % im einfachen Überschlag „Kills ≈ Rate“): III-a 3,5 → 3,2 und III-b 4,0 → 3,8. Im Bestandsmodell liegt die Minute jetzt bei +3 %; im einfachen Überschlag bleibt ein Rest von etwa +20 %, weil dort der Aufbau des aktiven Bestands (~35 Gegner in dieser Minute) als Kills zählt. Maßgeblich ist die Seed-Simulation (10).
- Die Delle 4–5 / Spitze 5–6 entsteht, weil der Regionswächter um ~5:05 stirbt (seine 120 Essenz fallen in Minute 5–6). Kumuliert bleibt der Plan innerhalb ±15 %. Die Atempause nach dem Wächter ist deshalb ×0,6 statt ×0,5.
- Ein durchschnittlicher Run liegt damit bei **≈ 1 500–1 650 Kills** normaler Gegner bis 8:30 (vorher geschätzt 1 800–2 300).
- Gewollte Ausnahmen außerhalb des Budgets: Blutmond (R3, +30 %), Abgrundbote (40), Wiedergänger (doppelte Essenz), Boss-Adds (PROGRESSION 2.3.2).

### 8.6 Regeln für die Regionen 2–6

1. **Gleiche Zeitleiste**, gleiche Abschnitte und Ereigniszeitpunkte wie Region 1 (Kanon 7.2). Abweichungen nur für den Abgrund (8.7).
2. **Dichte:** Alle `alive_*`-Werte und Raten × `density_mult` der Region (1,1 / 1,2 / 1,3 / 1,4 / 1,5). Spitze R6: 150 × 1,5 = 225 aktive normale Gegner (unter dem Limit von 280, 8.9). Die Essenz pro Kill sinkt über den Regionsfaktor `essence_region_mult` = 1 ÷ Dichte (PROGRESSION 2.3.3); das Budget bleibt in allen Regionen gleich.
3. **Zusammensetzung nach Rollenschablone.** Jede Region füllt die Rollen mit ihren Gegnern aus Abschnitt 5:

| Abschnitt | `swarm` | `swarm` (`fast`) | `brute` | `ranged` | `charger` | `support` |
|---|---|---|---|---|---|---|
| I-a | 100 | – | – | – | – | – |
| I-b | 70 | 30 | – | – | – | – |
| II | 55 | 20 | – | 13 | 12 | – |
| III-a | 55 | 12 | 13 | 10 | 10 | – |
| III-b | 50 | 10 | 14 | 12 | 10 | 4 |
| IV | 45 | 12 | 15 | 12 | 12 | 4 |
| V | 43 | 10 | 17 | 14 | 12 | 4 |

4. **Regionsmuster:** R2 `cluster` aus Wasserflächen (Gewicht 20); R3 `line` für `fallen_conscript` (25 % ihrer Spawns), `flock` für `carrion_crow`; R4 Standard; R5 `beat_edge` ersetzt `edge_ring` vollständig; R6 `rift_tear` mit Gewicht 15.
5. **Elites:** Elite 1 = erstes Elite der Region, Elite 2 = zweites, Elite 3 = beide als Paar (R3: Erbfeinde-Regel).
6. **Regionsereignis** um 6:00 laut Abschnitt 5; Blutmond (R3) erhöht `density` um ×1,3 für 40 s.
7. **Rollen-Obergrenzen** gelten in allen Regionen: `ranged` ≤ 20 % der aktiven Gegner (absolut ≤ 30), gleichzeitig ankündigende `charger` ≤ 6, `support` ≤ 4 (R5 `hymnist` ≤ 3), `brute` ≤ 15 %.

### 8.7 Abgrund-Zeitleiste

Der Boss erscheint um **9:00** (Kanon 7.2). Abweichungen gegenüber 8.5:

| Zeit | Änderung |
|---|---|
| 7:00–8:45 | Abschnitt V verlängert, `alive_max` steigt bis 150 × 1,5 = 225 |
| 7:45 | Verderbnis-Altar 4 (unverändert) |
| 8:00 | zusätzlicher Höhepunkt: Horde (`encircle`, 50 Gegner aus `void_mote` und `abyss_crawler`, mit `rift_tear`-Ankündigung) |
| 8:45 | Vorbote |
| 9:00 | Boss `the_origin` |
| 13:30 | Mitternacht |

Run-Länge: Boss um 9:00 plus 150–210 s Kampf = ca. 12 Minuten (entschieden – DECISIONS Q18 a).

**Essenz-Abgleich Abgrund** (PROGRESSION 2.3.5, Soll 8:00–9:00 = 1 040 Essenz, ≈ 575 Kills): Mit den Raten aus 8.5 (× Dichte 1,5, Essenz × 0,67) und der Horde um 8:00 ergibt das Bestandsmodell **≈ 1 000 Essenz** (−3 %) aus **≈ 595 Kills** in 8:00–9:00; kumuliert bis 9:00 ≈ 3 840 Essenz → Level ≈ 31–32 (Ziel 32, Toleranz 30–34).

### 8.8 Enrage-Regeln

| Situation | Auslöser | Wirkung |
|---|---|---|
| **Mitternacht** (Boss) | 11:30 (Abgrund 13:30) im Bosskampf | Boss +50 % Schaden, +25 % Tempo; Add-Abklingzeiten −25 %; Ankündigungen und Bosstakt unverändert; Schadensdeckel 60 % (entschieden – Kanon 9.5, DR C07). Kein Sofort-Tod |
| **Wut des Regionswächters** | 90 s nach seinem Erscheinen | Spawnrate wieder ×1,0; Wächter +25 % Angriffstempo |
| **Wut-Phase des Regionswächters** | ≤ 50 % Leben | eine Wertänderung pro Wächter (Abschnitt 5) |
| **Elite-Unruhe** (Vorschlag) | Elite lebt länger als 60 s | Spawnrate wieder ×1,0 (keine Belohnung fürs Hinhalten) |

### 8.9 Obergrenzen und Performance-Budget (Vorschlag)

Abstimmung mit dem Performance Engineer; Zielleistung 60 FPS bei 300 aktiven Gegnern (Kanon 2.2).

| Budget | Wert |
|---|---|
| Aktive Gegner gesamt (hart) | **300** |
| davon normale Gegner + Wiedergänger + Horde | ≤ **280** |
| reservierte Plätze (Elites, Regionswächter, Abgrundbote, Boss, Boss-Adds) | **20** |
| Boss-Adds gleichzeitig | ≤ 16 |
| Gegnerische Projektile | ≤ 200 im Normalbetrieb, pro Gegner ≤ 3; Pool-Obergrenze 250 (`COMBAT_SYSTEM.md` 7.7); werden an Hindernissen aufgelöst (Q20 a) |
| Zielwahl Verbündete (9.5) | gestaffelt alle 1,0 s je Gegner; höchstens 6 Angreifer je Verbündetem |
| Bodenmarken (Ankündigungen) | ≤ 64 |
| Gegnerische Zonen (Pfützen, brennender Boden, Becken) | ≤ 40; älteste läuft zuerst aus |
| Todeseffekte gleichzeitig | ≤ 40, darüber vereinfachte Variante |
| Spitzendichte R1 | ≈ 150 (Kanon 9.6) |

---

## 9. Gegner-KI

### 9.1 Verhaltensbausteine

Ein normaler Gegner besteht aus **einem Bewegungsbaustein** und **höchstens einem Angriffsbaustein**. Parameter stehen in den Daten.

**Bewegung:**

| Baustein | Beschreibung | Parameter |
|---|---|---|
| `seek` | direkt zum Spieler | – |
| `seek_offset` | zum Spieler mit seitlichem Versatz (Flanke) | Winkel |
| `weave` | `seek` mit Sinusabweichung | Amplitude, Frequenz |
| `hop` | Sprünge in Richtung Spieler | Sprungweite, Intervall |
| `flock` | folgt einem Anführer mit festem Versatz | Gruppengröße |
| `keep_range` | hält einen Abstandskorridor, weicht zurück, wenn zu nah | min, max |
| `follow_allies` | bleibt beim Schwerpunkt der nächsten Gegnergruppe, meidet den Spieler | Abstand zum Spieler |
| `beat_step` | Bewegung nur auf bestimmten Schlägen des Takts | Schlagmaske |
| `hover_seek` | langsames Treiben mit Drift | Drift |
| `hunt` | gezielte Verfolgung mit Vorhersage der Laufrichtung (Abgrundbote) | Vorhersagezeit |
| `stationary` | bewegt sich nicht (Boss-Kern) | – |

**Angriff:**

| Baustein | Beschreibung |
|---|---|
| `contact` | Schaden bei Berührung (immer vorhanden, außer Wert 0) |
| `strike` | Nahangriff mit Form `circle_self`, `cone` oder `line` |
| `projectile` | schießt Projektile (gerade, Fächer, zielsuchend) |
| `lob` | Bodenwurf auf eine Zielposition (`circle_target`) |
| `charge` | Ansturm auf einer angekündigten Linie |
| `blink_strike` | Teleport zu einem angekündigten Zielkreis |
| `beam` | Strahl auf einer Linie, optional schwenkend |
| `ring` | sich ausdehnende Ringwelle mit Lücken |
| `zone` | hinterlässt eine Fläche |
| `summon` | beschwört Gegner |
| `aura_buff` / `tether_buff` | legt Gegner-Verstärkungen (3.3) |
| `death_burst` | Effekt beim Tod |
| `pull` | angekündigter Sog |

**Separation:** Gegner stoßen sich weich voneinander ab (räumliches Raster, Zellgröße 64 px, höchstens 4 Nachbarn pro Berechnung), damit Schwärme nicht zu einem Punkt verschmelzen.

### 9.2 Zustandsmaschine normaler Gegner

```
SPAWNING ──(Spawnanimation fertig, 0,4 s Schutz)──► MOVING
MOVING ──(Angriffsbedingung erfüllt, Abklingzeit 0)──► TELEGRAPH
TELEGRAPH ──(Dauer abgelaufen)──► ATTACKING
TELEGRAPH ──(stun/freeze)──► DISABLED          // Angriff abgebrochen, Marke verblasst
ATTACKING ──(active_time abgelaufen)──► RECOVERING
RECOVERING ──(recovery abgelaufen)──► MOVING
jeder Zustand ──(stun/freeze/fear)──► DISABLED ──(Ende)──► MOVING   // Abklingzeit des abgebrochenen Angriffs halbiert
jeder Zustand ──(Leben ≤ 0)──► DYING ──(Todeseffekt)──► POOLED
MOVING/RECOVERING ──(causes_target_lost / untargetable)──► TARGET_LOST ──(Dauer abgelaufen)──► MOVING   // 9.5
```

Gegner ohne Angriff (`swarm`, `support`) kennen nur `SPAWNING`, `MOVING`, `TARGET_LOST`, `DISABLED`, `DYING`, `POOLED`. Das aktuelle Ziel (Spieler oder Verbündeter, 9.5) ist ein Feld des Gegners, kein eigener Zustand.

### 9.3 Zustandsmaschine von Elites, Regionswächtern und Bossen

```
INTRO (Boss 3,0 s unverwundbar)
  ► PHASE_ACTIVE
       IDLE/MOVE ─► SELECT_ATTACK ─► TELEGRAPH ─► EXECUTE ─► RECOVER ─► IDLE/MOVE
       (alle 3 Angriffe: BREATHER 1,5 s)
  ► PHASE_TRANSITION (2,5 s unverwundbar, Ankündigungen abbrechen, Abgrundecho prüfen)
  ► PHASE_ACTIVE (nächste Phase)
  ► DEFEATED
Parallel:
  STAGGERED (2,0 s) – unterbricht TELEGRAPH/EXECUTE von staggerbaren Angriffen
  Flag MIDNIGHT – verändert Tempo und Schaden, nie Ankündigungsdauern
```

**Angriffsauswahl (`SELECT_ATTACK`):**
1. Kandidaten = Angriffe der Phase mit Abklingzeit 0 und erfüllter Bedingung (Reichweite, Sichtlinie).
2. Ausschluss: derselbe Großangriff wie zuletzt; Angriffe, die die Grenze von 2 gleichzeitigen `major`/`critical`-Ankündigungen überschreiten würden.
3. Gewichtete Ziehung über den Seed-RNG.
4. Ist kein Kandidat verfügbar: `IDLE/MOVE` bis zur nächsten Prüfung (0,25 s).

**Sicherheitsprüfung:** Vor dem Start einer Ankündigung prüft der Planer, ob zusammen mit den laufenden Ankündigungen eine sichere Fläche existiert, die der Spieler **ohne `dash`** mit dem Fluchttempo **126 u/s** (Grundtempo mit −30 % Verlangsamung × 0,9; Regel 1.4.3, DECISIONS Q6) innerhalb der kürzesten verbleibenden Ankündigungsdauer erreichen kann; aktive Zugeffekte werden dabei abgezogen. Wenn nicht, wird der Angriff zurückgestellt oder (bei `duration_by_distance`) die Ankündigung verlängert.

### 9.4 Staffelung der Updates

| Aufgabe | Takt | Bemerkung |
|---|---|---|
| Bewegung (Steuervektor anwenden) | jeder Frame | billig: zwischengespeicherte Richtung × Tempo × `delta` |
| Richtung zum Spieler neu berechnen | auf dem Bildschirm alle 2 Frames, außerhalb alle 6 Frames | Spielerposition einmal pro Frame zwischengespeichert |
| Entscheidung (Angriffsbedingung, Zustandswechsel ohne Zeitbezug) | Gegner in **4 Gruppen** auf dem Bildschirm (≈ 15 Hz pro Gegner), **10 Gruppen** außerhalb (≈ 6 Hz) | Gruppenzuordnung über Pool-Index |
| Separation | alle 2 Frames, max. 4 Nachbarn | räumliches Raster wird einmal pro Frame aufgebaut |
| Ankündigungs- und Angriffstimer | jeder Frame, exakt | nie gestaffelt (Fairness) |
| Animation | nur auf dem Bildschirm | außerhalb pausiert |
| Leinenregel | alle 0,5 s | 8.4 |
| Spawn-Direktor | alle 0,25 s | 8.3 |
| Bosse, Regionswächter, Elites, Abgrundbote | jeder Frame | wenige Instanzen |
| Zielwahl (Spieler oder Verbündeter, 9.5) | alle 1,0 s je Gegner, über 10 Gruppen verteilt | Abfrage über das räumliche Raster; nur wenn Verbündete mit `targetable: true` existieren |

Weitere Regeln:
- Gegner kommen aus **Pools** pro Gegnertyp (vorgewärmt mit 20 Instanzen, Wachstum bis zum Limit). Im Game Loop werden keine Objekte erzeugt.
- Keine Allokationen pro Frame (Vektoren wiederverwenden), keine Closures im heißen Pfad.
- Gegnerlogik (Zustandsmaschinen, Direktor, Planer) ist reine Logik ohne Phaser-Abhängigkeit und damit ohne Spielwelt testbar.

### 9.5 Zielmodell: Spieler, Verbündete und Zielverlust

Entschieden – DR C10 (Schnittstelle zu `COMBAT_SYSTEM.md` 12.2 `ally` und 12.4 `causes_target_lost`, `untargetable`, `blocks_enemies`; MAGIC A5/A6, CLASS A-C3, A-M6). Gilt ab dem MVP; im MVP gibt es nur wenige Verbündete, das Modell ist trotzdem vollständig.

**Wer darf was:**

| Gegner | Ziel Spieler | Verbündete wählen | `target_lost` |
|---|---|---|---|
| normale Gegner, Wiedergänger | ja (Standard) | ja | ja |
| `elite` | ja (Standard) | ja | nein (immun) |
| `abyss_herald` | immer | nein | nein |
| `miniboss`, `boss` | immer | nein – nur über eigene Mechaniken (Flächenangriffe treffen Verbündete mit) | nein |

**Verbündete:** Nur Verbündete mit `targetable: true` (Daten des `ally`, COMBAT 12.2) sind wählbar: Zauber-Beschwörungen, Gefährten (Hund des Hunters), Gebundene, Trugbilder. Waffen-Beschwörungen sind nie angreifbar (`targetable: false`; DECISIONS 4, COMBAT C6). `aggro_weight` (Startwert 0,5; Spott-Effekte bis 2,0) steht in den Daten des Verbündeten.

**Zielwahl** (alle 1,0 s, gestaffelt, 9.4):
1. Kandidaten: der Spieler und alle angreifbaren Verbündeten im Umkreis von **300 u** um den Gegner.
2. Wertung: `score = aggro_weight ÷ max(Abstand, 50 u)`; der Spieler hat `aggro_weight` 1,0. Ein Verbündeter wird nur gewählt, wenn sein Wert den des Spielers übersteigt.
3. **Höchstens 6 Gegner** greifen denselben Verbündeten gleichzeitig an (weitere bleiben beim Spieler); das verhindert, dass ein Verbündeter den ganzen Schwarm bindet, und begrenzt die Kosten.
4. Fernkämpfer wählen Verbündete nur, wenn diese auf dem Bildschirm sind (Regel 1.4.6).
5. Ein Gegner behält ein gewähltes Ziel mindestens 2,0 s (kein Flackern), außer das Ziel stirbt, wird `targetable: false` oder ist weiter als 600 u entfernt.
6. Das Ziel wird als Pool-Index mit Generationszähler gespeichert; stirbt oder verschwindet der Verbündete, fällt der Gegner sofort auf den Spieler zurück.

**Regeln für Angriffe auf Verbündete:** Gleiche Ankündigungen wie gegen den Spieler (Marken sind immer sichtbar). Kontaktschaden gegen den Spieler entsteht weiterhin bei Berührung, auch wenn der Gegner einen Verbündeten verfolgt. Schaden an Verbündeten regelt COMBAT; die Fairness-Deckel aus 2.4 gelten nur für den Spieler.

**Zielverlust (`target_lost`)** – ausgelöst durch einen Buff mit `causes_target_lost` (z. B. `night_shroud`, Spiegelflucht, Schattenreigen) oder während `untargetable` des Spielers:
- Betroffen sind nur normale Gegner (und Wiedergänger), die den **Spieler** als Ziel haben; Gegner mit einem Verbündeten als Ziel behalten es.
- Der Gegner läuft zur **letzten bekannten Position** des Spielers (Position beim Auslösen) und kreist dort langsam (Radius 80 u, 50 % Tempo), bis die Dauer aus dem Effekt (`duration`) endet.
- Keine neuen Angriffe auf den Spieler; bereits laufende Ankündigungen werden an ihrer markierten Stelle zu Ende geführt (die Marke steht schon). Kontaktschaden bei Berührung bleibt.
- Während `target_lost` darf der Gegner Verbündete wählen (Zielwahl oben).
- Elites, Abgrundbote, Regionswächter und Bosse sind nicht betroffen. Bei `untargetable` (max. 1,5 s, COMBAT 12.4) zielen sie auf die letzte bekannte Position; ihre Treffer werden während `untargetable` verworfen.

**Wall (`blocks_enemies`, COMBAT 12.4):** Wälle sind für normale Gegner (und bei `categories: [normal, elite]` für Elites) Hindernisse im Bewegungsraster; sie umgehen sie wie Kartenhindernisse. Regionswächter und Bosse ignorieren Wälle. Höchstens 3 Wälle gleichzeitig.

---

## 10. Testkriterien

Für den QA & Test Engineer (Werkzeug laut Skill `testing-strategy`).

**Datenvalidierung (alle Gegner-, Boss- und Wellendaten):**
- IDs eindeutig, `role` aus Kanon 8.15, `region_id` aus 8.16, `damage_type` aus 8.5, kein Gegnerangriff mit `radiant`.
- `status_on_hit` enthält nur `bleed`, `burn`, `chill`, `slow`, `rot`, `curse`.
- `telegraph.duration` ≥ Mindestdauer der Klasse (0,6 / 1,0 / 1,5 s); jeder Angriff mit Schaden > 15 %-Deckel hat eine Bodenmarke.
- Resistenzen im erlaubten Bereich, `radiant` ≤ 0.
- Endschaden aller Angriffe nach Region und Zeit unter den Deckeln aus 2.4.
- Jeder `composition`-Eintrag verweist auf einen existierenden Gegner der Region; Rollen-Einführung laut Abschnitt 4 (keine `brute` vor Abschnitt III usw.).
- Jede Bossphase hat höchstens eine Mechanik mit Merkmal `new_mechanic: true`.
- `critical`-Angriffe haben `staggerable: false`; `stagger_threshold` und `stagger_escalation` sind bei jedem `miniboss`/`boss` gesetzt.
- Taktgebundene Angriffe: `telegraph.beats` × Schlagdauer der Phase ≥ Mindestdauer der Klasse bei jedem BPM-Wert (72/84/96, Region 72).
- `projectile`-Angriffe haben `blocked_by_obstacles: true`, außer dokumentierte Ausnahmen.
- Jeder Zugeffekt ≤ 120 u/s; kein Angriff verschiebt den Spieler vom Gegner weg.
- **Vermeidbarkeit ohne `dash`:** Für jeden Angriff ist der längste Fluchtweg (aus Form, Bedingungen, Gnadenrand 90 %) ÷ 126 u/s ≤ Ankündigungsdauer (Datentest mit Grenzfällen; DECISIONS Q6).
- `essence_drop` entspricht dem Rollenstandard aus PROGRESSION 2.3.2 (Abweichungen nur dokumentiert).
- `keep_range`-Maximum ≤ 500 u.

**Time-to-Kill-Simulation:** Mit der Referenz-DPS-Kurve (Kanon 9.3) und Rüstung gegen alle Schadensarten (Q20 b) liegen alle Rollen in ihren Zielfenstern (Tabelle 2.5), Regionswächter R1 25–40 s, Bone King 60–90 s. `swarm` fällt bis 2:00 mit einem Treffer der Startwaffe auf Stufe 2.

**Stagger-Simulation** (mit COMBAT 7.6): Referenz-Betäubungsbuild staggert Bone King im Mittel alle 25–35 s, ohne Betäubungsquelle nie; Regionswächter R1 ein- bis zweimal pro Kampf.

**Essenz-Simulation** (mit PROGRESSION 2.3.6): Seed-Simulation R1 trifft das Budget kumuliert ±15 %; Level 15 bei 4:00 ± 0:20, Level 28–32 bei 8:30; Abgrund Level 30–34 bei 9:00. Blutmond, Abgrundbote und Wiedergänger dabei abgeschaltet.

**Wellenplan:**
- Deterministische Simulation mit Seed: Spawnzahlen pro Abschnitt im Fenster der Tabelle 8.5.
- Aktive Gegner überschreiten nie 300; normale nie 280; reservierte Plätze sind für Elites, Regionswächter, Abgrundbote und Boss immer verfügbar.
- Rollen-Obergrenzen werden eingehalten.
- Regionswächter reduziert die Spawnrate auf ×0,3, Wut nach 90 s stellt ×1,0 her.
- Vorbote stoppt Spawns um 8:15 (Abgrund 8:45); Boss erscheint um 8:30 (9:00); während des Bosses keine normalen Spawns.
- Atempausen folgen auf Elite, Horde, Regionswächter.

**Zustandsmaschinen:**
- Normale Gegner: Betäubung während `TELEGRAPH` bricht den Angriff ab; nach `RECOVERING` folgt `MOVING`.
- Boss: Übergänge `INTRO → PHASE_ACTIVE → PHASE_TRANSITION → … → DEFEATED`; Schaden über eine Schwelle hinaus verfällt; im Phasenwechsel unverwundbar; Stagger nur bei staggerbaren Angriffen.
- Mitternacht greift genau um 11:30 (13:30), verändert keine Ankündigungsdauer.
- Abgrundecho: +15 % Leben nur bei Stufe 4 beim Erscheinen; Variante bei Erscheinen oder Phasenwechsel.
- Planer startet nie mehr als 2 gleichzeitige Großangriffe; Sicherheitsprüfung findet immer eine sichere Fläche (mit 126 u/s, ohne `dash`).
- Stagger: Eskalation ×1,5 bleibt über Phasenwechsel; volle Leiste während `critical`/Phasenwechsel löst direkt danach aus.
- Silent Choir: Tempowechsel 72 → 84 → 96 BPM nur im Phasenwechsel; Mitternacht ändert das BPM nicht.

**Zielmodell (9.5):**
- Normale Gegner wählen einen Verbündeten nur bei höherem Wert als der Spieler; höchstens 6 Angreifer je Verbündetem; Rückfall auf den Spieler beim Tod des Verbündeten im selben Takt.
- `target_lost`: normale Gegner laufen zur letzten bekannten Position und starten keine neuen Angriffe; Elites, Abgrundbote, Regionswächter, Bosse unverändert.
- Waffen-Beschwörungen werden nie gewählt.

**Sondergegner:**
- Abgrundbote: erstes Erscheinen 10 s nach Stufe 3, dann 75 s, max. 3, max. 1 gleichzeitig, nicht im Bosskampf, nicht nach 7:45; Ankündigung 3 s vorher; Beute `chest_corrupted`.
- Wiedergänger: 12 % Quote (Seed), 2 s Verzögerung, 50 % Leben, +20 % Tempo (gedeckelt), kein zweites Aufstehen, Limit wird respektiert, keine Wiedergänger von Elites/Bossen/Adds.

**Fairness:**
- Stillstand-Test R1 5:00: Tod nach 5–8 s.
- Fernkämpfer feuern nicht außerhalb des Bildschirms.
- Spawns im Sichtfeld haben Ankündigung und Mindestabstand 220 px; `edge_ring`-Spawns liegen außerhalb der Sichtfläche 1920 × 1080 u.
- Gegnerprojektile enden an Hindernissen.
- Ereignis „Boss-Großangriff angekündigt“ wird für Madness gesendet.

**Performance (mit dem Performance Engineer):** Stresstest mit 300 aktiven Gegnern, 200 Projektilen und 64 Marken bei 60 FPS auf dem Referenzlaptop; keine Allokationen im Gegner-Update.

---

## 11. Annahmen über andere Systeme

| # | Annahme | Betrifft | Besitzer | Status |
|---|---|---|---|---|
| A1 | Spieler-Grundtempo **200 px/s**; alle Gegnertempi sind darauf bezogen | Spieler | gameplay-developer | **entschieden – Kanon 8.1 (DR C05):** 200 u/s |
| A2 | Der sichtbare Weltausschnitt ist unabhängig von der Auflösung etwa **1 600 × 900 px** (Kamera-Zoom), damit Spawnabstände und Fairness bei allen Auflösungen gleich sind | Kamera | gameplay-developer, ui-ux-designer | **entschieden – DECISIONS Q4, DR C05, Kanon 8.1:** fest **1920 × 1080 u**; Abstände in 1.4, 7.1, 8.4 umgerechnet |
| A3 | Referenzkurve max. Leben: 100 + 6,25 × Minute, × (1 + 0,07 × (Region − 1)) für Meta-Fortschritt | Deckel 2.4 | class-system-specialist, roguelite-progression-specialist | **in Kanon 9.5 übernommen (DR C07)**; Prüfung durch PROGRESSION/CLASS offen |
| A4 | Erwarteter Spieler-DPS beim Boss in Region n: 350 × (1,00 / 1,15 / 1,30 / 1,45 / 1,60 / 1,75 bei 380 Basis um 9:00) | Boss-TTK | combat-weapon-specialist, roguelite-progression-specialist | offen (Simulation); Boss-TTK jetzt mit Rüstung (6.1) |
| A5 | Startwaffen treffen auf Stufe 1 mit ≥ 10 Schaden und um 2:00 mit ≥ 25, damit Schwarmgegner bis 2:00 mit einem Treffer fallen | TTK `swarm` | combat-weapon-specialist | **angepasst:** COMBAT erwartet `swarm`-Leben ≤ ~20 um 2:00; dafür Schwarmkurve (2.2) |
| A6 | Die 0,5 s Unverwundbarkeit gilt für **jeden** Gegnertreffer inkl. Kontakt, Projektil und Zonen-Tick; Statusschaden über Zeit am Spieler löst sie nicht aus | Stillstand-Test | combat-weapon-specialist | bestätigt (COMBAT; Stillstand-Test dort nachgerechnet) |
| A7 | Resistenzformel: Schaden × (1 − Resistenz); Rüstung der Gegner nutzt dieselbe Formel wie beim Spieler | Werte in 5 | combat-weapon-specialist | **entschieden – DECISIONS Q20 b, COMBAT 4.6:** Rüstung gegen alle Schadensarten, nicht gegen DoT-Ticks; Leben von Bossen und Wächtern ausgeglichen |
| A8 | Die Stagger-Leiste und die Füllmenge pro Betäubung definiert `COMBAT_SYSTEM.md`; dieses Dokument liefert Schwelle und Dauer | Bosse | combat-weapon-specialist | **entschieden – DR C06, COMBAT 7.6;** Schwellen 3.5 |
| A9 | Essenzmengen, Drop-Tabellen (Truhen, Heilphiolen, Lichtscherben) stehen in `PROGRESSION_SYSTEM.md`; hier stehen nur Größenklassen und Tabellen-IDs | Beute | roguelite-progression-specialist | **entschieden – DR C11, PROGRESSION 2.3;** Spawnraten angepasst (8.5) |
| A10 | Event-Bus-Ereignisse (Namen: `TECHNICAL_ARCHITECTURE.md`): Gegner getötet (mit Rolle, `is_revenant`), Boss erschienen, Bossphase gewechselt, Boss-Großangriff angekündigt (Beginn/Ende), Abgrundbote naht (mit Richtung), Wellenabschnitt gewechselt, Regionsereignis gestartet/beendet, Mitternacht | alle | software-architect | offen (TA); zusätzlich `region_beat`, `boss_beat` (AUDIO 8.6), Boss gestaggert (`combat:boss_staggered`) |
| A11 | Bossleiste mit Phasenmarken, Namensbanner, HUD-Pfeil für den Abgrundboten, Sättigungsanzeige (Devourer), Taktanzeige (R5) | HUD | ui-ux-designer | offen; Stagger-Leiste unter der Bossleiste (COMBAT 7.6), Taktanzeige R5 und Silent Choir (DR C12) |
| A12 | Exklusive Warnfarbe für Ankündigungen, Silhouetten-Sprache der Rollen (1.2), violette Wiedergänger-Färbung | Grafik | art-director | Warnfarbe entschieden (`color.danger`, DECISIONS 4 M6); Rest offen |
| A13 | Warnsounds für `major`/`critical`, Choraltakt 72 BPM (R5) bzw. 72/84/96 BPM (Silent Choir), Musik folgt dem Spiellogik-Takt (`region_beat`, `boss_beat`) | Audio | audio-designer | **entschieden – DR C12, DECISIONS 4 AF11** (vorher 75 BPM) |
| A14 | Nachtgrade wirken über Modifikator-Hooks auf Leben, Schaden, Dichte und Tempo; Werte in `PROGRESSION_SYSTEM.md` | Endgame | roguelite-progression-specialist | nach der ersten spielbaren Version (DECISIONS Q19 a) |
| A15 | Kills durch Zonen der Umgebung (Glutrisse, Glockentürme, Aschesäulen) zählen nicht als Kills des Spielers, außer der Spieler hat den Gegner in den letzten 2 s getroffen | `on_kill` | combat-weapon-specialist | **entschieden – Kanon 8.7 (DR C23)** |

---

## 12. Kanon-Änderungsvorschläge

An den Project Director bzw. Game Designer (Kanon 8.17).

| # | Fundstelle | Problem | Vorschlag | Status (DR 3.5) |
|---|---|---|---|---|
| K1 | `GAME_DESIGN.md` 8.6 | `stun`, `freeze` und `fear` regeln nur normale Gegner und Bosse. Für `elite`, `miniboss` und `abyss_herald` fehlt eine Regel; volle Wirkung würde Elites und Regionswächter trivialisieren | Elites und Abgrundbote: Dauer von `stun`/`freeze`/`fear` ×0,5, `slow`/`chill` ×0,75. Regionswächter: wie Bosse (Stagger-Leiste, −30 % Tempo statt Erstarren, immun gegen Furcht) | **angenommen – Kanon 8.6 (DR C16); COMBAT 6.2 angeglichen** |
| K2 | 9.5 und 9.6 | Der Regions-Schadensmultiplikator (bis ×2,0) treibt Kontaktschaden in R5–R6 über den Deckel „größter nicht angekündigter Treffer ≤ 15 %“ | Klarstellen: Die Deckel aus 9.5 haben Vorrang vor dem Regions-Schadensmultiplikator; Referenzkurve des max. Lebens pro Region (A3) in den Kanon aufnehmen | **angenommen – Kanon 9.5 (DR C07)** |
| K3 | 7.2 Mitternacht, 9.5 | +50 % Bossschaden verletzt den 40-%-Deckel | Klarstellen: Unter Mitternacht gilt ein Deckel von 60 % (bewusste Strafe, weiterhin kein Sofort-Tod) | **angenommen – Kanon 9.5 (DR C07)** |
| K4 | 8.6 Fairnessregel | Kontrollverlust ist nur als Verderbnis-Nachteil und Verlangsamung erlaubt; der Kanon verlangt aber selbst Zugeffekte (Devourer „zieht an“, Leerezonen im Abgrund) | Ergänzen: „Angekündigte Zugeffekte schwächer als 60 % des Spieler-Grundtempos sind erlaubt. Gegner stoßen den Spieler nie zurück.“ | **angenommen – Kanon 8.6 (DR C07): ≤ 120 u/s, nie Rückstoß** |
| K5 | 8.6 / 8.11 | Gegner-Verstärkungen (`fog_veil`, `war_drum`, `hymn_mend` …) sind keine kanonischen Statuseffekte | Klarstellen, dass Gegner-Verstärkungen eine eigene, nur Gegnern zugängliche Datenart sind (keine `status_`-Tags, nicht für Spieler-Synergien nutzbar). Falls Spieler-Upgrades sie entfernen sollen, braucht es einen Kanon-Begriff | **angenommen – Kanon 8.6** |
| K6 | 8.5 (`radiant` „Wirkung gegen bestimmte Gegnertypen“) | Die Gegnerart (`kin`) ist hier nur internes Datenfeld | Falls Upgrades oder Relikte auf Gegnerarten verweisen sollen (z. B. „+Schaden gegen Untote“), eine Tag-Kategorie „Gegnerart“ mit `undead`, `spirit`, `abyssal`, `cursed_mortal`, `plant`, `beast`, `construct` aufnehmen | **angenommen – Kanon 8.11, Kategorie `enemy_kind`** |
| K7 | `CORRUPTION_SYSTEM.md` 9.3 | „Abgrundecho“ hat keine ID | ID `abyss_echo` festlegen | **angenommen – `CORRUPTION_SYSTEM.md` 9.3** |
| K8 | 8.15 | `revenant` ist eine Rolle, braucht aber einen Verweis auf das Original | Im Kanon festhalten, dass `revenant` immer `source_enemy_id` trägt und Werte vom Original ableitet | **angenommen – Kanon 8.15** |
| K9 | 4.3 | Die Regionsmechaniken brauchen IDs für Daten und Events | IDs bestätigen: `fog_bank`, `shallow_water`, `blood_pool`, `ember_crack`, `bell_tower`, `void_zone`; Ereignisse `fog_wall`, `flood`, `blood_moon`, `ember_storm`, `death_knell`, `rift` | **angenommen – Kanon 4.3** |

---

## 13. Offene Fragen

Alle Fragen E1–E10 sind entschieden (DECISIONS Abschnitte 2, 4, 5). Zurzeit ist keine Frage an den Projektinhaber offen. Verbleibender Abstimmungs- und Simulationsbedarf steht im Änderungsprotokoll.

| # | Frage | Arbeitsstand |
|---|---|---|
| E1 | Ist **The Silent Choir** als sechster Boss bestätigt (`GAME_DESIGN.md` F1)? Davon hängen Abschnitt 6.6 und der Choraltakt der Region ab | **entschieden – DECISIONS Q3:** ja; 6.6 ohne Vorbehalt |
| E2 | Fester **Kamera-Zoom** (A2) oder größerer Weltausschnitt bei höherer Auflösung? Größere Ausschnitte wären ein Vorteil und verändern die Spawnabstände | **entschieden – DECISIONS Q4, DR C05 (DECISIONS 5.1):** fest 1920 × 1080 u; Abstände umgerechnet (1.4, 7.1, 8.4) |
| E3 | Sollen Regionswächter eine **eigene Arena** bekommen? | **entschieden (Standard) – DECISIONS 4:** nein, Kampf im offenen Feld mit 30 % Spawns |
| E4 | Geteilter Lebenspool und Solo-Regel beim Silent Choir: gewünscht, oder getrennte Körper mit eigenem Leben? | **entschieden (Standard) – DECISIONS 4:** geteilter Pool, Nicht-Solo 20 % Schaden |
| E5 | **Erbfeinde-Regel** der R3-Champions (gegenseitiger Schaden, Rache-Buff): gewünscht? | **entschieden (Standard) – DECISIONS 4:** ja; Ausnahme zu „Gegner-Effekte treffen nie Gegner“ mit COMBAT abzustimmen (`hits_enemies`) |
| E6 | Darstellung von Blut und Leichen (Blutlande, `war_drummer` mit Hauttrommel) im Rahmen von F12 | **entschieden – DECISIONS Q10 (5.1):** stilisiert, „Blut aus“ = schwarzes Ichor; Trommel aus Tierhaut |
| E7 | Soll der **Abgrund** zusätzlich verzerrte Gegner früherer Regionen nutzen (z. B. 15 % Gewicht ab Abschnitt IV)? | **entschieden (Standard) – DECISIONS 4:** nach der ersten spielbaren Version prüfen |
| E8 | Bekommt der Abgrundbote **+10 Funke** wie ein Elite oder +25 wie ein Regionswächter? | **entschieden (Standard) – DECISIONS 4:** +10 |
| E9 | Sollen Boss-Adds Essenz geben (Gefahr des Farmens bis Mitternacht)? | **entschieden (Standard) – DECISIONS 4:** kleine Essenz (`small`, außerhalb des Budgets, PROGRESSION 2.3.2) |
| E10 | MVP-Umfang Gegner: nur Region 1 (7 Gegner, 2 Elites, `barrow_warden`, `bone_king`) plus Abgrundbote und Wiedergänger? | **entschieden – DECISIONS Q21 b:** ja; Region 1 in Milestone 2, Abgrundbote und Wiedergänger mit der Verderbnis in Milestone 3; Markierung **MVP** im Dokument |

---

## Änderungsprotokoll

| Datum | Abschnitt | Änderung | Grundlage |
|---|---|---|---|
| 2026-12-01 | alle | Erster Entwurf | – |
| 2026-12-02 | Kopf | Status „Entscheidungen eingearbeitet“; verbindliche Grundlage; Kennzeichnung **MVP**; Einheiten `u`, Sichtfläche 1920 × 1080 u; globaler Zeitfaktor | DECISIONS Q3, Q4, Q6, Q10, Q18 a, Q20, Q21 b, Q22; DR C05 |
| 2026-12-02 | 1.3, 1.4 | Takt wird nie beschleunigt; Ankündigungen in ganzen Schlägen; kein Rückstoß, Zug ≤ 120 u/s mit Summen- und Verlangsamungsregel; Fluchttempo 126 u/s ohne `dash`; Gegnerprojektile an Hindernissen blockiert, `keep_range` ≤ 500 u | DR C07, C12, C05; DECISIONS Q6, Q20 a; COMBAT 7.5, 7.7 |
| 2026-12-02 | 2.1, 2.2, 2.4, 2.5 | Rüstung gegen alle Schadensarten in der TTK; Schwarmkurve bis 4:00 (`swarm` ≤ 20 Leben um 2:00); Deckel mit Vorrang, Mitternacht 60 %; `hollow_woodsman` Rüstung 15 → 10 | DECISIONS Q20 b; Kanon 9.4, 9.5; DR C07; COMBAT-Annahme an ENEMY |
| 2026-12-02 | 3.1–3.5 | `essence_drop` = Rollenstandard PROGRESSION 2.3.2; Felder `targetable_allies`, `blocked_by_obstacles`, `hits_enemies`, `telegraph.beats`, `duration_by_distance`; `staggerable` Standard `true`, `false` bei `critical`; Stagger nach COMBAT 7.6 (Eskalation ×1,5, keine Sperre, Abbau 4 s / 5 %); Schwellen neu: Wächter 300/325/350/375/400/420, Bosse 600/650/700/750/800/850 (vorher 300–550 bzw. 600–1 200) mit Nachweis R1; Kontrollregeln entschieden | DR C06, C11, C16; COMBAT 6.2, 7.6 |
| 2026-12-02 | 4, 5, 6.1–6.7 | Leben von Regionswächtern und Bossen mit `(1 − A)` ausgeglichen (Bone King 24 000 → 20 000 … The Origin 104 000 → 83 200), TTK unverändert; Blut stilisiert, Trommel aus Tierhaut; Erbfeinde entschieden; R5 auf 72 BPM (Glockentürme alle 4 Takte); Silent Choir bestätigt, 72/84/96 BPM mit Nachweis, Kreis 500 → 350 u, Solowechsel alle 4 Takte, gemeinsame Stagger-Leiste, `tutti` 4 Schläge und Pausenkreis ≤ 350 u; Fairness ohne `dash`: `split_sentence` mit Ankündigung nach Abstand, `tidal_wave` Lücke ≤ 180 u, `shattered_ground` 2,5 s mit Sektorbedingung; Zug-Summe R6 | DECISIONS Q3, Q6, Q10, Q20, 4 (E4, E5, AF11); DR C07, C12 |
| 2026-12-02 | 7 | Abgrundbote auf `edge_ring`-Abstand (vorher 600–800 u), Funke +10 und Lore 15 % entschieden, Essenz 40 außerhalb des Budgets; Wiedergänger-Essenz und Ziel; MVP-Markierung (Milestone 3) | DR C05; DECISIONS 4 (E8, V7), Q21 b; PROGRESSION 2.3.2 |
| 2026-12-02 | 8 | Direktor an der zentralen Spielzeit; `edge_ring`, `encircle` (500 u) und Leinenregel (1 760 u) für 1920 × 1080 u; Raten R1 angepasst (I-b 1,9, II 2,6, III-a 3,2, III-b 3,8, IV-a 4,6, IV-b 5,2, V 6,6; Atempause nach Wächter ×0,6); Essenz-Abgleich R1 (≈ 1 530 Kills, kumuliert −15 … +8 %, Level 15 bei 4:00) und Abgrund (≈ 1 000 Essenz in 8:00–9:00); Projektil-Pool 250 | DR C05, C11; DECISIONS Q18 a, Q22; PROGRESSION 2.3.4–2.3.6 |
| 2026-12-02 | 9 | Zustand `TARGET_LOST`; Sicherheitsprüfung mit 126 u/s ohne `dash`; neues Zielmodell 9.5 (Verbündete mit `targetable`/`aggro_weight`, max. 6 Angreifer, `target_lost`, Wälle) | DR C10; COMBAT 12.2, 12.4; DECISIONS 4 (C6) |
| 2026-12-02 | 10–13 | Testkriterien für Stagger, Takt, Projektile, Zug, Vermeidbarkeit ohne `dash`, Essenz, Zielmodell; A1–A15 mit Status; K1–K9 als angenommen markiert; E1–E10 entschieden | DR 3.5, 5; DECISIONS 2, 4, 5 |

**Offener Abstimmungs- und Simulationsbedarf:**
- **COMBAT:** Ausnahme von „Gegner-Effekte treffen nie Gegner“ (Pipeline Schritt 2) für Angriffe mit `hits_enemies: true` (Erbfeinde, `split_sentence`) und für Umgebungsschaden (Glockentürme, Aschesäulen) aufnehmen. `COMBAT_SYSTEM.md` 15 (Schnittstelle) nennt noch `stagger_immune` statt `staggerable`.
- **COMBAT/WEAPON:** Punkterate des Referenz-Betäubungsbuilds in R2–R6 (+8 % je Region angenommen) per Simulation bestätigen.
- **PROGRESSION:** Seed-Simulation des Essenz-Budgets; der einfache Überschlag „Kills ≈ Rate“ zeigt in Minute 3–4 weiterhin etwa +20 %, das Bestandsmodell +3 %. Abgrund liegt bei −3 %.
- **CLASS/Balancing:** Silent Choir mit Nahkampfklassen (Solowechsel) und Klassenziel ±20 % simulieren; Boss-TTK mit Rüstung (A4) prüfen.
- **AUDIO / software-architect:** Events `region_beat`, `boss_beat` mit `bpm` je Phase aus den Bossdaten; Takt läuft über die zentrale Spielzeit.
- **ui-ux-designer:** Stagger-Leiste, Taktanzeige R5 und Silent Choir, Anzeige der verlängerten `split_sentence`-Ankündigung.
