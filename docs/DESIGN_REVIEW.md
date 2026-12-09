# Design-Review – Konsistenzprüfung Phase C

> Status: Prüfbericht – **abgeschlossen** (Entscheidungen 2026-12-02 eingearbeitet, Korrektur- und Abschlussrunde erledigt) · Stand: 2026-12-04 · Besitzer: **game-designer**

> **Hinweis (2026-12-02):** Abschnitt 4 („Fragen an den Projektinhaber“) ist **durch `docs/DECISIONS.md` ersetzt**. Dort stehen alle Entscheidungen des Projektinhabers (Q1–Q22, Z1–Z5 verbindlich bestätigt), die vorläufigen Standardentscheidungen und die Zuordnung aller Quellfragen. Abschnitt 4 bleibt nur zur Nachvollziehbarkeit stehen. Die **Konflikte C01–C25** (Abschnitt 2), die Bewertung der Kanon-Vorschläge (Abschnitt 3) und die Aufträge (Abschnitt 5) **gelten weiter**; wo ein Konflikt an einer Frage hing, ist die Entscheidung jetzt vermerkt. Die Korrekturrunde läuft; Fortschritt pro Dokument meldet der jeweilige Besitzer an den project-director.

Geprüft wurden die Systemdokumente gegen den Kanon (`GAME_DESIGN.md` Abschnitt 8) und gegeneinander: `CLASS_SYSTEM.md`, `COMBAT_SYSTEM.md`, `WEAPON_SYSTEM.md`, `MAGIC_SYSTEM.md`, `ENEMY_BOSS_DESIGN.md`, `PROGRESSION_SYSTEM.md`, `UI_UX_GUIDELINES.md`, `ART_DIRECTION.md`, `AUDIO_DESIGN.md`, dazu `CORRUPTION_SYSTEM.md` und als Abgleich die Festlegung der logischen Auflösung in `TECHNICAL_ARCHITECTURE.md`.

Vorgehen: In jedem Dokument wurden die Abschnitte „Annahmen über andere Systeme“, „Kanon-Änderungsvorschläge“ und „Offene Fragen“ vollständig gelesen. Konkrete Konfliktstellen wurden gezielt per Suche und Ausschnitt geprüft (Startwaffen, Bausteine, Takt, Deckel, Mana, Freischaltungen, temporäre Verderbnis, Pfadfilter, Beschwörungsgrenze, Seltenheit, Einheiten, Essenz, Passive, Resonanz, Stagger, ID-Kollisionen, MVP-Umfang).

**Kategorien der Entscheidung:**
- **(a)** Klarstellung, die der Game Designer als Kanon-Besitzer entscheidet. Sie ist in `GAME_DESIGN.md` 8.18 bzw. im Änderungsprotokoll von `CORRUPTION_SYSTEM.md` bereits umgesetzt.
- **(b)** Grundlegende Designentscheidung. Hier gibt es nur einen Vorschlag; entscheiden muss der Projektinhaber.

---

## 1. Zusammenfassung

**Gesamturteil:** Das Design ist **tragfähig und in den Grundzügen konsistent**. Pfadregeln, Schadensarten, Statuseffekte, Slots, Klassenliste, Regionen und Bosse werden von allen Dokumenten einheitlich verwendet. Die Spezialisten haben ihre Annahmen sauber offengelegt. Fast alle Konflikte sind **Schnittstellenlücken** (wer legt was fest, welcher Name gilt), keine widersprüchlichen Spielideen.

Fünf Punkte **blockieren** die Umsetzung der MVP-Daten bzw. des laufenden Milestone 1 und müssen in der Korrekturrunde zuerst erledigt werden. Vier davon (Mana, Resonanz, Einheiten, Namensregel der Bausteine) sind mit diesem Review per Kanon-Klarstellung entschieden. Offen bleibt die Datenarbeit der Spezialisten.

| Schwere | Anzahl | Davon per Kanon (a) entschieden | Davon Projektinhaber (b) |
|---|---|---|---|
| blockierend | 5 | 5 (C01 und C02 als Schnittstellenregel, Ausarbeitung bei den Spezialisten) | 0 |
| wichtig | 6 | 6 | 0 (C06–C11 hängen teils an Playtests) |
| klein | 14 | 14 | 0 (C12 hängt an F1) |
| **gesamt** | **25** | | |

Zusätzlich: **63 Kanon-Änderungsvorschläge** der Spezialisten bewertet (59 annehmen, 1 angepasst, 1 ablehnen, 1 zurückgestellt, 1 an den Projektinhaber). Siehe Abschnitt 3. Die Fragen an den Projektinhaber waren in Abschnitt 4 auf 15 priorisierte Fragen verdichtet; sie sind inzwischen beantwortet und in `docs/DECISIONS.md` überführt (dort zusätzlich Q16–Q22, alle bestätigt).

**Ohne Konflikt geprüft** (ausdrücklich bestätigt):
- **Klassenfreischaltung (Prüfpunkt 6):** `PROGRESSION_SYSTEM.md` 5.4 listet genau die **25 nicht startenden** Klassen (Steel 9, Arcane 8, Union 8). Die Startklassen sind die drei aus Kanon 8.13. „4 kostenlos“ meint vier der 25 (`knight`, `hunter`, `runemage`, `storm_knight`), die über Bedingungen ohne Funkenkerne kommen. Summe 58 FK liegt im Rahmen 50–70. **Kein Widerspruch.** Abhängigkeit: `soul_warrior` hängt an `silent_choir` (F1) – durch DECISIONS Q3 bestätigt.
- Leitwaffen und Schulen der 28 Klassen in `CLASS_SYSTEM.md` 3.3 entsprechen Kanon 8.13 und den Pfadfiltern aus 8.14.
- Union-Identitätsregel: alle Union-Klassenfähigkeiten sind Zauber mit Schule und kosten Resonanz (Kanon 8.7, MAGIC 1.7).
- Slot-Sonderfälle: Weaponmaster 4 Waffen, mit Broken Oath 5; Broken Oath −1 Passiv-Slot (CLASS 8.2, UI 8, CORRUPTION 6.10).
- Abgrundbote und Wiedergänger in `ENEMY_BOSS_DESIGN.md` 7 halten den Rahmen aus `CORRUPTION_SYSTEM.md` 9 ein; die ergänzenden Regeln (max. 1 gleichzeitig, keiner ab 7:45) sind in den Rahmen übernommen.
- Funkenbaum hält den Meta-Deckel von +35 % ein (PROGRESSION 5.2).
- Zeitleiste, Boss- und Mitternachtszeiten sind in ENEMY 8.5–8.7 und AUDIO identisch mit Kanon 7.2; zwischen Vorbote und Boss liegen in allen Regionen 15 s (AUDIO K4 erfüllt).
- Level-Kurve (PROGRESSION 2.2) trifft die Zielpunkte aus Kanon 9.2 exakt.

---

## 2. Konflikte

Spalten: **Nr.** · **Schwere** · **Fundstellen** · **Beschreibung** · **Entscheidung / Vorschlag** · **Zu ändern (Besitzer)** · **Kat.**

### 2.1 Blockierend

