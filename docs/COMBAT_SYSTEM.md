# Kampfsystem

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Schaden, Treffer, Statuseffekte, Verteidigung und gemeinsame Effekt-Bausteine von **ABYSS – THE LAST SPARK**. Besitzer: **combat-weapon-specialist**.

Dieses Dokument baut auf dem Kanon in `GAME_DESIGN.md` (Abschnitt 8) und auf `CORRUPTION_SYSTEM.md` auf. Attribute, Schadensarten, Statuseffekte, Ressourcen, Tags und Pfadregeln stammen von dort. Die **Schadensformel in diesem Dokument ist die einzige verbindliche Quelle** für Schadensberechnung im Code (Skill `combat-system`). Entscheidungen des Projektinhabers: `DECISIONS.md` (Kürzel **Qxx**); Konsistenzprüfung: `DESIGN_REVIEW.md` (Kürzel **DR Cxx**).

Kennzeichnungen:
- **Startwert** – Zahl als Ausgangspunkt für das Balancing, gepflegt in den Datendateien.
- **Regel** – verbindliche Mechanik. Änderungen nur über dieses Dokument.
- **Vorschlag** – Erweiterung, die mit anderen Spezialisten oder dem Game Designer abgestimmt werden muss.
- **Entschieden** – früher offene Frage oder Annahme, jetzt festgelegt (Verweis auf DECISIONS bzw. DR).

**Einheiten (entschieden – Kanon 8.1, DR C05):** Alle Längen, Radien, Reichweiten und Knockback-Werte sind **Welteinheiten (`u`)**; frühere Angaben in „px“ bedeuten Welteinheiten. Die sichtbare Weltfläche ist fest **1920 × 1080 u**, 1 Art-Pixel = 3 u (`ART_DIRECTION.md` 2.3, Q4). Tempi stehen in u/s; Spieler-Grundtempo 200 u/s.

**Zeit (entschieden – Q22):** Alle Kampf-Timer laufen in **skalierter Spielzeit** (globaler Zeitfaktor, siehe 13.1).

---

## Inhalt

1. Grundprinzipien
2. Begriffe
3. Kampfablauf eines Treffers (Pipeline)
4. Schadensformel
5. Wirkung der Attribute im Kampf
6. Statuseffekte
7. Treffererkennung, Projektile und Flächen
8. Spielerverteidigung, Heilung, Tod
9. Auslöser und Proc-Regeln
10. Schnittstelle zu den Pfadressourcen
11. Kampf-Feedback
12. Gemeinsame Effekt-Bausteine (Datenmodell)
13. Zufall und Determinismus
14. Events (Vorschlag)
15. Testkriterien
16. Annahmen über andere Systeme
17. Kanon-Änderungsvorschläge
18. Offene Fragen
19. Änderungsprotokoll

---

## 1. Grundprinzipien

| # | Prinzip | Bedeutung für den Kampf |
|---|---|---|
| 1 | **Auto-Angriff** | Waffen greifen in festem Takt automatisch an (Kanon 8.7). Das Können liegt in Bewegung, Positionierung, Ausweichen und dem Timing von Klassenfähigkeit und Ultimate. Die linke Maustaste ist im Kampf nicht belegt. |
| 2 | **Lesbarkeit** | Jeder Treffer ist sichtbar (Trefferblitz, Zahl, Ton), aber Spielereffekte dürfen gegnerische Angriffsankündigungen nie überdecken (Säule 4). Feedback wird gedrosselt und zusammengefasst, damit 300 Gegner lesbar bleiben. |
| 3 | **Fairness** | Der Spieler wird nie betäubt, erstarrt oder in Furcht versetzt (Kanon 8.6). Gegner landen keine kritischen Treffer. Mehrere gleichzeitige Treffer auf den Spieler im selben Frame zählen als **ein** Treffer (der stärkste). Nach jedem Treffer gibt es Unverwundbarkeit. |
| 4 | **Nachvollziehbarkeit** | Eine einzige Formel, feste Reihenfolge, wenige Gruppen. Jeder Bonus gehört zu genau einer Gruppe. Die Berechnung ist eine reine Funktion und vollständig testbar. |
| 5 | **Kontrollierte Machtkurve** | Additive Boni innerhalb einer Gruppe, Multiplikation nur zwischen wenigen Gruppen. Jede Gruppe außer der Macht-Gruppe ist gedeckelt (Kanon 9.8). |
| 6 | **Daten statt Sonderlogik** | Waffen, Zauber, Techniken, Relikte und Verderbnis-Effekte nutzen dieselben **Effekt-Bausteine** (Abschnitt 12). Es gibt keine Kampflogik pro Waffe im Code. |
| 7 | **Performance zuerst** | Treffer werden über ein räumliches Gitter (Spatial Grid) und Physikgruppen erkannt, nie über Schleifen aller Gegner pro Projektil. Feedback-Objekte kommen aus Pools. |

---

## 2. Begriffe

| Begriff | ID / Feld | Definition |
|---|---|---|
| **Quelle** | `source` | Wer den Schaden verursacht: Spieler (inkl. seiner Waffen, Fähigkeiten, Beschwörungen, Gefährten, Zonen und Statuseffekte) oder ein Gegner. |
| **Effekt-Baustein** | `effect_block` | Datenbeschreibung einer Wirkung (Nahkampfform, Projektil, Fläche, Zone, Aura, Kette, Kegel, Strahl, Umlauf, Beschwörung, Falle, Ausweicheffekt, Buff, Heilung). Siehe Abschnitt 12. |
| **Angriffsinstanz** | `attack_instance` | Ein konkretes, laufendes Exemplar eines Effekt-Bausteins in der Welt (z. B. ein Schwerthieb, ein Projektil, eine Zone). Hat eine eindeutige `instance_id`. |
| **Treffer** | `hit` | Schadensereignis einer Angriffsinstanz auf ein Ziel, inklusive Ticks von Zonen, Auren und Umläufen. Treffer können kritisch sein, werden von Rüstung reduziert und können Statuseffekte auslösen. |
| **DoT-Tick** | `dot_tick` | Schadensereignis eines **Statuseffekts** (`bleed`, `burn`, `rot`, `taint`). Kein Treffer: nie kritisch, ignoriert Rüstung, löst keine `on_hit`-Auslöser aus. |
| **Schadenskomponente** | `damage_component` | Anteil eines Treffers mit genau einer Schadensart (z. B. Hybridwaffe 60 % `physical` + 40 % `blood`). |
| **Kampf-Modifikator** | `combat_modifier` | Wert, der kein Attribut ist, aber in die Formel eingeht (z. B. `damage_reduction`, Verwundbarkeit eines Ziels). Siehe 4.3 und 8.1. |
| **Kontrolleffekt (CC)** | – | `stun`, `freeze`, `fear`: Effekte, die ein Ziel handlungsunfähig machen oder es zwingen. |
| **Ziel-Kategorie** | `cc_category` | `normal` (`swarm`, `brute`, `ranged`, `charger`, `support`, `revenant`), `elite` (`elite`, `abyss_herald`), `boss` (`miniboss`, `boss`). Steuert CC-Regeln, Knockback und Stagger. |

---

## 3. Kampfablauf eines Treffers (Pipeline)

**Regel:** Jeder Treffer durchläuft diese Schritte in genau dieser Reihenfolge. Schritt 6 ist die reine Schadensfunktion; alle anderen Schritte gehören zum Kampfsystem in Phaser.

| # | Schritt | Inhalt | Ergebnis bei Abbruch |
|---|---|---|---|
| 1 | **Kontakt erkennen** | Physik-Overlap (Projektile, Kontaktschaden) oder Formabfrage im Spatial Grid (Nahkampf, Fläche, Kegel, Strahl) meldet ein Paar (Instanz, Ziel). | – |
| 2 | **Gültigkeit prüfen** | Ziel aktiv und nicht sterbend, andere Fraktion, nicht `untargetable`. Spieler-Effekte treffen nie den Spieler, Gegner-Effekte nie Gegner (kein Friendly Fire). **Ausnahme:** Gegner- und Umgebungseffekte mit Flag **`hits_enemies: true`** treffen auch Gegner (z. B. Erbfeinde-Regel der R3-Champions, `split_sentence`, Umgebungsschaden wie Glutrisse und Glockentürme; Daten: `ENEMY_BOSS_DESIGN.md`). Solche Treffer gegen Gegner: Schaden `E_base × (1 + EP)` × Rüstung (4.6) × Resistenz (4.7), kein Krit, keine Stagger-Punkte, keine Spieler-Auslöser (`on_hit`, Lebensraub, Pfadressourcen); Kills zählen nach Kanon 8.7 nur als Spieler-Kill, wenn der Spieler das Ziel in den letzten 2 s getroffen hat. | Paar verwerfen |
| 3 | **Hit-Registry prüfen** | Darf diese Instanz dieses Ziel jetzt treffen? (7.3) | Paar verwerfen |
| 4 | **Durchschlag / Max-Ziele** | Verbleibenden Durchschlag (`pierce`) oder `max_targets` der Instanz prüfen und verbrauchen. | Paar verwerfen; Projektil ggf. auflösen |
| 5 | **Negation (nur Spieler als Ziel)** | Reihenfolge: Unverwundbarkeit (Treffer-, Ausweich-, Wiederbelebungs-I-Frames) → Schattenschleier (`shadowheart`) → Negationsladungen (`negate_charges`, 12.4) → Paradefenster (`parry_window`, 12.4) → Blockeffekte (z. B. Schildbarriere gegen Projektile, `block_cone` mit `negates_projectiles`). | Treffer verfällt; bei Schleier/Ladung/Parade/Block: Projektil verbraucht, 0,5 s I-Frames starten |
| 6 | **Schaden berechnen** | Reine Funktion `(Angreiferwerte, Zielwerte, Trefferkontext, RNG) → DamageResult` nach Abschnitt 4. | – |
| 6a | **Absorption (nur Spieler als Ziel)** | Aktive Barrieren (`barrier`, 12.4) fangen den berechneten Schaden ab, bevor Leben sinkt (12.4). Lebensuntergrenze (`life_floor`) wird danach geprüft. | – |
| 7 | **Schaden anwenden** | Leben abziehen. Bei Bossen Stagger-Punkte gutschreiben (7.6). Tod feststellen (Leben ≤ 0). | – |
| 8 | **Statuseffekte** | Für jeden Status der Instanz: Chance würfeln, Potenz bestimmen, nach Stapelregel anwenden (Abschnitt 6). Auch auf ein gerade getötetes Ziel wird nicht mehr angewendet. | – |
| 9 | **Knockback** | Impuls nach 7.5 (nicht bei getöteten Zielen; diese erhalten nur einen Todesimpuls für die Darstellung). | – |
| 10 | **Auslöser** | `on_hit`, `on_crit`, `on_status_applied`, `on_kill`, beim Spieler als Ziel `on_damaged`. Proc-Regeln aus Abschnitt 9. | – |
| 11 | **Ressourcen und Heilung** | Kampfgeist, Mana, Resonanz (Abschnitt 10), Lebensraub (8.4). | – |
| 12 | **Events senden** | `combat:hit`, ggf. `combat:kill`, `combat:player_damaged` … (Abschnitt 14). Feedback (Abschnitt 11) hängt nur an diesen Events. | – |
| 13 | **Tod verarbeiten** | Gegner: Sterbezustand, Statusübersprünge (`shock`, `taint`), Leiche (`corpses`), Beute (Gegnersystem). Spieler: Wiederbelebung oder Run-Ende (8.5). | – |

**Gleichzeitige Treffer auf den Spieler:** Treffen im selben Frame mehrere Instanzen den Spieler, wird nur die mit dem höchsten berechneten Schaden angewendet. Die übrigen gelten als von den neuen I-Frames negiert (keine Statuseffekte, keine Projektilverbrauchung außer bei der angewendeten Instanz). Gegnerische Statuseffekte, die als eigene Instanz kommen (z. B. Brandzone), sind davon unabhängig und folgen 6.5.

---

## 4. Schadensformel

### 4.1 Überblick

```
Treffer gegen Gegner:

  B   = W_base × L × Ev × I                                    (Basisschaden)
  O   = B × (1 + P) × (1 + min(C, 1,50)) × (1 + clamp(Vc, −0,50, 1,00))   (Offensivwert)
  Ok  = O × K                                                   (kritischer Treffer)
  D_i = Ok × s_i × (1 + min(V_ti, 0,60)) × (1 − A) × (1 − R_ti) (je Schadenskomponente i)
  D   = max(1, round_half_up(Σ D_i))        falls Σ D_i > 0, sonst 0
```

| Symbol | Bedeutung | Abschnitt |
|---|---|---|
| `W_base` | Basisschaden der Waffe, des Zaubers, der Technik oder des Effekts (Daten) | 4.2 |
| `L` | Stufenfaktor (Waffen: `WEAPON_SYSTEM.md`; Fähigkeiten: `MAGIC_SYSTEM.md`) | 4.2 |
| `Ev` | Evolutionsfaktor (1,0 oder Wert der Evolution) | 4.2 |
| `I` | Instanzfaktor (Zusatzhieb, Kettenabfall, Konter, Zweitdetonation …) | 4.2 |
| `P` | Macht-Gruppe (additiv, nicht gedeckelt, Untergrenze −0,90) | 4.3 |
| `C` | Bedingte Gruppe (additiv, Deckel +150 %) | 4.3 |
| `Vc` | Verderbnis-Gruppe (additiv, Deckel +100 %, Untergrenze −50 %) | 4.3 |
| `K` | Krit-Multiplikator (1 oder `crit_damage`, max. 4,0) | 4.4 |
| `s_i` | Anteil der Komponente i (Summe der Grundanteile = 1,0; Zusatzkomponenten 4.8) | 4.8 |
| `V_ti` | Verwundbarkeit des Ziels für die Schadensart der Komponente (Deckel +60 %) | 4.5 |
| `A` | Schadensreduktion durch Rüstung des Ziels (0 bei DoT-Ticks) | 4.6 |
| `R_ti` | Resistenz des Ziels gegen die Schadensart der Komponente | 4.7 |

Schaden gegen den Spieler folgt einer eigenen, kürzeren Formel (4.11).

### 4.2 Basisschaden

`B = W_base × L × Ev × I`

- **`W_base`** steht in den Daten des Effekts. Für Waffen: `WEAPON_SYSTEM.md`. Für Zauber und Techniken: `MAGIC_SYSTEM.md`. Für Klasseneffekte: `CLASS_SYSTEM.md`. Für Verderbnis-Effekte: `CORRUPTION_SYSTEM.md` (z. B. Aschespur `15 + 3 × Spielerlevel`).
- **`L` (Stufenfaktor)** ist Teil des Basisschadens und **keine** Bonusgruppe. Er wird pro Stufe in den Daten festgelegt.
- **`Ev` (Evolutionsfaktor)** ebenfalls Teil des Basisschadens.
- **`I` (Instanzfaktor)** beschreibt, wie stark eine abgeleitete Instanz im Verhältnis zum Hauptangriff ist (z. B. Zusatzhieb aus `amount` = 0,60, Kettensprung 2 = 0,85², Schildkonter = 2,0). Mehrere Instanzfaktoren werden multipliziert.
- `W_base` ist immer > 0. Effekte ohne Schaden haben keinen Schadensblock.

### 4.3 Bonusgruppen

**Regel:** Boni werden **innerhalb einer Gruppe addiert**, **Gruppen werden miteinander multipliziert** (Kanon 8.3). Jeder Bonus gehört zu genau **einer** Gruppe; die Gruppe steht im Datenfeld `bonus_group` des Modifikators. Ein Bonus ohne gültige Gruppe ist ein Datenfehler (Validierungstest).

