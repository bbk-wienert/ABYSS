# Magiesystem

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Magieschulen, Zauber, Fähigkeiten, Synergien und Evolutionen von **ABYSS – THE LAST SPARK**. Besitzer: **magic-ability-specialist**.

Dieses Dokument baut auf dem Kanon in `GAME_DESIGN.md` (Abschnitt 8, einschließlich Änderungsprotokoll 8.18) auf. Begriffe, IDs, Attribute, Ressourcen, Schadensarten, Statuseffekte, Tags, Slots und Pfadregeln stammen von dort. Bei einem Widerspruch gilt der Kanon. Die Schnittstelle zur Verderbnis richtet sich nach `CORRUPTION_SYSTEM.md`, Abschnitt 3.1 und 7. Entscheidungen des Projektinhabers und Standardentscheidungen stehen in `DECISIONS.md`, die Konfliktauflösungen in `DESIGN_REVIEW.md` (DR); beide sind hier eingearbeitet.

Kennzeichnungen:
- **Startwert:** Alle Zahlen sind Startwerte für das Balancing und werden in den Datendateien gepflegt.
- **Vorschlag:** Die Regel braucht eine Kanon-Änderung oder die Zustimmung eines anderen Besitzers (siehe Abschnitte 19 und 20).
- **Annahme:** Die Regel stützt sich auf ein System, dessen Dokument noch nicht fertig ist (siehe Abschnitt 19).
- **Entschieden:** Die Frage oder Annahme ist geklärt; die Quelle steht dabei („entschieden – siehe DECISIONS Qxx / DR Cxx“).
- **Nach v1:** Inhalt ist bewusst zurückgestellt und gehört nicht zur ersten spielbaren Version (MVP aus `GAME_DESIGN.md` 11, Milestone 2 + 3, DECISIONS Q21 a).

---

## Inhalt

1. Grundregeln der Magie
2. Fähigkeitstypen und Abgrenzungen
3. Zahlenrahmen für Zauber
4. Die sieben Schulen im Überblick
5. Elementarmagie
6. Nekromantie
7. Blutmagie
8. Seelenmagie
9. Chaosmagie
10. Schattenmagie
11. Verderbnismagie
12. Union: Magie und Waffe
13. Allgemeine magische Passive
14. Synergien zwischen Schulen
15. Evolutionen und Fusionen (Fusionen: nach v1)
16. Lesbarkeitsregeln für Effekte
17. Datenmodell eines Zaubers
18. Testkriterien
19. Annahmen über andere Systeme
20. Kanon-Änderungsvorschläge
21. Offene Fragen (alle entschieden)
- Änderungsprotokoll

---

## 1. Grundregeln der Magie

### 1.1 Was ist ein Zauber?

Ein **Zauber** (`spell`) ist eine Fähigkeit mit gesetzter Schule (`school`) und dem Tag `spell` (Kanon 8.7). Jeder Zauber ist **aktive Magie** (Kanon 8.2.1), auch wenn er automatisch oder passiv ausgelöst wird.

Ein Effekt ist aktive Magie, sobald **eine** Bedingung zutrifft: Tag `spell`, gesetzte `school`, er verbraucht Mana oder eine Schulressource, oder er ist eine Beschwörung (Baustein `ally` mit `ally_type: summon`, Objektart-Tag `summon`). Maßgeblich ist, was ein Objekt **ist** (`tags`, `school`, Kosten). Bezüge auf andere Objekte („stärkt Zauber“) stehen in `synergy_tags` und machen das Objekt nicht zu Magie (Kanon 8.2.1, 8.11; entschieden – siehe DR C09).

**Keine** Zauber sind:
- Angriffe magischer und hybrider Waffen. Sie tragen den Schul-Tag, aber nicht `spell`. Boni auf „Zauber“ wirken nicht auf Waffen. Sie **sind aber aktive Magie** und unterliegen damit den Pfadfiltern (Kanon 8.2.1; entschieden – siehe DR C18).
- Lichtschaden (`radiant`) des Letzten Funkens, Eid-Effekte (`oath`) und Techniken (`technique`). `radiant` ist auch für Steel **keine** Magie (entschieden – siehe DECISIONS Q13).
- Verderbnis-Verbesserungen (`corruption_boon`). Sie sind Pakte.

### 1.2 Pfade und Schulzugang

| Pfad | Zauber | Schulen | Beschwörungen | Kosten der Zauber |
|---|---|---|---|---|
| `steel` | **nie** | keine | nein | – |
| `arcane` | ja, ausschließlich Zauber | alle sieben | ja | Mana plus Schulpreis |
| `union` | ja, gemischt mit Techniken | `elemental_magic`, `blood_magic`, `soul_magic`, `shadow_magic`, `chaos_magic` | **nein** | kein Mana; Union-Faktor auf die Abklingzeit plus Schulpreis (1.4) |

- Zauber, Passive und Relikte mit Schul-, Zauber- oder Mana-Bezug tragen einen **Pfadfilter** (`paths`). Steel bekommt sie nie angeboten.
- Nekromantie, Verderbnismagie und jeder Zauber mit `summon` tragen `paths: [arcane]`. Union hat keine Nekromantie, keine Verderbnismagie und keine Beschwörungen (entschieden – siehe DECISIONS Q13).
- Ein Arcane-Zauber verursacht nie `physical`-Schaden. Das gilt auch für Beschwörungen.

### 1.3 Mana (Arcane)

Kanonwerte (8.4): Bereich 0–100, Start 100, Regeneration 5/s. Treffer der magischen Waffe geben +1 (max. +5/s). Bonus über `resource_gain`.

**Regeln dieses Dokuments:**

1. **Jeder Arcane-Zauber kostet Mana pro Auslösung**, auch automatische Zauber (Kanon 8.4; entschieden – siehe DECISIONS Q5, DR C03). Das Mana wird im Moment der Auslösung abgezogen. Union-Zauber, Ultimates und Effekte von Klassenmerkmalen (`class_passive`) kosten kein Mana.
2. **Warten statt Fehlschlagen:** Reicht das Mana nicht, wechselt ein automatischer Zauber in den Zustand **„wartet“** (`waiting`). Er löst aus, sobald genug Mana da ist. Seine Abklingzeit beginnt erst nach der Auslösung.
3. **Warteschlange:** Warten mehrere Zauber, lösen sie in der Reihenfolge aus, in der sie bereit wurden (FIFO). Kein Zauber kann einen anderen dauerhaft blockieren.
4. **Bedingte Zauber** (z. B. „braucht eine Leiche“): Ist die Bedingung nicht erfüllt, wartet der Zauber **ohne** Manakosten und prüft alle 0,25 s erneut.
5. **Klassenfähigkeit:** Fehlt Mana beim Tastendruck, wird die Eingabe 0,4 s gepuffert. Reicht das Mana danach immer noch nicht, schlägt die Eingabe ohne Kosten und ohne Abklingzeit fehl. Die Manaleiste blinkt, und ein kurzer Ton erklingt.
6. **Abklingzeit und Mana:** `cooldown_reduction` verkürzt Abklingzeiten, senkt aber keine Kosten. Mehr Abklingzeitreduktion heißt also mehr Manaverbrauch pro Sekunde. Daraus entsteht das Mana-Management im späten Run.
7. Ultimates kosten **kein** Mana (1.6).
8. **Keine Manareserve** für die Klassenfähigkeit: Automatische Zauber dürfen das Mana bis 0 verbrauchen (Startwert 0; entschieden – siehe DECISIONS M3, Playtest).

**Mana-Budget (Designabsicht):**

| Situation | Verbrauch | Einnahme | Ergebnis |
|---|---|---|---|
| 3 automatische Zauber auf Stufe 1 | ca. 5,5–6,5 Mana/s (je 1,5–2,4/s) | 5/s Regeneration + bis 5/s aus Waffentreffern | ausgeglichen, Reserve für die Klassenfähigkeit |
| 3 Zauber auf Stufe 5, 30 % Abklingzeitreduktion | ca. 9–11 Mana/s | wie oben | knapp; Zauber warten gelegentlich |
| wie oben plus `resource_gain` +40 % | ca. 9–11 Mana/s | ca. 12/s | stabil |

Richtwert pro Zauber: **1,5–2,5 Mana pro Sekunde** auf Stufe 1, gemessen als Kosten / Abklingzeit.

### 1.4 Union: Zauber ohne Mana

Union hat kein Mana, sondern Resonanz (Kanon 8.4). Deshalb gilt für Union-Zauber:

- **Kein Manaverbrauch.** Stattdessen erhalten Union-Zauber den **Union-Faktor ×1,2 auf ihre Abklingzeit** (Startwert; entschieden – siehe DECISIONS Q5, M2; Playtest). Er gleicht aus, dass Union Zauber nie warten lassen muss und zusätzlich physische Waffen trägt.
- **Schulpreise gelten unverändert:** Blutmagie kostet Leben, Seelenmagie Seelen, Chaos würfelt, Schatten hängt von der Verborgenheit ab.
- **Direkte Zaubertreffer sind magische Treffer** für die Resonanz. Folgt ein physischer Treffer innerhalb von 1,5 s, gibt es +4 Resonanz (Kanon 8.4).
- Jeder Union-Zauber **verzaubert** zusätzlich die Waffe (Abschnitt 12).
- Die Union-Klassenfähigkeit kostet Resonanz (1.7).

Die Klarstellung, dass die Manaregel nur für Arcane gilt (früher Vorschlag K1), ist **entschieden** – siehe Kanon 8.4 (8.18-3), DR C03, DECISIONS Q5.

### 1.5 Schulpreise

Jede Schule hat einen **eigenen, sichtbaren Preis** (Kanon 8.12). Starke Effekte kosten mehr als Mana.

| Schule | Preis | Sichtbar über |
|---|---|---|
| Elementar | Mana; falsch kombinierte Elemente löschen sich gegenseitig aus (**Auslöschung**) | Zischen und Dampf am Ziel, Symbol „Auslöschung“ |
| Nekromantie | braucht Leichen; ohne Leichen warten Zauber oder wirken schwächer | Leichen leuchten, wenn sie beansprucht werden |
| Blut | kostet Leben | Lebensleiste pulsiert, roter Abzug wird angezeigt |
| Seele | Seelen müssen erst gesammelt werden | Seelenzähler im HUD |
| Chaos | Schadenswurf und Fehlschläge mit Nebenwirkungen | Würfelsymbol über dem Spieler, eigener Klang |
| Schatten | stark aus der Verborgenheit, schwach bei Gegnerkontakt | Zustandssymbol „verborgen / entblößt“ |
| Verderbnis | erhöht die temporäre Verderbnis und löst damit Schwellen-Nachteile aus | schraffierter Anteil der Verderbnisanzeige |

### 1.6 Funke und Ultimate

- Die Ultimate wird bei **Funke = 100** ausgelöst (Taste Q). Sie kostet den gesamten Funken und **nie Mana**.
- Ultimates von Arcane- und Union-Klassen sind **entweder** Zauber (mit Schule, Tags `ultimate` und `spell`) **oder** Funkenkraft ohne Schule (Tags `ultimate` und `radiant`). Welche Variante eine Klasse bekommt, regelt `CLASS_SYSTEM.md`.
- **Schulpreis bei Ultimates:**

| Schule | Preis der Ultimate |
|---|---|
| Elementar | keiner |
| Nekromantie | verbraucht alle Leichen im Radius als Verstärkung, wirkt auch ohne Leichen |
| Blut | 10 % des **aktuellen** Lebens (tötet nie) |
| Seele | verbraucht alle Seelen als Verstärkung, wirkt auch ohne Seelen |
| Chaos | **kein Fehlschlag**; Schadenswurf eingeengt auf ×0,9–1,3 |
| Schatten | gewährt beim Auslösen 2 s Verborgenheit |
| Verderbnis | +10 temporäre Verderbnis (`CORRUPTION_SYSTEM.md` 7) |

- **Machtbudget (Richtwert für `CLASS_SYSTEM.md`):** Eine Ultimate auf Stufe 1 entspricht etwa **8 s** des Einzelziel-DPS des Referenz-Builds zum Auslösezeitpunkt. Dazu kommt eine Flächenwirkung, die den Bildschirm von `swarm`-Gegnern räumt. Stufe 2: ×1,3. Stufe 3: ×1,6 oder eine neue Eigenschaft.

### 1.7 Klassenfähigkeiten mit Schule

Die Klassenfähigkeit (`class_ability`, Rechtsklick) ist fest pro Klasse (Kanon 8.7). Ist sie ein Zauber, gelten diese Rahmenwerte:

| Pfad | Kosten | Mindest-Abklingzeit | Schulpreis |
|---|---|---|---|
| Arcane | 20–40 Mana | 4 s | zusätzlich; Verderbnis +5 temporär; Blut darf hier bis auf 1 Leben senken (Spielerentscheidung) |
| Union | 25–50 Resonanz | 3 s | zusätzlich |

Konkrete Klassenfähigkeiten stehen in `CLASS_SYSTEM.md`.

**Identitätsregel Union (Kanon 8.2.5):** Jede Union-Klasse startet mit einer Waffe **und** mindestens einem Zauber oder einer Klassenfähigkeit mit Schule. Diese Regel prüft `CLASS_SYSTEM.md`, die Zauberdaten dazu kommen aus diesem Dokument.

---

## 2. Fähigkeitstypen und Abgrenzungen

### 2.1 Fähigkeitstypen

| Typ | Kanon-ID | Auslösung | Slot | Max. Stufe | Beispiel |
|---|---|---|---|---|---|
| **passiv** | `passive` (Upgrade) oder `class_passive` | dauerhaft oder Auslöserregel, **ohne eigene Wirkungsinstanz** | Passiv-Slot (4) oder keiner | 5 bzw. – | `mana_ward` (13) |
| **automatisch** | `auto` | Timer (`timed`) oder Ereignis (`on_hit`, `on_kill`, `on_damaged`, `on_dash`, `on_status_applied`) | Fähigkeits-Slot (3) | 5 | `ember_volley` |
| **aktiv** | `active` | Spielereingabe; im Spiel ausschließlich die Klassenfähigkeit (Rechtsklick) | keiner | 3 | Klassenfähigkeit |
| **ultimativ** | `ultimate` | Taste Q bei Funke = 100 | keiner | 3 | Klassen-Ultimate |

- Alle Zauber in diesem Dokument sind **automatische** Zauber für die Fähigkeits-Slots.
- Erzeugt ein Upgrade eine eigene Wirkungsinstanz (Projektil, Fläche, Aura, Kette, Beschwörung, Buff), ist es eine **Fähigkeit** und kein Passiv (Kanon 8.7).

### 2.2 Zauber, Technik und Co.

| Merkmal | Zauber (`spell`) | Technik (`technique`) | Waffenangriff | Eid / Licht (`oath`, `radiant`) |
|---|---|---|---|---|
| Schule | gesetzt | **keine** | magische und hybride Waffen: Schule und Schul-Tag, ohne `spell`; physische Waffen: keine | keine |
| Schadensarten | Schulschaden | `physical`, `radiant` | je Familie | `radiant` |
| Kosten | Mana (Arcane) oder Union-Faktor, plus Schulpreis | keine Ressource; Abklingzeit; darf mit `resolve` skalieren | keine (Ausnahme: Blutklingen dürfen Leben kosten, Kanon 8.4) | keine |
| Pfade | Arcane, Union | Steel, Union | je Familie | alle |
| aktive Magie | immer | nie | **magische und hybride Waffen: ja** (Pfadfilter); physische Waffen: nein | nein |
| Boni auf „Zauber“ | ja | nein | nein (auch nicht bei magischen Waffen) | nein |

Entschieden – siehe Kanon 8.2.1 (8.18-8), DR C18: Angriffe magischer und hybrider Waffen sind aktive Magie, aber keine Zauber.

### 2.3 Techniken – Rahmen

Kanon 12 weist Techniken diesem Dokument gemeinsam mit `CLASS_SYSTEM.md` zu. Bis zur Abstimmung gilt dieser Rahmen:

- Techniken nutzen **dieselben Effekt-Bausteine und dasselbe Datenmodell** wie Zauber (Abschnitt 17), aber mit `school: null`, Tag `technique` und ohne `spell`.
- Sie haben **keine Kosten** außer der Abklingzeit. Steel-Techniken dürfen mit `resolve` skalieren (z. B. +0,5 % Schaden pro Punkt Kampfgeist).
- Sie erzeugen nichts „aus dem Nichts“ an fernen Orten. Jeder Effekt geht von Waffe, Körper oder einer Aura um den Spieler aus. Das entspricht der Paladin-Regel in Kanon 8.2.3 und gilt hier für alle Techniken.
- Technik-Treffer von Union-Klassen zählen für die Resonanz als **physische** Treffer.
- Den Technik-Pool erstellen der Class System Specialist und der Magic & Ability Specialist **gemeinsam** auf Basis dieses Rahmens (entschieden – siehe DECISIONS M1).

---

## 3. Zahlenrahmen für Zauber

Grundlage sind die Balancing-Zielwerte (`GAME_DESIGN.md` 9). Referenz-Einzelziel-DPS des Builds: 20 (0:00) → 130 (4:30) → 350 (8:30).

| Größe | Richtwert |
|---|---|
| Einzelziel-DPS eines automatischen Zaubers auf Stufe 1 ohne Passive | 5–10 (Einzelziel-Zauber am oberen Rand) |
| Einzelziel-DPS auf Stufe 5 ohne Passive | 15–35; Steigerung ×2,8–3,6 gegenüber Stufe 1 |
| Anteil der drei Fähigkeits-Slots am Build-DPS um 8:30 | ca. 30–40 % (Waffen ca. 50 %, Klassenfähigkeit ca. 10–15 %) |
| Flächenzauber | geringeres Einzelziel-DPS, dafür 5- bis 15-facher Flächenwert (Kanon 9.3) |
| Manakosten | 1,5–2,5 Mana/s pro Zauber auf Stufe 1 (1.3) |
| Schulzuschlag | Blut +30 % Schadensbudget (Lebenskosten), Chaos +10 % (Fehlschläge), Schatten 0 % (Bonus und Malus gleichen sich aus) |
| Stufenschritte | Jede Stufe bringt eine spürbare Änderung: mehr Instanzen, mehr Fläche, kürzere Abklingzeit oder neue Eigenschaft. Stufe 5 bringt immer eine **qualitative** Neuerung. |