| Nr. | Fundstellen | Beschreibung | Entscheidung / Vorschlag | Zu ändern (Besitzer) | Kat. |
|---|---|---|---|---|---|
| **C01** | CLASS 3.3, 11.1 (A-W1–A-W4); WEAPON 5–7, 11, 13 | **Startwaffen-IDs passen nicht.** Von 28 Arbeits-IDs existiert nur `warden_runeblade` in WEAPON. MVP betroffen: `veteran_longsword` ↔ `ashen_longsword`, `triad_staff` ↔ `cinder_staff`, `spellsteel_edge` ↔ `tristorm_blade`. Die Klassen-Sonderwünsche an Waffen (erlaubte Elemente der Elementarklinge, Leitelement des Stabs, Runen, Zielvorrang `prefer`) sind in WEAPON nicht vorgesehen. | **Schnittstellenregel (Kanon 8.18-1):** Jede Startwaffe ist eine **reguläre Waffe aus `WEAPON_SYSTEM.md`** (bevorzugt `common`, Familienstandard). Klassenspezifisches Verhalten liegt im **Klassenmerkmal**, nicht in einer Sonderwaffe. Braucht eine Klasse einen Waffenparameter (z. B. `allowed_elements`, `target_priority`), definiert WEAPON ihn als allgemeinen Parameter. Neue Waffen nur, wenn eine Familie keine passende hat. **MVP sofort:** Warrior `ashen_longsword`, Elementalist `cinder_staff` (Elementwechsel über das Klassenmerkmal), Magic Swordsman `tristorm_blade` mit `allowed_elements: [fire, lightning]`. | WEAPON: Zuordnungstabelle 28 Klassen → Waffen-ID, Parameter `allowed_elements`, `target_priority`. CLASS: 3.3 und alle Klassenkapitel auf echte IDs umstellen. (combat-weapon-specialist, class-system-specialist) | a |
| **C02** | COMBAT 12.2; MAGIC 19 (A1, A4, A6, A10); CLASS 11.3 (A-C2, A-C3); MAGIC 12.2 | **Effekt-Bausteine uneinheitlich.** COMBAT hat 16 Arten. MAGIC nutzt zusätzlich `rune`, `summon`, `pull`, `knockback` als Arten sowie `barrier` (A4) und „Zielverlust“ (A6). CLASS braucht gerichteten Block, Paradefenster, Negation durch Umlauf-Runen, Lebensuntergrenze 1, „nicht angreifbar“ und eine Wall-Zone. `imbue` (Verzauberung) fehlt. Zielmodi `densest`, `most_status`, `self` fehlen. | **Namensregel (Kanon 8.18-2):** Verbindlich sind die `kind`-Namen aus COMBAT 12.2. Abbildung: `rune` → `trap` mit Form-Tag `rune`; `summon` → `ally` mit `ally_type: summon`; `knockback` → Feld. **COMBAT ergänzt** (mit MAGIC abgestimmt): Feld `pull` (Zug zu Zentrum oder Quelle), Art `barrier` (Absorption mit Dauer), Modifikatoren für `buff`: `negate_charges`, `block_cone` (gerichtete `damage_reduction`), `parry_window` (Negation mit Konter-Kind), `life_floor`, `untargetable`; Zone mit `blocks_enemies` (Wall); Art bzw. Buff `imbue`; Zielmodi `densest`, `most_status`, `self` für Fähigkeiten. ENEMY ergänzt dazu die KI-Seite (siehe C10). | COMBAT 12 (combat-weapon-specialist, federführend); MAGIC 19/17 und CLASS auf Namen umstellen; TECHNICAL_ARCHITECTURE Schema (software-architect) | a |
| **C03** | Kanon 8.4 `mana`; MAGIC 1.3, 1.4, 1.6, 20 K1; CLASS 11.2 A-M2, 12 K1 | **Manaregel widersprüchlich.** Kanon: „Jeder Zauber kostet Mana.“ MAGIC: Union-Zauber ohne Mana (Union-Faktor ×1,2), Ultimates ohne Mana. CLASS: Union-Klassenfähigkeit kostet Resonanz; Klassenmerkmale mit Schule kosten nichts. | **Entschieden (Kanon 8.4, 8.18-3):** Die Manaregel gilt für **Arcane**: jeder Arcane-Zauber im Fähigkeits-Slot und eine Arcane-Klassenfähigkeit kostet Mana. **Nicht** betroffen: Ultimates (kosten nur Funke plus Schulpreis), Effekte von Klassenmerkmalen (`class_passive`), Union-Zauber (Union hat kein Mana; Ausgleich und Schulpreis regelt MAGIC; die Union-Klassenfähigkeit kostet Resonanz). F14 (Mana für automatische Zauber) bleibt als Frage an den Projektinhaber bestehen, Arbeitsstand unverändert „ja“. **Nachtrag 2026-12-02:** entschieden – siehe DECISIONS Q5 (ja, für Arcane). | – (Kanon umgesetzt). MAGIC 1.4 Verweis auf K1 entfernen. | a |
| **C04** | Kanon 8.4 `resonance`; COMBAT 10, 17 K5; MAGIC 12.1, 12.2, 20 K7; CLASS A-M3, K3 | **„Magischer Treffer“ undefiniert und in MAGIC in sich widersprüchlich:** 12.1 zählt verzauberte Waffentreffer als Hybrid (+2, kein Wechsel), 12.2 beschreibt den Rhythmus „verzauberte Klinge trifft physisch und gibt Resonanz“. Als Hybrid würde die Verzauberung die Resonanz sogar **verschlechtern**. | **Entschieden (Kanon 8.4, 8.18-4):** Klassifizierung **nach Quelle**: physische Waffe oder Technik mit `physical` = physisch; magische Waffe, direkter Zaubertreffer oder direkter Treffer eines Klassenmerkmals mit Schule = magisch; Hybridwaffe = hybrid (+2, kein Wechsel). **Zusatzschaden ändert die Klasse nie** – ein verzauberter physischer Treffer bleibt physisch. Kind-Effekte erben die Klasse ihrer Wurzel. Ticks (Zone, Aura, Strahl-Tick, Status) zählen nie. `radiant` ohne Waffe und Pakteffekte zählen nicht. MAGIC K7 wird insoweit **abgelehnt**. | MAGIC 12.1/12.2, COMBAT 10, CLASS A-M3 angleichen | a |
| **C05** | Kanon 4.4, 8.3 (`pickup_radius` in px); ART 10 AN1, 11 K1; ENEMY 11 A1, A2, 13 E2; TECHNICAL_ARCHITECTURE (logische Auflösung 1920 × 1080) | **Einheiten und Sichtfläche.** „px“ ist mehrdeutig. ENEMY rechnet mit sichtbarem Ausschnitt ≈ 1600 × 900, ART und Architektur mit 1920 × 1080. Spieler-Grundtempo 200 px/s steht nur in ENEMY. Spawnabstände („Sichtrand“), Reichweiten und Fairness hängen daran. Milestone 1 setzt Kamera und Bewegung gerade um. | **Entschieden (Kanon 8.1, 8.18-5):** Alle Längen in Designdokumenten sind **Welteinheiten**; „px“ bedeutet in allen Docs Welteinheit (`u`). Sichtbare Weltfläche **fest 1920 × 1080 u** für alle Auflösungen (fester Zoom, kein Vorteil durch große Monitore). **Spieler-Grundtempo 200 u/s** (`move_speed` 1,00). Das Verhältnis Art-Pixel zu Welteinheit legt `ART_DIRECTION.md` fest. | ENEMY: Spawnabstände, Sichtrand, Leinenregel auf 1920 × 1080 nachrechnen. ART K1 erledigt. software-architect: Konstanten in `src/shared/canon`. | a |

### 2.2 Wichtig