| Gruppe | Feld | Was hineingehört | Deckel | Untergrenze |
|---|---|---|---|---|
| **P – Macht** | `power` | Attribut `damage` aus allen Quellen (Klassenwerte, Passive, Relikte, Funkenbaum). **Tag-gebundene** Dauerboni, deren Bedingung nur aus Tags der Instanz besteht: z. B. „+20 % Schaden mit `melee`“, „+15 % `fire`-Schaden“, „+10 % Schaden von `spell`“, „+25 % Schaden der Waffenfamilie `axe`“. | keiner (wird über Datenbudgets begrenzt) | −0,90 |
| **C – Bedingt** | `conditional` | Boni mit **Zustands- oder Zielbedingung**: eigene temporäre Zustände (`attunement` +15 %, Kampfrausch-Stapel einer Klasse, Buffs von Techniken und Zaubern, Wenig-Leben-Bonus des Berserkers), Zielbedingungen (Ziel blutet, Ziel unter 30 % Leben, Ziel betäubt), Abstandsbedingungen, Bonus „nächster Angriff“. | +1,50 | −0,90 |
| **Vc – Verderbnis** | `corruption` | **Alle** Schadensboni und -mali aus Verderbnis-Verbesserungen, Verderbnisstufen und der Skalierung der Verderbnismagie (`CORRUPTION_SYSTEM.md` 11.2): z. B. Stufe 1–4 (+5 / +12 / +20 / +30 %), Madness (+25 %), Raserei aus Bloodlust (+1,5 % je Stapel), Seelenfragmente (+0,25 % je Fragment), Hungerstrafe (−20 %), Black Covenant (Ultimate +30 %), Verderbnismagie (+0,5 % je Pegelpunkt). | **+1,00** | −0,50 |

**Zuordnungsregeln:**
1. Bedingung besteht **nur aus Tags** der Instanz (Familie, Kategorie, Form, Schadensart, Schule, Objektart) → **P**.
2. Bedingung hängt von **Zustand, Zeit, Ziel oder Position** ab → **C**.
3. Quelle ist ein `corruption_boon`, eine Verderbnisstufe oder die Verderbnismagie-Skalierung → **Vc**, unabhängig von der Bedingung.
4. Erhöhter **erlittener** Schaden des Ziels (`curse`, `shock`) ist keine Bonusgruppe des Angreifers, sondern **Verwundbarkeit** (4.5).
5. Ein **eigenständiger Multiplikator** außerhalb dieser Gruppen ist nur erlaubt, wenn er hier dokumentiert ist. Aktuell erlaubt: `L`, `Ev`, `I`, `K`, Stagger-Bonus (7.6); gegen den Spieler zusätzlich die Teilnegation bei Großangriffen (`major_reduction`, 12.4). Neue eigenständige Multiplikatoren brauchen eine Änderung dieses Dokuments (Kanon 9.8).
6. Ein Bonus „+X % Schaden für Zauber“ wirkt nie auf Waffen, auch nicht auf magische Waffen (Kanon 8.7: Waffenangriffe tragen den Schul-Tag, aber nicht `spell`). Ein Bonus „+X % `fire`-Schaden“ wirkt dagegen auf jede Komponente mit `fire`, also auch auf Waffen.
7. Tag-gebundene Boni auf eine Schadensart wirken bei Hybridtreffern **nur auf diese Komponente**. Umsetzung: `P` wird pro Komponente berechnet (`P_i` = allgemeine Boni + Boni für die Schadensart der Komponente). Die Formel in 4.1 gilt dann je Komponente mit `P_i`.

### 4.4 Kritische Treffer

```
Krit-Chance   c = min(1,00, crit_chance + Quellenbonus + Zielbonus)
Krit-Schaden  K = min(4,00, crit_damage + Quellenbonus)   bei Krit, sonst K = 1
```

- `crit_chance` Basis 0,05, `crit_damage` Basis 1,50 (Kanon 8.3). Abyss Gaze: +0,20 und +0,50 (`CORRUPTION_SYSTEM.md` 6.8).
- **Quellenbonus:** Waffen- oder Fähigkeitsdaten (`crit_chance_bonus`, `crit_damage_bonus`), z. B. Dolche +0,10.
- **Zielbonus:** `mark` +0,15 (Kanon 8.6). Weitere Zielboni nur über Statuseffekte.
- **Ein Wurf pro Treffer**, gilt für alle Komponenten des Treffers.
- **Nicht kritisch:** DoT-Ticks, Heilung, Schaden gegen den Spieler (Gegner landen keine Krits), Lebenskosten, Verderbnis-Lebensentzug.
- Zonen-, Auren- und Umlauf-Ticks **sind** Treffer und können kritisch sein.
- Überschüssige Krit-Chance über 100 % verfällt ohne Wirkung (keine „Überkrits“).

### 4.5 Verwundbarkeit (erlittener Schaden des Ziels)

```
V_t = Summe aller Verwundbarkeiten des Ziels, die für Schadensart t gelten; Deckel +0,60
```

| Quelle | Wirkung | Gilt für |
|---|---|---|
| `curse` | +0,15 | alle Schadensarten |
| `shock` | +0,15 | nur `lightning` |
| Stagger-Zustand eines Bosses | +0,15 | alle (siehe 7.6) |
| weitere (Klassen, Relikte, Zauber) | laut Daten, Feld `vulnerability` | laut Daten |

- Verwundbarkeit wirkt **nach** dem Krit und **auf DoT-Ticks** ebenfalls.
- Negative Verwundbarkeit (Schutz des Ziels) gibt es bei Gegnern nur über Resistenzen (4.7), nicht über diese Gruppe.

### 4.6 Rüstung

```
armor_eff = armor × (1 − 0,10 × armor_break_stacks)      (armor_break max. 5 Stapel → −50 %)
A         = min(0,75, armor_eff / (armor_eff + 100))
```

| Rüstung | Reduktion |
|---|---|
| 0 | 0 % |
| 10 | 9,1 % |
| 25 | 20,0 % |
| 50 | 33,3 % |
| 100 | 50,0 % |
| 200 | 66,7 % |
| 300 | 75,0 % (Kanon-Deckel) |

- Dieselbe Formel gilt für **Spieler und Gegner**. Die Konstante 100 ist ein Startwert (`armor_constant`).
- Rüstung reduziert **Treffer** aller Schadensarten, **nicht** DoT-Ticks, Lebenskosten und Verderbnis-Lebensentzug. **Entschieden – siehe DECISIONS Q20 (b):** Gegnerrüstung wirkt wie beim Spieler gegen **alle** Schadensarten, nicht nur gegen `physical`. Gegenmittel gegen gepanzerte Gegner sind `armor_break` (Steel, Union) und Schwächen über Resistenzen (4.7).
- Gegner haben standardmäßig Rüstung 0. Rüstung ist ein Merkmal von Tanks, Elites und Bossen (Werte: `ENEMY_BOSS_DESIGN.md`).
- Negative Rüstung gibt es nicht (Untergrenze 0).

### 4.7 Resistenzen

```
R_t = Resistenz des Ziels gegen Schadensart t (Daten), begrenzt auf:
```

| Ziel-Kategorie | Bereich | Sonderregel `radiant` |
|---|---|---|
| `normal` | −0,50 … +0,75 | max. +0,25 |
| `elite` | −0,50 … +0,60 | max. +0,25 |
| `boss` | −0,50 … +0,50 | max. +0,25 |

- **Keine Immunität** gegen eine Schadensart. Kein Gegner ist gegen `radiant` immun (Kanon 8.5); `radiant` ist hier zusätzlich gedeckelt.
- Negative Werte sind Schwächen (bis +50 % Schaden).
- Resistenzen gelten auch für DoT-Ticks (mit der Schadensart des Status, 6.1).
- Der Spieler hat **keine** Resistenzen nach Schadensart. Sein Schutz besteht aus Rüstung und `damage_reduction` (4.11, 8.1).

### 4.8 Schadenskomponenten und Zusatzkomponenten

- **Reine Treffer** haben eine Komponente mit `s = 1,0`.
- **Hybridtreffer** haben zwei Komponenten (`physical` + Schulart), Anteile laut `WEAPON_SYSTEM.md` (z. B. 0,60 / 0,40).
- **Chaos-Schaden** ist eine eigene Schadensart; zufällige Statusauswahl regelt `MAGIC_SYSTEM.md`.
- **Zusatzkomponenten** kommen **zusätzlich** zu den Grundanteilen (die Summe der Anteile ist dann > 1,0):

| Quelle | Zusatzkomponente | Gilt für |
|---|---|---|
| Verderbnisstufe 4 (`abyss_touched`) | +0,10 × `Ok` als `corruption` | alle Treffer des Spielers (nicht DoT-Ticks) |
| Black Covenant („Schwarze Entladung“) | +0,20 × `Ok` als `corruption` | nur Treffer mit Tag `ultimate` |
| Verzauberung (`imbue`, 12.4; Werte `MAGIC_SYSTEM.md` 12.2) | `share` × `Ok` in der Schadensart der Verzauberung (Startwert 0,20) | verzauberte Waffentreffer (physische und hybride Waffen), solange Ladungen bestehen |

Eine Zusatzkomponente **ändert die Trefferklasse nie** (Kanon 8.4, DR C04): Ein verzauberter physischer Treffer bleibt physisch.

Zusatzkomponenten durchlaufen Verwundbarkeit, Rüstung und Resistenz wie jede Komponente. Sie sind kein eigener Treffer: keine eigenen Auslöser, keine eigenen Statuseffekte, eine gemeinsame Schadenszahl mit farbiger Markierung (11.2).

### 4.9 Rundung und Mindestschaden

- Gerechnet wird intern mit Gleitkommazahlen. **Gerundet wird einmal am Ende** des Treffers: `round_half_up(Σ D_i)`.
- **Mindestschaden 1**, wenn die Summe vor dem Runden > 0 ist.
- **DoT-Ticks** werden **nicht** auf 1 aufgerundet. Jeder Statuseffekt auf einem Ziel führt einen **Rest-Übertrag** (`carry`): Der gebrochene Anteil wird zum nächsten Tick addiert. So gehen kleine Ticks nicht verloren und werden nicht künstlich aufgebläht.
- Angezeigte Zahlen sind immer ganze Zahlen.
- Leben von Spieler und Gegnern wird als ganze Zahl geführt.

### 4.10 Deckel-Übersicht

| Wert | Deckel | Quelle |
|---|---|---|
| `armor` → Schadensreduktion | 75 % | Kanon 8.3 |
| Macht `P` | kein Deckel, Untergrenze −90 % | dieses Dokument |
| Bedingt `C` | +150 % | dieses Dokument |
| Verderbnis `Vc` | **+100 %**, Untergrenze −50 % | Kanon 8.3, `CORRUPTION_SYSTEM.md` 11.2 |
| Verwundbarkeit `V` | +60 % | dieses Dokument |
| `crit_chance` | 100 % | Kanon 8.3 |
| `crit_damage` | 400 % | Kanon 8.3 |
| Resistenz | siehe 4.7 | dieses Dokument |
| `life_steal` | 3 % (und 4 % max. Leben pro Sekunde, 8.4) | Kanon 8.3 / dieses Dokument |
| `damage_reduction` des Spielers | 40 % | dieses Dokument |
| Verwundbarkeit des Spielers | +30 % | dieses Dokument |
| Heilmultiplikator | mind. 25 % | Kanon 8.3 |
| Tempo-Reduktion Spieler | −50 % | Kanon 8.6 |
| Tempo-Reduktion Gegner | −70 % | dieses Dokument |

**Theoretisches Maximum (Sanity-Check):** `(1 + P) × 2,5 × 2,0 × 4,0 × 1,6` = `(1 + P) × 32`. Bei realistischem `P` ≈ 1,5 und vollständig gestapelten Deckeln liegt ein Spitzentreffer beim ~80-Fachen des Basisschadens. Das ist ein bewusst seltener Ausnahmefall (alle Deckel gleichzeitig, Krit, Stagger) und wird in Balancing-Simulationen beobachtet.

### 4.11 Schaden gegen den Spieler

```
E   = E_base × (1 + EP) × (1 − weaken)                         (Gegnerseite)
Dp  = E × (1 + min(Vp, 0,30)) × (1 − A_p) × (1 − min(DR_p, 0,40))
Dp  = max(1, round_half_up(Dp))
```

| Symbol | Bedeutung |
|---|---|
| `E_base` | Kontakt- oder Angriffsschaden des Gegners inkl. Regions- und Zeitskalierung (`ENEMY_BOSS_DESIGN.md`) |
| `EP` | additive Gegner-Boni (z. B. Blutlache +0,15, Mitternacht +0,50, Elite-Modifikatoren) |
| `weaken` | 0,25, wenn der Gegner `weaken` trägt, sonst 0 |
| `Vp` | Verwundbarkeit des Spielers: `curse` +0,10 (Kanon 8.6), weitere laut Daten |
| `A_p` | Rüstungsreduktion des Spielers (4.6), Deckel 75 % |
| `DR_p` | `damage_reduction`: additive Schutzeffekte (Eid-Aura des Paladins, Blockhaltung, gerichteter Block `block_cone` für Treffer aus dem Kegel, Relikte), Deckel 40 % – **bestätigt** (Kanon 8.3, DR 3.2 K4) |

- Maximale Gesamtminderung: 1 − (0,25 × 0,60) = **85 %**.
- Gegner landen **keine** kritischen Treffer.
- DoT-Ticks gegen den Spieler (6.5) ignorieren Rüstung und `damage_reduction`, aber nicht `Vp`.
- **Fairness-Prüfung (kein Laufzeit-Deckel):** Im Entwicklungsmodus wird gewarnt, wenn ein nicht angekündigter Treffer mehr als 15 % des max. Lebens des Referenz-Builds verursacht oder ein angekündigter mehr als 40 % (unter Mitternacht 60 %) der **Referenzkurve des max. Lebens** (Kanon 9.5, DR C07). Diese Deckel haben Vorrang vor allen Multiplikatoren (Region, Zeit, Nachtgrad, Verderbnis) und werden in den Gegnerdaten eingehalten (`ENEMY_BOSS_DESIGN.md`). Es gibt bewusst keinen Laufzeit-Deckel, weil er Builds mit niedrigem Leben (z. B. Shadowheart) unbeabsichtigt schützen würde.

### 4.12 Rechenbeispiele

**Beispiel 1 – Standardtreffer mit Rüstung, Fluch und Verderbnis**

Aschenlangschwert (`W_base` 16) auf Stufe 3 (`L` = 1,25), Spieler mit `damage` +30 % (P = 0,30), Verderbnisstufe 1 (+0,05) und Bloodlust mit 10 Raserei-Stapeln (+0,15) → Vc = 0,20. Ziel: `brute` mit Rüstung 30, kein `armor_break`, physische Resistenz 0, verflucht.

```
B   = 16 × 1,25                      = 20,00
O   = 20,00 × 1,30 × 1,00 × 1,20     = 31,20
Ok  = 31,20 (kein Krit)
A   = 30 / 130                       = 0,2308
D   = 31,20 × 1,0 × 1,15 × 0,7692 × 1,0 = 27,60  → 28
```
Mit Krit (K = 1,50): `31,20 × 1,5 × 1,15 × 0,7692 = 41,40 → 41`.

**Beispiel 2 – Hybridtreffer mit Schwäche und Resistenz**

Dreisturmklinge (`W_base` 18, 50 % `physical` / 50 % `fire`) Stufe 1, keine Boni. Ziel: physische Resistenz +0,20, Feuer-Resistenz −0,25 (Schwäche), Rüstung 0.