**Stufenmuster** (Richtlinie, nicht zwingend): Stufe 2 Form (Anzahl, Fläche, Ziele), Stufe 3 Schaden (+35–45 %), Stufe 4 Takt oder Dauer, Stufe 5 neue Eigenschaft.

**Statusschaden:** Wie stark `burn`, `bleed`, `rot` und `taint` ticken, legt `COMBAT_SYSTEM.md` 6 fest (`dot_ratio` als Anteil des auslösenden Treffers). Zauber geben nur **Chance** und **Stapel** an (entschieden – siehe DR C19, COMBAT 6.1/6.2).

**Kampf-Grundregeln für Zauber** (entschieden – siehe DECISIONS Q20, Q22, M10; DR C16):
- **Rüstung:** Gegnerrüstung wirkt gegen **alle** Schadensarten, also auch gegen direkte Zaubertreffer (Q20 b). DoT-Ticks (Status, Zonen-Ticks, Strahl-Ticks) ignorieren Rüstung (COMBAT 6.1). Die DPS-Richtwerte in diesem Dokument gelten gegen Rüstung 0; gegen gepanzerte Gegner sind Zauber mit Ticks und Statusschaden entsprechend relativ stärker.
- **Hindernisse:** Zaubergeschosse des Spielers fliegen **durch Hindernisse** (`blocked_by_obstacles: false`); Gegnerprojektile werden blockiert (Q20 a). Flächen, Zonen, Ketten und Strahlen ignorieren Hindernisse ebenfalls.
- **Kontrolle nach Gegnerrang** (Kanon 8.6): normale Gegner voll; `elite` und `abyss_herald`: Dauer von `stun`, `freeze` und **`fear` ×0,5**, Wirkung von `slow`/`chill` ×0,75; `miniboss`, `boss` und Regionswächter: kein `stun` (nur Stagger-Leiste), statt `freeze` −30 % Tempo, immun gegen `fear`, `slow`/`chill` ×0,5. Die Werte von `COMBAT_SYSTEM.md` 6.2 sind maßgeblich.
- **Zeitbasis:** Alle Zeiten dieses Dokuments (Abklingzeiten, Ticks, Dauern, Mana-Regeneration, Warte-Prüfungen, Abklingen der temporären Verderbnis, Schattenzustände) laufen über die zentrale Spielzeit mit **globalem Zeitfaktor** (Q22). Eine Option „Spieltempo“ gibt es in der ersten spielbaren Version nicht; Zauberlogik darf trotzdem nie eine eigene Uhr verwenden.

---

## 4. Die sieben Schulen im Überblick

| Schule | ID | Schaden | Status | Kernmechanik | Preis | Arcane-Klassen (P = primär, S = sekundär) | Union-Klassen |
|---|---|---|---|---|---|---|---|
| Elementarmagie | `elemental_magic` | `fire`, `frost`, `lightning` | `burn`, `chill` → `freeze`, `shock` | Reaktionen zwischen Elementen | Mana; Auslöschung bei Feuer + Frost | Elementalist P, Druid P, Runemage P, Arcanist S | Magic Swordsman P, Runeknight P, Dragon Knight P (Feuer), Storm Knight P (Blitz), Battlemage S |
| Nekromantie | `necromancy` | `necrotic` | `rot`, `slow` | Leichen erzeugen und verbrauchen, kurzlebige Diener | braucht Leichen | Necromancer P, Druid S | – (Kanon) |
| Blutmagie | `blood_magic` | `blood` | `bleed` | Opfer gegen Macht, Lebensentzug | kostet Leben | Warlock S | Bloodblade P, Dragon Knight S, Soul Warrior S |
| Seelenmagie | `soul_magic` | `soul` | `soul_mark` | Seelen sammeln, dann entladen | Seelen erst sammeln | Summoner P, Soul Mage P | Soul Warrior P, Arcane Duelist S |
| Chaosmagie | `chaos_magic` | `chaos` | Zufallsliste (9.2) | Schadenswurf, Zufallsstatus | Varianz und Fehlschläge | Arcanist P, Summoner S, Illusionist S, Runemage S | Battlemage P, Arcane Duelist P, Runeknight S, Shadowblade S |
| Schattenmagie | `shadow_magic` | `shadow` | `curse`, `fear`, `weaken`, `slow` | Verborgenheit verstärkt | schwach bei Gegnerkontakt | Illusionist P, Necromancer S | Shadowblade P, Bloodblade S |
| Verderbnismagie | `corruption_magic` | `corruption` | `taint` | Kraft des Abgrunds, skaliert mit dem Pegel | temporäre Verderbnis | Warlock P, Soul Mage S | – (Kanon) |

**Effektsprache (Vorschlag für den Art Director, endgültig in `ART_DIRECTION.md`):** Jede Schule ist an ihrer **Form** erkennbar, nicht nur an ihrer Farbe.

| Schule | Farbe (Richtung) | Formsprache | Klang (Richtung, für `AUDIO_DESIGN.md`) |
|---|---|---|---|
| Elementar – Feuer | Glut-Orange, Kern hellgelb | züngelnde Flammen, Funkenflug nach oben | Fauchen, Knistern |
| Elementar – Frost | blasses Cyan, Weiß | klare, kantige Kristalle, gerade Linien | Klirren, Knacken |
| Elementar – Blitz | kaltes Weiß mit gelblichem Rand | Zickzack-Linien, kurze Blitze ohne Nachleuchten | trockenes Knallen |
| Nekromantie | Knochenbleich, verrottetes Grün | Knochensplitter, zäher Nebel am Boden | Knirschen, hohles Stöhnen |
| Blut | dunkles Karmin, Weinrot | Tropfen, Fäden, flüssige Bögen | nasses Reißen, Herzschlag |
| Seele | geisterhaftes Blaugrün | Schlieren, Spiralen, angedeutete Gesichter | leises Wehklagen, Hall |
| Chaos | Magenta mit wechselnden Farbsprenkeln | zerbrochene Geometrie, versetzte Splitter | verzerrtes Glas, rückwärts laufende Töne |
| Schatten | tiefes Indigo, Schwarz mit violettem Rand | Rauch, Negativ-Silhouetten, Ranken | gedämpftes Flüstern |
| Verderbnis | Schwarz mit blutroten und verrottet grünen Adern | Risse, Adern, schwarze Flamme | tiefes Dröhnen, verzerrter Chor |

**Konflikt mit der Warnfarbe:** Feuer und Blut liegen nahe an typischen Warnfarben (Rot, Orange). Die Warnfarbe für gegnerische Angriffsankündigungen ist **exklusiv**: `color.danger` = `signal_red` `#FF2B2B` (`ART_DIRECTION.md` 3.3.1). Kein Spielereffekt verwendet sie; Feuer (Glut-Orange) und Blut (dunkles Karmin) halten sichtbaren Abstand dazu (entschieden – siehe DECISIONS M6, Kanon 1.3).

---

## 5. Elementarmagie (`elemental_magic`)

### 5.1 Steckbrief

- **Thema:** Naturgewalten. Drei Elemente, die miteinander reagieren.
- **Kernmechanik:** Elementare Statuseffekte bleiben am Ziel. Trifft ein zweites Element, entsteht eine **Reaktion**.
- **Preis:** Mana. Außerdem **löschen sich Feuer und Frost gegenseitig aus**: Wer sie auf dieselben Ziele wirft, verliert Schaden.
- **Schadensarten:** `fire`, `frost`, `lightning`; alle tragen zusätzlich `elemental`.
- **Status:** `burn`, `chill` (bei 5 Stapeln `freeze`), `shock`.
- **Pfade:** Arcane, Union.

### 5.2 Elementare Reaktionen

Eine Reaktion entsteht, wenn ein Treffer eines Elements ein Ziel trifft, das bereits den Status eines **anderen** Elements trägt. Pro Ziel ist höchstens **eine Reaktion alle 0,5 s** möglich. Reaktionen sind Ereignisse, **keine** Statuseffekte.

| Kombination (Reihenfolge egal) | Reaktion | ID | Wirkung (Startwert) | Bewertung |
|---|---|---|---|---|
| Feuer + Blitz (`burn` + `shock`) | **Überladung** | `overload` | entfernt `burn` und `shock`; Explosion (`aoe`) Radius 70 px, 60 % des auslösenden Treffers als dessen Schadensart; Gegner werden 30 px zurückgestoßen (Feld `knockback`) | Belohnung |
| Frost + Blitz (`chill` ab 3 Stapeln oder `freeze` + `shock`, bzw. Blitz auf `chill`/`freeze`) | **Splitterbruch** | `shatter` | +40 % Schaden auf den auslösenden Treffer, gegen `freeze` +80 %; ein `freeze` endet; Gegner im Radius 80 px erhalten 1 `chill` | Belohnung |
| Feuer + Frost (`burn` + `chill`/`freeze`) | **Auslöschung** | `quench` | entfernt beide Status; der auslösende Treffer verursacht **−25 % Schaden**; kurzer Dampf ohne Schaden | **Preis** |

- Entfernte Status gelten als **verbraucht**: Restlicher Schaden über Zeit und erreichte Stapel gehen verloren.
- Chaos-Treffer mit elementarem Zufallsstatus lösen Reaktionen aus (Synergie 14.1).
- Waffen mit Elementschaden (z. B. `elemental_blade`) lösen Reaktionen ebenfalls aus. Die Elementarklinge wechselt ihr Element pro Hieb (DECISIONS WQ5); über den Waffenparameter `allowed_elements` (DR C01, z. B. `tristorm_blade` mit `[fire, lightning]`) lässt sich Auslöschung vermeiden (Annahme A9).

### 5.3 Zauber

#### 5.3.1 Glutsalve (`ember_volley`)
*Schießt Glutgeschosse auf den nächsten Gegner und setzt ihn in Brand.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, Abklingzeit 1,5 s |
| Ziel | `nearest`, Reichweite 650 px |
| Baustein | `projectile` ×2, Fächer 12°, 480 px/s, kein Durchschlag |
| Kosten | 3 Mana (2,0/s) |
| Schaden, Status | 7 `fire` je Geschoss; `burn` 100 % |
| Stufen | **2:** +1 Geschoss · **3:** Schaden 7 → 10 · **4:** Abklingzeit 1,5 → 1,2 s · **5:** +1 Geschoss (4), Geschosse durchschlagen 1 Gegner |
| Tags | `spell`, `elemental_magic`, `fire`, `elemental`, `projectile`, `status_burn`, `timed` |
| DPS-Richtwert | St. 1 ≈ 9 · St. 5 ≈ 33 (Einzelziel, ohne Brand) |

#### 5.3.2 Flammensäule (`flame_pillar`)
*Lässt unter einer Gegnergruppe eine brennende Säule aufsteigen.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 4,0 s |
| Ziel | `densest` (dichteste Gruppe aus 3 Stichproben) im Umkreis von 450 px |
| Baustein | `zone`, Radius 70 px, Dauer 2,5 s, Tick 0,5 s |
| Kosten | 8 Mana (2,0/s) |
| Schaden, Status | 6 `fire` je Tick; `burn` 100 % |
| Stufen | **2:** Radius 70 → 90 px · **3:** Schaden 6 → 9 · **4:** +1 Säule · **5:** Dauer 2,5 → 3,5 s; am Ende bersten die Säulen (20 `fire`, Radius 110 px) |
| Tags | `spell`, `elemental_magic`, `fire`, `elemental`, `zone`, `aoe`, `dot`, `status_burn`, `timed` |
| DPS-Richtwert | St. 1 ≈ 7,5 · St. 5 ≈ 21 je Ziel; hoher Flächenwert |

#### 5.3.3 Frostkreis (`frost_ring`)
*Ein Kältering breitet sich vom Spieler aus und verlangsamt alles, was er berührt.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 3,5 s |
| Ziel | `around` (um den Spieler) |
| Baustein | `aoe`, wachsender Ring bis Radius 160 px in 0,4 s; trifft jeden Gegner einmal |
| Kosten | 7 Mana (2,0/s) |
| Schaden, Status | 10 `frost`; 2 Stapel `chill` |
| Stufen | **2:** Radius 160 → 200 px · **3:** Schaden 10 → 15, `chill` 2 → 3 Stapel · **4:** Abklingzeit 3,5 → 2,8 s · **5:** ein zweiter Ring folgt nach 0,6 s (zusammen 6 Stapel, also sicheres `freeze` bei Nicht-Bossen) |
| Tags | `spell`, `elemental_magic`, `frost`, `elemental`, `aoe`, `status_chill`, `status_freeze`, `defense`, `timed` |
| DPS-Richtwert | St. 1 ≈ 3 · St. 5 ≈ 11; Kontrollzauber |

#### 5.3.4 Hagelsplitter (`hail_shards`)
*Ein Kegel aus Eissplittern in Blickrichtung.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 2,0 s |
| Ziel | `facing` |
| Baustein | `cone`, Winkel 50°, Reichweite 260 px, sofortiger Treffer |
| Kosten | 4 Mana (2,0/s) |
| Schaden, Status | 11 `frost`; 1 Stapel `chill` |
| Stufen | **2:** Winkel 50 → 70° · **3:** Schaden 11 → 16 · **4:** Reichweite 260 → 340 px, `chill` 1 → 2 Stapel · **5:** eine zweite Welle folgt nach 0,3 s |
| Tags | `spell`, `elemental_magic`, `frost`, `elemental`, `cone`, `status_chill`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5,5 · St. 5 ≈ 16 je Ziel im Kegel |

#### 5.3.5 Kettenblitz (`arc_lightning`)
*Ein Blitz springt von Gegner zu Gegner.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 1,8 s |
| Ziel | `nearest`, Reichweite 400 px |
| Baustein | `chain`, 3 Sprünge (4 Ziele), Sprungweite 160 px, −10 % Schaden pro Sprung |
| Kosten | 4 Mana (2,2/s) |
| Schaden, Status | 12 `lightning`; `shock` 100 % |
| Stufen | **2:** Sprünge 3 → 5 · **3:** Schaden 12 → 17 · **4:** Abklingzeit 1,8 → 1,4 s · **5:** 2 Ketten gleichzeitig; kein Schadensverlust mehr pro Sprung |
| Tags | `spell`, `elemental_magic`, `lightning`, `elemental`, `chain`, `status_shock`, `timed` |
| DPS-Richtwert | St. 1 ≈ 6,7 · St. 5 ≈ 24 |

#### 5.3.6 Sturmkugeln (`storm_orbs`)
*Blitzkugeln umkreisen den Spieler und treffen alles, was ihnen zu nahe kommt.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 6,0 s |
| Ziel | `around` |
| Baustein | `orbit`, 2 Kugeln, Bahnradius 110 px, eine Umdrehung in 1,6 s, Dauer 4 s; Treffer-Abklingzeit pro Gegner 0,5 s |
| Kosten | 10 Mana (1,7/s) |
| Schaden, Status | 8 `lightning` pro Kontakt; `shock` 50 % |
| Stufen | **2:** +1 Kugel · **3:** Schaden 8 → 12 · **4:** Dauer 4 → 5,5 s · **5:** jede Kugel entlädt alle 1,0 s einen Blitz auf einen Gegner im Umkreis von 150 px (8 `lightning`) |
| Tags | `spell`, `elemental_magic`, `lightning`, `elemental`, `orbit`, `status_shock`, `defense`, `timed` |
| DPS-Richtwert | St. 1 ≈ 7 · St. 5 ≈ 21 plus Entladungen |

---

## 6. Nekromantie (`necromancy`)

### 6.1 Steckbrief

- **Thema:** Tote erheben, Verfall.
- **Kernmechanik:** Ein Teil der Zauber **erzeugt** Leichen (über `rot`), ein Teil **verbraucht** sie für Flächenschaden und Diener.
- **Preis:** braucht Leichen. Verbrauchende Zauber warten ohne Leichen oder wirken schwächer.
- **Schadensart:** `necrotic`. **Status:** `rot`, `slow`.
- **Pfade:** nur Arcane (Kanon 8.2.5).

### 6.2 Schulressource `corpses` (Leichen)

| Regel | Startwert |
|---|---|
| Lebensdauer einer Leiche | 5 s (Kanon) |
| Maximal gleichzeitig | 30 (Kanon) |
| Chance auf eine Leiche bei normalem Kill | 40 % |
| Kill mit `rot` | Leiche garantiert (Kanon); ist das Limit erreicht, ersetzt sie die älteste Leiche |
| Elite-Kill | garantierte Leiche, zählt beim Verbrauch als **3 Leichen** |
| Boss | keine Leiche; Bossmechaniken können eigene Leichen erzeugen (`ENEMY_BOSS_DESIGN.md`) |
| Erzeugung | **nur**, wenn der Spieler mindestens eine Fähigkeit, Waffe oder Klassenfähigkeit mit Tag `necromancy` besitzt (Performance) |
| Beanspruchung | Ein Zauber reserviert seine Leichen im Moment der Auslösung. Eine Leiche wird nie doppelt verbraucht. |
| Darstellung | dunkler Umriss am Boden; verrottet grünes Glimmen in der letzten Sekunde; beanspruchte Leichen leuchten kurz auf |