| Nr. | Fundstellen | Beschreibung | Entscheidung / Vorschlag | Zu ändern (Besitzer) | Kat. |
|---|---|---|---|---|---|
| **C06** | COMBAT 7.6, 12.1, 17 K3; ENEMY 3.5, 6 (Schwellen 300–1200), 9 (`staggerable`); WEAPON 5.8–5.9 (`stagger_power` 15–40) | **Stagger-Leiste: gleiche Idee, verschiedene Regeln und Maßstäbe.** COMBAT: Richtwert 100 Punkte, 10 je Betäubung, 8 s Sperre, +15 % Verwundbarkeit, Flag `stagger_immune`. ENEMY: Schwellen 300–1200, Schwelle ×1,5 nach jedem Stagger, keine Sperre, Flag `staggerable`, `critical`-Angriffe nie staggerbar. Rechnung R1: Bone King 600 Punkte, Hammer mit 25 % `stun` und `stagger_power` 15 im Takt ~2 s → ~1,9 Punkte/s → erster Stagger nach über 5 Minuten. Stagger fände praktisch nie statt. | **Kanon 8.18-6:** Mechanik-ID `stagger` (Boss-Mechanik, kein Statuseffekt). **Zielwert (Balancing):** Ein Build mit Betäubungsquelle (eine Hammer- oder Schildwaffe auf Stufe 3–5) staggert einen R1-Boss **etwa alle 25–35 s**, ein Build ohne Betäubung nie. COMBAT besitzt Mechanik (Punkte je Betäubung, Verwundbarkeit, Sperre oder Eskalation – **eines** von beiden, Empfehlung: Eskalation ×1,5 ohne Sperre) und das Flag (Empfehlung: `staggerable` je Angriff, Standard `true`, `false` bei `critical` und Phasenwechsel). ENEMY setzt die Schwellen passend zur gewählten Punkteskala. | COMBAT 7.6, 12.1; ENEMY 3.5, 6, 9; WEAPON `stagger_power`-Werte prüfen | a |
| **C07** | Kanon 7.2, 8.6, 9.5, 9.6; ENEMY 2.4, 12 K2–K4 | **Deckel kollidieren.** (1) Regions-Schadensmultiplikator ×1,8–2,0 treibt Kontaktschaden über den 15-%-Deckel. (2) Mitternacht +50 % Bossschaden bricht den 40-%-Deckel. (3) Kanon fordert Zugeffekte (Devourer, Leerezonen), die Fairnessregel erlaubt Kontrollverlust aber nur als Verlangsamung. (4) Kanon 9.5 sagt beim 15-%-Deckel „max. Leben“, beim 40-%-Deckel „Referenz-Build“. | **Entschieden (Kanon 9.5, 8.6, 8.18-7):** Deckel aus 9.5 haben **Vorrang** vor allen Multiplikatoren (Region, Zeit, Nachtgrad, Verderbnis). Beide Deckel beziehen sich auf die **Referenzkurve des max. Lebens** aus ENEMY 2.4 (Startwert, mit Progression zu prüfen). Unter **Mitternacht** gilt ein Deckel von **60 %** (bewusste Strafe, weiterhin kein Sofort-Tod). **Zugeffekte** sind erlaubt, wenn angekündigt und schwächer als **60 % des Spieler-Grundtempos** (≤ 120 u/s); Gegner stoßen den Spieler nie zurück. | – (Kanon umgesetzt); ENEMY K2–K4 als erledigt markieren | a |
| **C08** | CORRUPTION 3.1, 7; MAGIC 11.2, 20 K5, 21 M5; CLASS 8.2 (`abyss_caller`) | **Temporäre Verderbnis wird zum Dauerzustand.** Abklingen setzt erst nach 3 s ohne Zuwachs ein; automatische Verderbniszauber lösen öfter aus. Ein reiner Verderbnismagier stünde nach ~45 s dauerhaft auf 50. | **Entschieden (CORRUPTION 3.1, 7):** Temporäre Verderbnis verliert **ständig 5 % ihres Werts pro Sekunde** (mind. 0,5/s), nach 3 s ohne Zuwachs zusätzlich 2/s. Gleichgewicht ≈ Zuwachs/s × 20 (MAGIC-Beispiel 1,1/s → ~22). Zauber dürfen temporäre Verderbnis **verbrauchen** (`void_eruption` freigegeben), nie die dauerhafte. Warlock `abyss_caller` muss auf das neue Modell umgestellt werden (Vorschlag: 3 % statt 5 % pro Sekunde, Zusatzabklingen 1/s). | CLASS 8.2 (`abyss_caller`); MAGIC 11.2 Beispielrechnung und Hinweis K5 | a |
| **C09** | PROGRESSION 3.1, 3.2, 12; MAGIC 13, 15.1, 21 M8; CLASS (exklusive Passive, z. B. `scar_tissue`); WEAPON 5.6/6.5 | **Passiv-Pool nicht abgestimmt.** PROGRESSION: „alle Passive pfadneutral, ohne `spell` und `school`“, 22 Stück. MAGIC: 11 magische Passive mit Pfadfilter und Tag `spell` (der Tag macht ein Objekt laut 8.2.1 zu aktiver Magie). CLASS: klassenexklusive Passive. **ID-Doppelung:** `soul_lantern` ist Waffe (WEAPON) und Passiv (MAGIC). MVP: Kanon 11 nennt 10 Passive, MAGIC M8 will 4 weitere. | **Entschieden (Kanon 8.7, 8.1, 8.11, 11):** Passiv-Pool = 22 allgemeine (PROGRESSION) + magische Passive (MAGIC, mit `paths`) + klassenexklusive (CLASS, `class_only`). PROGRESSION führt die Gesamtliste und die Angebotsregeln. **Tags beschreiben nur das Objekt selbst**; Bezüge auf andere Objekte („stärkt Zauber“, „stärkt die Ultimate“) stehen in **`synergy_tags`** – dort lösen sie 8.2.1 nicht aus. **IDs aller Inhaltsobjekte** (Waffe, Fähigkeit, Passiv, Relikt, Verderbnis, Evolution, Klassenmerkmal, Funkenbaum-Knoten) sind **global eindeutig**; `soul_lantern` umbenennen (Vorschlag: Passiv → `soul_beacon`). MVP: 10 allgemeine + bis zu 4 magische Passive. | PROGRESSION 3.1/3.2/12; MAGIC 13 (`spell` → `synergy_tags`, Umbenennung); CLASS exklusive Passive mit `class_only`; außerdem Kollisionen `reach` (CLASS-Merkmal Spearmaster vs. Funkenbaum-Knoten) prüfen | a |
| **C10** | MAGIC 19 A5, A6; CLASS 11.3 A-C3, 11.6 A-E1; COMBAT 18 C6; ENEMY 9 | **Gegner-KI kennt keine Verbündeten des Spielers.** MAGIC und CLASS nehmen an, dass Gegner Beschwörungen, Gefährten, Trugbilder und Gebundene angreifen und das Ziel verlieren können („Zielverlust“, `night_shroud`, Spiegelflucht). ENEMY 9 beschreibt nur den Spieler als Ziel. | **Vorschlag:** ENEMY ergänzt ein **Zielmodell**: Standardziel Spieler; Verbündete mit `targetable: true` und `aggro_weight` können gewählt werden (nur normale Gegner und Elites; Bosse nur über eigene Mechaniken); Zustand `target_lost` (zur letzten bekannten Position, Dauer aus dem Effekt) für normale Gegner, nicht für Elites/Bosse. Waffen-Beschwörungen sind nicht angreifbar (COMBAT C6). | ENEMY 9 (enemy-boss-designer); COMBAT 12 `untargetable` (C02) | a |
| **C11** | PROGRESSION 2.1, 2.3, 14 A1; ENEMY 3 (`essence_drop`), 8.5, 11 A9 | **Essenz: Zuständigkeitslücke.** PROGRESSION: „Essenzwerte pro Gegner legt ENEMY fest“. ENEMY: „Mengen stehen in PROGRESSION“. Überschlag R1 7–8 min: Spawnrate 6/s → ~360 Kills, Mischung 43 % Schwarm (1 Essenz) und 57 % Standard (5 Essenz) → ~1 180 Essenz gegen Soll 857 (+38 %, außerhalb ±15 %). Budget für den Abgrund (Boss 9:00) fehlt. | **Entschieden (Zuständigkeit):** PROGRESSION legt die **Essenzmenge je Kugelgröße und je Rolle** fest (Tabelle) und führt das Budget, auch für den Abgrund bis 9:00. ENEMY weist jedem Gegner nur eine Größenklasse zu und stimmt Spawnraten so ab, dass das Budget ±15 % trifft. Abnahme per Simulation (Level 15 bei 4:00 ± 0:20). Blutmond (+30 % Essenz) ist eine gewollte Ausnahme. | PROGRESSION 2.1/2.3; ENEMY 8.5 (Spawnraten oder Größenklassen) | a |

### 2.3 Klein