```
O   = 18
D_physical = 18 × 0,5 × (1 − 0,20) = 7,20
D_fire     = 18 × 0,5 × (1 + 0,25) = 11,25
D          = 18,45 → 18
```
Mit einem Passiv „+20 % `fire`-Schaden“ (P nur für die Feuerkomponente): `D_fire = 18 × 1,2 × 0,5 × 1,25 = 13,5` → gesamt 20,7 → 21.

**Beispiel 3 – Verderbnis-Deckel und Stufe 4**

Stufe 4 (+0,30), Madness (+0,25), Bloodlust 25 Stapel (+0,375), Seelenfragmente 160 (+0,40) → Summe 1,325 → **gedeckelt auf 1,00**. Bei `B` = 50, P = 0,50, C = 0,15 (`attunement`), Krit 2,0:

```
O   = 50 × 1,50 × 1,15 × 2,00   = 172,50
Ok  = 172,50 × 2,00             = 345,00
Grundkomponente physical (Rüstung 0, Resistenz 0): 345,00
Zusatzkomponente corruption: 0,10 × 345,00 = 34,50 (Ziel: corruption-Resistenz +0,20 → 27,60)
D   = 372,60 → 373
```

**Beispiel 4 – Rüstungsbruch**

Ziel mit Rüstung 80 und 5 Stapeln `armor_break`: `armor_eff = 80 × 0,5 = 40` → A = 40/140 = 28,6 % (statt 44,4 %). Ein Treffer von 100 verursacht 71 statt 56 Schaden (+28 %).

**Beispiel 5 – DoT mit Übertrag**

Holzfällers Gram (`W_base` 22, Stufe 1) mit P = 0,20 trifft nicht kritisch und löst `bleed` aus. Potenz je Stapel und Tick = 0,10 × 22 × 1,20 = **2,64**. Das Ziel trägt drei Stapel (2,64 / 2,64 / 2,20) und ist verflucht.

```
Tick = (2,64 + 2,64 + 2,20) × 1,15 = 8,60 → angezeigt 8, Übertrag 0,60
nächster Tick: 8,60 + 0,60 = 9,20 → 9, Übertrag 0,20
```

**Beispiel 6 – Schaden gegen den Spieler**

`brute` mit Kontaktschaden 20 (R1, 8:00) steht in einer Blutlache (EP = 0,15) und ist geschwächt. Spieler: Rüstung 25 (A = 20 %), verflucht (Vp = 0,10), Eid-Aura `damage_reduction` 0,10.

```
E  = 20 × 1,15 × 0,75          = 17,25
Dp = 17,25 × 1,10 × 0,80 × 0,90 = 13,66 → 14
```

**Beispiel 7 – Stillstand-Test (Kanon 9.5)**

Um 5:00 in R1: gemischter Kontaktschaden im Mittel ~11, Spieler mit 120 Leben und Rüstung 10 (−9 %). Wegen 0,5 s Unverwundbarkeit nach jedem Treffer höchstens 2 Treffer pro Sekunde: `2 × 11 × 0,91 ≈ 20` Schaden pro Sekunde → Tod nach **~6 s**. Zielkorridor 5–8 s wird erreicht.

---

## 5. Wirkung der Attribute im Kampf

| Attribut | Regel | Formel / Startwert |
|---|---|---|
| `damage` | Gruppe P | additiv |
| `attack_speed` | nur Waffen (Kanon 8.3). Verkürzt die Abklingzeit zwischen Waffenangriffen; bei Umlaufwaffen erhöht es die Umlaufgeschwindigkeit und verkürzt das Wiedertreffer-Intervall; bei Beschwörungskatalysatoren verkürzt es nur das Beschwörungsintervall. | `cooldown_eff = max(0,15 s, cooldown / (1 + AS))`, `AS` = Summe aus Attribut, Waffenbonus, `attunement`, Raserei usw., **Deckel +1,50** |
| `cooldown_reduction` | nur Fähigkeiten (Kanon 8.3) | `cd_eff = cd × (1 − min(0,50, CDR))`, Mindest-Abklingzeiten laut `MAGIC_SYSTEM.md` / `CLASS_SYSTEM.md` |
| `area` | **Bestätigt (Kanon 8.3, DR 3.2 K1).** Skaliert die **abgedeckte Fläche**. Jede lineare Abmessung (Radius, Hieblänge, Stoßlänge, Strahlbreite, Kegelreichweite) wächst mit der Wurzel. Winkel bleiben gleich. | `Größenfaktor = √(1 + area)`; bei +150 % → ×1,58 Radius, ×2,5 Fläche |
| `area` bei Projektilen | Projektil-Hitbox wächst mit, höchstens ×1,5 Radius (Lesbarkeit) | `min(1,5, √(1 + area))` |
| `amount` | zusätzliche Instanzen. Das Verhalten legt jede Waffe/Fähigkeit fest (`amount_mode`, `amount_efficiency`), z. B. zusätzlicher Hieb mit 60 %, zusätzliches Projektil mit 100 %. | Attribut-Deckel +6; technische Obergrenze **8 Zusatzinstanzen** pro Auslösung inkl. eigener Stufenboni |
| `duration` | Zonen, Auren mit Lebensdauer, Buffs, Beschwörungen, Fallen | `× (1 + duration)`, Deckel +150 % |
| `duration` bei Statuseffekten | **Bestätigt (Kanon 8.3, DR 3.2 K2).** Nur Nicht-CC-Status (DoTs, `chill`, `slow`, `weaken`, `armor_break`, `mark`, `curse`, `soul_mark`) | `× (1 + min(0,50, duration))` |
| `duration` bei CC | `stun`, `freeze`, `fear` **unverändert** (verhindert Dauerkontrolle) | – |
| `projectile_speed` | Fluggeschwindigkeit; die Reichweite wächst halb so stark mit | `speed × (1 + PS)`, `range × (1 + 0,5 × PS)`, Deckel +100 % |
| `crit_chance`, `crit_damage` | 4.4 | – |
| `life_steal` | 8.4 | – |
| `armor` | 4.6 | – |
| `move_speed` | Spielerbewegung; Tempo-Reduktionen wirken multiplikativ danach | `speed = base × move_speed × (1 − min(0,50, Σ Verlangsamung))` |

---

## 6. Statuseffekte

### 6.1 Gemeinsame Regeln

**Datenformat** (Kanon 8.6, erweitert): `id`, `duration`, `tick_interval`, `stack_rule` (`refresh` | `stack` | `ignore`), `max_stacks`, `effect` und zusätzlich:

| Feld | Bedeutung |
|---|---|
| `dot_ratio` | Anteil des auslösenden Treffers je Stapel und Tick (nur DoTs) |
| `damage_type` | Schadensart der Ticks |
| `cc` | `true` für `stun`, `freeze`, `fear` |
| `immunity_after` | Sekunden, in denen derselbe CC das Ziel nach Ablauf nicht erneut treffen kann |
| `category_rules` | Abweichungen für `elite` und `boss` |
| `player_rules` | Abweichungen, wenn der Spieler das Ziel ist (6.5) |
| `allowed_paths` | aus Kanon 8.6 (Spalte „Steel“); Validierung |

**Anwendung:**
1. Jede Angriffsinstanz listet Statuseffekte mit `chance` (0–1). Ein Wurf pro Treffer und Status. Es gibt **kein** Attribut für Statuschance; Chancen ändern sich nur über Stufen, Evolutionen, Passive mit Tag-Bedingung oder Klasseneffekte.
2. **Potenz (DoTs):** `potency = dot_ratio × B × (1 + P) × (1 + C) × (1 + Vc)` des auslösenden Treffers, **ohne** Krit. Die Potenz wird bei der Anwendung **festgeschrieben** (Snapshot) und ändert sich danach nicht.
3. **Tick:** `tick = Σ potency aller Stapel × (1 + V_t) × (1 − R_t)` mit Rest-Übertrag (4.9). Keine Rüstung, kein Krit, keine `on_hit`-Auslöser.
4. **Stapelregeln:**
   - `refresh`: Ein Exemplar. Neue Anwendung setzt die Dauer zurück; ist die neue Potenz höher, wird sie übernommen.
   - `stack`: Jede Anwendung fügt einen Stapel mit eigener Potenz hinzu und setzt die **gemeinsame** Dauer aller Stapel zurück. Bei `max_stacks` ersetzt ein neuer Stapel den schwächsten, wenn er stärker ist; die Dauer wird in jedem Fall zurückgesetzt.
   - `ignore`: Solange der Effekt aktiv ist, wird eine neue Anwendung verworfen.
5. **Tick-Takt:** Der erste Tick kommt nach einem `tick_interval`, nicht sofort. Läuft ein Effekt ab, wird ein angebrochenes Intervall nicht mehr ausgezahlt.
6. **Kills durch Statuseffekte** gelten als Kills des Spielers (Kanon 8.7) und lösen `on_kill` aus, aber nicht `on_hit`.
7. **Pfadfilter:** Steel-Quellen können nur `bleed`, `stun`, `slow`, `weaken`, `armor_break`, `mark` auslösen (Kanon 8.6). `taint` nur durch Verderbnismagie. Ein Datenvalidierungstest prüft das.
8. **DoT-Schadensart:** `bleed` übernimmt `blood`, wenn der auslösende Treffer eine `blood`-Komponente hat, sonst `physical`. Alle anderen DoTs haben eine feste Art. **Ausnahme (entschieden – Kanon 8.5, DR C19):** Wurde der Status durch einen **Chaos-Treffer** ausgelöst (Treffer mit `chaos`-Komponente, z. B. Chaos-Zufallsstatus), ticken seine DoTs als `chaos`. Elementreaktionen hängen am Status, nicht an der Schadensart, und bleiben davon unberührt. Bei `refresh`-Status übernimmt das stärkere Exemplar seine Schadensart; bei `stack`-Status trägt jeder Stapel seine eigene Art, ein Tick wird je Art getrennt durch die Resistenz gerechnet.

### 6.2 Wertetabelle (Startwerte)

Spalten „Elite“ und „Boss / Miniboss“ **entschieden – Kanon 8.6, DR C16 (ENEMY K1):** `elite` und `abyss_herald`: Dauer von `stun`, `freeze`, `fear` ×0,5; Wirkung von `slow`/`chill` ×0,75. `miniboss` (Regionswächter) und `boss`: kein `stun` (nur Stagger-Leiste), statt `freeze` −30 % Tempo, immun gegen `fear`, Wirkung von `slow`/`chill` ×0,5.

| ID | Dauer | Tick | Stapel | Max. | Wirkung gegen Gegner | `dot_ratio` | Art | Elite | Boss / Miniboss |
|---|---|---|---|---|---|---|---|---|---|
| `bleed` | 2,0 s | 0,5 s | `stack` | 10 | Schaden über Zeit | 0,10 | `physical` / `blood` (Chaos: `chaos`) | normal | normal |
| `burn` | 3,0 s | 0,5 s | `refresh` | 1 | Schaden über Zeit | 0,10 | `fire` (Chaos: `chaos`) | normal | normal |
| `chill` | 3,0 s | – | `stack` | 5 | −10 % Tempo je Stapel; bei 5 Stapeln: alle Stapel entfernen, `freeze` anwenden | – | – | −7,5 % je Stapel (×0,75); `freeze` mit halber Dauer | −5 % je Stapel (×0,5); bei 5 Stapeln `freeze`-Ersatz |
| `freeze` | 1,5 s | – | `ignore` | 1 | handlungsunfähig; `immunity_after` 2,0 s | – | – | 0,75 s | stattdessen −30 % Tempo für 1,5 s |
| `shock` | 3,0 s | – | `refresh` | 1 | +15 % erlittener `lightning`-Schaden; beim Tod Übersprung (6.4) | – | – | normal | normal |
| `stun` | 0,6 s | – | `ignore` | 1 | handlungsunfähig; `immunity_after` 1,0 s | – | – | 0,3 s | nur Stagger-Punkte (7.6) |
| `slow` | 2,0 s | – | `refresh` | 1 | −30 % Tempo | – | – | −22,5 % (×0,75) | −15 % (×0,5) |
| `weaken` | 3,0 s | – | `refresh` | 1 | −25 % verursachter Schaden | – | – | normal | normal |
| `armor_break` | 4,0 s | – | `stack` | 5 | −10 % Rüstung je Stapel | – | – | normal | normal |
| `mark` | 5,0 s | – | `refresh` | 1 | +15 % Krit-Chance gegen das Ziel | – | – | normal | normal |
| `rot` | 4,0 s | 1,0 s | `stack` | 5 | Schaden über Zeit; Tod mit `rot` hinterlässt garantiert eine Leiche | 0,10 | `necrotic` (Chaos: `chaos`) | normal | normal |
| `curse` | 4,0 s | – | `refresh` | 1 | +15 % erlittener Schaden | – | – | normal | normal |
| `fear` | 1,5 s | – | `ignore` | 1 | Ziel flieht vom Verursacher weg, greift nicht an; `immunity_after` 3,0 s | – | – | 0,75 s | immun |
| `soul_mark` | 5,0 s | – | `refresh` | 1 | Kill gibt +1 `souls` | – | – | normal | Bosse und Elites: kein Seelengewinn durch Kill-Regel, Seelen über `MAGIC_SYSTEM.md` |
| `taint` | 3,0 s | 0,5 s | `stack` | 5 | Schaden über Zeit; beim Tod Übersprung (6.4) | 0,08 | `corruption` | normal | normal |

**Gesamtschaden eines DoT-Stapels über volle Dauer** (ohne `duration`): `bleed` 40 %, `burn` 60 %, `rot` 40 %, `taint` 48 % des auslösenden Nicht-Krit-Treffers.

Werte `soul_mark` (5 s) und `rot` (4 s, Tick 1 s) **bestätigt** (Kanon 8.6, DR 3.2 K7). `taint` entsteht nur durch Verderbnismagie und ist deshalb nie Teil der Chaos-Ausnahme.

**Tempo-Reduktion bei Gegnern:** `chill`, `slow`, `freeze`-Ersatz und Umgebungseffekte werden **addiert**, Deckel **−70 %**.

### 6.3 Ergänzende Regeln je Effekt

- **`bleed`:** Mehrere Quellen teilen sich einen Stapelzähler je Ziel. Waffen können Blutung „aufreißen“ (verbleibenden Schaden sofort auszahlen, siehe `WEAPON_SYSTEM.md`); das zählt als DoT-Schaden, nicht als Treffer.
- **`burn`:** Nur das stärkste Exemplar wirkt (`refresh`). Brand und Frost auf demselben Ziel: Regeln für Elementreaktionen legt `MAGIC_SYSTEM.md` fest; ohne Reaktionsregel bestehen beide unabhängig.
- **`chill` → `freeze`:** Erstarrte Ziele sammeln keine Kälte-Stapel. Während `immunity_after` bleibt `chill` bei 5 Stapeln stehen, ohne erneut einzufrieren. Erstarrte Ziele bewegen sich nicht und verursachen **keinen Kontaktschaden** (Belohnung für Kontrolle).
- **`stun`:** Betäubte Ziele verursachen keinen Kontaktschaden. Laufende Angriffsankündigungen des Ziels werden abgebrochen (Ankündigung verschwindet sofort, Lesbarkeit).
- **`fear`:** Fliehende Ziele verursachen weiter Kontaktschaden, wenn der Spieler sie berührt (sie greifen nur nicht aktiv an).
- **`weaken`:** Wirkt auf jeden Schaden des Gegners (Kontakt, Projektile, Flächen).
- **`mark`:** Wirkt nur auf Krit-Chance gegen dieses Ziel, für alle Spielerquellen.
- **`soul_mark`:** Nur Klassen mit `souls`-Ressource profitieren; bei anderen Klassen ohne Wirkung (wird trotzdem angezeigt, damit Relikte darauf reagieren können).

### 6.4 Interaktionen und Übersprünge