**Diener (`summon`):** Baustein `ally` mit `ally_type: summon` (COMBAT 12.2; entschieden – siehe DR C02). Diener greifen den nächsten Gegner im Umkreis von 300 px um den Spieler an (Leine). Ihre Kills zählen als Kills des Spielers (Kanon 8.7). Sie skalieren mit `damage`, `duration` und `amount`. Zauber-Beschwörungen sind für normale Gegner und Elites angreifbar (`targetable: true`, `aggro_weight` aus den Daten; Zielmodell `ENEMY_BOSS_DESIGN.md` 9, DR C10); Waffen-Beschwörungen sind es nicht (DECISIONS C6).

**Grenze für Verbündete** (entschieden – siehe DR C14, Kanon 8.15): Standard **12** gleichzeitig ohne Klassenregel. Klassen dürfen in ihren Daten `max_active` höher setzen: dauerhaft höchstens **20**, kurzzeitig (≤ 10 s, z. B. Ultimate) bis **24** – unter Vorbehalt der Bestätigung durch den Performance Engineer (DECISIONS Abschnitt 6, CLASS O5).

### 6.3 Zauber

#### 6.3.1 Verfallsgeschoss (`wither_bolt`)
*Ein durchschlagendes Geschoss, das Fäulnis verbreitet und so Leichen erzeugt.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 1,4 s |
| Ziel | `nearest`, Reichweite 600 px |
| Baustein | `projectile`, 420 px/s, Durchschlag 2 |
| Kosten | 3 Mana (2,1/s) |
| Schaden, Status | 8 `necrotic`; +1 Stapel `rot` |
| Stufen | **2:** Durchschlag 2 → 4 · **3:** Schaden 8 → 11 · **4:** +1 Geschoss · **5:** +2 Stapel `rot` pro Treffer; tötet das Geschoss einen Gegner, teilt es sich in 2 Geschosse |
| Tags | `spell`, `necromancy`, `necrotic`, `projectile`, `status_rot`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5,7 · St. 5 ≈ 16 plus Fäulnis |

#### 6.3.2 Knochendorne (`bone_spikes`)
*Leichen brechen auf und lassen Knochendorne aus dem Boden schießen.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 2,5 s |
| Ziel | bis zu 2 Leichen im Umkreis von 350 px, bevorzugt die mit den meisten Gegnern daneben |
| Baustein | `aoe` je Leiche, Radius 80 px |
| Kosten | 6 Mana (2,4/s); verbraucht 1 Leiche je Ausbruch |
| Schaden, Status | 18 `necrotic` je Ausbruch; **ohne Leiche:** ein Dorn unter dem nächsten Gegner mit 50 % Schaden und Radius 60 px |
| Stufen | **2:** Leichen 2 → 3 · **3:** Schaden 18 → 26 · **4:** Radius 80 → 105 px · **5:** jeder Ausbruch gibt 1 `rot` und `slow` und verschießt 3 Knochensplitter nach außen (`projectile`, 10 `necrotic`) |
| Tags | `spell`, `necromancy`, `necrotic`, `aoe`, `status_rot`, `status_slow`, `timed` |
| DPS-Richtwert | St. 1 ≈ 7 · St. 5 ≈ 10 je Ziel; hoher Flächenwert |

#### 6.3.3 Hüllen erheben (`raise_husk`)
*Eine Leiche steht als kurzlebiger Diener wieder auf.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 3,0 s; wartet ohne Kosten, wenn keine Leiche in Reichweite ist |
| Ziel | 1 Leiche im Umkreis von 400 px |
| Baustein | `ally` (`ally_type: summon`, Nahkampfdiener, `targetable: true`), Lebensdauer 12 s, max. 3 gleichzeitig (+`amount`) |
| Diener | 40 Leben; Angriff alle 1,2 s: 6 `necrotic`, `rot` 30 % |
| Kosten | 8 Mana pro Diener; 1 Leiche |
| Stufen | **2:** max. 3 → 4 Diener · **3:** Schaden 6 → 9, Leben +50 % · **4:** Lebensdauer 12 → 16 s · **5:** Diener zerbersten bei Tod oder Ablauf (20 `necrotic`, Radius 80 px; hinterlässt keine Leiche) |
| Tags | `spell`, `necromancy`, `necrotic`, `summon`, `melee`, `status_rot`, `timed` |
| DPS-Richtwert | St. 1 ≈ 15 (3 Diener) · St. 5 ≈ 30 plus Explosionen; abhängig von Leichen |

#### 6.3.4 Fäulnismorast (`rot_mire`)
*Ein faulender Sumpf, in dem Gegner langsamer werden und verrotten.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 6,0 s |
| Ziel | `densest` im Umkreis von 400 px |
| Baustein | `zone`, Radius 100 px, Dauer 4 s, Tick 0,5 s |
| Kosten | 10 Mana (1,7/s) |
| Schaden, Status | 4 `necrotic` je Tick; 1 Stapel `rot` pro Sekunde; `slow` im Feld |
| Stufen | **2:** Radius 100 → 125 px · **3:** Schaden 4 → 6 · **4:** Dauer 4 → 6 s · **5:** Leichen im Morast verfallen nicht, solange er besteht; jede Leiche darin erhöht den Schaden um 15 % (max. +90 %) |
| Tags | `spell`, `necromancy`, `necrotic`, `zone`, `dot`, `status_rot`, `status_slow`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5 · St. 5 ≈ 12 je Ziel plus Fäulnis |

#### 6.3.5 Leichensprengung (`corpse_burst`)
*Alle Leichen in der Nähe explodieren gleichzeitig.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 5,0 s; wartet ohne Kosten, bis mindestens 1 Leiche im Umkreis von 300 px liegt |
| Ziel | alle Leichen im Umkreis von 300 px (max. 6) |
| Baustein | `aoe` je Leiche, Radius 90 px |
| Kosten | 12 Mana (2,4/s); verbraucht alle betroffenen Leichen |
| Schaden, Status | 22 `necrotic` je Explosion |
| Stufen | **2:** max. 6 → 8 Leichen · **3:** Schaden 22 → 32 · **4:** Umkreis 300 → 400 px · **5:** jede Explosion gibt 2 `rot`; Gegner, die durch die Explosion sterben, explodieren nach 0,3 s **einmal** mit (keine weitere Generation) |
| Tags | `spell`, `necromancy`, `necrotic`, `aoe`, `status_rot`, `timed` |
| DPS-Richtwert | St. 1 ≈ 9 · St. 5 ≈ 19 je Ziel; sehr hoher Flächenwert |

**Konkurrenz um Leichen** ist gewollt: `raise_husk`, `bone_spikes` und `corpse_burst` teilen sich denselben Vorrat. Ein Necromancer-Build braucht also einen Leichen-Erzeuger (`wither_bolt`, `rot_mire`).

---

## 7. Blutmagie (`blood_magic`)

### 7.1 Steckbrief

- **Thema:** Opfer, Lebensentzug.
- **Kernmechanik:** Blutzauber kosten Leben und sind dafür **stärker** (+30 % Schadensbudget). Einige Zauber holen Leben über `bleed` und Entzug zurück.
- **Preis:** Leben (Kanon 8.4). Blutzauber **können nicht töten**: Bei zu wenig Leben senken sie es auf 1.
- **Schadensart:** `blood`. **Status:** `bleed`.
- **Pfade:** Arcane, Union.

### 7.2 Lebenskosten

| Regel | Startwert |
|---|---|
| Kostenformen | `health_pct_max` (Anteil am max. Leben) oder `health_pct_current` (Anteil am aktuellen Leben); zusätzlich zu Mana (Arcane) |
| **Blutschwelle** (`blood_threshold`) | Liegt das aktuelle Leben unter **35 %** des Maximums, zahlen **automatische** Blutzauber kein Leben, sondern **warten** (wie bei fehlendem Mana). Automatische Zauber senken das Leben so nie unter die Schwelle. |
| Klassenfähigkeit und Ultimate | ignorieren die Blutschwelle und dürfen bis auf 1 Leben senken (Kanon). Das ist eine bewusste Entscheidung des Spielers. |
| Unverwundbarkeit | Lebenskosten sind **kein Treffer**: Sie lösen keine Unverwundbarkeit, kein `on_damaged` und keine Trefferreaktion aus. |
| Heilung aus Blutzaubern | ist Heilung (`heal`), kein Lebensraub (`life_steal`). Sie fällt nicht unter den Lebensraub-Deckel von 3 %, unterliegt aber Heilungsreduktionen (Kanon 8.3, Verderbnis). Jede Heilquelle eines Blutzaubers hat einen eigenen Deckel pro Sekunde. |
| Darstellung | Bei jeder Zahlung pulsiert die Lebensleiste; der bezahlte Betrag erscheint kurz als dunkelroter Abschnitt. |

Die Blutschwelle ist eine Regel dieses Dokuments innerhalb des Kanons. Sie kann von Klassen (z. B. Bloodblade-Spezialisierung) verändert werden.

### 7.3 Zauber

#### 7.3.1 Blutlanze (`blood_lance`)
*Eine geronnene Lanze durchbohrt eine ganze Reihe von Gegnern.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 1,6 s |
| Ziel | `nearest`, Reichweite 700 px |
| Baustein | `projectile`, 600 px/s, Durchschlag 3 |
| Kosten | 2 % max. Leben + 2 Mana (Union: 2 % max. Leben, Union-Faktor) |
| Schaden, Status | 13 `blood`; +1 Stapel `bleed` |
| Stufen | **2:** Durchschlag 3 → 5 · **3:** Schaden 13 → 18 · **4:** +1 Lanze · **5:** Lanzen kehren am Ende ihrer Reichweite zum Spieler zurück und treffen erneut; jeder Treffer gegen ein blutendes Ziel heilt 0,5 Leben (max. 3 Leben/s) |
| Tags | `spell`, `blood_magic`, `blood`, `projectile`, `status_bleed`, `timed` |
| DPS-Richtwert | St. 1 ≈ 8 · St. 5 ≈ 34 |

#### 7.3.2 Aderfaden (`blood_tether`)
*Blutfäden verbinden den Spieler mit mehreren Gegnern und saugen ihnen Leben aus.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 4,0 s |
| Ziel | bis zu 3 Gegner im Umkreis von 250 px (nächste zuerst) |
| Baustein | `chain` (gehaltene Verbindung), Dauer 3 s, Tick 0,5 s; reißt über 350 px Abstand (Felder `duration`, `tick_interval`, `break_range` für gehaltene Ketten sind in COMBAT 12.2 noch nicht vorgesehen – Abstimmung offen, siehe A1) |
| Kosten | 6 Mana, **kein Leben** (Union: Union-Faktor) |
| Schaden, Status | 5 `blood` je Tick und Ziel; heilt 20 % des verursachten Schadens (max. 3 Leben/s) |
| Stufen | **2:** Ziele 3 → 4 · **3:** Schaden 5 → 7 · **4:** Dauer 3 → 4,5 s · **5:** stirbt ein verbundener Gegner, springt der Faden auf einen neuen (Restdauer bleibt); jeder Tick gibt 1 Stapel `bleed` |
| Tags | `spell`, `blood_magic`, `blood`, `chain`, `dot`, `heal`, `timed` |
| DPS-Richtwert | St. 1 ≈ 7,5 · St. 5 ≈ 14 je Ziel; die Heilquelle der Schule |

#### 7.3.3 Blutwoge (`blood_surge`)
*Der Spieler opfert Blut und schleudert es als Welle um sich. Je verwundeter er ist, desto härter trifft sie.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 4,5 s |
| Ziel | `around` |
| Baustein | `aoe`, Radius 140 px |
| Kosten | 4 % max. Leben + 4 Mana (Union: 4 % max. Leben, Union-Faktor) |
| Schaden, Status | 24 `blood`, +1 % Schaden pro 1 % fehlendem Leben (max. +50 %); 2 Stapel `bleed` |
| Stufen | **2:** Radius 140 → 170 px · **3:** Schaden 24 → 34 · **4:** `bleed` 2 → 3 Stapel, Abklingzeit 4,5 → 3,8 s · **5:** stößt Gegner 60 px zurück (Feld `knockback`); heilt 1 Leben pro getroffenem Gegner (max. 8 pro Auslösung) |
| Tags | `spell`, `blood_magic`, `blood`, `aoe`, `status_bleed`, `defense`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5–8 · St. 5 ≈ 9–13 je Ziel; großer Flächenwert |

#### 7.3.4 Opferritus (`sacrificial_rite`)
*Der Spieler gibt einen Teil seines Lebens und verstärkt dafür kurz alle Zauber.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 12 s |
| Ziel | selbst |
| Baustein | `buff` auf den Spieler, Dauer 5 s |
| Kosten | 8 % **aktuelles** Leben + 2 Mana (Union: 8 % aktuelles Leben, Union-Faktor) |
| Wirkung | alle Zauber +20 % Schaden; Blutzauber kosten während des Ritus kein Leben |
| Stufen | **2:** +20 → +25 % · **3:** Dauer 5 → 6,5 s · **4:** zusätzlich +15 % `area` für Zauber · **5:** jeder Kill während des Ritus heilt 0,5 Leben (max. 4 Leben/s) |
| Tags | `spell`, `blood_magic`, `buff`, `timed` |
| Hinweis | Der Bonus gilt nur für Zauber, nicht für Waffen. Als Buff gehört er zur Bonusgruppe **C – Bedingt** (`conditional`, COMBAT 4.3; entschieden, früher Annahme A2). Der Buff ist ein Spielerzustand (`player_state`, Unterart `buff`, Kanon 8.7). |

#### 7.3.5 Blutsturz (`hemorrhage`)
*Lässt alle Blutungen eines Gegners auf einen Schlag aufbrechen.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 3,5 s; wartet ohne Kosten, bis ein Gegner im Umkreis von 450 px mindestens 3 Stapel `bleed` trägt |
| Ziel | Gegner mit den meisten `bleed`-Stapeln (`most_status`) |
| Baustein | Sofortschaden am Ziel plus `aoe` Radius 90 px |
| Kosten | 3 % max. Leben + 3 Mana (Union: 3 % max. Leben, Union-Faktor) |
| Schaden, Status | verbraucht alle `bleed`-Stapel des Ziels: 6 `blood` pro Stapel; die Fläche verursacht 50 % davon und gibt 1 `bleed` |
| Stufen | **2:** Radius 90 → 120 px · **3:** 6 → 9 Schaden pro Stapel · **4:** verbraucht auch die Stapel der Gegner in der Fläche (zu 50 % Wirkung) · **5:** jeder verbrauchte Stapel heilt 0,3 Leben (max. 6 pro Auslösung) |
| Tags | `spell`, `blood_magic`, `blood`, `aoe`, `status_bleed`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5 (3 Stapel) bis 17 (10 Stapel) · St. 5 ≈ 26 bei 10 Stapeln |

`hemorrhage` verbraucht auch `bleed` aus **physischen** Quellen (Dolche, Äxte). Das ist die Brücke für Union-Klassen wie Bloodblade.

---

## 8. Seelenmagie (`soul_magic`)

### 8.1 Steckbrief

- **Thema:** Seelen sammeln und entladen.
- **Kernmechanik:** Seelenmal (`soul_mark`) und Kills durch Seelenzauber füllen den Seelenzähler. Starke Zauber **verbrauchen** Seelen oder **skalieren** mit ihnen.
- **Preis:** Seelen müssen erst gesammelt werden. Ohne Vorrat warten Verbraucher.
- **Schadensart:** `soul`. **Status:** `soul_mark`.
- **Pfade:** Arcane, Union.

### 8.2 Schulressource `souls` (Seelen)

| Regel | Startwert |
|---|---|
| Bereich | 0–20 (Kanon) |
| Gewinn | +1 pro Kill eines Gegners mit `soul_mark` **oder** pro Kill durch einen Seelenzauber (nicht doppelt) |
| Elite-Kill unter diesen Bedingungen | +3 |
| Verfall | **keiner**; Seelen bleiben bis zum Verbrauch oder Run-Ende (entschieden – siehe DECISIONS M9; Playtest) |
| Soul Hunger | Seelenfragmente zählen für Klassen mit `souls` zusätzlich als 1 Seele (`CORRUPTION_SYSTEM.md` 6.4) |
| Darstellung | Zähler im HUD neben der Pfadressource; bei 20 leuchtet er voll; Seelen fliegen sichtbar vom toten Gegner zum Spieler (max. 8 gleichzeitig sichtbar) |

### 8.3 Zauber

#### 8.3.1 Seelensplitter (`soul_shard`)
*Suchende Geschosse markieren Gegner, damit ihre Seelen beim Tod zum Spieler fliegen.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 1,3 s |
| Ziel | `nearest`, Reichweite 700 px |
| Baustein | `projectile`, zielsuchend (Wenderate 180°/s), 380 px/s |
| Kosten | 3 Mana (2,3/s) |
| Schaden, Status | 8 `soul`; `soul_mark` 100 % |
| Stufen | **2:** +1 Geschoss · **3:** Schaden 8 → 11 · **4:** Durchschlag 1, Abklingzeit 1,3 → 1,1 s · **5:** +1 Geschoss; +0,5 % Schaden pro gehaltener Seele (max. +10 %) |
| Tags | `spell`, `soul_magic`, `soul`, `projectile`, `status_soul_mark`, `timed` |
| DPS-Richtwert | St. 1 ≈ 6 · St. 5 ≈ 33 |