| Nr. | Fundstellen | Beschreibung | Entscheidung / Vorschlag | Zu ändern (Besitzer) | Kat. |
|---|---|---|---|---|---|
| **C12** | ENEMY 5 (R5, `region_beat` 75 BPM), 6.6 (Silent Choir 75 BPM); AUDIO 3.3.5 (Verdammnis 84 BPM, 4/4 und 7/8), 3.4 (Silent Choir 72/84/96 BPM), AF11 | **Takt der Verdammnis und des Silent Choir.** Spiellogik 75 BPM fest; Musik 84 BPM mit Taktwechsel bzw. Boss 72/84/96. | **Schiedsregel:** Der **Spiellogik-Takt ist führend** (AUDIO AN5 stimmt zu), Musik richtet sich danach. Regionstakt und Regionsmusik haben dasselbe Tempo; ungerade Takte (7/8) nur in Schichten ohne Pulsfunktion. Empfehlung: Region 72 BPM, Boss je Phase 72 / 84 / 96 BPM, wenn ENEMY die Mindestankündigungen nachweist (bei 96 BPM: 1 Schlag = 0,625 s ≥ 0,6 s; Großangriff 2 Schläge = 1,25 s ≥ 1,0 s). Endgültig erst nach F1. **Nachtrag 2026-12-02:** F1 entschieden (DECISIONS Q3); Takt als Standardentscheidung DECISIONS 4 (AUDIO AF11) – endgültig, sobald ENEMY die Mindestankündigungen nachweist. | ENEMY 5 (R5), 6.6; AUDIO 3.3.5, 3.4 | a |
| **C13** | Kanon 8.2.2; PROGRESSION 4.4 (`gravebloom`), 15 K3; CLASS 8.2 (Paladin + `broken_oath`), A-V3, 13 O2 | **`corruption`-Schaden für Steel** nur „ausschließlich über Verderbnis-Verbesserungen“. Verderbte Relikte und die Paladin-Reaktion auf den Gebrochenen Eid fallen nicht wörtlich darunter. | **Entschieden (Kanon 8.2.2):** Steel darf `corruption`-Schaden über **Verderbnis-Verbesserungen, Klassenreaktionen auf einen gewählten Pakt und verderbte Relikte** verursachen – alles Pakte ohne Schule. `taint` bleibt ausschließlich Verderbnismagie. `gravebloom` für alle Pfade; Paladin „Gebrochenes Licht“ freigegeben (hat Vor- und Nachteil). | PROGRESSION 4.4 (`gravebloom` Pfade); CLASS 8.2 Status „freigegeben“ | a |
| **C14** | CLASS A-M5, O5; MAGIC 19 A5 (globaler Deckel 12) | **Beschwörungsgrenze.** Necromancer 16, Totenmarschall 20, Nacht der Gräber kurzzeitig 24 gegen globalen Deckel 12. | **Entschieden (Rahmen):** `max_active` je Klasse in den Daten erlaubt. Technische Gesamtgrenze für Verbündete des Spielers (Beschwörungen + Gefährten) **24**; dauerhaft höchstens **20**, kurzzeitig (≤ 10 s, z. B. Ultimate) bis 24. Bestätigung durch den Performance Engineer; bis dahin gilt 12 als Standard ohne Klassenregel. | MAGIC A5; CLASS A-M5 als „bestätigt unter Vorbehalt Performance“ | a |
| **C15** | WEAPON 5–7 (Spalte Seltenheit), 14 W1, 15 WQ2; Kanon 8.9; UI 10 (Seltenheit nur Passiv/Relikt); PROGRESSION 2.5.4 (kein Seltenheitsgewicht für Waffen) | **Seltenheit von Waffen.** WEAPON gibt jeder Waffe eine Seltenheit für das Angebotsgewicht; Kanon und UI kennen keine Waffenseltenheit; PROGRESSION nutzt sie nicht. | **Entschieden: W1 abgelehnt.** Waffen haben **keine** Seltenheit im Sinne von 8.9 (Seltenheitsfarbe heißt für Spieler „stärker“; bei Waffen wäre das irreführend, WEAPON 3 sagt selbst „Seltenheit ist kein Machtfaktor“). WEAPON überführt die Spalte in `base_weight` (Vorschlag: 100 / 70 / 45) und optional `complexity`. Falls der Projektinhaber Waffen-Seltenheit als Beute-Gefühl möchte, ist das eine (b)-Frage (Q14). **Nachtrag 2026-12-02:** entschieden – siehe DECISIONS Q14: keine sichtbaren Waffenseltenheiten; Seltenheiten nur für Passive und Relikte (Kanon 8.9). | WEAPON 5–7, 10 (Datenmodell); PROGRESSION 2.5.4 (Hinweis) | a |
| **C16** | COMBAT 6.2 (Spalten Elite/Boss); ENEMY 3.5, 12 K1 | **Kontrolleffekte auf Elites und Bosse leicht verschieden.** `stun`/`freeze`/`fear` stimmen (×0,5). Abweichung: `slow`/`chill` bei Elites (COMBAT voll, ENEMY ×0,75), `chill` bei Bossen (COMBAT voll, ENEMY ×0,5). | **Entschieden (Kanon 8.6):** Werte aus ENEMY K1 gelten; Regionswächter wie Bosse. COMBAT gleicht die Tabelle an. | COMBAT 6.2 | a |
| **C17** | Kanon 8.7 `evolution`; WEAPON 4.2 (Partner = Attribut, `Ev` 1,30); MAGIC 15.1 (Partner = ID oder Attribut, ×1,5); PROGRESSION 2.5.6 (auch in Elite-Truhe) | **Evolutionen:** Partnermodell, Angebotsort und Stärke unterscheiden sich. | **Entschieden (Kanon 8.7):** Partner ist **eine bestimmte ID oder ein Attribut** (jedes Passiv, das es verändert). Relikte als Partner nur mit Thema-Tag `evolution_catalyst` (reserviert, noch nicht genutzt). Angebot in der nächsten Level-up-Auswahl **oder** Elite-Truhe. Stärke: Waffen ×1,3, Fähigkeiten ×1,5 sind zulässig (Fähigkeiten tragen nur ~25–30 % des Schadens); Klassenziel ±20 % (Kanon 9.8) bleibt Prüfmaßstab. | – (Kanon umgesetzt) | a |
| **C18** | MAGIC 2.2 (Waffenangriff „aktive Magie: nein“); Kanon 8.2.1 Punkt 2; COMBAT 12.2 Regel 1 | **Magische Waffen und aktive Magie.** Waffen mit `school` sind laut Kanon aktive Magie, MAGIC 2.2 sagt „nein“. | **Entschieden (Kanon 8.2.1):** Angriffe magischer und hybrider Waffen **sind aktive Magie** (wichtig für Pfadfilter), aber **keine Zauber** (Boni auf Zauber wirken nicht). | MAGIC 2.2 Tabelle | a |
| **C19** | COMBAT 6.1 Regel 8; MAGIC 19 A3, 20 K8 | **Schadensart von Status-Ticks aus Chaos.** COMBAT: feste Art je DoT. MAGIC: Ticks eines durch Chaos ausgelösten Status sind `chaos`. | **Entschieden (Kanon 8.5): MAGIC K8 angenommen.** Ausnahme in COMBAT 6.1 Regel 8 ergänzen. Elementreaktionen hängen am Status, nicht an der Schadensart, und bleiben unberührt. | COMBAT 6.1 | a |
| **C20** | CORRUPTION 6.8, 10.2; ART 7.5, 11 K5 | **Rote Augen** sind bei Gegnern das Signal für einen Angriffsaufbau. Abyss Gaze zeigt alle Gegner außerhalb der Sicht „mit glühenden Augen“; Stufe 3 lässt die Spieleraugen „rot“ glühen. | **Entschieden (CORRUPTION):** Abyss Gaze zeigt Gegner außerhalb nur als hellen Umriss (Ankündigungen erscheinen wie immer); Spieleraugen in `color.corruption.eye`, nie Signalrot. | – (umgesetzt) | a |
| **C21** | PROGRESSION 4.3 `queens_tear` (−50 % erlittener Schaden); COMBAT 8.1 (`damage_reduction` Deckel 40 %) | **Relikt überschreitet den Schutz-Deckel.** | **Entschieden:** Deckel 40 % gilt (Kanon 8.3, COMBAT K4). `queens_tear` auf −40 % (oder längere Dauer) umstellen. | PROGRESSION 4.3 | a |
| **C22** | UI 19 O3, O7; PROGRESSION 5.2, 5.5; CLASS 13 O6 | **Spezialisierungsdialog und Funkenbaum-Reset.** UI: „bei 0 freigeschalteten Spezialisierungen kein Dialog“ – laut PROGRESSION kommt Spezialisierung A immer mit der Klasse, also nie 0; CLASS will gesperrte B als Umriss zeigen. UI: „Respec nicht vorgesehen“ – PROGRESSION: kostenloses Zurücksetzen. | **Entschieden:** Dialog immer bei Level 15, A wählbar, B als Umriss mit Freischaltbedingung; kostenloser Reset des Funkenbaums gilt (Antwort P2 offen beim Projektinhaber, Arbeitsstand ja). **Nachtrag 2026-12-02:** entschieden – siehe DECISIONS Q8 und Q19 d (Reset kostenlos, Funkenbaum abschaltbar); Dialog vor der Level-up-Auswahl, Wahl Pflicht (DECISIONS 5.1). | UI 8, 19 | a |
| **C23** | ENEMY 11 A15; Kanon 8.7 (Regel zu Kills) | **Kills durch Umgebung** (Glutrisse, Glockentürme) – zählen sie als Spieler-Kills? | **Entschieden (Kanon 8.7):** Die Regel gilt für **Spielerquellen**. Umgebungs-Kills zählen nur, wenn der Spieler das Ziel in den letzten 2 s getroffen hat (ENEMY A15 übernommen). | – (Kanon umgesetzt) | a |
| **C24** | Kanon 5 (Silent Choir „Ton-Ankündigungen“); AUDIO 14 K1 | **Spielinformation nur über Ton** wäre möglich. | **Entschieden (Kanon 8.6, 5):** Keine spielrelevante Information nur über Ton; jede akustische Ankündigung hat ein visuelles Gegenstück. | – (Kanon umgesetzt) | a |
| **C25** | CLASS 11.4 A-P5; PROGRESSION 2.5.4 („Leitwaffe ×2“) | **Weaponmaster-Gewichtung** („Familie noch nicht ausgerüstet ×2“) fehlt in PROGRESSION. | Klassenregel als Gewichtsfaktor `class_weight_rule` in PROGRESSION 2.5.4 aufnehmen. | PROGRESSION 2.5.4 | a |

---
## 3. Kanon-Änderungsvorschläge der Spezialisten

Empfehlung: **annehmen** (umgesetzt in `GAME_DESIGN.md` 8.18 bzw. `CORRUPTION_SYSTEM.md`), **angepasst** (Kern übernommen, Detail geändert), **ablehnen**, **zurückgestellt** oder **Projektinhaber**.