| Interaktion | Regel |
|---|---|
| `shock`-Übersprung | Stirbt ein Ziel mit `shock`, springt der Effekt auf den nächsten Gegner **ohne** `shock` im Umkreis von **220 u**, mit der Restdauer (mind. 1,0 s). Kein Schaden. Pro Tod höchstens ein Übersprung. |
| `taint`-Übersprung | Stirbt ein Ziel mit `taint`, springt der Effekt mit **allen Stapeln** (Potenz bleibt, Dauer voll) auf den nächsten Gegner im Umkreis von **200 u**. Höchstens ein Übersprung pro Tod. |
| `rot` und Leichen | Tod mit `rot` → garantiert eine Leiche, auch wenn die Leichengrenze (30) erreicht ist (die älteste verschwindet). |
| `curse` + `shock` | Beide in der Verwundbarkeit addiert (bei `lightning` +30 %), Deckel +60 %. |
| `armor_break` + Rüstung 0 | ohne Wirkung; dient als Gegenmittel gegen Tanks, Elites und Bosse. |
| CC-Schutz | Nach Ablauf von `stun`, `freeze` oder `fear` ist das Ziel `immunity_after` Sekunden immun gegen **denselben** Effekt (keine Dauerkontrolle). |
| Chaos | Statuswahl durch Chaos-Schaden: feste Liste und Gewichte in `MAGIC_SYSTEM.md`; die gewürfelten Effekte folgen den Regeln dieses Abschnitts. |
| Elementreaktionen | Feuer/Frost/Blitz-Kombinationen definiert `MAGIC_SYSTEM.md`. Sie werden als Effekt-Bausteine (Abschnitt 12) mit Auslöser `on_status_applied` beschrieben. |

### 6.5 Statuseffekte gegen den Spieler

| Effekt | Wirkung gegen Spieler (Startwert) | Regel |
|---|---|---|
| `bleed` | Schaden über Zeit, Potenz aus Gegnerdaten (`dot_damage`) | Stapel max. 10 |
| `burn` | Schaden über Zeit | `refresh` |
| `chill` | −10 % Tempo je Stapel, **max. −40 %**, kein Erstarren | `stack`, max. 4 wirksame Stapel |
| `slow` | −30 % Tempo | Gesamt-Tempo-Reduktion **max. −50 %** |
| `rot` | kein Schaden, sondern **−50 % Heilung** für die Dauer | geht in den Heilmultiplikator (8.4) |
| `curse` | +10 % erlittener Schaden | Verwundbarkeit `Vp` |
| `freeze`, `stun`, `fear` | **nie** | Kanon-Fairnessregel |
| `shock`, `weaken`, `armor_break`, `mark`, `soul_mark`, `taint` | **nie** | Kanon 8.6 |

- DoT-Ticks gegen den Spieler ignorieren I-Frames, lösen keine I-Frames aus, ignorieren Rüstung und `damage_reduction` und **können töten**. Sie sind sichtbar (Statussymbol am HUD, Färbung der Spielfigur).
- Verderbnis-Lebensentzug und Lebenskosten sind **keine** Statuseffekte und folgen 8.4/8.5.

---

## 7. Treffererkennung, Projektile und Flächen

### 7.1 Hitboxen und Hurtboxen

- **Spieler-Hurtbox:** Kreis mit Radius **12 u** (kleiner als die Spielfigur, ca. 40 u). So fühlen sich knappe Ausweichmanöver fair an.
- **Gegner-Hitbox/Hurtbox:** Kreis, Radius in den Gegnerdaten (`ENEMY_BOSS_DESIGN.md`). Große Gegner dürfen mehrere Kreise haben (max. 4).
- **Angriffsformen** des Spielers sind geometrische Abfragen, keine Physikkörper (außer Projektilen).

### 7.2 Formen

| Form | Feld `shape` | Parameter | Abfrage |
|---|---|---|---|
| Bogenhieb | `arc` | `radius`, `angle`, `inner_radius` (optional) | Kreissektor um den Ursprung in Zielrichtung |
| Stoß | `thrust` | `length`, `width` | Rechteck (Kapsel) ab Ursprung in Zielrichtung |
| Rundumschlag | `spin` | `radius` | Vollkreis um den Ursprung |
| Kreis | `circle` | `radius`, `offset` | Kreis an Position (Fläche, Hammerschlag) |
| Ring | `ring` | `inner_radius`, `outer_radius` | Kreisring (Schockwellen) |
| Kegel | `cone` | `range`, `angle` | wie `arc`, aber als eigene Form für Zauber (z. B. Feueratem) |
| Linie / Strahl | `line` | `length`, `width` | Kapsel; für Strahlen über Zeit |

- Nahkampfformen werden zu einem festen Zeitpunkt (`impact_delay`, Startwert 0,06 s nach Angriffsbeginn) **einmal** abgefragt. Lange Hiebe dürfen `active_time` (z. B. 0,12 s) haben; dann wird jeden Frame abgefragt und die Hit-Registry verhindert Doppeltreffer.
- Ein Gegner gilt als getroffen, wenn sein Hitbox-Kreis die Form schneidet (nicht nur sein Mittelpunkt).

### 7.3 Hit-Registry

**Regel:** Eine Angriffsinstanz trifft ein Ziel **genau einmal**, außer der Baustein erlaubt Wiedertreffer.

| Feld | Bedeutung | Standard |
|---|---|---|
| `rehit_interval` | `null` = einmal pro Ziel und Instanz; Zahl = Mindestabstand in Sekunden zwischen zwei Treffern derselben Instanz auf dasselbe Ziel | `null` (Hieb, Projektil, Fläche); Tick-Intervall (Zone, Aura, Strahl); Umlauf: laut Daten |
| `shared_registry_id` | Mehrere Instanzen teilen sich eine Registry (z. B. alle Splitter einer Explosion), damit ein Ziel nur einmal getroffen wird | leer |

- **Umsetzung (Richtung):** Jede Instanz bekommt eine numerische `instance_id` aus einem Zähler. Einmal-Treffer: kleines, gepooltes Set von Ziel-IDs pro Instanz. Wiedertreffer: gepoolte Map Ziel-ID → nächster erlaubter Zeitpunkt. Beim Zurückgeben der Instanz in den Pool wird die Registry geleert. Keine Allokation pro Frame.
- **Zusatzinstanzen** (aus `amount`, Echo von Madness, Zweitdetonation) sind **eigene Instanzen** mit eigener Registry. Sie dürfen dasselbe Ziel treffen; ihr Schaden ist über `I` (`amount_efficiency`) eingepreist.
- **Gleiche Zonen stapeln nicht:** Überlappen mehrere Zonen mit derselben `effect_id` desselben Besitzers, trifft pro Tick nur die stärkste ein Ziel (gemeinsame Registry je `effect_id`). Ausnahme: Feld `stacks_with_self: true`, bewusst dokumentiert.

### 7.4 Durchschlag und Zielgrenzen

| Feld | Bedeutung | Standard |
|---|---|---|
| `pierce` | Anzahl **zusätzlicher** Ziele, die ein Projektil nach dem ersten treffen darf. `0` = bleibt am ersten Ziel; `−1` = unbegrenzt bis Reichweitenende | 0 |
| `max_targets` | Höchstzahl getroffener Ziele pro Nahkampf-, Flächen- oder Kegelinstanz | 40 (Performance) |
| `bounce` | Anzahl Abpraller zu einem neuen Ziel im Umkreis `bounce_range` | 0 |

- Reihenfolge bei mehr Kandidaten als `max_targets`: nach Abstand zum Ursprung, nächste zuerst.
- Durchschlag verbraucht sich nur bei Treffern, nicht bei negierten Paaren (Schritt 2–3 der Pipeline).

### 7.5 Knockback

```
Verschiebung = knockback × (1 − knockback_resist) × Richtungseinheitsvektor
```

| Regel | Startwert |
|---|---|
| Umsetzung | Geschwindigkeitsimpuls über **0,12 s**, danach übernimmt die KI wieder |
| Richtung | Nahkampf/Fläche: vom Ursprung zum Ziel; Projektile: Flugrichtung; Stoß: entlang der Stoßachse |
| `knockback_resist` | `swarm` 0, `brute` 0,5, `charger` 0,3, `elite` 0,7, `boss`/`miniboss` 1,0 (immun) – Werte in den Gegnerdaten |
| Knockback-Budget | Pro Gegner höchstens **ein** Impuls je **0,25 s**; treffen mehrere gleichzeitig, gilt der stärkste. Verhindert Zittern und spart Rechenzeit. |
| Angriffsphasen | Gegner, deren Daten `knockback_immune_during_attack` setzen, ignorieren Knockback während einer Ankündigung (Entscheidung beim Gegnerdesign) |
| Hindernisse | Knockback endet an Hindernissen, kein Durchschieben |
| Gegen den Spieler | **nie** (entschieden – Kanon 8.6, DR C07: Gegner stoßen den Spieler nie zurück). Erlaubt sind nur **angekündigte Zugeffekte** mit höchstens **120 u/s** (60 % des Grundtempos, Feld `pull` in 12.4); die Bewegungseingabe bleibt wirksam. |

### 7.6 Stagger (Bosse und Regionswächter)

Kanon 8.6: Bosse werden nicht betäubt, sondern füllen eine Stagger-Leiste. Mechanik-ID **`stagger`** (Boss-Mechanik, kein Statuseffekt; bestätigt – Kanon 8.6, DR 3.2 K3). **Entschieden – DR C06:** Eskalation statt Sperre, Flag `staggerable` je Angriff, Punkteskala unten. Schwellen und Dauer stehen in `ENEMY_BOSS_DESIGN.md`.

| Regel | Startwert |
|---|---|
| Gilt für | `cc_category: boss` (`boss`, `miniboss`/Regionswächter) |
| `stagger_threshold` | pro Boss in den Gegnerdaten (ENEMY). **Skala:** Punkte wie unten; Bezugsgröße R1-Boss `bone_king` **600**, Regionswächter R1 300 (ENEMY-Startwerte, mit dieser Skala nachgerechnet) |
| Punktegewinn | Gegen Bosse wird `stun` **nicht gewürfelt**. Jeder Treffer einer Instanz, die `stun` in ihren `statuses` trägt, gibt stattdessen **`stagger_power × chance`** Punkte (Erwartungswert, keine Zufallsstreuung). Im Mittel entspricht das „jede Betäubung füllt die Leiste um `stagger_power`“ (Kanon 8.6). `freeze`, `slow` und andere Status geben **keine** Punkte (Kanon-Zielwert: ohne Betäubungsquelle nie Stagger). |
| `stagger_power` | Feld der Quelle (12.1). Standard **120**; Familienwerte `hammer` **200**, `shield` **280** (`WEAPON_SYSTEM.md` 5.8, 5.9). Kind-Instanzen ohne eigenes `stun` geben keine Punkte. |
| Auslösung | Leiste voll → **Stagger 2,0 s** (Dauer aus Gegnerdaten): Der Boss bricht seinen aktuellen Angriff ab, sofern dieser `staggerable` ist, und handelt nicht; er erleidet +15 % Schaden (Verwundbarkeit, 4.5). Laufende Ankündigungen verschwinden sofort. Während des Staggers gibt es keine Punkte. |
| Flag `staggerable` | je Angriff in den Gegnerdaten, Standard `true`; **`false`** bei Angriffen der Stufe `critical` und während Phasenwechseln. Füllt sich die Leiste während eines nicht staggerbaren Angriffs oder Phasenwechsels, bleibt sie voll und der Stagger beginnt direkt danach. (Ersetzt das frühere Flag `stagger_immune`.) |
| Eskalation | Nach jedem Stagger fällt die Leiste auf 0 und die Schwelle steigt um **×1,5** (`stagger_escalation`, Gegnerdaten). Die Eskalation bleibt über Phasenwechsel bestehen. **Keine Sperre** (frühere 8-s-Sperre entfällt). |
| Abbau | Nach **4 s** ohne Punktegewinn sinkt die Leiste um **5 %** der aktuellen Schwelle pro Sekunde. |
| Anzeige | Leiste unter der Bosslebensleiste (`UI_UX_GUIDELINES.md`); Event `combat:boss_staggered` |

**Nachweis Zielwert (Kanon 8.6: Build mit Betäubungsquelle staggert einen R1-Boss etwa alle 25–35 s)** – Annahme: 80 % der Angriffe treffen den Boss.

| Quelle | Punkte je Treffer | Takt | Punkte/s | 1. Stagger (600) | 2. Stagger (900) |
|---|---|---|---|---|---|
| `pyrrhen_forgehammer` Stufe 3 (`stun` 25 %, 200) | 50 | 1,8 s | 22,2 | 27 s | 41 s |
| `pyrrhen_forgehammer` Stufe 5 | 50 | 1,62 s | 24,7 | 24 s | 36 s |
| `pyrrhen_forgehammer` Stufe 5, Angriffstempo +25 % | 50 | 1,30 s | 30,9 | 19 s | 29 s |
| `ysmar_wardshield` Stufe 3 (`stun` 15 %, 280; ohne Konter) | 42 | 1,5 s | 22,4 | 27 s | 40 s |
| Build ohne `stun`-Quelle | 0 | – | 0 | nie | nie |

Mittel über die ersten beiden Stagger: 24–34 s – im Zielkorridor. Spezialisierte Waffen (`headstone_maul` `stun` 40 %, Evolution `mausoleum_maul` `stun` 60 %) staggern schneller (ca. 22 bzw. 14 s beim ersten Mal); die Eskalation verhindert Dauerkontrolle (Playtest). ENEMY rechnet die Schwellen späterer Regionen mit derselben Skala nach (Punkte/s des Referenz-Betäubungsbuilds der Region × ~27 s).

### 7.7 Projektile

| Feld | Bedeutung | Standard |
|---|---|---|
| `speed` | u/s | laut Daten |
| `range` | maximale Flugstrecke in u (Lebensdauer = Reichweite / Geschwindigkeit) | laut Daten |
| `radius` | Hitbox-Radius | 6–14 u |
| `pierce`, `bounce`, `bounce_range` | 7.4 | 0 |
| `homing` | Drehrate in °/s zum nächsten gültigen Ziel; 0 = gerade | 0 |
| `on_expire` | Kind-Baustein am Ende (z. B. Explosion) | – |
| `explode_on_hit` | Projektil löst beim ersten Treffer `on_expire` aus und verschwindet; der Treffer selbst verursacht dann keinen eigenen Schaden, sondern nur die Explosion | `false` |
| `blocked_by_obstacles` | Projektil endet an Hindernissen. **Entschieden – siehe DECISIONS Q20 (a):** Spielerprojektile fliegen durch Hindernisse, Gegnerprojektile werden blockiert (Hindernisse sind Deckung für den Spieler; Kanon 4.4 „Hindernisse blockieren Bewegung, nicht Sicht“). Abweichungen nur als dokumentierte Ausnahme in Gegnerdaten (z. B. Bossangriff, der über Hindernisse hinweg geworfen wird). | Spieler: `false`; Gegner: `true` |
| `destructible` | kann von Spielereffekten mit `destroys_projectiles` zerstört werden | Gegner: laut Daten; Bossangriffe meist `false` |

- **Tunneling-Schutz:** Ist `speed × Δt` größer als der Radius, wird der Weg in Teilschritten geprüft (Kapsel-Sweep).
- **Pooling:** Alle Projektile kommen aus Pools. Obergrenzen (Startwert): **400 Spielerprojektile**, **250 Gegnerprojektile** gleichzeitig. Ist ein Pool erschöpft, wird das älteste Spielerprojektil vorzeitig aufgelöst; Gegnerprojektile werden nie stillschweigend verworfen (Performance Engineer prüft das Limit).
- **Keine Sichtlinienprüfung für Spielereffekte** (Folge aus Q20 a): Zielsuche, Formabfragen, Ketten und Übersprünge des Spielers ignorieren Hindernisse. Das spart Kollisionsprüfungen; nur Gegnerprojektile werden gegen Hindernisse geprüft.
- **Zielerfassung beim Abschuss:** Ziel wird beim Abschuss bestimmt; stirbt es im Flug, fliegt das Projektil geradeaus weiter (mit `homing` sucht es ein neues Ziel).