#### 8.3.2 Klagende Seelen (`wailing_souls`)
*Gesammelte Seelen umkreisen den Spieler. Je mehr er hält, desto mehr kreisen.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 5,0 s |
| Ziel | `around` |
| Baustein | `orbit`; Anzahl = 1 + abgerundet (Seelen / 5), also 1–5; Bahnradius 120 px; Dauer 3,5 s; Treffer-Abklingzeit pro Gegner 0,5 s |
| Kosten | 8 Mana (1,6/s); **verbraucht keine** Seelen |
| Schaden, Status | 7 `soul` pro Kontakt; `soul_mark` 100 % |
| Stufen | **2:** Dauer 3,5 → 5 s · **3:** Schaden 7 → 10 · **4:** Bahnradius 120 → 150 px, +1 Grundanzahl · **5:** am Ende fliegt jede Seele auf den nächsten Gegner (15 `soul`) |
| Tags | `spell`, `soul_magic`, `soul`, `orbit`, `status_soul_mark`, `defense`, `timed` |
| DPS-Richtwert | St. 1 ≈ 4–12 · St. 5 ≈ 15–35, je nach Seelen |

#### 8.3.3 Seelenernte (`soul_harvest`)
*Eine geisterhafte Sense mäht in Blickrichtung und markiert alles, was sie trifft.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 3,0 s |
| Ziel | `facing` |
| Baustein | `cone`, Winkel 100°, Reichweite 200 px |
| Kosten | 5 Mana (1,7/s) |
| Schaden, Status | 16 `soul`; `soul_mark` 100 % |
| Stufen | **2:** Winkel 100 → 140° · **3:** Schaden 16 → 24 · **4:** Abklingzeit 3,0 → 2,4 s · **5:** die Sense mäht zusätzlich nach hinten |
| Tags | `spell`, `soul_magic`, `soul`, `cone`, `status_soul_mark`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5 · St. 5 ≈ 10 je Ziel; der Markierer der Schule |

#### 8.3.4 Seelenentladung (`soul_release`)
*Alle gesammelten Seelen explodieren in einer gewaltigen Welle.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 6,0 s; wartet ohne Kosten bis mindestens **5 Seelen** |
| Ziel | `around` |
| Baustein | `aoe`, Radius 160 px + 4 px pro Seele |
| Kosten | 10 Mana (Union: Union-Faktor); **verbraucht alle Seelen** (5–20) |
| Schaden, Status | 12 + 6 pro Seele `soul` (5 Seelen: 42, 20 Seelen: 132) |
| Stufen | **2:** 6 → 8 Schaden pro Seele · **3:** Grundradius 160 → 190 px · **4:** Abklingzeit 6 → 5 s · **5:** nach 0,5 s folgt eine zweite Welle mit 50 % Schaden, die alle Getroffenen mit `soul_mark` belegt |
| Tags | `spell`, `soul_magic`, `soul`, `aoe`, `resource`, `timed` |
| DPS-Richtwert | St. 1 ≈ 12 (bei 10 Seelen) · St. 5 ≈ 28 (bei 10 Seelen) |

#### 8.3.5 Seelenwall (`soul_ward`)
*Wird der Spieler getroffen, opfert er Seelen für einen schützenden Wall.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `on_damaged`, Abklingzeit 10 s; nur bei mindestens 3 Seelen |
| Ziel | selbst |
| Baustein | `barrier` (Schadensabsorption mit Dauer; COMBAT 12.2, entschieden – siehe DR C02) plus `aura` Radius 100 px, Dauer 4 s |
| Kosten | 6 Mana (Union: Union-Faktor); verbraucht 3 Seelen |
| Wirkung | absorbiert Schaden in Höhe von 15 % des max. Lebens; die Aura verursacht 6 `soul`/s an Gegnern darin |
| Stufen | **2:** Absorption 15 → 20 % · **3:** Abklingzeit 10 → 8 s · **4:** bricht der Wall, entsteht eine Welle (25 `soul`, Radius 130 px, `soul_mark`) · **5:** kostet nur 2 Seelen; Absorption 25 % |
| Tags | `spell`, `soul_magic`, `soul`, `aura`, `defense`, `on_damaged`, `resource` |

---

## 9. Chaosmagie (`chaos_magic`)

### 9.1 Steckbrief

- **Thema:** rohe, instabile Kraft.
- **Kernmechanik:** Jede Auslösung macht einen **Chaoswurf**: Schadensmultiplikator, Zufallsstatus und eine Chance auf **Fehlschlag**.
- **Preis:** hohe Varianz und Fehlschläge mit Nebenwirkungen (Kanon 8.12). Ausgleich: +10 % Schadensbudget.
- **Schadensart:** `chaos`. **Status:** Zufall aus der Chaosliste.
- **Pfade:** Arcane, Union.

### 9.2 Chaoswurf

Alle Würfe nutzen den **deterministischen Run-Zufall** (Seed), damit Tests und Wiederholungen reproduzierbar sind.

**Schadenswurf:** Multiplikator gleichverteilt **×0,6 bis ×1,6** (Mittel ×1,1). Gewürfelt wird pro Auslösung; bei Zonen und Pulsen pro Puls.

**Chaosliste** (Zufallsstatus pro Treffer, mit der Statuschance des Zaubers):

| Status | Gewicht | Hinweis |
|---|---|---|
| `burn` | 20 | löst elementare Reaktionen aus (14.1) |
| `chill` | 20 | 1 Stapel |
| `shock` | 20 | |
| `curse` | 15 | |
| `slow` | 10 | |
| `weaken` | 10 | |
| `stun` | 5 | Elites ×0,5; Bosse: nur Stagger-Leiste (Kanon 8.6) |

Der Tick-Schaden eines durch Chaos verursachten Status hat die Art `chaos` (Kanon 8.5; entschieden – siehe DR C19, Ausnahme zu COMBAT 6.1 Regel 8). Betroffen sind die DoTs der Chaosliste (`burn`) sowie jeder andere DoT, den ein Chaos-Treffer auslöst. Der Status selbst ist vollwertig und zählt für Synergien und Reaktionen; elementare Reaktionen hängen am Status, nicht an der Schadensart, und bleiben unberührt. Resistenzen und Boni gegen `chaos` gelten für diese Ticks, solche gegen `fire` nicht.

**Fehlschlag** (`misfire`): **12 %** Chance pro Auslösung (Startwert). Der Zauber wirkt trotzdem, aber mit einer Nebenwirkung:

| Nebenwirkung | ID | Gewicht | Wirkung |
|---|---|---|---|
| Streuung | `scatter` | 40 | Ziel oder Richtung werden zufällig innerhalb der Reichweite gewählt. Volle Wirkung. |
| Leerlauf | `drain` | 25 | Die Auslösung kostet doppeltes Mana (Union: diese Abklingzeit +50 %). Volle Wirkung. |
| Rückschlag | `backlash` | 20 | Der Spieler erhält 3 s `curse` (+10 % erlittener Schaden, Kanon). Der Zauber wirkt mit ×1,3. |
| Aufstauung | `pent_surge` | 15 | Diese Auslösung wirkt mit ×0,5, die **nächste** Chaos-Auslösung mit ×2,0. |

- Fehlschläge sind **immer sichtbar**: magentafarbenes Würfelsymbol über dem Spieler (0,8 s) und ein eigener, kurzer Klang. Bei `backlash` erscheint zusätzlich das Fluch-Symbol im HUD.
- Ein Fehlschlag fügt dem Spieler **nie direkten Schaden** zu und verursacht nie Kontrollverlust (Fairnessregel, Kanon 8.6).
- Ultimates schlagen nie fehl (1.6).

### 9.3 Zauber

#### 9.3.1 Wirrgeschoss (`chaos_bolt`)
*Ein Geschoss, das unberechenbar von Gegner zu Gegner springt.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 1,4 s |
| Ziel | `nearest`, Reichweite 600 px |
| Baustein | `projectile`, 450 px/s; springt zufällig 0–3-mal zu einem neuen Ziel im Umkreis von 200 px |
| Kosten | 3 Mana (2,1/s) |
| Schaden, Status | 11 `chaos` × Wurf; Statuschance 30 % |
| Stufen | **2:** Sprünge 0–3 → 1–4 · **3:** Schaden 11 → 15 · **4:** +1 Geschoss · **5:** jeder Sprung hat 20 % Chance, das Geschoss zu teilen |
| Tags | `spell`, `chaos_magic`, `chaos`, `projectile`, `timed` |
| DPS-Richtwert | St. 1 ≈ 8,6 · St. 5 ≈ 24 (Mittelwert) |

#### 9.3.2 Entropiekugel (`entropy_orb`)
*Eine träge Kugel driftet durch die Gegner und pulsiert mit wechselnden Effekten.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 5,0 s |
| Ziel | `facing` |
| Baustein | langsames `projectile` (90 px/s), Lebensdauer 4 s; `aoe`-Puls alle 0,5 s, Radius 90 px |
| Kosten | 9 Mana (1,8/s) |
| Schaden, Status | 7 `chaos` × Wurf pro Puls; Statuschance 25 % pro Puls und Gegner |
| Stufen | **2:** Radius 90 → 115 px · **3:** Schaden 7 → 10 · **4:** die Kugel lenkt einmal pro Sekunde zur nächsten dichten Gruppe · **5:** am Ende explodiert sie (30 `chaos`, Radius 160 px, Status garantiert) |
| Tags | `spell`, `chaos_magic`, `chaos`, `projectile`, `aoe`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5 · St. 5 ≈ 14 je Ziel |

#### 9.3.3 Weltriss (`rift_tear`)
*Die Wirklichkeit reißt unter einem Gegner auf. Wie groß der Riss wird, weiß niemand.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 4,0 s |
| Ziel | `random` (Gegner im Umkreis von 500 px) |
| Baustein | `zone`, Radius zufällig 60–140 px, Dauer 2 s, Tick 0,4 s |
| Kosten | 7 Mana (1,75/s) |
| Schaden, Status | 6 `chaos` × Wurf je Tick; Statuschance 20 % |
| Stufen | **2:** +1 Riss · **3:** Schaden 6 → 9 · **4:** Dauer 2 → 3 s · **5:** ein endender Riss öffnet sich mit 25 % Chance einmal neu an einem anderen Gegner |
| Tags | `spell`, `chaos_magic`, `chaos`, `zone`, `aoe`, `dot`, `timed` |
| DPS-Richtwert | St. 1 ≈ 8 · St. 5 ≈ 19 je Ziel |

#### 9.3.4 Wilde Kaskade (`wild_cascade`)
*Eine Kettenentladung, die eine unvorhersehbare Zahl an Gegnern trifft.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 2,2 s |
| Ziel | `nearest`, Reichweite 400 px |
| Baustein | `chain`, zufällig 2–6 Sprünge, Sprungweite 180 px; Wurf pro Sprung neu |
| Kosten | 5 Mana (2,3/s) |
| Schaden, Status | 10 `chaos` × Wurf; Statuschance 35 % |
| Stufen | **2:** Sprünge 2–6 → 3–7 · **3:** Schaden 10 → 14 · **4:** Abklingzeit 2,2 → 1,8 s · **5:** jeder Sprung hat 15 % Chance, eine zweite Kette abzuzweigen (max. 2 Abzweigungen) |
| Tags | `spell`, `chaos_magic`, `chaos`, `chain`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5 · St. 5 ≈ 9 je Ziel; sehr breit |

#### 9.3.5 Bruchsiegel (`fracture_sigil`)
*Legt instabile Runen aus, die explodieren, sobald ein Gegner darauf tritt.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 3,0 s |
| Ziel | zufällige Stelle im Umkreis von 250 px, bevorzugt auf dem Weg von Gegnern zum Spieler |
| Baustein | `trap` mit Form-Tag `rune` (DR C02); löst bei Gegnerkontakt aus, spätestens nach 6 s (`detonate_on_timeout`); max. 4 aktiv (`max_active`) |
| Kosten | 6 Mana (2,0/s) |
| Schaden, Status | 24 `chaos` × Wurf, `aoe` Radius 100 px; Statuschance 50 % |
| Stufen | **2:** max. 4 → 6 aktive Siegel · **3:** Schaden 24 → 34 · **4:** Radius 100 → 130 px · **5:** eine Explosion hinterlässt mit 30 % Chance ein neues Siegel an derselben Stelle |
| Tags | `spell`, `chaos_magic`, `chaos`, `rune`, `trap`, `aoe`, `timed` |
| DPS-Richtwert | St. 1 ≈ 9 · St. 5 ≈ 16 je Ziel |

---

## 10. Schattenmagie (`shadow_magic`)

### 10.1 Steckbrief

- **Thema:** Täuschung, Furcht, Unsichtbarkeit.
- **Kernmechanik:** **Verborgenheit**. Schattenzauber sind stärker, wenn der Spieler auf Abstand bleibt, und schwächer, wenn Gegner ihn berühren.
- **Preis:** Bei Gegnerkontakt sind Schattenzauber spürbar schwächer (Kanon 8.12).
- **Schadensart:** `shadow`. **Status:** `curse`, `fear`, `weaken`, `slow`.
- **Pfade:** Arcane, Union.

### 10.2 Schattenzustände des Spielers

Die Zustände sind **Spielerzustände** (`player_state`, Unterart `buff`, Kanon 8.7; entschieden – früher Vorschlag K3), keine Statuseffekte nach Kanon 8.6. Sie wirken **nur auf Schattenzauber** und nur, wenn der Spieler mindestens einen Schattenzauber oder eine Schatten-Klassenfähigkeit besitzt.

| Zustand | ID | Bedingung (Startwert) | Wirkung auf Schattenzauber |
|---|---|---|---|
| **Verborgen** | `concealed` | 1,0 s kein Gegner im Umkreis von 150 px **und** 1,5 s kein erlittener Treffer; **oder** 0,8 s nach jedem Ausweichen (`dash`); **oder** innerhalb von `night_shroud` | **+35 % Schaden**, Furchtchance ×2 |
| Neutral | – | weder verborgen noch entblößt | ±0 |
| **Entblößt** | `exposed` | erlittener Treffer **oder** ein Gegner im Umkreis von 50 px (Kontakt); hält 1,5 s nach dem letzten Kontakt | **−25 % Schaden** |

- Bewertet wird **im Moment der Auslösung** (Momentaufnahme). Zonen und Ketten behalten den Wert ihrer Auslösung.
- Ein Treffer beendet die Verborgenheit sofort. Ausnahme: innerhalb von `night_shroud`.
- Die Umkreisprüfung läuft höchstens alle 0,2 s über das räumliche Gitter (Performance).
- **HUD:** Symbol neben der Pfadressource (geschlossenes Auge = verborgen, offenes Auge = entblößt). Die Spielfigur bekommt im verborgenen Zustand einen dunklen Rauchsaum. Ihr Umriss bleibt **immer** voll sichtbar.
- **Unsichtbarkeit** gegenüber Gegnern gibt es nur über `night_shroud` (KI-Zustand `target_lost`, entschieden – siehe DR C10).

### 10.3 Zauber

#### 10.3.1 Schattenbolzen (`umbral_bolt`)
*Ein Bolzen aus verdichtetem Schatten, der Gegner verflucht.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 1,5 s |
| Ziel | `nearest`, Reichweite 650 px |
| Baustein | `projectile`, 500 px/s |
| Kosten | 3 Mana (2,0/s) |
| Schaden, Status | 10 `shadow`; `curse` 25 % |
| Stufen | **2:** +1 Bolzen · **3:** Schaden 10 → 14 · **4:** `curse` 25 → 50 %, Abklingzeit 1,5 → 1,25 s · **5:** aus der Verborgenheit durchschlagen Bolzen alle Gegner und verfluchen garantiert |
| Tags | `spell`, `shadow_magic`, `shadow`, `projectile`, `status_curse`, `timed` |
| DPS-Richtwert | St. 1 ≈ 6,7 · St. 5 ≈ 22 (verborgen ≈ 30) |

#### 10.3.2 Grauenswelle (`dread_pulse`)
*Eine Welle aus Grauen stößt Gegner in die Flucht und schafft Abstand.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 5,0 s |
| Ziel | `around` |
| Baustein | `aoe`, Radius 150 px |
| Kosten | 7 Mana (1,4/s) |
| Schaden, Status | 10 `shadow`; `fear` 40 % (Elites halbe Dauer ×0,5, Bosse immun; entschieden – siehe DECISIONS M10, DR C16); `weaken` 100 % |
| Stufen | **2:** Radius 150 → 185 px · **3:** `fear` 40 → 60 % · **4:** Schaden 10 → 16, Abklingzeit 5 → 4 s · **5:** Gegner in Furcht erhalten zusätzlich `curse` |
| Tags | `spell`, `shadow_magic`, `shadow`, `aoe`, `status_fear`, `status_weaken`, `status_curse`, `defense`, `timed` |
| Rolle | Schutz- und Abstandszauber; macht Verborgenheit erreichbar |

#### 10.3.3 Nachtschleier (`night_shroud`)
*Ein Feld aus Dunkelheit, in dem der Spieler auch im Getümmel verborgen bleibt.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 12 s |
| Ziel | Position des Spielers bei der Auslösung (bleibt stehen) |
| Baustein | `zone`, Radius 130 px, Dauer 3 s, Tick 0,5 s |
| Kosten | 10 Mana (0,8/s) |
| Wirkung | Im Feld gilt der Spieler als **verborgen**, auch bei Kontakt. Gegner darin erleiden 6 `shadow` je Tick und `slow`. Gegner (außer Elites und Bossen) **außerhalb** verlieren den Spieler aus den Augen: KI-Zustand `target_lost`, sie laufen zu seiner letzten bekannten Position (Zielmodell `ENEMY_BOSS_DESIGN.md` 9; entschieden – siehe DR C10). |
| Stufen | **2:** Radius 130 → 160 px · **3:** Dauer 3 → 4 s · **4:** Schaden 6 → 9, Abklingzeit 12 → 10 s · **5:** wer das Feld verlässt, bleibt noch 1,5 s verborgen |
| Tags | `spell`, `shadow_magic`, `shadow`, `zone`, `dot`, `status_slow`, `defense`, `movement`, `timed` |