Bilanz: **63 Vorschläge** – 59 annehmen, 1 angepasst, 1 ablehnen, 1 zurückgestellt, 1 Projektinhaber.

### 3.1 `CLASS_SYSTEM.md` (Abschnitt 12)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| K1 | Manaregel nur Arcane, ohne Ultimates | annehmen | Kanon 8.4, C03 |
| K2 | Begriff Klassenzähler (`glory`) | annehmen, zusammengeführt mit MAGIC K3 | Kanon 8.7 „Spielerzustand“ (`player_state`, Unterart `counter`) |
| K3 | Resonanz: Merkmalstreffer mit Schule = magisch | annehmen | Kanon 8.4, C04 |
| K4 | Form-Tags `stance`, `leap`, `transformation` | annehmen (Meldung nach 8.11) | Kanon 8.11 |
| K5 | `amount` bei dauerhaften Beschwörungen in Schaden umrechenbar | annehmen | Kanon 8.3 |
| K6 | `stun`-Quellen abschließend: Hämmer, Schilde, Chaos | annehmen | Kanon 8.6 |
| K7 | Steel-Fähigkeiten kosten nie Leben | annehmen | Kanon 8.2.2 |
| K8 | erste Spezialisierung kommt mit der Klasse | annehmen | Kanon 8.7 |

### 3.2 `COMBAT_SYSTEM.md` (Abschnitt 17)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| K1 | `area` = abgedeckte Fläche, lineare Maße × √(1 + X) | annehmen | Kanon 8.3 |
| K2 | `duration` auf Status max. +50 %, nicht auf `stun`/`freeze`/`fear` | annehmen | Kanon 8.3 |
| K3 | ID `stagger` | annehmen | Kanon 8.6, C06 |
| K4 | `damage_reduction` als Kampf-Modifikator, Deckel 40 % | annehmen | Kanon 8.3 |
| K5 | Resonanz-Definition | annehmen | Kanon 8.4, C04 |
| K6 | Lebensraub max. 4 % `max_health`/s | annehmen | Kanon 8.3 |
| K7 | Werte `soul_mark` 5 s, `rot` 4 s / Tick 1 s | annehmen | Kanon 8.6 |

### 3.3 `WEAPON_SYSTEM.md` (Abschnitt 14)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| W1 | Waffen erhalten feste Seltenheit (nur Angebotsgewicht) | **ablehnen** | C15: stattdessen `base_weight` |
| W2 | Schulfilter für magische und hybride Waffen | annehmen | Kanon 8.14 |
| W3 | Evolutionspartner über Attribut | annehmen (ID **oder** Attribut) | Kanon 8.7, C17 |
| W4 | Blutklingen dürfen Leben kosten (nie unter 1) | annehmen | Kanon 8.4 |
| W5 | Thema-Tag `evolution_catalyst` für Relikte | zurückgestellt (reserviert, Einführung bei Bedarf; Standardentscheidung DECISIONS 4) | Kanon 8.7 Hinweis |

### 3.4 `MAGIC_SYSTEM.md` (Abschnitt 20)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| K1 | Manaregel nur Arcane | annehmen | Kanon 8.4, C03 |
| K2 | Fusion (`fusion`) zweier Fähigkeiten | **Projektinhaber** (neue Kernmechanik; Empfehlung: ja, aber erst nach dem MVP) | entschieden – siehe DECISIONS Q9: erst nach der ersten spielbaren Version |
| K3 | Kategorie Spielerzustände/Buffs | annehmen | Kanon 8.7 `player_state` |
| K4 | Form-Tags `buff`, `imbue` | annehmen | Kanon 8.11 |
| K5 | Ventil `void_eruption` bzw. Grundabklingen | annehmen (beides) | CORRUPTION 3.1, 7; C08 |
| K6 | Blutschwelle 35 % für automatische Blutzauber | annehmen | Kanon 8.4 |
| K7 | Resonanz: Ticks nie; verzauberte Treffer wie Hybrid | **angepasst**: Ticks nie – ja; verzauberte Treffer bleiben **physisch** | Kanon 8.4, C04 |
| K8 | Chaos-Status ticken als `chaos` | annehmen | Kanon 8.5, C19 |
| K9 | Zielmodi `densest`, `most_status`, `self` | annehmen (für Fähigkeiten) | Kanon 2.3 / 8.18-2 |

### 3.5 `ENEMY_BOSS_DESIGN.md` (Abschnitt 12)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| K1 | Kontrollregeln für Elite, Abgrundbote, Regionswächter | annehmen | Kanon 8.6, C16 |
| K2 | Deckel 9.5 vor Regionsmultiplikator; Referenzkurve max. Leben | annehmen | Kanon 9.5, C07 |
| K3 | Mitternacht: Deckel 60 % | annehmen | Kanon 9.5 |
| K4 | Zugeffekte < 60 % Grundtempo erlaubt, kein Zurückstoßen | annehmen | Kanon 8.6 |
| K5 | Gegner-Verstärkungen als eigene Datenart | annehmen | Kanon 8.6 |
| K6 | Tag-Kategorie „Gegnerart“ | annehmen (Kategorie `enemy_kind`) | Kanon 8.11 |
| K7 | ID `abyss_echo` | annehmen | CORRUPTION 9.3 |
| K8 | `revenant` trägt `source_enemy_id` | annehmen | Kanon 8.15 |
| K9 | IDs der Regionsmechaniken und -ereignisse | annehmen | Kanon 4.3 |

### 3.6 `PROGRESSION_SYSTEM.md` (Abschnitt 15)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| K1 | Interaktionsobjekt `secret_shrine` | annehmen | Kanon 8.10 |
| K2 | `chest_elite`, `chest_relic`, `chest_corrupted` | annehmen | Kanon 8.10 |
| K3 | `corruption`-Schaden für Steel über verderbte Relikte | annehmen (Variante 1) | Kanon 8.2.2, C13 |
| K4 | ganzzahlige Attribute: Dezimal summieren, abrunden | annehmen | Kanon 8.9 |
| K5 | Max. Stufe 5 ist Obergrenze | annehmen | Kanon 8.8 |
| K6 | erste Spezialisierung mit der Klasse | annehmen | Kanon 8.7 |
| K7 | Objektart-Tags als Synergie-Tags | annehmen, aber nur in `synergy_tags` | Kanon 8.11, C09 |

### 3.7 `UI_UX_GUIDELINES.md` (Abschnitt 18)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| K1 | Aktions-IDs `ui_confirm`, `ui_back`, `ui_tab_prev`, `ui_tab_next`, `ui_compare`, `reroll`, `banish`, `skip` | annehmen | Kanon 2.3 |
| K2 | Einstellungs-IDs | annehmen | Kanon 2.3 |
| K3 | Build-Übersicht (Tab) pausiert nicht | annehmen | Kanon 2.4 |
| K4 | Begriff `codex`, ID `spark_tree` | annehmen | Kanon 10.2 |
| K5 | Auto-Pause bei Fokusverlust (abschaltbar) | annehmen | Kanon 2.4 |
| K6 | Anzeigebegriff „Pakt“ für `corruption_boon` | annehmen | Kanon 8.7, CORRUPTION 2 |
| K7 | Feld `anti_synergy_tags` | annehmen | CORRUPTION 13 |
| K8 | Feld `complexity` in Klassendaten | annehmen (Entscheidung CLASS) | Auftrag an CLASS |

### 3.8 `ART_DIRECTION.md` (Abschnitt 11)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| K1 | Welteinheiten, Sichtfläche 1920 × 1080 u | annehmen (Art-Pixel-Verhältnis bleibt bei ART) | Kanon 8.1, C05 |
| K2 | Signalrot `color.danger` exklusiv für Gefahren | annehmen | Kanon 1.3 / 8.18 |
| K3 | Leitfarbe `common` helles Aschgrau | annehmen | Kanon 8.9 |
| K4 | „Blut aus“ → schwarzes Ichor, Mechaniken bleiben sichtbar | annehmen als Standard, Grundsatz bleibt F12 (entschieden – siehe DECISIONS Q10: stilisiert, abschaltbar) | Kanon 8.18 |
| K5 | Spieleraugen Stufe 3 nicht in Signalrot | annehmen | CORRUPTION 10.2 |

### 3.9 `AUDIO_DESIGN.md` (Abschnitt 14)

| # | Inhalt | Empfehlung | Umsetzung |
|---|---|---|---|
| K1 | keine Information nur über Ton | annehmen | Kanon 8.6, C24 |
| K2 | ID-Typ `sound` | annehmen | Kanon 8.1 |
| K3 | `sfx_keys` als Objekt in Verderbnisdaten | annehmen | CORRUPTION 13 |
| K4 | ≥ 10 s zwischen Vorbote und Boss | annehmen (aktuell 15 s) | Kanon 7.2 |
| K5 | Herzschlag nur für Verderbnisstufe 3/4 | annehmen | CORRUPTION 10.4 |