### 7.8 Flächeneffekte

| Art | Baustein | Treffer | Standard-Tick |
|---|---|---|---|
| **Sofortfläche** | `aoe` | einmal pro Ziel (Registry) | – |
| **Zone** | `zone` | wiederholt, `rehit_interval` = Tick | 0,5 s |
| **Aura** | `aura` | wie Zone, folgt dem Träger | 0,5 s |
| **Strahl** | `beam` | wiederholt entlang einer Linie | 0,25 s |
| **Umlauf** | `orbit` | Objekte kreisen um den Träger; Wiedertreffer laut Daten | – |

- Der Schaden pro Tick ist ein vollwertiger Treffer (Krit möglich, Rüstung wirkt).
- Zonen und Auren lösen `on_hit`-Auslöser nur aus, wenn der Auslöser `allow_tick_sources: true` hat (Abschnitt 9).
- Darstellung: Spielerflächen sind halbtransparent und liegen **unter** gegnerischen Angriffsankündigungen (Ebenenregel, `ART_DIRECTION.md`).

### 7.9 Kontaktschaden

- Überlappen Spieler-Hurtbox und Gegner-Hitbox, verursacht der Gegner seinen `contact_damage` (Daten), sofern der Spieler nicht unverwundbar ist.
- Es gibt keinen eigenen Kontakt-Takt pro Gegner: Die **0,5 s Unverwundbarkeit** nach jedem Treffer begrenzt Kontaktschaden auf höchstens 2 Treffer pro Sekunde, unabhängig von der Gegnerzahl.
- Betäubte und erstarrte Gegner verursachen keinen Kontaktschaden.
- Während des Ausweichens kollidiert der Spieler nicht mit Gegnern (er gleitet durch sie hindurch).

### 7.10 Performance-Regeln

- Ein **Spatial Grid** (Zellgröße Startwert 64 u) wird einmal pro Frame mit allen aktiven Gegnern aktualisiert. Formabfragen, Nächster-Gegner-Suche, Kettensprünge und Übersprünge nutzen nur dieses Gitter.
- Projektile gegen Gegner: Physik-Overlap zwischen Gruppen **oder** Gitterabfrage, nie Schleife über alle Gegner pro Projektil.
- Zielsuche `nearest` wird pro Waffe höchstens beim Angriff berechnet, nicht jeden Frame.
- Schadensberechnung allokiert nichts; `DamageResult` ist ein wiederverwendetes Objekt.
- Statuseffekte ticken in einem zentralen System (ein Durchlauf pro Frame über aktive Statusträger), nicht über Timer pro Effekt.

---

## 8. Spielerverteidigung, Heilung, Tod

### 8.1 Rüstung und Schutz

- **Rüstung** (`armor`): Formel 4.6, Deckel 75 %. Quellen: Klassenwerte, Passive, Relikte, Schildwaffen (`equip_modifiers`, `WEAPON_SYSTEM.md`).
- **Schutz** (`damage_reduction`, Kampf-Modifikator, kein Attribut): additive Effekte wie die Eid-Aura des Paladins oder Blockhaltungen; Deckel 40 %; wirkt multiplikativ mit Rüstung (4.11).
- Es gibt keine Ausweichchance als Attribut. **Ausweichen** ist ausschließlich die aktive Aktion `dash`.

### 8.2 Unverwundbarkeit (I-Frames)

| Auslöser | Dauer | Quelle |
|---|---|---|
| Erlittener Treffer (auch negierter Treffer durch Schleier oder Block) | **0,5 s** | Kanon 8.4, 9.5 |
| Ausweichen (`dash`) | **0,25 s** ab Beginn | Kanon 9.5 |
| Wiederbelebung | **2,0 s** | Kanon 7.3 |
| Schließen eines pausierenden Dialogs (Level-up, Spezialisierung, Truhe, Altar, Lore-Tafel) und Fortsetzen nach Pause oder Auto-Pause | **0,5 s** Wiedereinstiegsschutz – **entschieden** (DECISIONS 4, COMBAT C4) | dieses Dokument |

- I-Frames verhindern Treffer, **nicht** DoT-Ticks, Lebenskosten und Verderbnis-Lebensentzug.
- Laufende I-Frames werden nicht verlängert, sondern auf den längeren Wert gesetzt (kein Stapeln).
- Gegner haben keine globalen I-Frames; Mehrfachtreffer werden über die Hit-Registry gesteuert.
- Darstellung: Die Spielfigur wird halbtransparent und pulsiert mit höchstens 8 Hz, Alpha nie unter 0,4 (kein Vollbild-Blitzen, Barrierefreiheit).

### 8.3 Ausweichen (`dash`)

**Entschieden – siehe DECISIONS Q6:** Ausweichen ist Kernmechanik mit **1 Ladung** und **3 s Abklingzeit**. Die übrigen Werte (Dauer, Strecke, I-Frames) legt dieses Dokument als Regel fest; sie sind Grundlage für alle Angriffsmuster in `ENEMY_BOSS_DESIGN.md`.

| Wert | Regel / Startwert |
|---|---|
| Ladungen | **1** (Q6) |
| Abklingzeit | **3,0 s** (Q6), beginnt mit dem Start des Dashs (Hollow Crown: ×2) |
| Dauer | 0,2 s (Bewegung mit 800 u/s) |
| Strecke | 160 u (Startwert; skaliert **nicht** mit `move_speed`) |
| Unverwundbarkeit | **0,25 s** ab Beginn (deckt die Dauer plus 0,05 s Nachlauf ab) |
| Richtung | Bewegungsrichtung; ohne Bewegung die Blickrichtung |
| Eingabepuffer | Ein Dash-Druck bis 0,15 s vor Ende der Abklingzeit wird gespeichert und sofort ausgeführt |

- **Folgen für Gegnerdesign:** Ein angekündigter Angriff ist fair, wenn er mit einem Dash (0,25 s I-Frames oder 160 u Strecke) **oder** durch Laufen (200 u/s) vermeidbar ist. Zwei Angriffe, die nur mit je einem Dash vermeidbar sind, liegen mindestens **3,0 s** auseinander (eine Ladung).
- Dash-I-Frames schützen nicht vor DoT-Ticks, Lebenskosten und Verderbnis-Lebensentzug (8.2).
- Während des Dashs keine Kollision mit Gegnern, aber mit Hindernissen.
- `on_dash`-Auslöser und Ausweicheffekte (`dash_effect`) starten zu Beginn des Dashs.
- Die Abklingzeit des Dashs wird **nicht** von `cooldown_reduction` verkürzt (kein Fähigkeitsslot). Änderungen nur über eigene Effekte mit Tag `on_dash` oder `movement`.
- Waffen greifen während des Dashs weiter an.

### 8.4 Heilung und Lebensraub

**Heilmultiplikator** (Kanon 8.3):
```
heal_eff = heal × max(0,25, Π (1 − Reduktion_j))
```
- Reduktionen: Verderbnisstufe 2/3/4 (−15 / −30 / −30 %), Shadowheart (−50 %), `rot` am Spieler (−50 %), Heilphiolen unter Bloodlust (−50 %), weitere laut Daten.
- **Ausnahme:** Regeln, die eine Heilquelle **ausdrücklich abschalten** (Bloodlust schaltet `health_regen` ab; Black Covenant 4 s keine Heilung), umgehen die 25-%-Untergrenze.
- Heilung über `max_health` verfällt. Es gibt keine Überheilung und keine Schilde aus Überheilung.

**Quellen:**

| Quelle | Regel |
|---|---|
| `health_regen` | wird in Schritten von 0,25 s gutgeschrieben (Bruchteile werden übertragen) |
| `life_steal` | `Heilung = life_steal × min(D, Leben des Ziels vor dem Treffer)` je Treffer; **nur Treffer**, keine DoT-Ticks, keine Lebenskosten; Deckel Attribut 3 % (Kanon) und **max. 4 % `max_health` pro Sekunde** aus Lebensraub (gleitendes 1-s-Fenster in Spielzeit; bestätigt – Kanon 8.3, DR 3.2 K6; skaliert mit `max_health`, entschieden – DECISIONS 4, C8) |
| Waffen- und Klasseneffekte | z. B. Heilung bei Treffern an blutenden Zielen (`WEAPON_SYSTEM.md`), Paladin-Treffer-Heilung (`CLASS_SYSTEM.md`); jeder solche Effekt braucht einen eigenen Sekunden-Deckel in seinen Daten |
| Pickups und Altäre | `heal_vial` 25 %, Widerstehen 20 %, Ersatzbelohnung 25 % |

- Heilzahlen werden zusammengefasst angezeigt (11.2).

### 8.5 Tod und Wiederbelebung

**Spieler:**
1. Sinkt `health` auf 0 oder darunter, prüft das System `revives`.
2. **`revives` > 0:** −1 Wiederbelebung, Leben auf **50 % `max_health`**, **2,0 s** Unverwundbarkeit, **Schockwelle**: Radius 350 u, Knockback 300 (ohne Schaden), alle zerstörbaren **und** nicht zerstörbaren gegnerischen Projektile im Radius werden aufgelöst (Fairness), Statuseffekte am Spieler werden entfernt. Event `combat:player_revived`.
3. **`revives` = 0:** Event `combat:player_died`, der Run endet als Niederlage (Kanon 7.3). Weitere Treffer im selben Frame werden ignoriert.
- **Was nicht tötet:** Blutmagie-Kosten und Lebenskosten von Waffen (senken auf 1), Black Covenant (kann nicht töten), Verderbnis-Lebensentzug über Zeit (Untergrenze 10 % max. Leben, `CORRUPTION_SYSTEM.md`).
- **Was tötet:** Treffer und DoT-Ticks von Gegnern.

**Gegner:**
- Leben ≤ 0 → Zustand `dying`: keine weiteren Treffer, keine Statusanwendung, kein Kontaktschaden. `on_kill` wird **genau einmal** ausgelöst, zugeordnet der Instanz bzw. dem Status, der den tödlichen Schaden verursachte.
- Überschüssiger Schaden (Overkill) verfällt. Er zählt für Lebensraub nicht (8.4).
- Übersprünge (`shock`, `taint`), Leichen und Beute folgen nach dem Tod.

---

## 9. Auslöser und Proc-Regeln

| Auslöser | Wann | Besonderheit |
|---|---|---|
| `on_hit` | Treffer mit Schaden > 0 | nicht bei DoT-Ticks; Zonen/Auren/Strahlen nur mit `allow_tick_sources: true` |
| `on_crit` | kritischer Treffer | – |
| `on_kill` | Gegnertod durch eine Spielerquelle | auch Statuseffekte, Zonen, Beschwörungen, Gefährten (Kanon 8.7) |
| `on_damaged` | Spieler erleidet einen Treffer (nach Negation, Schaden > 0) | nicht durch DoT, Lebenskosten, Verderbnisentzug |
| `on_dash` | Beginn des Ausweichens | – |
| `on_status_applied` | ein Status wurde erfolgreich angewendet | – |
| `on_level_up`, `timed` | laut Progression / Zeitgeber | keine Kampfpipeline |

**Regeln gegen Kettenreaktionen:**
1. **Auslöse-Tiefe:** Ein durch einen Auslöser erzeugter Effekt hat Tiefe +1. Effekte mit Tiefe ≥ **2** lösen keine weiteren Auslöser aus. Waffen, Fähigkeiten und Beschwörungen starten bei Tiefe 0.
2. **Echo** (Madness) und Zusatzinstanzen aus `amount` lösen kein weiteres Echo aus.
3. Jeder Auslöser-Effekt hat in seinen Daten entweder eine **Chance** < 1 oder eine **interne Abklingzeit** (`internal_cooldown`), sonst ist er ein Datenfehler. Ausnahme: `on_kill`-Effekte mit eigener Obergrenze pro Sekunde.
4. Pro Frame werden höchstens **64** Auslöser-Effekte erzeugt; der Rest verfällt (Schutz vor Lastspitzen, Debug-Warnung).

---

## 10. Schnittstelle zu den Pfadressourcen

Das Kampfsystem klassifiziert jeden Treffer und meldet ihn an das Ressourcensystem (Werte: Kanon 8.4). **Entschieden – Kanon 8.4 (Trefferklassen), DR C04, DR 3.2 K5:** Die Klasse richtet sich nach der **Quelle**, nicht nach dem Schaden.

| Klasse des Treffers | Quelle (Kanon 8.4) | Kampfgeist (Steel) | Mana (Arcane) | Resonanz (Union) |
|---|---|---|---|---|
| **physisch** | Treffer einer physischen Waffe; Treffer einer Technik mit `physical`-Schaden | +1 pro Waffentreffer (max. +8/s) | – | zählt als physisch für den 1,5-s-Wechsel (+4, max. +10/s) |
| **magisch** | Treffer einer magischen Waffe; **direkter** Treffer eines Zaubers (Projektil, Fläche, Kette, Strahl beim Auftreffen, Kegel, Umlauf); direkter Treffer eines Klassenmerkmals mit Schule | – | +1 pro **Waffen**treffer (max. +5/s) | zählt als magisch für den Wechsel |
| **hybrid** | Treffer einer Hybridwaffe | – | – | +2 (max. +6/s); zählt **nicht** für den Wechsel |
| **zählt nicht** | Ticks von Zonen, Auren, Strahlen und Statuseffekten; `radiant`-Treffer ohne Waffe (z. B. Ultimate); Pakteffekte (z. B. Aschespur) | – | – | – |

**Regeln:**
1. **Zusatzschaden ändert die Klasse nie.** Zusatzkomponenten (4.8), z. B. eine Verzauberung (`imbue`) auf einer Union-Waffe oder Stufe-4-Verderbnis, lassen die Klasse des Treffers unverändert: Ein verzauberter physischer Treffer bleibt physisch.
2. **Kind-Effekte erben die Klasse ihrer Wurzel** (Feld `hit_class` wird beim Erzeugen der Instanz gesetzt und an Kinder weitergegeben): Runendetonation einer Runenklinge = hybrid; Explosion einer Stabkugel = magisch; Splitter eines Zaubers = magisch. Ein Kind, das ein **Tick** ist (Zone, Aura, Strahl-Tick), zählt trotzdem nie.
3. Treffer von **Waffen-Beschwörungen** (`summoning_catalyst`) sind Waffentreffer der magischen Waffe. Treffer von Zauber-Beschwörungen zählen als direkte Zaubertreffer, Gefährten-Treffer als physisch, aber nicht als Waffentreffer für Kampfgeist (12.2 Regel 4).
4. Trefferklasse und Pfadfilter sind getrennt: Angriffe magischer und hybrider Waffen sind aktive Magie (Kanon 8.2.1, DR C18), aber keine Zauber.

- „Pro Waffentreffer“ heißt: pro getroffenem Ziel. Die Sekunden-Deckel des Kanons begrenzen Flächenwaffen.
- Erlittene Treffer (+3 Kampfgeist) und Kills (+1 Kampfgeist, Funke) meldet das Kampfsystem über `combat:player_damaged` und `combat:kill`.

---

## 11. Kampf-Feedback

Feedback ist von der Logik entkoppelt und hängt nur an Events (Skill `combat-system`). Visuelle Details: `ART_DIRECTION.md`; HUD und Optionen: `UI_UX_GUIDELINES.md`; Klang: `AUDIO_DESIGN.md`.

### 11.1 Trefferblitz