#### 10.3.4 Fluchsiegel (`hex_brand`)
*Brandmarkt Gegner. Sterben sie verflucht, entlädt sich das Siegel und verbreitet Furcht.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 3,5 s |
| Ziel | bis zu 2 zufällige, noch nicht gebrandmarkte Gegner im Umkreis von 450 px |
| Baustein | `apply_status` als Markierung (4 s) mit Kind-Baustein `aoe` (Auslöser `on_kill`, bei Stufe 5 zusätzlich `on_expire`), Radius 100 px |
| Kosten | 5 Mana (1,4/s) |
| Schaden, Status | 6 `shadow` beim Anbringen, `curse` 100 %; beim Tod des Ziels innerhalb von 4 s: 18 `shadow`, `fear` 50 % in der Fläche |
| Stufen | **2:** Ziele 2 → 3 · **3:** Entladung 18 → 26 · **4:** die Entladung verflucht alle Getroffenen · **5:** läuft ein Siegel ohne Tod ab, entlädt es sich trotzdem mit voller Wirkung |
| Tags | `spell`, `shadow_magic`, `shadow`, `aoe`, `status_curse`, `status_fear`, `on_kill`, `timed` |
| DPS-Richtwert | St. 1 ≈ 5 · St. 5 ≈ 12 je Ziel; stark bei hoher Kill-Rate |

#### 10.3.5 Greifende Schatten (`grasping_dark`)
*Schattenranken schießen in Blickrichtung aus dem Boden und halten Gegner fest.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 4,0 s |
| Ziel | `facing` |
| Baustein | `zone` als Linie, Länge 300 px, Breite 60 px, Dauer 2 s, Tick 0,5 s |
| Kosten | 6 Mana (1,5/s) |
| Schaden, Status | 8 `shadow` je Tick; `slow` |
| Stufen | **2:** Länge 300 → 380 px · **3:** Schaden 8 → 12 · **4:** Dauer 2 → 3 s · **5:** eine zweite Linie im rechten Winkel (Kreuz) |
| Tags | `spell`, `shadow_magic`, `shadow`, `zone`, `dot`, `status_slow`, `timed` |
| DPS-Richtwert | St. 1 ≈ 8 · St. 5 ≈ 18 je Ziel im Feld |

---

## 11. Verderbnismagie (`corruption_magic`)

### 11.1 Steckbrief

- **Thema:** die rohe Kraft des Abgrunds.
- **Kernmechanik:** Verderbniszauber werden mit steigendem Verderbnispegel stärker, treiben den Pegel aber selbst nach oben.
- **Preis:** temporäre Verderbnis und damit die **Nachteile der Verderbnisstufen** (`CORRUPTION_SYSTEM.md` 4, 7).
- **Schadensart:** `corruption`. **Status:** `taint` (nur durch Verderbnismagie, Kanon 8.6).
- **Pfade:** nur Arcane. Klassen: Warlock (primär), Soul Mage (sekundär).

### 11.2 Schnittstelle zum Verderbnissystem

Die Regeln aus `CORRUPTION_SYSTEM.md` Abschnitt 7 sind verbindlich. Dieses Dokument setzt sie so um:

| Regel | Umsetzung in der Magie |
|---|---|
| 1. Skalierung | Verderbniszauber erhalten **+0,5 % Schaden pro Punkt Gesamtpegel** (max. +50 %). Der Bonus gehört zur Verderbnis-Schadensgruppe (Deckel +100 %). Er wird **pro Treffer** mit dem aktuellen Gesamtpegel berechnet. |
| 2. Preis | Jede Auslösung: automatischer Zauber **+1**, Klassenfähigkeit **+5**, Ultimate **+10** `corruption_temporary`. Die Erhöhung geschieht **vor** der Wirkung, damit die Auslösung bereits vom höheren Pegel profitiert. |
| 3. Folge | Die temporäre Verderbnis kann Stufen auslösen, mit **allen** Vor- und Nachteilen, auch dem Abgrundboten ab Stufe 3. |
| 4. Meta | Temporäre Verderbnis zählt nicht für Meta-Belohnungen und nicht für das geheime Ende. Die Magie meldet nur Änderungen der temporären Verderbnis; die Bewertung macht das Verderbnissystem. |
| 5. Slots | Verderbnismagie belegt Fähigkeits-Slots, nie Verderbnis-Slots, und gewährt nie Verderbnis-Verbesserungen. |
| 6. `taint` | gehört ausschließlich zur Verderbnismagie. Stapel `stack`, max. 5; beim Tod springt `taint` auf einen Gegner in der Nähe über (Kanon). |
| 7. Warlock | Warlock-Sonderregeln stehen in `CLASS_SYSTEM.md` innerhalb dieser Regeln. Klassenregeln dürfen das Abklingen verlangsamen, aber nicht abschalten (CORRUPTION 7, Regel 2). |
| 8. Abklingen | Die temporäre Verderbnis verliert **ständig 5 % ihres Werts pro Sekunde** (mindestens 0,5/s); nach 3 s ohne Zuwachs **zusätzlich 2/s** (`CORRUPTION_SYSTEM.md` 3.1). Die Magie meldet nur Zuwachs und Verbrauch; das Abklingen rechnet das Verderbnissystem. |

**Ventil `void_eruption`** (entschieden – siehe DECISIONS M5, DR C08, CORRUPTION 3.1/7; früher Vorschlag K5): Zauber dürfen temporäre Verderbnis **verbrauchen**, nie die dauerhafte. `void_eruption` (11.3.5) ist der einzige Verbraucher in diesem Dokument.

**Rolle des Ventils im neuen Abklingmodell:** Das ursprüngliche Problem (automatische Zauber lösen öfter als alle 3 s aus, das Abklingen setzt nie ein, ein reiner Verderbnismagier stünde nach etwa 45 s dauerhaft auf 50) ist durch das ständige Abklingen gelöst: Ein Dauerstrom automatischer Verderbniszauber hält einen **Gleichgewichtspegel** von etwa Zuwachs/s × 20. Das Ventil ist deshalb kein Pflichtbaustein mehr, sondern eine **Build-Entscheidung**: Wer `void_eruption` nimmt, hält den Pegel niedrig (weniger Schwellen-Nachteile, z. B. bei hoher dauerhafter Verderbnis knapp unter einer Stufe) und wandelt die Verderbnis in Flächenschaden um. Wer darauf verzichtet, spielt am Gleichgewicht und nutzt Klassenfähigkeit und Ultimate für Spitzen.

**Beispielrechnung** (Arcane-Klasse ohne Klassenregel zum Abklingen, Stufe 1, ohne Abklingzeitreduktion, Mana ausreichend; Startwerte, simuliert in 0,01-s-Schritten):

| Build | Zuwachs/s | Verbrauch | Temporärer Pegel |
|---|---|---|---|
| `abyssal_shard` + `void_maw` + `black_bloom` | 0,71 + 0,14 + 0,25 ≈ 1,1 | – | steigt auf das Gleichgewicht **≈ 22** (1,1 / 0,05); ≈ 14 nach 20 s, ≈ 20 nach 45 s; schwankt danach zwischen etwa 21 und 24 |
| wie oben, plus Klassenfähigkeit (+5) und Ultimate (+10) | Spitzen | – | kurzzeitig ≈ 37; fällt mit 5 %/s zurück (Halbwertszeit des Überschusses ≈ 14 s) |
| `abyssal_shard` + `void_maw` + `void_eruption` (11.3.5) | 0,71 + 0,14 + ≈ 0,07 ≈ 0,92 | ca. 6–7 Punkte etwa alle 14 s | bleibt zwischen etwa 0 und 6; Ausbruch mit ≈ 50 Schaden je Ziel |
| Warlock mit `abyss_caller` (Vorschlag CLASS laut DR C08: 3 %/s, Zusatzabklingen 1/s), erster Build | ≈ 1,1 | – | Gleichgewicht **≈ 37** (1,1 / 0,03) |

Folge für das Balancing: Allein über temporäre Verderbnis erreicht ein Nicht-Warlock die Stufe 1 (`tainted`, ≥ 25) nur mit Spitzen. Die Schwellen-Nachteile werden vor allem im Zusammenspiel mit dauerhafter Verderbnis aus Pakten relevant (z. B. dauerhaft 30 + temporär 22 = 52 → Stufe 2). Das ist gewollt: Verderbnismagie verstärkt den Pakt-Weg, statt ihn zu ersetzen. Die Schwellen an Zaubern (`void_beam` Stufe 5, `black_hail`) liegen deshalb bei **20** temporärer Verderbnis.

### 11.3 Zauber

Alle Verderbniszauber: +1 temporäre Verderbnis pro Auslösung und +0,5 % Schaden pro Punkt Gesamtpegel. Die DPS-Richtwerte gelten bei Pegel 0.

#### 11.3.1 Abgrundsplitter (`abyssal_shard`)
*Splitter aus schwarzem Glas, die Befleckung säen.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 1,4 s |
| Ziel | `nearest`, Reichweite 650 px |
| Baustein | `projectile`, 520 px/s, Durchschlag 1 |
| Kosten | 3 Mana; +1 temporäre Verderbnis |
| Schaden, Status | 9 `corruption`; +1 Stapel `taint` |
| Stufen | **2:** +1 Splitter · **3:** Schaden 9 → 13 · **4:** Durchschlag 1 → 3 · **5:** trifft ein Splitter einen Gegner mit mindestens 3 `taint`, zerspringt er in 2 weitere Splitter (diese splittern nicht erneut) |
| Tags | `spell`, `corruption_magic`, `corruption`, `projectile`, `status_taint`, `timed` |
| DPS-Richtwert | St. 1 ≈ 6,4 · St. 5 ≈ 19 (bei Pegel 50: ×1,25) |

#### 11.3.2 Gierender Schlund (`void_maw`)
*Ein Schlund öffnet sich im Boden und zieht Gegner in sich hinein.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 7,0 s |
| Ziel | `densest` im Umkreis von 450 px |
| Baustein | `zone`, Radius 120 px, Dauer 3 s, Tick 0,5 s; Feld `pull` (Zug zur Mitte) 60 px/s (Elites 50 %, Bosse 0 %; wirkt nur auf Gegner) |
| Kosten | 10 Mana; +1 temporäre Verderbnis |
| Schaden, Status | 7 `corruption` je Tick; 1 Stapel `taint` pro Sekunde |
| Stufen | **2:** Radius 120 → 150 px · **3:** Schaden 7 → 10 · **4:** Dauer 3 → 4 s, `pull` 60 → 90 px/s · **5:** am Ende fällt der Schlund in sich zusammen (40 `corruption`, Radius 150 px, +2 `taint`) |
| Tags | `spell`, `corruption_magic`, `corruption`, `zone`, `aoe`, `dot`, `status_taint`, `timed` |
| DPS-Richtwert | St. 1 ≈ 6 · St. 5 ≈ 17 je Ziel; bündelt Gegner für andere Flächen |

#### 11.3.3 Schwarze Blüte (`black_bloom`)
*Die Befleckung in einer Gegnergruppe bricht auf einen Schlag auf.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 4,0 s; wartet ohne Kosten, bis ein Gegner im Umkreis von 450 px mindestens 2 `taint` trägt |
| Ziel | Gegner mit den meisten `taint`-Stapeln (`most_status`) |
| Baustein | `aoe`, Radius 120 px um das Ziel |
| Kosten | 6 Mana; +1 temporäre Verderbnis |
| Schaden, Status | jeder Gegner in der Fläche verliert alle `taint`-Stapel und erleidet 10 `corruption` pro Stapel; danach +1 frischer Stapel |
| Stufen | **2:** Radius 120 → 150 px · **3:** 10 → 14 Schaden pro Stapel · **4:** Abklingzeit 4 → 3,2 s · **5:** verbraucht nur noch die Hälfte der Stapel (abgerundet) |
| Tags | `spell`, `corruption_magic`, `corruption`, `aoe`, `status_taint`, `timed` |
| DPS-Richtwert | St. 1 ≈ 12 (bei 5 Stapeln) · St. 5 ≈ 22 |

#### 11.3.4 Leerenstrahl (`void_beam`)
*Ein Strahl aus reiner Leere, der langsam der Blickrichtung folgt.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 5,0 s |
| Ziel | `facing`; der Strahl dreht mit höchstens 90°/s nach |
| Baustein | `beam`, Länge 420 px, Breite 26 px, Dauer 1,5 s, Tick 0,25 s |
| Kosten | 9 Mana; +1 temporäre Verderbnis |
| Schaden, Status | 5 `corruption` je Tick; 1 `taint` alle 0,5 s |
| Stufen | **2:** Länge 420 → 520 px · **3:** Schaden 5 → 7 · **4:** Dauer 1,5 → 2,2 s · **5:** bei mindestens 20 temporärer Verderbnis doppelte Breite (Schwelle an das Abklingmodell angepasst, 11.2) |
| Tags | `spell`, `corruption_magic`, `corruption`, `beam`, `dot`, `status_taint`, `timed` |
| DPS-Richtwert | St. 1 ≈ 6 · St. 5 ≈ 12 je Ziel |

#### 11.3.5 Leerenausbruch (`void_eruption`)
*Der Spieler entlädt die angestaute Verderbnis in einer Explosion und senkt so seinen Pegel.*

| Feld | Wert |
|---|---|
| Typ, Auslöser | automatisch; `timed`, 8 s; wartet ohne Kosten, bis mindestens 5 temporäre Verderbnis vorhanden sind |
| Ziel | `around` |
| Baustein | `aoe`, Radius 180 px |
| Kosten | 8 Mana; +1 temporäre Verderbnis, danach **Verbrauch von bis zu 15** temporärer Verderbnis |
| Schaden, Status | 24 + 4 `corruption` pro verbrauchtem Punkt (7 Punkte: 52; 15 Punkte: 84); 2 Stapel `taint` |
| Stufen | **2:** Radius 180 → 210 px · **3:** 4 → 5,5 Schaden pro Punkt · **4:** verbraucht bis zu 20, Abklingzeit 8 → 6,5 s · **5:** danach 4 s lang +20 % `area` für Verderbniszauber |
| Tags | `spell`, `corruption_magic`, `corruption`, `aoe`, `status_taint`, `resource`, `timed` |
| DPS-Richtwert | St. 1 ≈ 3,5–6 je Ziel (hängt vom Zufluss ab: Ausbruch etwa alle 8–14 s) · St. 5 ≈ 8 je Ziel; hoher Flächenwert |
| Hinweis | Kann eine Verderbnisstufe beenden (Hysterese −5 gilt). Freigegeben (entschieden – siehe DECISIONS M5, DR C08). Startwerte an das Abklingmodell aus CORRUPTION 3.1 angepasst: früher Abklingzeit 10 s, Wartegrenze 10, nur 4 pro Punkt – im neuen Modell hätte der Zauber nur etwa alle 28 s ausgelöst (≈ 1,7 DPS). |

---

## 12. Union: Magie und Waffe

Union kanalisiert Magie durch Körper und Klinge. Drei Regeln verbinden Zauber und Waffe: **Resonanz**, **Verzauberung** und der **Union-Faktor** (1.4).

### 12.1 Resonanz

Kanonwerte (8.4): +4, wenn ein physischer Treffer innerhalb von 1,5 s auf einen magischen folgt oder umgekehrt (max. +10/s); Treffer einer Hybridwaffe +2 (max. +6/s). Nach 4 s ohne Gewinn sinkt die Resonanz um 5/s. Bei 100 löst sich **Einklang** (`attunement`) aus: 6 s lang +15 % Schaden und +15 % Angriffstempo, danach fällt die Resonanz auf 0.

**Was als „magischer Treffer“ zählt** – Trefferklassen nach Kanon 8.4 (entschieden – siehe DR C04, Kanon 8.18-4; früher Annahme A7 und Vorschlag K7, K7 nur teilweise angenommen). Die Klasse richtet sich nach der **Quelle**, nicht nach dem Schaden:

| Quelle | zählt als |
|---|---|
| direkter Treffer eines Zaubers (Projektil, Fläche, Kette, Strahl beim Auftreffen, Kegel, Umlauf) | magisch |
| direkter Treffer eines Klassenmerkmals mit Schule | magisch |
| Treffer einer magischen Nebenhandwaffe (`wand`, `arcane_focus`, `soul_focus`) | magisch |
| Treffer einer physischen Waffe oder einer Technik mit `physical`-Schaden | physisch |
| Treffer einer Hybridwaffe | Hybrid (+2, zählt nicht für den Wechsel) |
| **verzauberter Waffentreffer (12.2)** | **wie die Waffe**: physische Waffe → physisch, Hybridwaffe → Hybrid. Der Zusatzschaden der Verzauberung ändert die Klasse nie. |
| Kind-Effekt (z. B. Explosion eines Geschosses) | erbt die Klasse seines Wurzel-Effekts |
| Tick einer Zone, einer Aura, eines Strahls oder eines Status (Schaden über Zeit) | **zählt nicht** (verhindert Resonanz aus Dauerschaden) |
| `radiant`-Treffer ohne Waffe (z. B. Ultimate), Pakteffekte | zählt nicht |

### 12.2 Verzauberung (`imbue`)

**Regel:** Löst ein Union-Zauber aus, verzaubert er die physischen Waffen und Hybridwaffen des Spielers. Baustein: `imbue` (Art bzw. Buff nach COMBAT 12.2; entschieden – siehe DR C02), Form-Tag `imbue` (Kanon 8.11).