---

## 4. Fragen an den Projektinhaber

> **Ersetzt durch `docs/DECISIONS.md` (2026-12-02).** Alle Fragen dieses Abschnitts sind beantwortet: Q1–Q14 bestätigt, Q15 durch Q16 erledigt, die Punkte aus 4.2 als Z1–Z5, Q16–Q22 oder Standardentscheidungen (DECISIONS Abschnitt 4) eingeordnet. **Maßgeblich ist DECISIONS**, nicht die Spalte „Empfehlung / Arbeitsstand“ unten. Der Text bleibt unverändert zur Nachvollziehbarkeit stehen.

Dedupliziert aus `GAME_DESIGN.md` 13, `CORRUPTION_SYSTEM.md` 15 und den offenen Fragen aller Spezialisten. Sortiert nach Wirkung auf die weitere Arbeit.

### 4.1 Die wichtigsten Fragen

| # | Frage | Quellen | Empfehlung / Arbeitsstand | Warum dringend |
|---|---|---|---|---|
| Q1 | **Wer erstellt Grafik und Ton?** Eigene Arbeit, Auftrag, gekaufte Bibliotheken, CC0-Pakete oder (mit Freigabe) KI-Werkzeuge? | ART A2, AUDIO AF1 | bis zur Entscheidung geometrische Platzhalter und synthetisierte Klänge | rechtliche Grundlage, Pipeline, Budget |
| Q2 | **Kommerzielle Veröffentlichung geplant?** | AUDIO AF2 | Annahme ja: keine NC-Lizenzen | Lizenzwahl aller Assets |
| Q3 | **The Silent Choir** als Boss der Verdammnis bestätigen? | GDD F1, ENEMY E1, E4 | ja; geteilter Lebenspool mit Solo-Regel | blockiert ENEMY 6.6, AUDIO 3.4, `soul_warrior`-Freischaltung, Relikt `choir_silence` |
| Q4 | **Pixel-Art** (Art-Raster 640 × 360) statt HD-Sprites? | ART A1, A3, A4 | Pixel-Art, ganzzahlige Skalierung | Milestone 1 (Kamera, Rendering) |
| Q5 | **Automatische Zauber kosten Mana** (Arcane-Identität)? | GDD F14, MAGIC M2, M3 | ja; Union ohne Mana mit Faktor ×1,2 | Kern des Arcane-Spielgefühls |
| Q6 | **Ausweichen (`dash`)** als Kernmechanik? | GDD F3 | ja, 1 Ladung, 3 s | Steuerung, alle Gegnerdesigns |
| Q7 | **Drei Startklassen** oder Hunter als vierte? | GDD F4, CLASS O1 | drei; Hunter gratis nach Run ≥ 6:00 | Einstieg, MVP-Umfang |
| Q8 | **Spezialisierung im Run bei Level 15** statt vor dem Run? | GDD F5, UI O3 | im Run | Level-up-Fluss, UI |
| Q9 | **Fusionen** (zwei Zauber verschmelzen, ein Slot wird frei) ins Spiel aufnehmen? | MAGIC K2, M7 | ja, aber erst nach dem MVP | neue Kernmechanik |
| Q10 | **Blut**: standardmäßig an (stilisiert) mit Option „Blut aus“ (schwarzes Ichor)? Altersgrenze? | GDD F12, ART A5, K4, AUDIO AN9, ENEMY E6 | an, stilisiert, abschaltbar | Art, Audio, Gegnerentwürfe R3 |
| Q11 | **Sprachen** zum Start: nur Deutsch oder auch Englisch? | GDD F13, UI O12, CORRUPTION V6 | Deutsch, alle Texte als Schlüssel | Schriften, Textumfang |
| Q12 | **Madness** mit gespiegelter Steuerung (mit Ersatzoption)? | GDD F10, CORRUPTION V2 | ja | Barrierefreiheit |
| Q13 | Union **ohne Nekromantie, Verderbnismagie, Bögen, Armbrüste** und **Lichtschaden für Steel** bestätigen? | GDD F6, F7 | ja | Pfadregeln aller Dokumente |
| Q14 | Sollen **Waffen eine sichtbare Seltenheit** haben (Beute-Gefühl), obwohl sie nicht stärker sind? | WEAPON W1, WQ2; C15 | nein, nur Angebotsgewicht | WEAPON-Daten, UI-Karten |
| Q15 | **Neue Entwicklungsabhängigkeit** für Audio-Sprites, oder manuell? | AUDIO AF4 | manuell, bis Bedarf belegt ist | CLAUDE.md: Abhängigkeiten nur mit Zustimmung |

### 4.2 Weitere Fragen (gruppiert, mit Arbeitsstand)

- **Welt und Erzählung:** Namen der sieben Königreiche (GDD F2; davon hängen Kronen-IDs ab, PROGRESSION P8) – Vorschlag behalten. Geheimes Ende „Der Schwarze Funke“ (GDD F11) – ja. Wappen Karvath/Ostrel (ART A11) – Vorschlag. Logo und Wortmarke (ART A10) – offen. Refugiumsmusik mit sieben Flammenschichten (AUDIO AF8) – ja. Nur Vokalisen ohne Sprache (AUDIO AF9) – ja.
- **Run und Verderbnis:** längere Runs in späten Regionen (GDD F8) – nein, nur Abgrund ~12 min. Läuterung im Run (GDD F9, CORRUPTION V1) – nein. Verderbnis ab erstem Run (V4) – nach dem ersten Run ≥ 5:00. Vier Altäre pro Run (V5) – ja, Playtest. Verderbte Relikte mit Vor- und Nachteil (V3, PROGRESSION P6) – ja. Lore-Chance beim Abgrundboten (V7, P7) – 15 %.
- **Meta und Endgame:** Endgame mit Nachtgraden und Endloser Nacht (GDD F15) – ja, nach MVP. Nachtsiegel kosten Funkenkerne (P9) – ja. Tagesglut nur lokal (P4) – ja. Seed-Runs ohne FK (P5) – ja. Funkenbaum kostenlos zurücksetzen (P2) – ja. Pool-Verwaltung (P3) – ja, ab Run 2. Lichtscherben-Bestand bis ca. 15–18 h (P10) – ja. Level-up heilt nicht (P1) – nein.
- **Gegner:** Erbfeinde-Regel R3 (ENEMY E5) – ja. Verzerrte Gegner im Abgrund (E7) – nach MVP. Regionswächter ohne Arena (E3) – ja.
- **Bedienung und Barrierefreiheit:** Spieltempo-Option 80 % (UI O9) – nein, prüfen. Gamepad nach MVP (UI O13) – ja. Schadenszahlen an (UI O11, ART A9) – ja. Alternative Gefahrenfarbe (ART A8) – ja. Verschiebbares HUD (UI O16) – nach MVP. Mehrere Spielstände/Export (UI O8) – einer, Export nach MVP. Stumm-Taste M (AUDIO AF10) – ja.
- **Umfang:** 57 Waffen (drei pro Familie, WEAPON WQ1) – ja. Druiden-Verwandlungen mit eigenen Sprites nach dem MVP (ART A7) – ja. Schriften Cinzel / Alegreya selbst gehostet (ART A6) – ja.
- **Technisch, ohne Entscheidung des Projektinhabers** (an Project Director / Performance Engineer / Software Architect): Audio-Speicherbudget (AF3), Opus vs. Vorbis (AF5), Safari (AF6), Phaser-Audio-Busse (AF7), Quelldateien im Repo (ART A12), Klassenvorschau als Phaser-Szene (UI O10), Beschwörungsgrenze (C14).

---
## 5. Aufträge für die Korrekturrunde

Reihenfolge: zuerst die Punkte für blockierende Konflikte (fett). Jeder Besitzer ändert nur sein Dokument und markiert erledigte Annahmen und Kanon-Vorschläge als „entschieden, siehe DESIGN_REVIEW Cxx“.

**Stand 2026-12-02: Korrekturrunde läuft.** Grundlage sind diese Aufträge **plus** `docs/DECISIONS.md` (Abschnitt 2 verbindlich, Abschnitt 4 Standardentscheidungen, Abschnitt 5 Folgen, Abschnitt 7 Widersprüche). Offene Fragen in den Einzeldokumenten, die dort entschieden sind, werden als „entschieden – siehe DECISIONS Qxx“ markiert, nicht gelöscht.