- Getroffene Gegner werden **60 ms** weiß getönt; höchstens einmal pro **100 ms** je Gegner.
- DoT-Ticks erzeugen keinen Trefferblitz, nur eine kleine Färbung in der Statusfarbe.
- Der Spieler bei erlittenem Treffer: roter Puls der Figur, leichter roter Bildrand (Vignette, max. 0,3 s), I-Frame-Pulsieren (8.2).
- Kein Hit-Stop bei normalen Treffern (300 Gegner). **Hit-Stop – entschieden (DECISIONS 4, C5):** **40 ms** Echtzeit, in denen der globale Zeitfaktor auf 0 steht (13.1), nur beim Tod eines Elites, Abgrundboten, Regionswächters oder Bosses; höchstens einmal je 0,5 s; abschaltbar (Option in `UI_UX_GUIDELINES.md`). Während des Hit-Stops laufen keine Kampf-Timer (I-Frames, Abklingzeiten, Status).

### 11.2 Schadenszahlen

| Regel | Startwert |
|---|---|
| Pool | max. **80** gleichzeitig; ist der Pool voll, ersetzt eine neue Zahl die älteste |
| Zusammenfassen | Treffer derselben Quelle auf dasselbe Ziel innerhalb von **0,15 s** erscheinen als eine Zahl |
| Größe | normal 1,0; Krit 1,4 mit Akzentfarbe; DoT-Ticks 0,75 |
| Farbe | je Schadensart (Tokens aus `ART_DIRECTION.md`); Zusatzkomponente `corruption` als kleiner violetter Zusatz |
| Spielerschaden | rot, nahe der Spielfigur, immer sichtbar (Vorrang vor Spielerschadenszahlen) |
| Heilung | grün, zusammengefasst pro 0,5 s |
| Optionen | Aus / Nur Krits und Spielerschaden / Alle / Zusammengefasst (Standard) |

### 11.3 Bildschirmwackeln (Screenshake)

| Regel | Startwert |
|---|---|
| Modell | „Trauma“ 0–1, Wackeln = Trauma², klingt mit 1,5/s ab |
| Erlittener Treffer | +0,25 Trauma, skaliert mit dem Anteil verlorenen Lebens (max. +0,5) |
| Angekündigte Boss-Großangriffe | laut Gegnerdaten (max. +0,6) |
| Spielerwaffen | nur Waffen mit `shake_class: heavy` (Hämmer, Großschwerter, ausgewählte Evolutionen), nur wenn mindestens ein Ziel getroffen wurde, max. +0,1, höchstens alle 0,3 s pro Waffe |
| Nie | bei Krits, Kills, DoT-Ticks, normalen Treffern, Statuseffekten |
| Obergrenze | max. 8 u Ausschlag (Kameraversatz in Welteinheiten, < 3 Art-Pixel) |
| Option | Stärke 0–100 % (Standard **70 %** – entschieden, DECISIONS 4, C7; Playtest); bei 0 % entfällt das Wackeln vollständig |
| Ankündigungen | Nach Kanon 8.6 (DR C24) hat jede akustische Warnung ein visuelles Gegenstück; Bildschirmwackeln allein ist nie die einzige Ankündigung. |

### 11.4 Ton (Richtung)

- Trefferklänge werden pro Waffe referenziert (`sfx_key`) und begrenzt: max. 6 gleichzeitige Trefferklänge derselben Art, Lautstärke nach Trefferzahl gedämpft.
- Warnklänge von Gegnern haben Vorrang vor allen Spieler-Trefferklängen (`AUDIO_DESIGN.md`).

---

## 12. Gemeinsame Effekt-Bausteine (Datenmodell)

Waffen (`WEAPON_SYSTEM.md`), Zauber und Techniken (`MAGIC_SYSTEM.md`), Klasseneffekte (`CLASS_SYSTEM.md`), Relikte (`PROGRESSION_SYSTEM.md`) und Verderbnis-Effekte (`CORRUPTION_SYSTEM.md`) bauen ihre Wirkung aus **denselben Bausteinen**. Das Datenschema und die Typen legt `TECHNICAL_ARCHITECTURE.md` fest; hier stehen die fachlich nötigen Felder. Änderungen an Bausteinen werden vorab über den Project Director mit dem Magic & Ability Specialist abgestimmt.

### 12.1 Gemeinsame Felder aller Bausteine

| Feld | Bedeutung |
|---|---|
| `kind` | Bausteinart (12.2) |
| `effect_id` | eindeutige ID des Bausteins innerhalb des Besitzers (Registry, „gleiche Zonen stapeln nicht“) |
| `tags` | Tags nach Kanon 8.11 (Pfad, Objektart, Waffenkategorie/-familie, Schadensart, Schule, Form, Thema). Die Instanz erbt die Tags ihres Besitzers. Tags beschreiben nur, was der Baustein **ist** (Kanon 8.11, DR C09). |
| `synergy_tags` | Bezüge auf andere Objekte (z. B. „stärkt Zauber“); lösen keine Pfadfilter und keine aktive Magie aus (Kanon 8.11) |
| `school` | Magieschule oder leer. **Gesetzt → aktive Magie** (Kanon 8.2.1) |
| `hit_class` | `physical` \| `magical` \| `hybrid` \| `none` – Trefferklasse für Pfadressourcen (10); wird aus der Quelle abgeleitet und an Kinder vererbt, nie aus dem Schaden |
| `damage` | `{ base, components: [{ type, share }] }` oder leer |
| `instance_factor` | `I` (4.2), Standard 1,0 |
| `statuses` | Liste `{ id, chance }` |
| `knockback` | Kraft in u (nur gegen Gegner; Gegner stoßen den Spieler nie zurück, 7.5) |
| `pull` | Zug zu einem Punkt: `{ strength (u/s), to: center \| source, duration }`; Gegner: wirkt mit `(1 − knockback_resist)`, Bosse immun; gegen den Spieler nur angekündigt und ≤ 120 u/s (Kanon 8.6) – **neu, DR C02** |
| `stagger_power` | Stagger-Punkte je Treffer gegen Bosse = `stagger_power × stun-Chance` (7.6); Standard **120**, nur wirksam, wenn `statuses` ein `stun` enthält |
| `crit_chance_bonus`, `crit_damage_bonus` | Quellenboni (4.4) |
| `targeting` | Waffen und Fähigkeiten: `nearest` \| `facing` \| `cursor` \| `random` \| `around` (Kanon 2.3). **Nur Fähigkeiten** zusätzlich (entschieden – Kanon 2.3, DR C02, MAGIC K9): `densest` (Punkt bzw. Ziel mit den meisten Gegnern im Umkreis `cluster_radius`, Standard 120 u, innerhalb `acquire_range`; Abfrage im Spatial Grid beim Auslösen), `most_status` (Gegner mit den meisten Stapeln von `status_id` in `acquire_range`; Gleichstand → nächster), `self` (am Spieler, ohne Richtung). Dazu `acquire_range`, `no_target` (`hold` \| `fire_facing`) und optional `target_priority` (12.5) |
| `rehit_interval`, `shared_registry_id` | 7.3 |
| `max_targets`, `pierce`, `bounce`, `bounce_range` | 7.4 |
| `scaling` | welche Attribute wirken: `area`, `duration`, `amount`, `projectile_speed`, `attack_speed` (Waffen) bzw. `cooldown_reduction` (Fähigkeiten) |
| `amount_mode`, `amount_efficiency` | Verhalten zusätzlicher Instanzen (5) |
| `triggers_on_hit`, `allow_tick_sources` | Proc-Regeln (9) |
| `children` | Liste `{ trigger: on_hit \| on_kill \| on_expire \| on_crit \| delay, delay?, block }` – verschachtelte Bausteine, max. Tiefe 3 |
| `telegraph` | nur Gegner: Ankündigungsdauer, Form, Farbe (Gegnerdesign) |
| `vfx_key`, `sfx_key`, `shake_class` | Feedback (11) |

### 12.2 Bausteinarten

| `kind` | Form-Tag (Kanon 8.11) | Zusätzliche Felder | Typische Nutzer |
|---|---|---|---|
| `melee` | `melee` | `shape` (`arc`, `thrust`, `spin`, `circle`), Maße, `impact_delay`, `active_time`, `alternate_sides` | physische und hybride Waffen, Techniken |
| `projectile` | `projectile` | `speed`, `range`, `radius`, `homing`, `spread_angle`, `explode_on_hit`, `blocked_by_obstacles`, `destructible`, `on_expire` | Bögen, Armbrüste, Stäbe, Zauberstäbe, Zauber |
| `aoe` | `aoe` | `shape` (`circle`, `ring`), `radius`, `inner_radius`, `offset`, `delay` | Explosionen, Hammerschläge, Schockwellen |
| `zone` | `zone` | `radius` oder `line`, `lifetime`, `tick_interval`, `stacks_with_self`, `follows` (keiner), optional `blocks_enemies` (Wall, 12.4) | Brandflächen, Aschespur, Runenfelder, Wälle |
| `aura` | `aura` | `radius`, `tick_interval`, `follows: owner`, optional `buff` für Verbündete | Eid-Aura (Tags `oath`/`technique`), Zauberauren |
| `chain` | `chain` | `jumps`, `jump_range`, `falloff` (Faktor je Sprung), `no_repeat: true`; **gehaltene Kette (neu):** `duration` (0 = sofort; > 0 = Verbindung bleibt bestehen), `tick_interval` (Treffer je Glied, Standard 0,25 s), `break_range` (u; entfernt sich ein Glied weiter als dieser Abstand vom vorherigen, reißt die Kette ab dort; Standard `jump_range` × 1,5) | Kettenblitz, Krähenpfeil-Abpraller, Fessel- und Seelenketten |
| `cone` | `cone` | `range`, `angle`, `duration` (0 = sofort; > 0 = kanalisiert mit Tick) | Feueratem, Schildstoß |
| `beam` | `beam` | `length`, `width`, `duration`, `tick_interval`, `follows_aim` | Strahlzauber |
| `orbit` | `orbit` | `count`, `orbit_radius`, `period`, `object_radius`, `rehit_interval`, `fire_child` (optional: Objekt feuert ab) | Arkane Foki, Zauber |
| `ally` | – (Objektart-Tag `summon` oder `companion`) | `ally_type` (`summon` \| `companion`), `lifetime`, `max_active`, `move_speed`, `attack` (Kind-Baustein), `attack_interval`, `targetable`, `aggro_weight` (nur bei `targetable: true`; Zielmodell `ENEMY_BOSS_DESIGN.md` 9, DR C10), `health` (falls angreifbar) | Beschwörungskatalysatoren, Nekromantie, Hund des Hunters |
| `trap` | `trap`, bei Runen zusätzlich `rune` | `arm_time`, `trigger_radius`, `lifetime`, `max_active`, `detonate` (Kind-Baustein), `detonate_on_timeout` | Runenklingen, Runenmagier, Fallen des Hunters |
| `dash_effect` | `dash_effect` | `at` (`start` \| `path` \| `end`), Kind-Baustein | Ausweich-Upgrades |
| `buff` | `buff` (Kanon 8.11) | `target` (`self` \| `allies_in_radius`), `modifiers` (Attribut oder Kampf-Modifikator mit `bonus_group`), `duration`, `stack_rule`, `max_stacks`, `player_state` (ID des angezeigten Spielerzustands, Kanon 8.7). **Buff-Modifikatoren (DR C02, 12.4):** `negate_charges`, `block_cone`, `parry_window`, `life_floor`, `untargetable`, `dash_lock` | Klassenfähigkeiten, Techniken, Zauber, Pakt-Nachteile |
| `barrier` | Thema-Tag `defense` | `amount` (fix oder Anteil `max_health`), `duration`, `stack_rule` (`refresh` \| `add`), `max_amount`, `on_break` (Kind-Baustein, optional) – **neu, DR C02** (12.4) | Seelenwall, Schutzzauber, Relikte |
| `imbue` | `imbue` (Kanon 8.11) | `affects` (`physical_weapon`, `hybrid_weapon`), `charges`, `duration`, `add_component { type, share }`, `statuses`, `replace: true` – **neu, DR C02** (12.4) | Union-Verzauberung (`MAGIC_SYSTEM.md` 12.2) |
| `heal` | Thema-Tag `heal` | `amount` (fix oder Anteil `max_health`), `per_second_cap` | Treffer-Heilung, Paladin |
| `apply_status` | `dot` bei DoTs | Status direkt ohne Schaden | Flüche, Markierungen |
| `resource` | Thema-Tag `resource` | Pfadressource ändern (z. B. Blutklinge kostet Leben) | Waffen- und Zauberkosten |

**Regeln:**
1. Ein Baustein mit gesetzter `school` oder Tag `spell` oder `kind: ally` mit `ally_type: summon` ist **aktive Magie** und wird Steel-Klassen nie angeboten (Kanon 8.2.1). Die Datenvalidierung prüft Pfad, Schule und Statuseffekte gegeneinander.
2. `companion` ist **keine** Beschwörung und nur für Steel erlaubt (Kanon 8.2.2, 8.7).
3. Kind-Bausteine erben Tags, `school`, Boni und Auslöse-Tiefe ihres Elternbausteins.
4. Beschwörungen und Gefährten nutzen die **aktuellen** Werte ihres Besitzers (Bonusgruppen, Krit), nicht einen Snapshot. Ihre Treffer zählen als Treffer des Besitzers für Lebensraub, aber **nicht** als Waffentreffer für Pfadressourcen, außer sie stammen aus einer Waffe (Beschwörungskatalysator).
5. **Namensregel (entschieden – Kanon 8.17/8.18-2, DR C02):** Verbindlich sind die `kind`-Namen dieser Tabelle. Andere Dokumente bilden ihre Arbeitsnamen so ab:

| Arbeitsname (MAGIC, CLASS) | Verbindlicher Baustein |
|---|---|
| `rune` | `kind: trap` mit Form-Tag `rune` |
| `summon` | `kind: ally` mit `ally_type: summon` |
| `knockback` | Feld `knockback` an einem Schadensbaustein (keine eigene Art) |
| `pull` | Feld `pull` an einem Baustein (z. B. `zone` oder `aoe`), keine eigene Art |
| Barriere, Absorption | `kind: barrier` |
| Verzauberung | `kind: imbue` |
| gerichteter Block, Parade, Negation durch Umlauf-Runen, Lebensuntergrenze, „nicht angreifbar“ | `kind: buff` mit Modifikator `block_cone`, `parry_window`, `negate_charges`, `life_floor`, `untargetable` |
| Wall | `kind: zone` mit `blocks_enemies` |
| „Zielverlust“ | Feld `causes_target_lost` (12.4); Verhalten im Zielmodell `ENEMY_BOSS_DESIGN.md` 9 |
| Selbstverstärkung | `kind: buff` (Form-Tag `buff`) |
| gehaltene Kette, Fessel | `kind: chain` mit `duration`, `tick_interval`, `break_range` |
| Ausweichsperre | `kind: buff` mit Modifikator `dash_lock` (nur Verderbnis-Nachteile) |

6. Neue Arten oder Felder ergänzt nur dieses Dokument nach Abstimmung mit dem Magic & Ability Specialist (Kanon 8.17).

### 12.3 Beispiel (fachliche Darstellung, kein Code)

Raureifstab (`rimefrost_staff`), Stufe 1 (Werte: `WEAPON_SYSTEM.md`):

```
kind: projectile
effect_id: rimefrost_orb
tags: [arcane, weapon, magic_weapon, staff, frost, elemental, elemental_magic, projectile]
school: elemental_magic
targeting: { mode: nearest, acquire_range: 520, no_target: hold }
speed: 450, range: 480, radius: 12, explode_on_hit: true
on_expire:
  kind: aoe, shape: circle, radius: 70
  damage: { base: 22, components: [{ type: frost, share: 1.0 }] }
  statuses: [{ id: chill, chance: 1.0 }]
  children:
    - trigger: delay 0
      block: kind: projectile, count: 4, spread_angle: 360, speed: 500, range: 160,
             instance_factor: 0.30, damage: inherit, shared_registry_id: rimefrost_shards
```