| Feld | Startwert |
|---|---|
| Dauer | die nächsten **3 Waffentreffer** innerhalb von **3 s** |
| Zusatzschaden | **+20 %** des Waffentrefferschadens als Schadensart des Zaubers (bei Elementar: die Art des Zaubers) |
| Status | der Status des Zaubers mit **35 %** Chance; Chaos: Zufallsstatus aus der Chaosliste |
| Gleichzeitig | **eine** Verzauberung; eine neue ersetzt die alte |
| Schulpreis | Eine Verzauberung kostet **keinen** weiteren Schulpreis (kein Leben, keine Seelen). Schatten: Verborgen- und Entblößt-Wert wie bei der Auslösung des Zaubers. |
| Darstellung | Die Klinge glüht in der Schulfarbe; jede verbrauchte Ladung wird als kleiner Funke an der Klinge sichtbar abgebaut. |
| Tags | Die Zusatzkomponente trägt den Schul-Tag und die Schadensart, aber nicht `spell`. Boni auf Zauber wirken also nicht auf sie; Boni auf die Schadensart (z. B. +`fire`) wirken nur auf diese Komponente (COMBAT 4.3 Regel 7). |
| Trefferklasse | unverändert die der Waffe (12.1): Eine verzauberte physische Klinge trifft **physisch**. |

Damit entsteht der Union-Rhythmus **Zauber → Klinge → Zauber**: Der Zauber trifft magisch, die verzauberte Klinge trifft physisch (+4 Resonanz für den Wechsel) und trägt den Schulstatus weiter. So füllt sich der Einklang. Diese Lesart ist durch Kanon 8.4 bestätigt; die frühere Tabellenzeile „verzauberter Treffer wie Hybrid“ widersprach ihr und ist entfallen.

### 12.3 Union und Schulen

| Schule | Union-Besonderheit |
|---|---|
| Elementar | Verzauberte Treffer lösen elementare Reaktionen aus. Elementarklingen (`elemental_blade`) und Elementarzauber sollten auf **Feuer + Blitz** oder **Frost + Blitz** gebaut werden, nicht auf Feuer + Frost. |
| Blut | `bleed` aus physischen Waffen zählt für `hemorrhage`. Lebenskosten gelten unverändert, die Blutschwelle ebenfalls. |
| Seele | Verzauberte Kills gegen Ziele mit `soul_mark` geben Seelen (Kanon). |
| Schatten | Ausweichen (`dash`) gibt 0,8 s Verborgenheit. Das passt zu Shadowblade. |
| Chaos | Verzauberte Treffer würfeln nicht und schlagen nie fehl. Nur der Zauber selbst trägt das Risiko. |
| Nekromantie, Verderbnis | für Union gesperrt (Kanon 8.2.5; bestätigt – siehe DECISIONS Q13) |

---

## 13. Allgemeine magische Passive

Passive Upgrades haben **keine eigene Wirkungsinstanz** (Kanon 8.7), belegen einen Passiv-Slot und haben 5 Stufen. Die Werte unten gelten für die Seltenheit `common`. Die Seltenheit vervielfacht die Stufe (×1,0 / ×1,3 / ×1,6 / ×2,0, Kanon 8.9). Alle hier aufgeführten Passive haben Magiebezug und tragen deshalb einen Pfadfilter (`paths`). Reine Attribut-Passive (z. B. `area`, `duration`, `cooldown_reduction`) definiert `PROGRESSION_SYSTEM.md`.

**Passiv-Pool** (entschieden – siehe DR C09, Kanon 8.7/8.11): Der Pool besteht aus den **allgemeinen Passiven** (`PROGRESSION_SYSTEM.md`, pfadneutral), den **magischen Passiven** dieses Abschnitts (mit `paths`) und den **klassenexklusiven Passiven** (`CLASS_SYSTEM.md`, `class_only`). `PROGRESSION_SYSTEM.md` führt die Gesamtliste und die Angebotsregeln.

**`tags` und `synergy_tags`:** Ein Passiv ist selbst keine Magie. Seine `tags` beschreiben nur das Passiv (Objektart `passive`, Auslöser, Thema). Bezüge auf Zauber, Schulen, Schadensarten und Status stehen in **`synergy_tags`**; dort lösen sie die Prüfung auf aktive Magie (Kanon 8.2.1) nicht aus, dürfen aber von Angebotsgewichten ausgewertet werden. Der frühere Tag `spell` an Passiven ist deshalb nach `synergy_tags` verschoben, ebenso Schul-, Schadensart- und Status-Tags.

| ID | Name | Pfade | Wirkung pro Stufe (St. 1 → St. 5) | `tags` | `synergy_tags` |
|---|---|---|---|---|---|
| `spell_weave` | Zauberweben | Arcane, Union | Treffen Zauber **zweier verschiedener Schulen** dasselbe Ziel innerhalb von 2 s, erleidet es 3 s lang mehr Schaden durch Zauber: +6 / +9 / +12 / +15 / +18 % | `passive`, `on_hit` | `spell` |
| `mana_overflow` | Überfluss | Arcane | Solange Mana ≥ 80, verursachen Zauber mehr Schaden: +5 / +8 / +11 / +14 / +17 % | `passive`, `resource` | `spell` |
| `mana_ward` | Manabarriere | Arcane | Ein Teil des erlittenen Trefferschadens wird mit Mana bezahlt (2 Mana pro Lebenspunkt), solange Mana ≥ 20: 8 / 12 / 16 / 20 / 25 % | `passive`, `defense`, `resource`, `on_damaged` | – |
| `resonant_edge` | Resonanzschneide | Union | Einklang dauert länger: +0,5 / +1,0 / +1,5 / +2,0 / +2,5 s; ab Stufe 3 laufen die Zauber-Abklingzeiten während des Einklangs 20 % schneller | `passive`, `resource` | `spell` |
| `prism_heart` | Prismenherz | Arcane, Union | Elementare Reaktionen verursachen mehr Schaden: +10 / +15 / +20 / +25 / +30 %; der Malus der Auslöschung sinkt von −25 % auf −20 / −15 / −10 / −5 / 0 % | `passive` | `elemental`, `elemental_magic` |
| `grave_tending` | Totenpflege | Arcane | Leichen bleiben länger: +1 / +1,5 / +2 / +2,5 / +3 s; jede verbrauchte Leiche gibt 1 Mana | `passive`, `resource` | `necromancy` |
| `vein_bond` | Aderbund | Arcane, Union | Lebenskosten von Blutzaubern sinken: −6 / −9 / −12 / −15 / −18 %; jeder Kill eines blutenden Gegners heilt 0,3 Leben (max. 3 Leben/s) | `passive`, `heal`, `on_kill` | `blood_magic`, `status_bleed` |
| `soul_beacon` | Seelenfanal | Arcane, Union | Kills mit `soul_mark` geben mit Chance eine zusätzliche Seele: 10 / 15 / 20 / 25 / 30 %; Seelenzauber +5 / +8 / +11 / +14 / +17 % `area` | `passive`, `on_kill` | `soul_magic`, `status_soul_mark` |
| `chaos_anchor` | Chaosanker | Arcane, Union | Fehlschlagchance −2 Prozentpunkte pro Stufe (12 % → 2 %); die Untergrenze des Schadenswurfs steigt um +0,05 pro Stufe (0,6 → 0,85) | `passive` | `chaos_magic` |
| `umbral_mantle` | Schattenmantel | Arcane, Union | Verborgenheit tritt früher ein (1,0 s → 0,85 / 0,7 / 0,55 / 0,4 / 0,3 s); Bonus aus Verborgenheit +35 % → +40 / +45 / +50 / +55 / +60 % | `passive`, `movement` | `shadow_magic` |
| `abyss_conduit` | Abgrundleiter | Arcane | `taint` springt beim Tod zusätzlich auf 0 / 0 / 1 / 1 / 2 weitere Gegner; Verderbniszauber +6 / +9 / +12 / +15 / +18 % `area` | `passive` | `corruption_magic`, `status_taint` |

**Umbenennung:** Das Passiv hieß früher `soul_lantern` (Seelenlaterne). Die ID ist an die Waffe `soul_lantern` aus `WEAPON_SYSTEM.md` vergeben; Inhalts-IDs sind global eindeutig (Kanon 8.1). Das Passiv heißt jetzt **`soul_beacon` – Seelenfanal** (entschieden – siehe DR C09). Die Waffe behält ihre ID.

**Bonusgruppen** (COMBAT 4.3; entschieden, früher Annahme A2): `spell_weave` (Zielbedingung), `mana_overflow` (Zustand Mana ≥ 80) und Buffs wie `sacrificial_rite` gehören zur Gruppe **C – Bedingt**; reine Tag-Boni (z. B. „+X % Schaden von `spell`“) zur Gruppe **P – Macht**.

**MVP** (entschieden – siehe DECISIONS Q21 c, Kanon 11): höchstens **4** magische Passive, nämlich `prism_heart`, `spell_weave`, `mana_overflow`, `resonant_edge` (zusätzlich zu den 10 allgemeinen Passiven aus `PROGRESSION_SYSTEM.md`).

**Grenzen:**
- Kein Passiv hebt einen Schulpreis vollständig auf. `chaos_anchor` lässt 2 % Fehlschlag übrig, `vein_bond` mindestens 82 % der Lebenskosten, `prism_heart` beseitigt nur den Schadensmalus der Auslöschung, nicht den Verbrauch der Status.
- `mana_ward` wirkt auf Trefferschaden, nicht auf Lebenskosten und nicht auf Lebensentzug aus Verderbnis.

---

## 14. Synergien zwischen Schulen

Synergien sind **Datenregeln** (`synergy_rule`) aus Auslöser, Bedingungen (Tags, Status am Ziel) und Wirkung. Im Code gibt es keine Einzelfälle. Sie sind immer aktiv, sobald die Bedingungen erfüllt sind. Jede Regel nennt die Klassen, für die sie gedacht ist.

| # | ID | Schulen | Bedingung → Wirkung (Startwert) | Für |
|---|---|---|---|---|
| 14.1 | `chaos_catalyst` | Chaos + Elementar | Ein Zufallsstatus aus Chaos (`burn`, `chill`, `shock`) löst elementare Reaktionen aus. Chaos-Treffer, die eine Reaktion auslösen, würfeln mit Untergrenze ×1,0. | Arcanist, Runemage, Battlemage, Runeknight |
| 14.2 | `boiling_blood` | Elementar (Feuer) + Blut | Ein `fire`-Treffer auf ein Ziel mit `bleed` lässt alle Blutungsstapel sofort einmal ticken (max. 1-mal pro Ziel und Sekunde). | Dragon Knight |
| 14.3 | `cycle_of_decay` | Elementar + Nekromantie | Ein Ziel mit `burn` **und** `rot` erhält pro Sekunde zusätzlich 1 `rot`-Stapel. Stirbt es, entsteht eine Leiche, die beim Verbrauch als 2 Leichen zählt. | Druid |
| 14.4 | `dread_harvest` | Schatten + Nekromantie | Kills an Zielen mit `fear` oder `curse` hinterlassen garantiert eine Leiche. Diener verursachen +20 % Schaden gegen Ziele mit `curse`. | Necromancer |
| 14.5 | `shrouded_wounds` | Schatten + Blut | Blutzauber, die aus der Verborgenheit ausgelöst werden, geben +1 `bleed`-Stapel. Treffer gegen Ziele mit `fear` heilen 0,2 Leben (max. 2 Leben/s). | Bloodblade |
| 14.6 | `soul_toll` | Seele + Blut | Liegt das Leben unter der Blutschwelle, darf ein automatischer Blutzauber statt Leben **1 Seele** zahlen, sofern Seelen vorhanden sind. | Soul Warrior |
| 14.7 | `soul_anchor` | Seele + Chaos | Jede gehaltene Seele senkt die Fehlschlagchance um 0,25 Prozentpunkte (bei 20 Seelen: −5). Ein Fehlschlag kostet 1 Seele, sofern vorhanden. | Summoner, Arcane Duelist |
| 14.8 | `damned_passage` | Seele + Verderbnis | Springt `taint` von einem Ziel mit `soul_mark` über, erhält auch das neue Ziel `soul_mark`. | Soul Mage |
| 14.9 | `black_blood` | Blut + Verderbnis | Je 10 Punkte temporäre Verderbnis sinken die Lebenskosten von Blutzaubern um 5 % (max. −25 %). | Warlock |
| 14.10 | `false_terror` | Schatten + Chaos | Chaos-Treffer gegen Ziele mit `fear` erhalten immer einen Zufallsstatus (Chance 100 %). | Illusionist, Shadowblade |

**Gegenläufige Kombinationen (gewollt):**
- Feuer + Frost auf denselben Zielen: **Auslöschung** (5.2).
- Blutmagie + Shadowheart: halbe Heilung bei gleichen Lebenskosten (`CORRUPTION_SYSTEM.md` 6.2).
- Schatten + Cinder Veins: Stillstand ist verboten, Verborgenheit verlangt aber Abstand. Das funktioniert, ist jedoch anspruchsvoll.
- Nekromantie mit mehreren Leichenverbrauchern ohne Erzeuger: Zauber warten.

---

## 15. Evolutionen und Fusionen

### 15.1 Evolutionen

Regel (Kanon 8.7; entschieden – siehe DR C17): Eine Fähigkeit auf **Stufe 5** plus ihr **Partner** (Stufe egal) → Die Evolution erscheint als **garantierte Option** in der nächsten Level-up-Auswahl **oder** Elite-Truhe (`chest_elite`) und belegt denselben Slot. Partner ist **entweder eine bestimmte ID** (Passiv) **oder ein Attribut** (jedes Passiv, das dieses Attribut verändert). Relikte sind als Partner nur über den reservierten Thema-Tag `evolution_catalyst` möglich (noch nicht genutzt, DECISIONS W5). Eine Evolution ist etwa **1,5-mal** so stark wie die Stufe 5 (für Fähigkeiten zulässig, da sie nur ~25–30 % des Schadens tragen; Prüfmaßstab Klassenziel ±20 %, Kanon 9.8) und ändert immer die Spielweise sichtbar.

Partner der Form „Attribut-Passiv `x`“ meinen jedes Passiv, das dieses Attribut erhöht (Kanon 8.7; die allgemeinen Attribut-Passive stehen in `PROGRESSION_SYSTEM.md`).

| Schule | Basis (St. 5) | Partner | Evolution | ID | Ergebnis |
|---|---|---|---|---|---|
| Elementar | `ember_volley` | `prism_heart` | Glutschwarm | `ember_swarm` | 6 zielsuchende Glutgeschosse; Treffer auf `shock`-Ziele lösen `overload` ohne den 0,5-s-Zeitschutz aus |
| Elementar | `frost_ring` | Attribut-Passiv `duration` | Winterkrone | `winter_crown` | dauerhafte Kälte-`aura` (Radius 180 px, 1 `chill` alle 0,5 s); alle 2,5 s ein Frostring mit vollem Schaden |
| Elementar | `arc_lightning` | `spell_weave` | Sturmgitter | `storm_lattice` | Getroffene Ziele bleiben 1,5 s paarweise mit Blitzlinien verbunden; Gegner, die eine Linie kreuzen, erleiden 10 `lightning` und `shock` |
| Nekromantie | `raise_husk` | `grave_tending` | Knochenwacht | `bone_warden` | Diener werden zu Knochenwächtern: +100 % Leben, 2 Gegner pro Schlag, Lebensdauer 20 s; max. 5 |
| Nekromantie | `corpse_burst` | Attribut-Passiv `area` | Grabesbeben | `grave_quake` | Jede Explosion schickt eine Bodenwelle zur nächsten Leiche im Umkreis von 300 px und sprengt auch diese (bis 3 Glieder) |
| Blut | `blood_lance` | `vein_bond` | Herzspeer | `heart_spear` | Die Lanze bleibt am Ende stecken und bildet 2 s einen Blutbrunnen (Radius 90 px, 8 `blood`/0,5 s); der Spieler heilt sich im Brunnen um 1 Leben/s |
| Blut | `blood_surge` | Attribut-Passiv `max_health` | Rote Flut | `crimson_tide` | Die Woge rollt in drei Ringen nach außen (Radius 140/220/300 px); Lebenskosten bleiben gleich |
| Seele | `soul_release` | `soul_beacon` | Seelensturm | `soul_storm` | Statt einer Explosion kreisen 3 s lang alle verbrauchten Seelen als Sturm um den Spieler; jede Seele trifft einmal pro 0,5 s (10 `soul`) |
| Seele | `wailing_souls` | Attribut-Passiv `duration` | Chor der Verlorenen | `lost_choir` | Die Seelen umkreisen dauerhaft; Anzahl wie bisher nach Seelen, max. 6 |
| Chaos | `chaos_bolt` | `chaos_anchor` | Paradoxsplitter | `paradox_shards` | Jeder Sprung würfelt eigenständig neu; ein Fehlschlag wird stattdessen zu einer Aufstauung mit ×2,0 auf die nächste Auslösung |
| Chaos | `fracture_sigil` | Attribut-Passiv `area` | Zerbrochene Glyphen | `shattered_glyphs` | Siegel verbinden sich zu Dreiecken; Gegner in einem Dreieck erleiden alle 0,5 s 12 `chaos` mit Zufallsstatus |
| Schatten | `umbral_bolt` | `umbral_mantle` | Nachtfall | `nightfall` | Aus der Verborgenheit wird eine Salve aus 6 Bolzen in einem Fächer; jeder Bolzen gibt `curse` und 30 % `fear` |
| Schatten | `night_shroud` | Attribut-Passiv `duration` | Finsternisschleier | `eclipse_veil` | Der Schleier folgt dem Spieler 4 s lang; Gegner darin erleiden zusätzlich `weaken` |
| Verderbnis | `void_maw` | `abyss_conduit` | Abgrundtor | `abyss_gate` | Ein Tor zieht 5 s lang Gegner an; jeder Gegner, der darin stirbt, gibt allen anderen darin +1 `taint` |
| Verderbnis | `abyssal_shard` | `mana_overflow` | Schwarzer Hagel | `black_hail` | 5 Splitter regnen um das Ziel herab (Radius 150 px); ab 20 temporärer Verderbnis 8 Splitter (Schwelle an das Abklingmodell angepasst, 11.2) |