### game-designer – `GAME_DESIGN.md`, `CORRUPTION_SYSTEM.md`, `DESIGN_REVIEW.md` (erledigt 2026-12-02)
1. GDD: Entscheidungen eingearbeitet (Kanon-Protokoll 8.18-17 bis 8.18-26): Abschnitt 1.5 Produktion/Marke/Sprache, Silent Choir und Königreichsnamen bestätigt, `dash` 1 Ladung / 3 s im Kanon, Startklassen und Hunter-Regel, Spezialisierungsdialog, Pfadregeln, keine Waffenseltenheit, Kampf-Grundregeln (Projektile, Rüstung), Run-Längen, Endgame nach der ersten spielbaren Version, zentrale Spielzeit ohne Spieltempo-Option, Abschnitt 11 als „erste spielbare Version“ (Milestone 2 + 3), F1–F15 als entschieden markiert.
2. CORRUPTION: Madness-Alternative „Bleierne Glieder“ für `madness_no_mirror` (6.3.1), keine Läuterung, Freischaltung nach Run ≥ 5:00, `restless_dead` in der ersten spielbaren Version, Namen mit `subtitle_key`, V1–V7 entschieden.
3. DESIGN_REVIEW: Abschnitt 4 als ersetzt markiert, Nachträge zu C03, C12, C15, C22.

### Ergänzende Aufträge aus den Entscheidungen (zusätzlich zu DECISIONS 5.2)
- **ui-ux-designer:** Madness-Widget und Altarvorschau für `madness_no_mirror` auf „Bleierne Glieder – verlangsamt, kein Ausweichen“ umstellen; Dash-Anzeige in der Phase gesperrt darstellen; UI 1247 (Ersatz-Nachteil nur −35 %) angleichen (`CORRUPTION_SYSTEM.md` 6.3.1). Untertitel der Verderbnisnamen als eigener Schlüssel.
- **roguelite-progression-specialist:** Freischaltbedingung für `restless_dead` so legen, dass sie in der ersten spielbaren Version erreichbar ist (`GAME_DESIGN.md` 11.2, `CORRUPTION_SYSTEM.md` 5.1); Lore-Fragment 15 % beim Abgrundboten; Hunter-Freischaltung `run_survived: 360` erst wirksam, wenn der Hunter umgesetzt ist.
- **software-architect:** `player_state` `madness_episode` (Feld `variant`: `mirror` | `leaden`), Feld `accessibility_variant` (Einstellungs-ID + Ersatz-Bausteine), Feld `subtitle_key` in Verderbnisdaten; zentrale Spielzeitquelle mit globalem Zeitfaktor (DECISIONS Q22).
- **combat-weapon-specialist:** Sperre von `dash` als Effekt-Baustein bzw. Buff-Modifikator (für Madness-Variante und Black Covenant) in COMBAT 12 vorsehen; Q20 in COMBAT 4.6 und `blocked_by_obstacles` als bestätigt markieren.
- **project-director:** Roadmap auf Milestone 2 (spielbarer Kern) und Milestone 3 (Verderbnis, Meta, Refugium) nach `GAME_DESIGN.md` 11 umstellen.

### combat-weapon-specialist – `COMBAT_SYSTEM.md`
1. **C02:** Abschnitt 12.2 um die Bausteine bzw. Felder ergänzen: `pull`, `barrier`, Buff-Modifikatoren `negate_charges`, `block_cone`, `parry_window`, `life_floor`, `untargetable`; Zone `blocks_enemies`; `imbue`; Zielmodi `densest`, `most_status`, `self`. Mit MAGIC abstimmen.
2. **C04:** Abschnitt 10 an Kanon 8.4 anpassen (Klassifizierung nach Quelle, Zusatzschaden ändert nichts, Kinder erben, Merkmalstreffer mit Schule = magisch).
3. **C05:** alle Längen als Welteinheiten kennzeichnen (Text „px = u“).
4. C06: 7.6 und 12.1 – Stagger-Mechanik festlegen (Eskalation **oder** Sperre), Flag `staggerable`, Punkteskala so, dass der Zielwert (Stagger alle 25–35 s mit Betäubungsquelle in R1) erreichbar ist; mit ENEMY abstimmen.
5. C16: Tabelle 6.2 Elite/Boss-Spalten (`slow`/`chill`) an ENEMY K1 angleichen.
6. C19: 6.1 Regel 8 um die Chaos-Ausnahme ergänzen.
7. Kanon-Übernahmen aus 8.18 (area, duration, damage_reduction, life_steal-Deckel) als „bestätigt“ markieren.

### combat-weapon-specialist – `WEAPON_SYSTEM.md`
1. **C01:** Zuordnungstabelle „Startwaffe je Klasse“ (28 Zeilen, echte IDs) anlegen; Parameter `allowed_elements` (Elementarklinge) und `target_priority` als allgemeine Waffenparameter definieren. MVP: `ashen_longsword`, `cinder_staff`, `tristorm_blade`.
2. C15: Spalte „Seltenheit“ in `base_weight` (Vorschlag 100 / 70 / 45) überführen; W1 als abgelehnt markieren.
3. C09: `soul_lantern` ist auch eine Passiv-ID in MAGIC – mit MAGIC klären, wer umbenennt (Vorschlag: Passiv).
4. C06: `stagger_power`-Werte nach der neuen Skala prüfen.
5. C05: Reichweiten als Welteinheiten kennzeichnen.

### class-system-specialist – `CLASS_SYSTEM.md`
1. **C01:** 3.3 und alle Klassenkapitel auf die Waffen-IDs aus WEAPON umstellen; Sonderverhalten (Leitelement, Runen, Zielvorrang) ins Klassenmerkmal verschieben.
2. **C02:** Bausteinnamen aus COMBAT 12.2 verwenden (Block, Parade, Wall, Lebensuntergrenze, nicht angreifbar, Zug).
3. C08: `abyss_caller` auf das neue Abklingmodell umstellen (Vorschlag: 3 %/s, Zusatzabklingen 1/s).
4. C09: exklusive Passive mit `class_only` kennzeichnen; Merkmal `reach` (Spearmaster) umbenennen oder Funkenbaum-Knoten `reach` umbenennen lassen (globale ID-Eindeutigkeit).
5. C13: Paladin „Gebrochenes Licht“ als freigegeben markieren.
6. C14: Beschwörungsgrenzen unter Vorbehalt des Performance Engineers.
7. Klassenzähler als `player_state` (Unterart `counter`) führen; Feld `complexity` (UI K8) ergänzen.

### magic-ability-specialist – `MAGIC_SYSTEM.md`
1. **C02:** Bausteinnamen angleichen (`rune` → `trap` + Tag `rune`, `summon` → `ally`, `knockback` → Feld), Barriere, Zug und Zielverlust mit COMBAT/ENEMY abstimmen.
2. **C03/C04:** 1.4 Hinweis auf K1 als entschieden markieren; 12.1 Tabelle: verzauberte Waffentreffer zählen wie die Waffe (physisch), 12.2 bleibt.
3. C08: 11.2 Beispielrechnung mit dem neuen Abklingmodell neu rechnen; `void_eruption` als freigegeben markieren.
4. C09: Tag `spell` an Passiven nach `synergy_tags` verschieben; `soul_lantern` (Passiv) umbenennen; MVP-Passive (M8) auf höchstens 4 begrenzen.
5. C14: globalen Deckel 12 als Standard, Klassenregel bis 20/24 laut Kanon 8.18.
6. C18: Tabelle 2.2 – Waffenangriff „aktive Magie“ bei magischen/hybriden Waffen: **ja**, Zauber: nein.

### enemy-boss-designer – `ENEMY_BOSS_DESIGN.md`
1. **C05:** Sichtfläche 1920 × 1080 u statt 1 600 × 900: Spawnabstände (`edge_ring`, Sichtrand), Leinenregel, Abgrundbote-Abstand nachrechnen; A1/A2/E2 als entschieden markieren.
2. C06: Stagger-Schwellen an die COMBAT-Skala anpassen; Zielwert 25–35 s in R1 nachweisen.
3. C10: Zielmodell in Abschnitt 9 ergänzen (Verbündete mit `aggro_weight`, `target_lost`).
4. C11: Spawnraten bzw. Größenklassen so abstimmen, dass das Essenz-Budget ±15 % trifft (Überschlag 7–8 min derzeit +38 %).
5. C12: Takt R5 und Silent Choir nach Schiedsregel (Spiellogik führt) mit AUDIO festlegen; Ankündigungen in ganzen Schlägen ≥ Mindestwerte; nach Q3.
6. K1–K9 als angenommen markieren (2.4 Mitternacht 60 % ist damit Kanon).