### 12.4 Schutz-, Kontroll- und Verzauberungsbausteine (neu, DR C02)

**Entschieden – DR C02, Kanon 8.18-2.** Ergänzt für die Annahmen MAGIC A1, A4, A6, A10 und CLASS A-C2, A-C3; Abstimmung mit dem Magic & Ability Specialist über diese Namensliste (Kanon 8.17). Alle Werte sind Startwerte in den Daten des jeweiligen Effekts.

**Großangriffe:** Angriffe der Ankündigungsstufe `critical` (`ENEMY_BOSS_DESIGN.md`) und Treffer mit mindestens 25 % `max_health` des Spielers werden von `negate_charges`, `parry_window` und `block_cone` **nie vollständig negiert**. Stattdessen gilt eine **Teilnegation**: Schaden × (1 − `major_reduction`), Standard 0,5, danach normale I-Frames (CLASS A-C4). Dash-I-Frames, Wiederbelebungsschutz und `untargetable` sind davon nicht betroffen.

| Baustein / Modifikator | Felder | Regeln |
|---|---|---|
| `barrier` (Art) | `amount` (fix oder Anteil `max_health`), `duration`, `stack_rule` (`refresh` = höherer Wert ersetzt, Dauer neu; `add` = Werte addieren bis `max_amount`), `on_break` | Absorbiert Schaden von **Treffern** gegen den Spieler nach der Formel 4.11 (also nach Rüstung und Schutz; Pipeline-Schritt 6a). **Nicht** gegen DoT-Ticks, Lebenskosten, Verderbnis-Entzug. Ein vollständig absorbierter Treffer startet die 0,5-s-I-Frames, löst aber kein `on_damaged` aus und gibt keinen Kampfgeist (Event `combat:player_negated`, Grund `barrier`); bei Teilabsorption geht der Rest normal aufs Leben. Ein gemeinsamer Barrierenpool je Spieler, Deckel **50 % `max_health`**. Keine Heilung: Heilmultiplikator und Heilungssperren wirken nicht. Anzeige als Schicht über der Lebensleiste (UI). |
| `negate_charges` (Buff) | `charges`, `duration`, `visual` (z. B. Umlauf-Runen) | Jede Ladung negiert einen Treffer vollständig (Pipeline-Schritt 5): Projektil verbraucht, 0,5 s I-Frames, Event `combat:player_negated` (Grund `negate`). Großangriffe: Teilnegation (oben), verbraucht ebenfalls eine Ladung. Nicht gegen DoT-Ticks. |
| `block_cone` (Buff) | `angle`, `direction` (`facing` \| `movement`), `damage_reduction`, `negates_projectiles` | Treffer, deren Quelle (bei Projektilen: Flugrichtung) im Kegel liegt, erhalten zusätzlich `damage_reduction`; sie zählt zum Schutz `DR_p` mit Gesamtdeckel **40 %** (4.11). Mit `negates_projectiles: true` werden Projektile aus dem Kegel vollständig negiert (Schritt 5). |
| `parry_window` (Buff) | `window` (s), `counter` (Kind-Baustein), `charges` (Standard 1), `internal_cooldown` | Der erste Treffer im Fenster wird negiert (Schritt 5), 0,5 s I-Frames, danach löst das Konter-Kind aus (Auslöse-Tiefe +1, 9). Großangriffe: Teilnegation, Konter löst trotzdem aus. |
| `life_floor` (Buff) | `min_health` (Standard 1), `duration` | Treffer und DoT-Ticks senken das Leben nicht unter `min_health`; überschüssiger Schaden verfällt. Verbraucht keine Wiederbelebung. Datentest warnt bei `duration` > 6 s. |
| `untargetable` (Buff) | `duration` | Der Spieler ist für Gegner kein Ziel: Gegnertreffer werden in Pipeline-Schritt 2 verworfen, Gegnerprojektile fliegen durch, kein Kontaktschaden. DoT-Ticks laufen weiter. Gegner verhalten sich nach dem Zielmodell (`ENEMY_BOSS_DESIGN.md` 9). Höchstens **1,5 s** je Auslösung (Sprünge, z. B. Drachensturz). |
| `dash_lock` (Buff, Nachteil am Spieler) | `duration`, `telegraph` (Pflicht: Vorwarnzeit ≥ 0,5 s), `player_state` | Sperrt das Ausweichen (`dash`) für `duration`; Eingaben werden mit sichtbarer Rückmeldung verworfen, die Dash-Abklingzeit läuft weiter. Nur aus **Verderbnis-Nachteilen** (z. B. Madness-Alternative `madness_no_mirror`, Black Covenant; `CORRUPTION_SYSTEM.md`), nie aus Gegnerangriffen. Angekündigt und am HUD sichtbar (Kanon 8.6: Kontrollverlust nur als angekündigter Verderbnis-Nachteil). **Deckel: höchstens 3 s je Auslösung** (entschieden – project-director), mindestens 6 s Abstand zwischen zwei Sperren. Die Madness-Alternative nutzt eine 3-s-Sperre innerhalb einer 4-s-Wahnphase (Werte und Takt: `CORRUPTION_SYSTEM.md` 6). |
| `causes_target_lost` (Feld an `buff`) | `duration` | Normale Gegner, die den Spieler als Ziel haben, wechseln in den Zustand `target_lost` (zur letzten bekannten Position, ENEMY 9, DR C10). Elites, Abgrundbote, Regionswächter und Bosse sind nicht betroffen. |
| `blocks_enemies` (Feld an `zone`) | `categories` (Standard `[normal]`, höchstens `[normal, elite]`), `length` bzw. `radius`, `lifetime`, `blocks_enemy_projectiles` (Standard `false`) | Wall: Gegner der genannten Kategorien können die Zone nicht durchqueren; `miniboss` und `boss` nie. Spieler, Verbündete und Spielerprojektile passieren frei. Gegner, die beim Entstehen in der Zone stehen, werden ohne Schaden zur nächsten Seite geschoben. Startwerte: Länge ≤ 400 u, `lifetime` ≤ 6 s, höchstens 3 Wälle gleichzeitig (Performance). Ein Wall darf den Spieler nie einschließen. |
| `imbue` (Art) | `affects` (`physical_weapon`, `hybrid_weapon`), `charges` (Standard 3), `duration` (Standard 3 s), `add_component { type, share }` (Standard 0,20), `statuses` (Standard: Status des Zaubers, 0,35), `replace: true` | Verzauberung (Werte: `MAGIC_SYSTEM.md` 12.2). **Ladungen zählen Angriffsinstanzen:** Jede Angriffsinstanz einer betroffenen Waffe (ein Hieb, ein Stoß, ein Geschoss, ein Schlag), die mindestens ein Ziel trifft, verbraucht genau eine Ladung, gleich wie viele Ziele sie trifft; alle Treffer dieser Instanz sind verzaubert. „Die nächsten 3 Waffentreffer“ in `MAGIC_SYSTEM.md` 12.2 bedeutet damit **3 treffende Angriffsinstanzen**. Zusatzinstanzen aus `amount` und Kind-Instanzen gehören zur Instanz ihres Hauptangriffs und verbrauchen keine eigene Ladung. Zusatzschaden als Zusatzkomponente (4.8), kein eigener Treffer. Verzauberte Treffer tragen zusätzlich Schul-Tag und Schadensart (für tag-gebundene Boni), nie `spell` (Boni auf Zauber wirken nicht). **Die Trefferklasse bleibt die der Waffe** (10). Nur eine Verzauberung gleichzeitig; eine neue ersetzt die alte. |

### 12.5 Zielvorrang (`target_priority`, neu, DR C01)

Allgemeiner Parameter von `targeting` für Waffen und Fähigkeiten (keine neue Zielverhaltens-ID, CLASS A-W4). Klassenmerkmale dürfen ihn auf Waffen setzen (`WEAPON_SYSTEM.md` 10.1).

| Feld | Werte | Wirkung |
|---|---|---|
| `target_priority.rule` | `none` (Standard) \| `marked` (Ziel mit `mark`) \| `class_target` (Ziel einer Klassenmarkierung, z. B. Herausforderung des Duelist) \| `highest_health` \| `lowest_health_ratio` \| `elite_first` \| `status` (mit `status_id`) | Unter allen Kandidaten in Reichweite wird zuerst ein Ziel gewählt, das die Regel erfüllt; gibt es keines, gilt das normale Zielverhalten. |
| `target_priority.range` | u, Standard = `acquire_range` | Suchradius für Vorrangziele |

- Bei `nearest`, `random` und `cursor` mit Auto-Zielen wählt die Regel das Ziel. Bei `facing` und `cursor` ohne Auto-Zielen richtet sich ein Angriff auf ein Vorrangziel aus, wenn eines in `range` liegt, sonst in die Blickrichtung.
- Die Auswahl läuft einmal beim Angriff über das Spatial Grid (7.10), nicht jeden Frame.

---

## 13. Zufall und Determinismus

- Alle Zufallswürfe des Kampfes (Krit, Statuschance, Chaos-Auswahl, `random`-Zielwahl, Echo) nutzen einen **eigenen, geseedeten Zufallsstrom** `combat_rng` (Seed aus dem Run-Seed, Umsetzung: `TECHNICAL_ARCHITECTURE.md`).
- Die Schadensfunktion erhält den Wurf als Eingabe (oder einen RNG-Parameter), nie `Math.random()`.
- Reihenfolge der Würfe pro Treffer ist fest: Krit → Statuseffekte in Datenreihenfolge → Auslöser-Chancen. So sind Tests und Wiederholungen reproduzierbar.

### 13.1 Globaler Zeitfaktor (entschieden – DECISIONS Q22)

- Das Kampfsystem liest die Zeit **nur** aus der zentralen Zeitquelle der Spiellogik (`TECHNICAL_ARCHITECTURE.md`): `dt_game = dt_real × time_scale`.
- **In skalierter Spielzeit laufen alle Kampf-Timer:** Abklingzeiten von Waffen, Fähigkeiten und Dash, I-Frames und Wiedereinstiegsschutz, Dauer und Ticks von Statuseffekten, Lebensdauer von Zonen, Fallen, Barrieren und Buffs, Projektilbewegung, Knockback- und Zug-Impulse, Stagger-Dauer und -Abbau, gleitende Fenster (Lebensraub je Sekunde, Ressourcen-Deckel je Sekunde, `internal_cooldown`, Proc-Obergrenzen) und Feedback in der Spielwelt (Trefferblitz, Schadenszahlen, Bildschirmwackeln). Kein Kampfcode nutzt eigene Timer, `setTimeout` oder Echtzeit.
- **In Echtzeit** läuft nur die Dauer des Hit-Stops (11.1), der selbst `time_scale` = 0 setzt.
- In der ersten spielbaren Version gibt es **keine Option „Spieltempo“** (Q22); `time_scale` ist 1,0, außer in Pause und Hit-Stop (0). Alle Balancing-Werte gelten für 1,0.
- Test: Ein Kampfablauf mit `time_scale` 0,5 und doppelter Laufzeit liefert dieselben Ereignisse wie mit 1,0.

---

## 14. Events (Vorschlag)

Endgültige Namen und Nutzlasten legt `TECHNICAL_ARCHITECTURE.md` fest. Fachlich benötigt:

| Event | Nutzlast (fachlich) | Hauptabnehmer |
|---|---|---|
| `combat:hit` | Quelle, Ziel, Schaden je Komponente, Krit, Position, Waffe/Fähigkeit | Feedback, Ressourcen, Statistik |
| `combat:dot_tick` | Ziel, Status, Schaden | Feedback, Statistik |
| `combat:kill` | Ziel-ID, Rolle, Position, tödliche Quelle, aktive Status | Progression (Essenz), Ressourcen, Funke, Leichen, Seelen |
| `combat:status_applied` / `combat:status_expired` | Ziel, Status, Stapel | Feedback, Auslöser |
| `combat:player_damaged` | Schaden, Quelle, verbleibendes Leben | HUD, Audio, Kampfgeist |
| `combat:player_healed` | Menge, Quelle | HUD |
| `combat:player_negated` | Grund (I-Frames, Schleier, Block, `negate`, `parry`, `barrier`) | HUD, Audio |
| `combat:player_barrier_changed` | Barrierenwert, Maximum | HUD |
| `combat:player_revived` | verbleibende Wiederbelebungen | HUD, Audio |
| `combat:player_died` | Statistik | Run-Ende |
| `combat:boss_staggered` | Boss-ID, Dauer | HUD, Audio, Gegner-KI |

Events an React werden gebündelt (z. B. HUD-Leben max. 20×/s), nicht pro Treffer.

---

## 15. Testkriterien

Für den QA & Test Engineer und eigene Unit-Tests (reine Funktionen, Skill `testing-strategy`):

**Schadensformel**
- Rüstung 0 → keine Reduktion; Rüstung 100 → 50 %; Rüstung 10 000 → genau 75 % (Deckel).
- `armor_break` 5 Stapel halbiert die effektive Rüstung; 6. Anwendung erhöht nicht weiter.
- Resistenz an den Grenzen: −0,50, +0,75 (normal), +0,50 (Boss), `radiant` max. +0,25; Werte außerhalb werden begrenzt.
- Krit: Chance 0 → nie, Chance ≥ 1 → immer; `crit_damage` über 4,0 wird auf 4,0 begrenzt; `mark` +0,15 wirkt.
- Gruppen: Addition innerhalb, Multiplikation zwischen Gruppen; Verderbnis-Gruppe gedeckelt bei +1,00 und Untergrenze −0,50; bedingte Gruppe bei +1,50.
- Hybridtreffer: Komponenten getrennt durch Resistenz; tag-gebundene Boni nur auf passende Komponente.
- Zusatzkomponente Stufe 4: +10 % `corruption`, nicht auf DoT-Ticks.
- Rundung: x,5 rundet auf; Mindestschaden 1; DoT-Übertrag summiert sich korrekt über viele Ticks (Summe der angezeigten Ticks = gerundete Gesamtsumme ± 1).
- Alle Rechenbeispiele aus 4.12 als Testfälle.

**Spielerverteidigung**
- Gleichzeitige Treffer im selben Frame → nur der stärkste wirkt.
- I-Frames: 0,5 s nach Treffer, 0,25 s beim Dash, 2,0 s nach Wiederbelebung; DoT-Ticks ignorieren I-Frames.
- Gesamtminderung nie über 85 %; Spieler-Verwundbarkeit nie über +30 %.
- Heilmultiplikator nie unter 25 %, außer bei abgeschalteter Quelle.
- Lebensraub: max. 3 %, max. 4 % `max_health`/s, kein Lebensraub aus Overkill oder DoT.
- Lebenskosten und Verderbnisentzug töten nie; Wiederbelebung bei `revives` > 0 mit 50 % Leben.
- Stillstand-Test (4.12, Beispiel 7) als Simulation.
- Dash: 1 Ladung, Abklingzeit 3,0 s ab Dashbeginn, Eingabepuffer 0,15 s; I-Frames 0,25 s (Q6).
- Barriere: absorbiert nur Treffer, nach Rüstung und Schutz; Pool nie über 50 % `max_health`; voll absorbierter Treffer startet I-Frames ohne `on_damaged`.
- `block_cone`: Schutz nur für Treffer aus dem Kegel, Gesamtschutz nie über 40 %.
- Großangriffe (`critical` oder ≥ 25 % `max_health`) werden von Ladung, Parade und Block nur um 50 % gemindert.
- `life_floor`: Leben sinkt durch Treffer und DoT nie unter `min_health`; `untargetable`: keine Gegnertreffer, DoT-Ticks laufen.
- Gegner stoßen den Spieler nie zurück; Zug gegen den Spieler ≤ 120 u/s.