Alle Evolutionen erben Schule, Kosten, Schulpreis und Pfadfilter des Basis-Zaubers. Für Union gelten dieselben Evolutionen, außer bei Nekromantie und Verderbnis.

**MVP:** Evolutionen gehören zur ersten spielbaren Version, soweit Basis-Zauber und Partner im MVP-Pool liegen (21 M8): `ember_swarm` (`prism_heart`), `storm_lattice` (`spell_weave`) und `winter_crown`, falls die 10 allgemeinen MVP-Passive aus `PROGRESSION_SYSTEM.md` ein `duration`-Passiv enthalten. `paradox_shards` und `nightfall` entfallen im MVP, weil ihre Partner (`chaos_anchor`, `umbral_mantle`) nicht zu den 4 MVP-Passiven gehören.

### 15.2 Fusionen – nach v1

> **Nach v1** (entschieden – siehe DECISIONS Q9, M7; DR K2): Zauberfusionen kommen **erst nach der ersten spielbaren Version**. Sie werden in Milestone 2 und 3 weder implementiert noch in Daten angelegt. Der Kanon-Begriff `fusion` wird erst dann aufgenommen. Der folgende Entwurf bleibt als Planungsgrundlage erhalten.

**Fusion** (`fusion`): Zwei Fähigkeiten **verschiedener Schulen**, beide auf Stufe 5, verschmelzen zu einem Zauber. Die Fusion erscheint als garantierte Option. Ihr Ergebnis belegt **einen** Slot; der zweite Slot wird **frei**. Das Ergebnis ist etwa **1,4-mal** so stark wie der stärkere Elternzauber. Es trägt beide Schul-Tags und gilt für Pfadfilter und Angebotsgewichte als beiden Schulen zugehörig.

Fusionen sind kein Ersatz für Evolutionen: Ein Zauber, der bereits evolviert ist, kann nicht fusionieren.

| Eltern (St. 5) | Fusion | ID | Ergebnis | Pfade |
|---|---|---|---|---|
| `ember_volley` + `blood_lance` | Siedende Lanzen | `boiling_lances` | Lanzen ziehen eine Brandspur (Zone 1,5 s, `burn`); Treffer auf blutende Ziele lösen `boiling_blood` ohne Zeitschutz aus; Kosten wie `blood_lance` | Arcane, Union |
| `arc_lightning` + `wild_cascade` | Irrlichtsturm | `wisp_storm` | Kette mit 4–8 Sprüngen; jeder Sprung würfelt Schaden und Status neu; `shock` ist garantiert | Arcane, Union |
| `soul_shard` + `abyssal_shard` | Verdammte Seelen | `damned_souls` | Zielsuchende Splitter geben `soul_mark` und `taint`; Kills mit beiden Status geben +1 Seele und −1 temporäre Verderbnis | Arcane |
| `wither_bolt` + `hex_brand` | Grabesfluch | `grave_hex` | Verfluchte Ziele mit `rot` entladen sich beim Tod (24 `necrotic`, `fear` 40 %) und hinterlassen 2 Leichen | Arcane |
| `blood_surge` + `dread_pulse` | Blutgrauen | `blood_dread` | Welle mit `bleed`, `weaken` und 50 % `fear`; heilt 1 Leben pro Gegner in Furcht (max. 10) | Arcane, Union |

---

## 16. Lesbarkeitsregeln für Effekte

Grundlage: Design-Säule 4 (Lesbarkeit im Chaos) und Kanon 8.6. Diese Regeln sind **verbindlich** für alle Magie-Effekte. Die genauen Werte stimmen Art Director und Performance Engineer ab.

1. **Gegnerische Angriffsankündigungen haben Vorrang.** Sie liegen in einer Darstellungsebene **über** allen Spielereffekten. Kein Zauber verdeckt, verdunkelt oder verzerrt sie.
2. **Exklusive Warnfarbe:** Die Warnfarbe für Gefahren, `color.danger` = `signal_red` `#FF2B2B` (`ART_DIRECTION.md` 3.3.1), verwendet kein Spielereffekt, auch Feuer und Blut nicht (entschieden – siehe DECISIONS M6). Mit der Barrierefreiheitsoption „alternative Gefahrenfarbe“ (Magenta-Weiß, DECISIONS A8) gilt dasselbe für die Ersatzfarbe; Chaos-Magenta muss sich davon in Helligkeit und Form unterscheiden.
3. **Bodenflächen des Spielers** (Zonen, Runen, Strahlen) haben eine Füllung mit höchstens **35 % Deckkraft** und eine klare Kontur in der Schulfarbe. Gegnerische Bodenflächen unterscheiden sich durch Warnfarbe **und** Muster (z. B. Schraffur).
4. **Form vor Farbe:** Jede Schule ist an ihrer Formsprache erkennbar (Abschnitt 4), damit Effekte auch ohne Farbwahrnehmung lesbar sind.
5. **Partikelbudget:** höchstens **40 Partikel pro Zauberinstanz** und ein globaler Deckel für Spielereffekte (Wert: Performance Engineer). Bei Überschreitung werden zuerst Zierpartikel gestrichen, nie Konturen.
6. **Dichteabhängige Abschwächung:** Ab 150 aktiven Gegnern sinkt die Deckkraft von Spielereffekten auf 75 %, ab 250 Gegnern auf 60 %.
7. **Spielerumriss bleibt sichtbar:** Kein Effekt (auch Verborgenheit, Auren, Umläufe) verdeckt den Umriss des Spielers.
8. **Kein Flackern über 3 Hz.** Chaos-Effekte wechseln ihre Farbe höchstens 3-mal pro Sekunde.
9. **Bildschirmwackeln** nur bei Ultimates und Evolutionen mit großer Fläche, höchstens 0,3 s, abschaltbar.
10. **Sichtbarer Preis:** Jeder Schulpreis hat ein HUD-Signal (1.5). Wartende Zauber zeigen ihr Symbol im Slot abgedunkelt mit dem Grund (Mana, Leiche, Seelen, Blutschwelle, Taint).
11. **Barrierefreiheit** (Umsetzung: `UI_UX_GUIDELINES.md`): Option „Spielereffekte reduzieren“ (50 % Deckkraft, halbe Partikel), Option „Schadenszahlen aus“ (Standard: an, DECISIONS Z4), Option „Kontrastreiche Konturen“ (`high_contrast_outlines`).
12. **Ton-Priorität:** Zauberklänge liegen unter Warnsounds von Gegnern (`AUDIO_DESIGN.md`). Pro Zauber gilt ein Klang-Abstand von mindestens 0,08 s, damit schnelle Zauber nicht übersteuern.

---

## 17. Datenmodell eines Zaubers

Datenschema und Typen legt `TECHNICAL_ARCHITECTURE.md` fest. Fachlich braucht ein Zauber (und jede Technik) diese Felder. **Upgrade-Texte werden aus den Daten erzeugt.** Kein Text enthält eine handgeschriebene Zahl.

| Feld | Bedeutung | Beispiel (`ember_volley`) |
|---|---|---|
| `id` | ID nach Kanon | `ember_volley` |
| `name_key`, `description_key`, `flavor_key` | Lokalisierungsschlüssel | `spell.ember_volley.name` |
| `object_type` | `spell` oder `technique` | `spell` |
| `ability_kind` | `auto`, `active`, `ultimate`, `class_passive` | `auto` |
| `school` | Schul-ID oder `null` (Technik) | `elemental_magic` |
| `paths` | Pfadfilter | `[arcane, union]` |
| `class_filter` | optionale Einschränkung auf Klassen | – |
| `tags` | nur Kanon-Tags (8.11); beschreiben, was das Objekt **ist** | siehe 5.3.1 |
| `synergy_tags` | Bezüge auf andere Objekte (Kanon 8.11; DR C09); lösen 8.2.1 nicht aus | – (bei Passiven z. B. `spell`) |
| `max_level` | 5 (auto), 3 (Klassenfähigkeit, Ultimate); Obergrenze, weniger erlaubt (Kanon 8.8) | 5 |
| `trigger` | `type` (`timed`, `on_hit`, `on_kill`, `on_damaged`, `on_dash`, `on_status_applied`), `cooldown`, `conditions` | `{type: timed, cooldown: 1.5}` |
| `targeting` | `mode` (`nearest`, `facing`, `cursor`, `random`, `around`, `densest`, `most_status`, `self`; die letzten drei nur für Fähigkeiten, Kanon 2.3 / 8.18-2), `acquire_range` (COMBAT 12.1) | `{mode: nearest, acquire_range: 650}` |
| `cost` | `mana`, `health_pct_max`, `health_pct_current`, `corpses`, `souls_min`, `souls_consume`, `corruption_temporary` | `{mana: 3}` |
| `union_cooldown_multiplier` | Union-Faktor, Standard aus Schuldaten | 1.2 |
| `wait_condition` | Bedingung zum Warten ohne Kosten | – |
| `effects` | Liste von Effekt-Bausteinen mit `kind` nach `COMBAT_SYSTEM.md` 12.2 (verbindlich, Kanon 8.18-2; entschieden – siehe DR C02): `projectile`, `aoe`, `zone`, `aura`, `chain`, `beam`, `cone`, `orbit`, `trap` (Runen: Form-Tag `rune`), `ally` (Beschwörung: `ally_type: summon`), `buff`, `barrier`, `imbue`, `heal`, `apply_status`, `resource`; Zug und Rückstoß sind **Felder** (`pull`, `knockback`), keine Arten. Zaubergeschosse: `blocked_by_obstacles: false` (DECISIONS Q20 a) | `[{kind: projectile, count: 2, spread_angle: 12, speed: 480, pierce: 0, blocked_by_obstacles: false, damage: {base: 7, components: [{type: fire, share: 1.0}]}, statuses: [{id: burn, chance: 1.0}]}]` |
| `level_deltas` | Änderungen pro Stufe als Liste `{path, op (add, mul, set), value}` | Stufe 2: `{path: effects[0].count, op: add, value: 1}` |
| `school_rules` | Verweis auf Schulregeln (Chaoswurf, Schattenzustand, Verderbnis-Skalierung) | – |
| `imbue` | Union-Verzauberung (12.2); Standard aus Schuldaten | Standard |
| `evolution` | `{partner_id` **oder** `partner_attribute, result_id}` (Kanon 8.7) | `{partner_id: prism_heart, result_id: ember_swarm}` |
| `readability` | `layer`, `max_particles`, `fill_alpha` | `{layer: player_fx, max_particles: 30}` |
| `vfx_key`, `sfx_key`, `icon_key` | Rückmeldung | – |
| `unlock_condition` | Freischaltung im Meta (`PROGRESSION_SYSTEM.md`) | Start-Pool |
| `base_weight` | Grundgewicht im Pool (früher `offer_weight`; Name nach Kanon 8.9 und `PROGRESSION_SYSTEM.md`; Schulgewichte: Kanon 8.12). Zauber haben keine Seltenheit. | 100 |

**Schuldaten** (`school`): `id`, `damage_types`, `statuses`, `resource` (Maximum, Gewinn, Verfall), `price_rules` (z. B. Blutschwelle 0,35, Fehlschlag 0,12, Verborgenheitswerte), `union_cooldown_multiplier`, `imbue_defaults`, `color_token`, `shape_language_key`.

**Reaktionen und Synergien** sind eigene Datensätze: `id`, `trigger`, `conditions` (Status, Tags, Schulen), `effects`, `internal_cooldown`.

**Textbeispiel aus Daten:** „Glutsalve Stufe 2: +1 Geschoss (2 → 3).“ Erzeugt aus `level_deltas` und dem aktuellen Wert.

---

## 18. Testkriterien

Für den QA & Test Engineer. Alle Zufallstests mit festem Seed.

**Pfade und Pool**
- Steel-Klassen bekommen nie einen Zauber, kein magisches Passiv und kein Relikt mit `school`, `spell` oder Mana angeboten.
- Union bekommt nie Nekromantie, Verderbnismagie oder `summon` angeboten.
- Jeder Arcane-Effekt hat eine Schadensart ungleich `physical`.
- Datenvalidierung: Alle Tags stammen aus Kanon 8.11 oder den hier gemeldeten neuen Form-Tags; jede `evolution.partner_id` existiert, jedes `partner_attribute` ist ein Attribut aus Kanon 8.3; jede Stufe 1–5 ist definiert; jedes `kind` stammt aus COMBAT 12.2.
- Kein magisches Passiv trägt `spell`, eine Schule oder eine Schadensart in `tags` (nur in `synergy_tags`).
- Inhalts-IDs sind global eindeutig (Kanon 8.1): insbesondere `soul_beacon` (Passiv) ≠ `soul_lantern` (Waffe).
- Im MVP-Pool liegen genau die Zauber und Passive aus 21 M8; keine Fusion ist in den Daten angelegt (DECISIONS Q9).

**Mana**
- Ein automatischer Zauber ohne genug Mana wartet und schlägt nie fehl. Er löst aus, sobald das Mana reicht. Die Abklingzeit beginnt erst danach.
- Mehrere wartende Zauber lösen in FIFO-Reihenfolge aus.
- Die Klassenfähigkeit ohne Mana schlägt nach 0,4 s Puffer ohne Kosten und ohne Abklingzeit fehl.
- Ultimates kosten kein Mana.
- Union-Zauber verbrauchen kein Mana und haben Abklingzeit ×1,2.
- Globaler Zeitfaktor (DECISIONS Q22): Bei Faktor 0,5 laufen Abklingzeiten, Mana-Regeneration, Ticks und das Abklingen der temporären Verderbnis halb so schnell; kein Zauber nutzt eine eigene Uhr.

**Kampf-Grundregeln**
- Zaubergeschosse fliegen durch Hindernisse (Q20 a).
- Gegnerrüstung reduziert direkte Zaubertreffer, aber keine DoT-Ticks (Q20 b, COMBAT 6.1).
- `fear` hält auf Elites halb so lange wie auf normalen Gegnern; Bosse und Regionswächter sind immun (M10, DR C16).
- Ticks eines durch Chaos ausgelösten Status haben die Art `chaos` (DR C19).

**Schulpreise**
- Blut: Lebenskosten töten nie (Senkung auf 1); automatische Blutzauber warten unter 35 % Leben; Lebenskosten lösen keine Unverwundbarkeit und kein `on_damaged` aus.
- Nekromantie: Eine Leiche wird nie doppelt verbraucht; `rot`-Kill erzeugt garantiert eine Leiche; Limit 30 ersetzt die älteste; ohne Necromancy-Tag entstehen keine Leichen.
- Seele: Zähler bleibt zwischen 0 und 20; Kill mit `soul_mark` durch einen Seelenzauber gibt +1, nicht +2; `soul_release` wartet unter 5 Seelen.
- Chaos: Schadenswurf liegt in [0,6; 1,6]; Fehlschlagquote über 10 000 Würfe 12 % ± 1; Fehlschläge verursachen nie direkten Schaden oder Kontrollverlust am Spieler; Ultimates schlagen nie fehl.
- Schatten: Zustandswechsel verborgen → entblößt bei Treffer; verborgen nach Ausweichen 0,8 s; Momentaufnahme bei Auslösung.
- Verderbnis: +1 temporär pro automatischer Auslösung, +5 Klassenfähigkeit, +10 Ultimate; Skalierung +0,5 % pro Punkt, max. +50 %, innerhalb der Verderbnis-Schadensgruppe (Deckel 100 %); `void_eruption` wartet unter 5 und senkt nur die temporäre, nie die dauerhafte Verderbnis.
- Verderbnis-Abklingmodell (Simulation mit festem Takt): `abyssal_shard` + `void_maw` + `black_bloom` erreichen ein Gleichgewicht von 22 ± 3 und nie 50 (CORRUPTION 3.1; DR C08).

**Reaktionen, Status, Synergien**
- `overload`, `shatter` und `quench` lösen in beiden Reihenfolgen aus und höchstens einmal pro 0,5 s pro Ziel.
- `freeze`, `stun` und `fear` werden nie auf den Spieler angewendet.
- `taint` entsteht nur durch Verderbnismagie.
- Jede Synergieregel in Abschnitt 14 hat einen eigenen Test mit erfüllter und nicht erfüllter Bedingung.

**Union**
- Verzauberung: 3 Treffer oder 3 s, eine neue ersetzt die alte; verzauberte Treffer behalten die Trefferklasse ihrer Waffe (physisch bzw. hybrid), ein verzauberter physischer Treffer nach einem Zaubertreffer gibt also +4 Resonanz; verzauberte Treffer tragen nicht `spell` (Kanon 8.4, DR C04).
- Status-, Zonen-, Aura- und Strahl-Ticks erzeugen keine Resonanz.

**Upgrades**
- Evolution wird angeboten, sobald Stufe 5 und Partner vorhanden sind, und belegt denselben Slot.
- Upgrade-Texte enthalten die Werte aus den Daten (Snapshot-Test pro Zauber und Stufe).

**Lesbarkeit und Performance**
- Kein Spielereffekt liegt über der Ebene der Angriffsankündigungen.
- Partikel pro Zauberinstanz ≤ 40.
- Ein Stresstest mit 300 Gegnern und 3 Flächenzaubern auf Stufe 5 hält die Ziel-FPS (Messung: Performance Engineer).

---

## 19. Annahmen über andere Systeme