### roguelite-progression-specialist – `PROGRESSION_SYSTEM.md`
1. C09: 3.1 umformulieren (Passiv-Pool = allgemein + magisch + klassenexklusiv; PROGRESSION führt die Gesamtliste); `kindling` u. a.: Objektart-Bezüge in `synergy_tags`; Knoten `reach` ggf. umbenennen (Kollision mit CLASS).
2. C11: Essenz je Kugelgröße und je Rolle als verbindliche Tabelle; Budget für den Abgrund bis 9:00 ergänzen.
3. C13: `gravebloom` für alle Pfade.
4. C21: `queens_tear` auf −40 % (Deckel `damage_reduction`).
5. C25: Gewichtsregel für den Weaponmaster („Familie noch nicht ausgerüstet ×2“).
6. K1–K7 als angenommen markieren.

### ui-ux-designer – `UI_UX_GUIDELINES.md`
1. C22: Spezialisierungsdialog immer bei Level 15 (A wählbar, B als Umriss); Funkenbaum-Reset kostenlos (PROGRESSION 5.2).
2. HUD: `player_state`-Anzeigen einheitlich (Klassenzähler, Verderbnis-Zustände, Schatten-Zustand), Taktanzeige R5 nach C12.
3. K1–K8 als angenommen markieren; Einstellungs- und Aktions-IDs aus Kanon 2.3 übernehmen.

### art-director – `ART_DIRECTION.md`
1. AN1/K1 als entschieden markieren (Kanon 8.1: 1920 × 1080 u); Verhältnis Art-Pixel zu Welteinheit bleibt bei ART.
2. `color.corruption.eye` und die Abyss-Gaze-Darstellung (heller Umriss ohne Augenleuchten) gemäß CORRUPTION 6.8/10.2 aufnehmen.
3. K2–K5 als angenommen markieren.

### audio-designer – `AUDIO_DESIGN.md`
1. C12: Verdammnis-Tempo an den Spiellogik-Takt koppeln (Empfehlung 72 BPM, ungerade Takte nur in Schichten ohne Pulsfunktion); Silent Choir 72/84/96 nur nach ENEMY-Nachweis.
2. K1–K5 als angenommen markieren.

### software-architect – `TECHNICAL_ARCHITECTURE.md` und `src/shared/canon`
Siehe Abschnitt 6.

---

## 6. Abhängigkeiten: Kanon-Nachzug in `src/shared/canon`

Der software-architect zieht folgende Kanon-Änderungen nach (nur IDs und Konstanten; Werte stehen in Daten):

| Datei | Änderung | Quelle |
|---|---|---|
| `tags.ts` | Form-Tags ergänzen: `stance`, `leap`, `transformation`, `buff`, `imbue`. Neue Tag-Kategorie `enemy_kind`: `undead`, `spirit`, `abyssal`, `cursed_mortal`, `plant`, `beast`, `construct` (nur für Gegnerdaten und Bedingungen). Datenmodell: Feld `synergy_tags` neben `tags` (8.11). | 8.11, C09 |
| `input.ts` | Aktions-IDs `ui_confirm`, `ui_back`, `ui_tab_prev`, `ui_tab_next`, `ui_compare`, `reroll`, `banish`, `skip`. Einstellungs-IDs `facing_mode`, `auto_aim`, `madness_no_mirror`, `corruption_vfx_reduced`, `high_contrast_outlines`, `blood_display`, `auto_pause_on_blur`. | 2.3 |
| `progression.ts` | Pickups/Interaktionsobjekte: `chest_elite`, `chest_relic`, `chest_corrupted` (statt nur `chest`), `secret_shrine`. Begriffe `codex`, `spark_tree`. | 8.10, 10.2 |
| `combat.ts` | Mechanik-ID `stagger`; Kampf-Modifikator `damage_reduction` (Deckel 0,40); Spielerzustände `player_state` (`attunement`, `frenzy`, `hunger`, `shadow_veil`, `concealed`, `exposed`, `glory`); Zielmodi für Fähigkeiten `densest`, `most_status`, `self`. | 8.3, 8.6, 8.7 |
| `attributes.ts` | Deckel ergänzen: Lebensraub max. 0,04 × `max_health` pro Sekunde; `duration` auf Statuseffekte max. +0,50, nicht auf `stun`/`freeze`/`fear`. Definition `area` (Fläche, lineare Maße √). | 8.3 |
| `world.ts` | Konstanten: sichtbare Weltfläche 1920 × 1080 u, Spieler-Grundtempo 200 u/s, max. Zugtempo 120 u/s. Regionsmechaniken `fog_bank`, `shallow_water`, `blood_pool`, `ember_crack`, `bell_tower`, `void_zone`; Ereignisse `fog_wall`, `flood`, `blood_moon`, `ember_storm`, `death_knell`, `rift`. `abyss_herald`/`revenant` bleiben Sondergegner (keine Rollen); `revenant` mit `source_enemy_id`. | 8.1, 4.3, 8.15 |
| `corruption.ts` | `abyss_echo`; Abklingmodell der temporären Verderbnis (5 %/s, mind. 0,5/s; nach 3 s ohne Zuwachs +2/s) als Daten. | CORRUPTION 3.1, 9.3 |
| ID-Typen | Typ `sound` (Präfix `sound:`); globale Eindeutigkeit der Inhalts-IDs per Validierungstest. | 8.1 |
| `magic.ts` / `resources.ts` | Manaregel: nur Arcane-Zauber (Fähigkeits-Slot und Klassenfähigkeit); Blutschwelle 0,35 für automatische Blutzauber. | 8.4 |

Weitere Abhängigkeiten:
- **Milestone 1** (Kamera, Bewegung): C05 ist sofort relevant (fester Ausschnitt 1920 × 1080 u, 200 u/s). Die Architektur nennt 1920 × 1080 bereits.
- **Performance Engineer:** Bestätigung der Verbündeten-Grenze 20/24 (C14).
- **Project Director:** Weitergabe der Fragen Q1–Q15, Abstimmung MVP-Umfang (Kanon 11). **Erledigt 2026-12-02:** Fragen beantwortet (`DECISIONS.md`), MVP-Umfang entschieden (DECISIONS Q21, `GAME_DESIGN.md` 11).
- C12 und Teile von C06 hängen an Q3 (Silent Choir). **Q3 ist bestätigt** (DECISIONS Q3); `silent_choir` in `BOSS_IDS`/`REGION_BOSS` (TA T6).
- Zusätzlich für `src/shared/canon` aus den Entscheidungen: `player_state` `madness_episode`; Ausweichen 1 Ladung / 3,0 s als Konstante; Projektilfeld `blocked_by_obstacles` (Spieler `false`, Gegner `true`); globaler Zeitfaktor (Standard 1,0).

---

## Änderungsprotokoll

| Datum | Änderung | Anlass |
|---|---|---|
| 2026-12-02 | Datei angelegt: Konsistenzprüfung Phase C (C01–C25, Kanon-Vorschläge, Fragen Q1–Q15, Aufträge) | Phase C |
| 2026-12-02 | Status „Entscheidungen eingearbeitet, Korrekturrunde läuft“; Kopf-Hinweis: Abschnitt 4 durch `DECISIONS.md` ersetzt; Nachträge zu C03, C12, C15, C22, MAGIC K2, ART K4, W5; Aufträge des game-designer als erledigt und ergänzende Aufträge in Abschnitt 5; Abhängigkeiten in Abschnitt 6 aktualisiert | Entscheidungen des Projektinhabers vom 2026-12-02 (`DECISIONS.md`) |
| 2026-12-04 | Status „abgeschlossen“, Stand 2026-12-04; letzte Widersprüche der Abschlussrunde in `DECISIONS.md` 7 (Nr. 13–22) aufgelöst | Abschlussrunde (project-director) |
| 2026-12-06 | Doku-Abgleich M2 (Detailentscheidungen game-designer, keine Kernmechanik, DECISIONS Q1–Q22 und Z1–Z6 unberührt): (1) Evolutionen pro Angebot höchstens **1** statt 2, Reihenfolge nach Erwerb – PROGRESSION 2.5.5/2.5.6/11/13 und WEAPON 4.2 angeglichen; Grund: nur eine Wahl pro Angebot, eine zweite Evolution verdrängt bei 3 Optionen die freie Wahl. (2) Magnetwerte des progression-specialist übernommen (250 u/s, 1 500 u/s², max. 900 u/s, 16 u) – PROGRESSION 2.1; geprüft gegen Grundtempo 200 u/s, Höchsttempo 320 u/s, Dash 800 u/s, Spielerradius 18 u, Sichtfläche 1920 × 1080 u. (3) UI 12.2 `render_quality` Automatisch/1×–4×, 12.1 `damage_numbers` dreistufig | MILESTONE_2_PLAN „Abstimmung game-designer“ und „Doku-Nachträge“ |