**Stagger**
- Punkte je Treffer = `stagger_power × stun-Chance`; Quellen ohne `stun` geben 0.
- Nachweis-Tabelle 7.6 als Simulation: `pyrrhen_forgehammer` Stufe 3 staggert `bone_king` (600) nach 27 s ± 2 s.
- Eskalation ×1,5 je Stagger; keine Sperre; Abbau erst nach 4 s ohne Punkte; Angriffe mit `staggerable: false` werden nicht abgebrochen, Stagger folgt direkt danach.

**Trefferklassen und Zeit**
- Verzauberter physischer Treffer bleibt physisch; Kind-Instanzen erben `hit_class`; Ticks zählen nie (10).
- Chaos-ausgelöster `burn` tickt als `chaos` und wird mit der `chaos`-Resistenz gerechnet (6.1 Regel 8).
- `time_scale` 0,5 bei doppelter Laufzeit liefert identische Kampfereignisse; Hit-Stop hält alle Kampf-Timer an (13.1).
- Spielerprojektile ignorieren Hindernisse, Gegnerprojektile enden daran (Q20).

**Statuseffekte**
- Stapelregeln `refresh`, `stack`, `ignore` inkl. Ersetzen des schwächsten Stapels.
- `chill` 5 Stapel → `freeze`; Bosse erhalten −30 % Tempo statt `freeze`; Immunitätsfenster.
- Kontrolle nach Rang (6.2): Elite `slow` −22,5 %, `chill` −7,5 %/Stapel, `stun`/`freeze`/`fear` halbe Dauer; Boss `slow` −15 %, `chill` −5 %/Stapel, kein `stun`, kein `fear`.
- Spieler: nie `stun`/`freeze`/`fear`; `chill` max. −40 %; Gesamt-Verlangsamung max. −50 %.
- Gegner-Verlangsamung max. −70 %.
- `shock`- und `taint`-Übersprung: genau ein Übersprung pro Tod, Radius eingehalten.
- Pfadfilter: Steel-Daten enthalten keine verbotenen Status (Datenvalidierung).

**Treffer**
- Hit-Registry: Einmal-Instanz trifft ein Ziel nie zweimal; Wiedertreffer frühestens nach `rehit_interval`.
- Durchschlag: `pierce` 0 trifft genau ein Ziel; −1 unbegrenzt.
- `max_targets` wird eingehalten, nächste Ziele zuerst.
- Gleiche Zonen stapeln nicht.
- Knockback-Budget: ein Impuls je 0,25 s; Bosse immun.
- Auslöse-Tiefe ≥ 2 löst nichts aus; Echo löst kein Echo aus.
- Deterministischer Seed → identische Ergebnisse bei identischer Eingabe.

**Performance (mit Performance Engineer)**
- 300 Gegner, 400 Spielerprojektile, 80 Schadenszahlen: 60 FPS auf dem Referenzlaptop.
- Keine Allokation pro Frame in Schadensberechnung, Registry und Status-Ticks.

---

## 16. Annahmen über andere Systeme

| System | Annahme |
|---|---|
| `ENEMY_BOSS_DESIGN.md` | Gegnerdaten enthalten: `max_health`, `armor` (Standard 0, wirkt gegen alle Schadensarten – Q20 b), `resistances` je Schadensart, `knockback_resist`, `cc_category`, `contact_damage`, Hitbox-Radien, bei Bossen `stagger_threshold`, `stagger_escalation` (×1,5) und Flag `staggerable` je Angriff (statt `stagger_immune`, DR C06), `knockback_immune_during_attack`, Potenzen für Statuseffekte gegen den Spieler (`dot_damage`), `destructible` für Projektile, `blocked_by_obstacles: true` für Gegnerprojektile (Q20 a), Flag `hits_enemies` für Effekte, die auch Gegner treffen (Pipeline-Schritt 2). |
| `ENEMY_BOSS_DESIGN.md` | **Stagger-Schwellen** passen zur Punkteskala aus 7.6 (Bezug `bone_king` 600 ≙ ca. 27 s mit einer Hammerwaffe Stufe 3); ENEMY weist den Zielwert 25–35 s je Region nach (DR C06). |
| `ENEMY_BOSS_DESIGN.md` | **Zielmodell** (DR C10): Standardziel Spieler; Verbündete mit `targetable: true` und `aggro_weight` wählbar (nur normale Gegner und Elites); Zustand `target_lost` für normale Gegner (Feld `causes_target_lost`, 12.4); Waffen-Beschwörungen sind nicht angreifbar. |
| `ENEMY_BOSS_DESIGN.md` | Alle Angriffsmuster sind mit **einer Dash-Ladung je 3 s** (Q6) und 200 u/s Grundtempo fair vermeidbar (8.3); Längen in Welteinheiten bei Sichtfläche 1920 × 1080 u (DR C05). |
| `ENEMY_BOSS_DESIGN.md` | `swarm`-Leben bei 2:00 liegt bei höchstens ~20, damit die Startwaffe auf Stufe 2 einen Treffer braucht (Kanon 9.4). |
| `ENEMY_BOSS_DESIGN.md` | Regions- und Zeitskalierung steckt in `E_base` bzw. `max_health` der Gegner, nicht in dieser Formel. |
| `MAGIC_SYSTEM.md` | Zauber und Techniken nutzen die Bausteine aus Abschnitt 12 und die Formel aus Abschnitt 4 unverändert; Stufenfaktoren `L` für Fähigkeiten stehen dort. Chaos-Statusliste und Elementreaktionen werden dort definiert. MAGIC verwendet die Bausteinnamen aus 12.2 (Abbildung 12.2 Regel 5): `barrier`, `imbue`, Feld `pull`, Zielmodi `densest`/`most_status`/`self` (DR C02). Die Verzauberung verbraucht eine Ladung je Angriffsinstanz (12.4) – **Abstimmung mit MAGIC 12.2** („die nächsten 3 Waffentreffer“). |
| `CLASS_SYSTEM.md` | Klassenwerte verändern Attribute und liefern Boni mit `bonus_group`. Paladin-Aura nutzt `damage_reduction`. Block, Parade, Umlauf-Runen, Rote Stunde, Drachensturz und Wall nutzen die Bausteine aus 12.4 (DR C02); Zielvorrang über `target_priority` (12.5, DR C01). |
| `PROGRESSION_SYSTEM.md` | Passive und Relikte geben für jeden Schadensbonus die Gruppe an. Ersatzbelohnung Heilung nutzt den Heilmultiplikator. |
| `UI_UX_GUIDELINES.md` | Optionen für Schadenszahlen und Bildschirmwackeln, Statussymbole am Spieler, Stagger-Leiste. |
| `ART_DIRECTION.md` | Farben je Schadensart, Trefferblitz, Ebenenregel (Spielerflächen unter Gegnerankündigungen). |
| `AUDIO_DESIGN.md` | Trefferklang-Begrenzung und Prioritäten. |
| `TECHNICAL_ARCHITECTURE.md` | Datenschema der Bausteine, Event-Namen, Run-Seed und `combat_rng`, Spatial Grid als gemeinsames Modul. Zentrale Zeitquelle mit globalem Zeitfaktor (Q22, 13.1). Konstanten in `src/shared/canon` (`stagger`, `damage_reduction` 0,40, Zielmodi, Welteinheiten). |

---

## 17. Kanon-Änderungsvorschläge

An den Project Director zur Weitergabe an den Game Designer (Kanon 8.17). **Stand 2026-12-02: alle sieben angenommen** und in Kanon 8.18 umgesetzt (DR 3.2): K1 → Kanon 8.3 (8.18-9); K2 → 8.3 (8.18-9); K3 → 8.6 (8.18-6, DR C06); K4 → 8.3 (8.18-9); K5 → 8.4 (8.18-4, DR C04); K6 → 8.3 (8.18-9); K7 → 8.6 (8.18-6). Die Tabelle bleibt als Begründung erhalten.

| # | Fundstelle | Problem | Vorschlag |
|---|---|---|---|
| K1 | Kanon 8.3 `area` | „Größe von Flächen“ ist mehrdeutig (Radius oder Fläche). Linear auf den Radius würde +150 % zur 6,25-fachen Fläche führen. | Definition ergänzen: „+X % `area` = +X % abgedeckte Fläche; lineare Maße wachsen mit √(1 + X)“. |
| K2 | Kanon 8.3 `duration` | Ungeklärt, ob `duration` auf Statuseffekte und Kontrolleffekte wirkt. | Ergänzen: „auf Statuseffekte höchstens +50 %, nicht auf `stun`, `freeze`, `fear`“. |
| K3 | Kanon 8.6 „Stagger-Leiste“ | Begriff ohne ID. | ID `stagger` als Boss-Mechanik (kein Statuseffekt) aufnehmen. |
| K4 | Kanon 8.3 | `damage_reduction` (Schutz, z. B. Paladin-Eid-Aura „Schadensreduktion in der Nähe“, Kanon 8.2.3) ist kein Attribut, wird aber von mehreren Systemen gebraucht. | Als **Kampf-Modifikator** (kein Attribut, nicht über Level-ups steigerbar) mit Deckel 40 % in den Kanon aufnehmen oder bestätigen, dass er nur in `COMBAT_SYSTEM.md` geregelt wird. |
| K5 | Kanon 8.4 Resonanz | „physischer“ und „magischer Treffer“ sind nicht definiert. | Definition aus Abschnitt 10 übernehmen (physische Waffe/Technik vs. magische Waffe/Zauber; Hybridwaffen nur +2). |
| K6 | Kanon 8.3 `life_steal` | 3 % auf Flächenschaden kann späte Builds nahezu unsterblich machen. | Zusätzlicher Sekunden-Deckel (4 % `max_health`/s) als Kanon-Regel bestätigen. |
| K7 | Kanon 8.6 `soul_mark`, `rot` | Dauer bzw. Tick fehlen im Kanon. | Werte aus 6.2 übernehmen (`soul_mark` 5 s; `rot` 4 s, Tick 1 s). |

---

## 18. Offene Fragen

**Stand 2026-12-02: keine offene Frage.** Alle Punkte sind entschieden; die Tabelle bleibt als Nachweis.

| # | Frage | Ergebnis |
|---|---|---|
| C1 | Fliegen **Spielerprojektile durch Hindernisse**? Kanon: Hindernisse blockieren Bewegung, nicht Sicht. | **Entschieden – siehe DECISIONS Q20 (a):** ja; Gegnerprojektile werden blockiert (7.7) |
| C2 | Wirkt **Gegnerrüstung** auf alle Schadensarten oder nur auf `physical`? | **Entschieden – siehe DECISIONS Q20 (b):** alle Schadensarten (4.6) |
| C3 | Sollen **DoTs kritisch** treffen können? | **Entschieden – DECISIONS 4 (Standard):** nein; Krit-Synergien über Waffeneffekte |
| C4 | **Wiedereinstiegsschutz** 0,5 s nach pausierenden Dialogen? | **Entschieden – DECISIONS 4:** ja, 0,5 s (8.2) |
| C5 | Kurzer **Hit-Stop** (40 ms) bei Elite- und Bosstod? | **Entschieden – DECISIONS 4:** ja, abschaltbar (11.1) |
| C6 | Können Gegner **Waffen-Beschwörungen** angreifen? | **Entschieden – DECISIONS 4, DR C10:** nein (`targetable: false`); Zauber-Beschwörungen nach dem Zielmodell in ENEMY 9 |
| C7 | Standardstärke **Bildschirmwackeln** 70 %? | **Entschieden – DECISIONS 4:** 70 %, Playtest (11.3) |
| C8 | Lebensraub-Sekunden-Deckel mit `max_health` oder fix? | **Entschieden – DECISIONS 4, Kanon 8.3:** 0,04 × `max_health` (8.4) |
| – | Ausweichen als Kernmechanik? (GDD F3) | **Entschieden – siehe DECISIONS Q6:** 1 Ladung, 3 s (8.3) |
| – | Spieltempo-Option / Zeitfaktor (UI O9) | **Entschieden – siehe DECISIONS Q22:** keine Option; globaler Zeitfaktor (13.1) |

---

## 19. Änderungsprotokoll

| Datum | Änderung | Grund |
|---|---|---|
| 2026-12-02 | Status „Entscheidungen eingearbeitet“; Einheiten „px“ → Welteinheiten `u` im ganzen Dokument | DR C05, Kanon 8.1 |
| 2026-12-02 | Bausteine ergänzt: Feld `pull`, Arten `barrier` und `imbue`, Buff-Modifikatoren `negate_charges`, `block_cone`, `parry_window`, `life_floor`, `untargetable`, `dash_lock`, Feld `causes_target_lost`, Zone `blocks_enemies`, gehaltene Kette (`duration`, `tick_interval`, `break_range`), Zielmodi `densest`/`most_status`/`self`, `target_priority` (12.5), `hit_class`, `synergy_tags`, `aggro_weight`; Namensabbildung für MAGIC/CLASS; Pipeline-Schritt 6a (Absorption); Regel für Großangriffe | DR C02, C01, C10; Auftrag Koordinator (Madness-Alternative, Black Covenant) |
| 2026-12-02 | Abschnitt 10 auf Trefferklassen nach Quelle umgestellt (Zusatzschaden ändert nichts, Kinder erben) | DR C04, Kanon 8.4 |
| 2026-12-02 | Stagger neu: Punkte = `stagger_power` × `stun`-Chance (deterministisch), Familienwerte Hammer 200 / Schild 280 / Standard 120 (vorher 15 / – / 10), Eskalation ×1,5 statt 8-s-Sperre, Abbau nach 4 s mit 5 %/s (vorher 3 s, 10 %/s), Flag `staggerable` statt `stagger_immune`, `freeze` gibt keine Punkte mehr, Nachweis R1 | DR C06 (alter Wert: erster Stagger nach > 5 min) |
| 2026-12-02 | Tabelle 6.2: Elite `slow`/`chill` ×0,75, Boss ×0,5 | DR C16, ENEMY K1 |
| 2026-12-02 | 6.1 Regel 8: Chaos-ausgelöste Status ticken als `chaos` | DR C19, Kanon 8.5 |
| 2026-12-02 | 7.5: Gegner stoßen den Spieler nie zurück (vorher bis 120 px erlaubt); Zug ≤ 120 u/s | DR C07, Kanon 8.6 |
| 2026-12-02 | 8.3 Dash nach Q6 bestätigt, Eingabepuffer 0,15 s, Fairnessregel für Gegner; 13.1 globaler Zeitfaktor; Hit-Stop und Wiedereinstiegsschutz als Regel | Q6, Q22, DECISIONS 4 |
| 2026-12-02 | Q20 in 4.6 und 7.7 eingetragen; keine Sichtlinienprüfung für Spielereffekte | Q20 |
| 2026-12-02 | Kanon-Vorschläge K1–K7 als angenommen, offene Fragen C1–C8 als entschieden markiert; Testkriterien und Annahmen ergänzt | DR 3.2, DECISIONS 2/4 |
| 2026-12-03 | Abschlussrunde: Pipeline-Schritt 2 um `hits_enemies` ergänzt (Erbfeinde, `split_sentence`, Umgebungsschaden); `imbue`-Ladungen = treffende Angriffsinstanzen (deckungsgleich mit MAGIC 12.2); `dash_lock` ≤ 3 s bestätigt, Madness-Alternative 3 s in 4-s-Wahnphase; Schnittstelle ENEMY: `staggerable`/`stagger_escalation` statt `stagger_immune` geprüft | Abschlussrunde (project-director) |