| # | Annahme | System | Folge, falls falsch | Status |
|---|---|---|---|---|
| A1 | `COMBAT_SYSTEM.md` stellt die generischen Effekt-Bausteine bereit, mit den hier genutzten Parametern (Anzahl, Fächer, Durchschlag, Radius, Dauer, Tick, Sprünge, Treffer-Abklingzeit pro Ziel). Ursprüngliche Namensliste: `projectile`, `aoe`, `zone`, `aura`, `chain`, `beam`, `cone`, `orbit`, `rune`, `trap`, `summon`, `buff`, `heal`, `pull`, `knockback`. | Combat | Namen anpassen; Parameterliste abstimmen | **entschieden – siehe DR C02, Kanon 8.18-2:** Namen aus COMBAT 12.2 gelten; `rune` → `trap` + Form-Tag `rune`, `summon` → `ally` (`ally_type: summon`), `knockback` und `pull` → Felder; `barrier`, `imbue` ergänzt COMBAT. Dieses Dokument ist umgestellt. **Offen:** Parameter für gehaltene Ketten (`blood_tether`: `duration`, `tick_interval`, `break_range`) mit COMBAT abstimmen. |
| A2 | Es gibt eine Schadensgruppe für **tag-basierte Boni** (z. B. „+X % Schaden für Zauber“), getrennt von `damage` (Macht) und der Verderbnis-Schadensgruppe. | Combat | Passive wie `mana_overflow` und `sacrificial_rite` müssen umgestellt werden | **entschieden – siehe COMBAT 4.3:** reine Tag-Boni in **P – Macht**, Zustands- und Zielbedingungen in **C – Bedingt**; Zuordnung in 13 und 7.3.4 nachgezogen. |
| A3 | Statusschaden (DoT) wird in `COMBAT_SYSTEM.md` festgelegt, z. B. als Anteil des auslösenden Treffers. Durch Chaos ausgelöste Status ticken als `chaos`. | Combat | Zahlen der DoT-Zauber neu bewerten | **entschieden – siehe DR C19, Kanon 8.5, COMBAT 6.1/6.2** (`dot_ratio`). |
| A4 | Es gibt einen Baustein **Barriere** (`barrier`, Schadensabsorption mit Dauer). | Combat | `soul_ward` wird zu einer Treffernegation wie `shadow_veil` | **entschieden – siehe DR C02** (COMBAT ergänzt `barrier`). |
| A5 | Beschwörungen skalieren mit `damage`, `duration` und `amount`. Gegner können sie angreifen. Globaler Deckel 12. | Combat, Enemy, Performance | Werte von `raise_husk` neu bewerten | **entschieden – siehe DR C10, C14, DECISIONS C6:** Zauber-Beschwörungen `targetable: true` mit `aggro_weight` (nur normale Gegner und Elites); Deckel Standard 12, Klassenregel bis 20/24 unter Vorbehalt Performance. |
| A6 | Die Gegner-KI unterstützt „Ziel verloren“ (zur letzten bekannten Position laufen) für Nicht-Elites. | Enemy | `night_shroud` verliert die Unsichtbarkeit und erhält stattdessen +2 s Dauer | **entschieden – siehe DR C10** (Zustand `target_lost` in ENEMY 9). |
| A7 | Status-Ticks und Zonen-Ticks gelten nicht als „Treffer“ für Resonanz und `on_hit`. | Combat | Resonanz-Rechnung und `on_hit`-Passive neu prüfen | **entschieden – siehe DR C04, Kanon 8.4** (Ticks zählen nie; verzauberte Treffer bleiben physisch). |
| A8 | `PROGRESSION_SYSTEM.md` definiert reine Attribut-Passive (`area`, `duration`, `max_health`, `cooldown_reduction` …), die als Evolutionspartner dienen. | Progression | Partner in 15.1 durch magische Passive ersetzen | **entschieden – siehe DR C09, C17, Kanon 8.7** (Partner ID oder Attribut). Offen nur: ob ein `duration`-Passiv im MVP liegt (15.1). |
| A9 | Die Elementarklinge (`elemental_blade`) verursacht `fire`, `frost` oder `lightning` und löst damit Reaktionen aus; ihr Wechsel kann Auslöschung verursachen. | Weapon | Reaktionsregel für Hybridwaffen klären | teilweise entschieden: Wechsel pro Hieb (DECISIONS WQ5), `allowed_elements` (DR C01). Annahme zur Reaktionsauslösung bleibt bis zur WEAPON-Korrektur bestehen. |
| A10 | Zielmodi `densest`, `most_status` und `self` ergänzen die Waffen-Zielmodi (`nearest`, `facing`, `cursor`, `random`, `around`). | Architecture, Combat | Zielmodi in Bausteinparameter verschieben | **entschieden – siehe DR K9, Kanon 2.3 / 8.18-2** (nur für Fähigkeiten). |
| A11 | Das HUD zeigt Mana, Seelenzähler, Schattenzustand, wartende Zauber und den Grund des Wartens. | UI | HUD-Elemente nachfordern | Annahme; Schattenzustände laufen als `player_state` (DR Abschnitt 5, UI-Auftrag 2). |
| A12 | `CLASS_SYSTEM.md` legt Klassenfähigkeiten, Ultimates und Startzauber nach den Rahmenwerten in 1.6 und 1.7 fest und hält die Union-Identitätsregel ein. | Class | Rahmen gemeinsam nachschärfen | Annahme; Startwaffen sind reguläre Waffen (DR C01). |

---

## 20. Kanon-Änderungsvorschläge

An den Project Director bzw. Game Designer (Kanon 8.17). Format: Fundstelle – Problem – Vorschlag – Status. Alle Vorschläge sind im Design-Review bewertet (DR 3.4).

| # | Fundstelle | Problem | Vorschlag | Status |
|---|---|---|---|---|
| K1 | `GAME_DESIGN.md` 8.4, `mana` | „Jeder Zauber kostet Mana“ steht in der Arcane-Zeile. Union hat kein Mana, wirkt aber Zauber. | Klarstellung: Die Manaregel gilt für Arcane. Union-Zauber kosten kein Mana; ihren Ausgleich (Union-Faktor ×1,2 auf die Abklingzeit) regelt `MAGIC_SYSTEM.md`. | **angenommen** – Kanon 8.4 (8.18-3), DR C03, DECISIONS Q5 |
| K2 | 8.7, `evolution`; 8.11 Objektart | Fusionen (zwei Fähigkeiten verschmelzen, ein Slot wird frei) sind nicht definiert. | Neuer Begriff **Fusion** (`fusion`) als Sonderform der Evolution: Partner ist eine zweite Fähigkeit auf Stufe 5 einer anderen Schule; das Ergebnis belegt einen Slot, der andere wird frei. | **nach v1** – DECISIONS Q9; Kanon-Aufnahme erst nach der ersten spielbaren Version (15.2) |
| K3 | 8.6 / neue Kategorie | Schattenmagie braucht Spielerzustände (`concealed`, `exposed`), die keine Statuseffekte sind. Ähnliche Buffs gibt es schon (`attunement`, `frenzy`, `shadow_veil`). | Kanon-Kategorie **Spielerzustände/Buffs** mit eigener Liste, damit HUD, Events und Tests sie einheitlich behandeln. | **angenommen** – Kanon 8.7 `player_state` (8.18-11) |
| K4 | 8.11, Kategorie Form | Für Selbstverstärkungen und Union-Verzauberungen gibt es keinen Form-Tag. | Neue Form-Tags `buff` und `imbue` (Form-Tags dürfen Spezialisten ergänzen; hiermit gemeldet). Hinweis: `buff` wird in diesem Entwurf bereits bei `sacrificial_rite` verwendet. | **angenommen** – Kanon 8.11 (8.18-14) |
| K5 | `CORRUPTION_SYSTEM.md` 3.1 und 7 | Temporäre Verderbnis klingt nur nach 3 s ohne Zuwachs ab. Bei automatischen Zaubern setzt das Abklingen nie ein. | Zauber dürfen temporäre Verderbnis **verbrauchen** (`void_eruption`), alternativ ein langsames Grundabklingen (z. B. 0,5/s) auch bei Zuwachs. | **angenommen (beides)** – CORRUPTION 3.1/7: 5 %/s (mind. 0,5/s), nach 3 s +2/s; Ventil freigegeben (DR C08, DECISIONS M5); Rechnung in 11.2 |
| K6 | 8.4, `health` als Kosten | Automatische Blutzauber könnten den Spieler ohne eigene Entscheidung bis auf 1 Leben senken. | Ergänzung: Automatische Blutzauber warten unter der **Blutschwelle** (Startwert 35 %). Klassenfähigkeit und Ultimate dürfen bis 1 senken. | **angenommen** – Kanon 8.4 (8.18-3), DECISIONS M4 |
| K7 | 8.4, `resonance` | Es ist offen, ob verzauberte Waffentreffer, Zauber-Ticks und Statusschaden als magische Treffer zählen. | Klarstellung nach 12.1: Ticks zählen nie; verzauberte Treffer zählen wie Hybridtreffer (+2, gemeinsamer Deckel 6/s). | **angepasst** – Ticks zählen nie: ja; verzauberte Treffer bleiben **physisch** (Kanon 8.4, DR C04). 12.1 umgestellt. |
| K8 | 8.5, `chaos` | Die Schadensart von Status-Ticks aus Chaos-Treffern ist nicht festgelegt. | Ticks eines durch Chaos verursachten Status haben die Art `chaos`. | **angenommen** – Kanon 8.5 (8.18-10), DR C19 |
| K9 | 2.3, Steuerung | Ziel-Modi im Kanon gelten nur für Waffen. | Liste erweitern um `densest`, `most_status`, `self` oder diese als Fähigkeitsparameter freigeben. | **angenommen** – Kanon 2.3 (8.18-2), für Fähigkeiten |

---

## 21. Offene Fragen

> **Stand 2026-12-02: Alle Fragen M1–M10 sind entschieden** (`DECISIONS.md`). Zurzeit ist keine Frage offen. Werte mit „Playtest“ passt der Besitzer nach Spieltests ohne erneute Frage an.

| # | Frage | Arbeitsstand | Status |
|---|---|---|---|
| M1 | Wer erstellt den **Technik-Pool** (automatische Techniken für Steel und Union): ich gemeinsam mit dem Class System Specialist, oder `CLASS_SYSTEM.md` allein? | gemeinsam; Rahmen in 2.3 | **entschieden – siehe DECISIONS M1** (vorläufige Standardentscheidung): gemeinsam, Rahmen 2.3 |
| M2 | Ist der **Union-Faktor ×1,2** richtig, oder soll Union-Magie eine eigene Ressource-Kopplung bekommen (z. B. Zauber kosten Resonanz)? | ×1,2; nach Playtests prüfen | **entschieden – siehe DECISIONS M2, Q5, DR C03**: ×1,2, Schulpreis gilt; Playtest |
| M3 | Soll es eine **Manareserve für die Klassenfähigkeit** geben (automatische Zauber lassen z. B. 20 Mana übrig)? | nein, Startwert 0; nach Playtests prüfen | **entschieden – siehe DECISIONS M3**: keine Reserve (0); Playtest |
| M4 | Ist die **Blutschwelle 35 %** gewünscht, oder sollen automatische Blutzauber wie im Kanon bis auf 1 Leben senken dürfen? | 35 % (K6) | **entschieden – siehe DECISIONS M4**, Kanon 8.4 |
| M5 | Ist das **Ventil `void_eruption`** im Sinne des Game Designers? | Vorschlag (K5) | **entschieden – siehe DECISIONS M5, DR C08**: freigegeben; nur temporäre Verderbnis; Werte an 5-%-Modell angepasst (11.2, 11.3.5) |
| M6 | Welche **Warnfarbe** reserviert der Art Director? Davon hängen die Farben von Feuer und Blut ab. | offen, `ART_DIRECTION.md` | **entschieden – siehe DECISIONS M6**: `color.danger` = `signal_red` `#FF2B2B`; Feuer und Blut halten Abstand |
| M7 | Sollen **Fusionen** schon im MVP enthalten sein? | nein; MVP nur Evolutionen | **entschieden – siehe DECISIONS Q9**: Fusionen erst nach der ersten spielbaren Version (15.2 „nach v1“) |
| M8 | **MVP-Auswahl** (Kanon 11: 6–8 Fähigkeiten pro Pfad): Vorschlag für Arcane und Union (Elementalist, Magic Swordsman): alle 6 Elementarzauber plus `chaos_bolt` und `umbral_bolt`; Passive `prism_heart`, `spell_weave`, `mana_overflow`, `resonant_edge`. | Vorschlag, mit Project Director abstimmen | **entschieden – siehe DECISIONS Q21 c** (verbindlich bestätigt): Zauber `ember_volley`, `flame_pillar`, `frost_ring`, `hail_shards`, `arc_lightning`, `storm_orbs`, `chaos_bolt`, `umbral_bolt` (8); Passive `prism_heart`, `spell_weave`, `mana_overflow`, `resonant_edge` (4). MVP-Evolutionen siehe 15.1. |
| M9 | Sollen **Seelen verfallen**, damit das Sammeln-und-Entladen schneller pulsiert? | nein; nach Playtests prüfen | **entschieden – siehe DECISIONS M9**: kein Verfall; Playtest |
| M10 | Bekommen Elites eine verkürzte **Furcht** (z. B. 0,75 s) statt voller Wirkung? | offen, `COMBAT_SYSTEM.md` | **entschieden – siehe DECISIONS M10, DR C16**: halbe Dauer (×0,5 → 0,75 s), wie `stun`/`freeze`; Bosse immun |

---

## Änderungsprotokoll

| Datum | Abschnitt | Änderung | Begründung |
|---|---|---|---|
| 2026-12-02 | Kopf | Status „Entwurf – Entscheidungen eingearbeitet“; Kennzeichnungen „Entschieden“ und „Nach v1“; Verweise auf DECISIONS und DR | Korrekturrunde nach `DESIGN_REVIEW.md` 5 und `DECISIONS.md` |
| 2026-12-02 | 1.1, 2.2 | Magische und hybride Waffen sind aktive Magie, keine Zauber; `synergy_tags`-Regel | DR C18, C09; Kanon 8.2.1, 8.11 |
| 2026-12-02 | 1.2, 12.3 | Union ohne Nekromantie, Verderbnismagie, Beschwörungen als bestätigt markiert | DECISIONS Q13 |
| 2026-12-02 | 1.3, 1.4 | Manaregel nur für Arcane, Union-Faktor ×1,2, keine Manareserve; Hinweis auf K1 als entschieden | DECISIONS Q5, M2, M3; DR C03 |
| 2026-12-02 | 3 | Neue Kampf-Grundregeln: Rüstung gegen alle Schadensarten, Zaubergeschosse durch Hindernisse, Kontrolle nach Gegnerrang (`fear` Elites ×0,5), globaler Zeitfaktor | DECISIONS Q20, Q22, M10; DR C16 |
| 2026-12-02 | 4, 16 | Warnfarbe `color.danger` `#FF2B2B` festgelegt | DECISIONS M6 |
| 2026-12-02 | 5–11, 17 | Bausteinnamen nach COMBAT 12.2: `trap` + `rune`, `ally` (`ally_type: summon`), `knockback`/`pull` als Felder, `barrier`, `imbue`, `apply_status`; Zielverlust als `target_lost`; Datenmodell mit `kind`, `synergy_tags`, `acquire_range`, `base_weight`, `blocked_by_obstacles` | DR C02, C10; DECISIONS Q20 |
| 2026-12-02 | 6.2 | Verbündeten-Grenze 12 / 20 / 24 unter Vorbehalt Performance; Zauber-Beschwörungen angreifbar | DR C14, C10 |
| 2026-12-02 | 9.2 | Chaos-Status ticken als `chaos` (entschieden) | DR C19, Kanon 8.5 |
| 2026-12-02 | 10.2 | Schattenzustände als `player_state` | Kanon 8.7, MAGIC K3 |
| 2026-12-02 | 11.2 | Beispielrechnung mit neuem Abklingmodell (5 %/s, mind. 0,5/s, +2/s nach 3 s): Gleichgewicht ≈ 22 statt Dauerzustand 50; Warlock-Hinweis; `void_eruption` freigegeben | DR C08, DECISIONS M5, CORRUPTION 3.1 |
| 2026-12-02 | 11.3.4, 11.3.5, 15.1 | `void_eruption`: Abklingzeit 10 → 8 s, Wartegrenze 10 → 5, Grundschaden 24 + 4/Punkt; Schwellen von `void_beam` St. 5 und `black_hail` 25 → 20 | Im neuen Abklingmodell hätte `void_eruption` nur alle ~28 s ausgelöst; Pegel um 25 wäre ohne Spitzen kaum erreichbar |
| 2026-12-02 | 12.1, 12.2 | Resonanz-Tabelle an Kanon 8.4: verzauberte Treffer bleiben physisch; Kinder erben; Merkmalstreffer mit Schule magisch | DR C04, MAGIC K7 (angepasst) |
| 2026-12-02 | 13 | Spalte `synergy_tags`; `spell`, Schul-, Schadensart- und Status-Tags aus `tags` verschoben; Passiv `soul_lantern` → **`soul_beacon` (Seelenfanal)**; Passiv-Pool-Regel; Bonusgruppen; MVP höchstens 4 magische Passive | DR C09, DECISIONS Q21 c, COMBAT 4.3 |
| 2026-12-02 | 15.1 | Evolutionsregel nach Kanon 8.7 (Partner ID oder Attribut, Elite-Truhe, `evolution_catalyst`); Partner `soul_beacon`; MVP-Evolutionen | DR C17 |
| 2026-12-02 | 15.2 | Fusionen als „nach v1“ gekennzeichnet (Inhalt erhalten) | DECISIONS Q9 |
| 2026-12-02 | 18 | Tests für `synergy_tags`, ID-Eindeutigkeit, MVP-Pool, Zeitfaktor, Rüstung, Hindernisse, `fear` auf Elites, Chaos-Ticks, Abklingmodell, Resonanz verzauberter Treffer | Korrekturrunde |
| 2026-12-02 | 19, 20, 21 | Annahmen A1–A12, Kanon-Vorschläge K1–K9 und Fragen M1–M10 mit Status versehen | DECISIONS, DR 3.4 |
