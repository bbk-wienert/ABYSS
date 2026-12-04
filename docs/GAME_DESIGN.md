# Game Design Document

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02), Abschlussrunde eingearbeitet (2026-12-04)

Übergeordnetes Spielkonzept von **ABYSS – THE LAST SPARK**. Besitzer: **game-designer**.

Dieses Dokument ist die **verbindliche Grundlage** für alle Systemdokumente. Abschnitt 8 („Kanon“) legt Begriffe, IDs und Regeln fest, an die sich alle Spezialisten halten. Bei einem Widerspruch zwischen einem Systemdokument und dem Kanon gilt der Kanon, bis der Game Designer ihn ändert.

**Entscheidungen des Projektinhabers:** Alle Fragen an den Projektinhaber sind in `docs/DECISIONS.md` gesammelt und am 2026-12-02 entschieden (Q1–Q22, Z1–Z5; dazu die vorläufigen Standardentscheidungen in DECISIONS Abschnitt 4). Sie sind in dieses Dokument eingearbeitet und mit „(Qxx)“ bzw. „(Zx)“ gekennzeichnet. Bei einem Widerspruch zwischen diesem Dokument und `DECISIONS.md` Abschnitt 2 gilt `DECISIONS.md`.

Kennzeichnungen:
- **Vorschlag** – neue Erfindung des Game Designers, die über die Vorgaben des Projektinhabers hinausgeht. Sie gilt vorläufig als Arbeitsgrundlage und wird mit dem Projektinhaber bestätigt (siehe Abschnitt 13). Vorschläge, die inzwischen bestätigt sind, tragen „**bestätigt** (Qxx)“ statt „Vorschlag“.
- **Startwert** – Zahl als Ausgangspunkt für das Balancing. Sie wird in den Datendateien gepflegt und darf vom zuständigen Spezialisten im Rahmen der Zielwerte aus Abschnitt 9 angepasst werden.

---

## Inhalt

1. Vision
2. Zielgruppe, Plattform und Steuerung
3. Welt und Lore
4. Regionen
5. Bosse
6. Kernschleife und Meta-Schleife
7. Run-Struktur
8. Kanon – verbindliche Begriffe und Regeln
9. Balancing-Zielwerte
10. Progressionsrahmen
11. Erste spielbare Version (MVP-Umfang)
12. Zuständigkeiten
13. Offene Fragen an den Projektinhaber (entschieden)

---

## 1. Vision

### 1.1 Elevator Pitch

Eine uralte Dunkelheit hat sieben Königreiche verschlungen. Du bist der Träger des **Letzten Funkens**, des letzten Lichts der Welt, und kämpfst dich in kurzen, brutalen Runs durch Horden von Kreaturen des Abgrunds. Mit jeder Welle wirst du stärker, mit jeder Wahl formst du deinen Build, und mit jedem Pakt der Verderbnis wirst du mächtiger, aber auch verwundbarer. Stirbst du, kehrt der Funke zurück, und mit ihm alles, was er gelernt hat.

### 1.2 Kernfantasie

**„Ich bin das letzte Licht gegen eine erdrückende Übermacht, und ich werde heller, je tiefer ich in die Dunkelheit gehe.“**

Der Spieler beginnt jeden Run verletzlich und endet ihn als wandelnde Katastrophe für die Dunkelheit, sofern er überlebt. Das Bild vom warmen Licht gegen die kalte Dunkelheit zieht sich durch Spielmechanik, Grafik und Ton.

### 1.3 Design-Säulen

| # | Säule | Bedeutung | Prüffrage für jedes Feature |
|---|---|---|---|
| 1 | **Licht gegen Übermacht** | Hunderte Gegner, ein einzelner Held. Die Machtkurve innerhalb eines Runs ist steil und deutlich spürbar. | Fühlt sich der Spieler nach 8 Minuten mächtiger als nach 1 Minute? |
| 2 | **Macht hat ihren Preis** | Die stärksten Optionen kosten etwas: Verderbnis, Leben, Kontrolle. Risiko ist immer freiwillig und vollständig sichtbar. | Gibt es eine echte Abwägung, oder ist eine Option immer richtig? |
| 3 | **Drei Wege, klare Regeln** | Way of Steel, Arcane Power und Union spielen sich grundlegend verschieden. Die Pfadregeln werden nie aufgeweicht. | Ist das Feature eindeutig einem oder mehreren Pfaden zugeordnet und hält es die Pfadregeln ein? |
| 4 | **Lesbarkeit im Chaos** | Auch bei maximaler Gegnerdichte sind Spieler, Gefahren und Pickups sofort erkennbar. Gegnerische Angriffsankündigungen haben Vorrang vor allen Spielereffekten. Die **Warnfarbe** (Signalrot, `color.danger`) ist ausschließlich gegnerischen Gefahren und Umweltgefahren vorbehalten; Spielereffekte, Umgebung und UI-Dekoration nutzen sie nie. Keine spielrelevante Information wird **nur** über Ton vermittelt. | Erkennt man das Feature in einem Screenshot mit 200 Gegnern? Funktioniert es ohne Ton? |
| 5 | **Jeder Run zählt** | Runs dauern etwa 10 Minuten, und jeder Run, auch ein verlorener, bringt Meta-Fortschritt. | Bringt ein verlorener Run nach 4 Minuten trotzdem etwas? |

### 1.4 Was ABYSS nicht ist

- Kein Loot-Spiel mit Inventarverwaltung. Ein Build entsteht durch Auswahl, nicht durch Sortieren.
- Kein Präzisions-Shooter. Waffen greifen automatisch an, das Können liegt in Bewegung, Positionierung, Timing der aktiven Fähigkeiten und Build-Entscheidungen.
- Kein Spiel mit unfairen Toden. Jeder gefährliche Angriff wird angekündigt.
- Keine Kopie anderer Spiele. Genre-Konventionen (Auto-Angriff, Upgrade-Auswahl aus drei Optionen, Wellen, Meta-Progression) sind erlaubt. Namen, Figuren und unverwechselbare Mechaniken anderer Spiele sind es nicht.

### 1.5 Produktion, Marke und Sprache (entschieden)

| Punkt | Entscheidung | Quelle |
|---|---|---|
| Herstellung | Entwicklung vollständig mit Claude Code und KI-Agenten. **Grafiken und Sounds sind eigene, prozedural per Code erzeugte Inhalte.** Keine fremden Asset-Pakete, keine externen Bild- oder Audiogeneratoren ohne gesonderte Freigabe. Freie Schriften unter SIL Open Font License sind zulässig. | DECISIONS Q1, 5.1 (ART A6) |
| Audio | Musik und Klänge werden **vollständig zur Laufzeit per Code** erzeugt (Web Audio API): Klangrezepte und Musikstücke als Daten, eigene Synth- und Sequencer-Schicht, keine Audiodateien, keine Audio-Sprites, keine neue Abhängigkeit. Musik ohne Gesangstexte (Vokalisen ohne Worte erlaubt). | DECISIONS Q16, Q15, Z2 |
| Grafikstil | **Pixel-Art**, Art-Raster **640 × 360**; logische Sichtfläche bleibt 1920 × 1080 u (8.1). | DECISIONS Q4 |
| Veröffentlichung | **kommerziell**; keine NC-Lizenzen. | DECISIONS Q2 |
| Marke | Titel **ABYSS – THE LAST SPARK**. Logo: **eigene Wortmarke auf Basis der UI-Schrift Cinzel**, Fraktur-Anmutung nur als Akzent; gestaltet vom art-director per Code. | DECISIONS Q17 (d) |
| Sprache | **Deutsch zuerst, Englisch später.** Alle Texte sind Lokalisierungsschlüssel. Verderbnis-Verbesserungen tragen englische Hauptnamen mit deutschem Untertitel (`CORRUPTION_SYSTEM.md` 6). | DECISIONS Q11, Q17 (c) |

---

## 2. Zielgruppe, Plattform und Steuerung

### 2.1 Zielgruppe

- **Primär:** Spieler von Survivors-likes und Action-Roguelites (16–40 Jahre), die kurze Sessions mit langfristigem Fortschritt schätzen.
- **Sekundär:** Dark-Fantasy-Fans, die Atmosphäre und Build-Vielfalt suchen.
- **Session-Länge:** 10–30 Minuten (1–3 Runs).
- **Einstieg:** Das Spiel ist ohne Vorwissen spielbar. Die Tiefe (Synergien, Verderbnis, Endgame) erschließt sich über viele Runs.
- **Altersempfehlung (Annahme):** ab 16, wegen düsterer Themen und Blutdarstellung. Blut ist **stilisiert und abschaltbar** (entschieden – siehe DECISIONS Q10; „Blut aus“ ersetzt Blut durch schwarzes Ichor). Eine eigene Zielgrenze gibt es nicht; die Einstufung erfolgt bei der Veröffentlichung (DECISIONS 5.2, Q2).

### 2.2 Plattform

- **Browser, Desktop:** aktuelle Versionen von Chrome, Edge und Firefox. Safari wird nur unterstützt, wenn das ohne Mehraufwand möglich ist.
- **Zielleistung:** 60 FPS bei 300 gleichzeitig aktiven Gegnern auf einem durchschnittlichen Laptop (Details regelt der Performance Engineer).
- **Mindestauflösung:** 1280 × 720. Die Darstellung skaliert auf 1920 × 1080 und höher.
- **Mobilgeräte:** nicht im Fokus.
- **Speicherstand:** lokal im Browser (Details: `PROGRESSION_SYSTEM.md`, `TECHNICAL_ARCHITECTURE.md`).

### 2.3 Steuerung

**Maus und Tastatur (Standard, ab der ersten spielbaren Version):**

| Aktion | Taste | ID |
|---|---|---|
| Bewegen | W A S D (alternativ Pfeiltasten) | `move` |
| Zielrichtung | Mausposition | `aim` |
| Ausweichen | Leertaste | `dash` |
| Klassenfähigkeit (aktiv) | Rechte Maustaste | `class_ability` |
| Ultimative Fähigkeit | Q | `ultimate` |
| Build-Übersicht | Tab (halten) | `build_overview` |
| Pause / Menü | Esc | `pause` |
| Interagieren (Altar, Schrein) | E | `interact` |

- **Waffen greifen automatisch an.** Das Zielverhalten jeder Waffe steht in ihren Daten (`nearest`, `facing`, `cursor`, `random`, `around`). Fähigkeiten dürfen zusätzlich `densest` (dichteste Gegnergruppe), `most_status` (Ziel mit den meisten Stapeln eines Status) und `self` nutzen.
- **Menü- und Hilfsaktionen** (frei belegbar): `ui_confirm`, `ui_back`, `ui_tab_prev`, `ui_tab_next`, `ui_compare`, `reroll`, `banish`, `skip`, `mute` (Stummschaltung, Standard M; DECISIONS Z5). Standardtasten: `UI_UX_GUIDELINES.md`.
- **Einstellungs-IDs mit Wirkung auf die Spiellogik:** `facing_mode` (`cursor` | `movement`), `auto_aim`, `madness_no_mirror`, `corruption_vfx_reduced`, `high_contrast_outlines`, `blood_display`, `auto_pause_on_blur`, `hit_stop` (Treffer-Stopp an/aus, Standard an; DECISIONS COMBAT C5).
- `facing` (die Blickrichtung) folgt standardmäßig der Maus. Option „Blickrichtung = Bewegungsrichtung“ für Spieler, die ohne Maus zielen möchten.
- Option **Auto-Zielen**: Waffen mit `cursor`-Zielverhalten zielen auf den nächsten Gegner.
- Die linke Maustaste ist im Kampf bewusst nicht belegt (Komfort bei langen Runs). In Menüs dient sie zur Auswahl.
- Alle Tasten sind frei belegbar.
- **Ausweichen (`dash`)** ist Kernmechanik für alle Klassen: **1 Ladung, 3 s Abklingzeit** (entschieden – siehe DECISIONS Q6; Kanon 8.3).
- **Stummschaltung** mit der Taste M (DECISIONS Z5; Belegung `UI_UX_GUIDELINES.md`). **Schadenszahlen** sind standardmäßig an und abschaltbar (DECISIONS Z4).

**Gamepad (geplant, nach der ersten spielbaren Version – DECISIONS Z3):** linker Stick = Bewegen, rechter Stick = Zielrichtung, A/Kreuz = Ausweichen, RB/R1 = Klassenfähigkeit, RT/R2 = Ultimative Fähigkeit, Start = Pause, Back/View = Build-Übersicht, X/Viereck = Interagieren. Ohne Eingabe am rechten Stick gilt die Bewegungsrichtung als Blickrichtung.

### 2.4 Pausen und Zeit

- Level-up-Auswahl, Spezialisierungswahl, Truhen und Verderbnis-Altäre **pausieren** das Spiel, solange der Dialog offen ist.
- Die **Build-Übersicht** (Tab halten) pausiert **nicht**. Die vollständige, pausierte Ansicht liegt im Pausenmenü.
- Verliert das Browserfenster den Fokus (Tabwechsel), **pausiert** das Spiel automatisch (abschaltbar über `auto_pause_on_blur`).
- Der Run-Timer läuft nur in aktiver Spielzeit.
- **Zentrale Spielzeit:** Alle zeitabhängigen Systeme (Timer, Wellen, Abklingzeiten, Statusdauern, Takt) lesen die Zeit aus **einer** Spielzeitquelle mit **globalem Zeitfaktor** (Standard 1,0). Eine Option **„Spieltempo“ gibt es in der ersten spielbaren Version nicht**; sie wird nach Playtests neu geprüft (entschieden – siehe DECISIONS Q22). Alle Balancing-Zielwerte (Abschnitt 9) gelten für Faktor 1,0.

---

## 3. Welt und Lore

### 3.1 Die Welt vor dem Fall

Sieben Königreiche teilten sich einst einen Kontinent. Jedes hütete eine **Krone**, und in jeder Krone brannte eine der **Sieben Flammen**, ein Licht, das das Reich schützte.

Die Namen der Königreiche sind **bestätigt** (DECISIONS Q17 a), ebenso die Wappen von Karvath und Ostrel (Turm- und Radsiegel, DECISIONS Q17 b; Gestaltung `ART_DIRECTION.md`). IDs folgen den Namen (z. B. Kronen `crown_veyrwald`).

| # | Königreich | Wesen des Reiches | Heute |
|---|---|---|---|
| 1 | **Nhal** | Thronreich in der Mitte des Kontinents, Sitz der ältesten Krone | **Abgrund** |
| 2 | **Veyrwald** | Wald- und Jägerreich unter uralten Bäumen | **Verlorener Wald** |
| 3 | **Ysmar** | Küsten- und Kathedralenreich am schwarzen Meer | **Versunkenes Königreich** |
| 4 | **Karvath** | Kriegerreich im Osten der Ebenen | **Blutlande** (Ost) |
| 5 | **Ostrel** | Kriegerreich im Westen der Ebenen, Erzfeind Karvaths | **Blutlande** (West) |
| 6 | **Pyrrhen** | Schmiede- und Vulkanreich | **Ewige Asche** |
| 7 | **Auralis** | Heiliges Reich der Kathedralen und Chöre | **Verdammnis** |

### 3.2 Der Fall

Unter dem Thron von Nhal schlief **The Origin**, die uralte Dunkelheit, älter als die Welt selbst. Als sie erwachte, verschlang sie zuerst Nhal und riss das Land zu einem bodenlosen Schlund auf, dem **Abgrund**. Von dort breitete sie sich aus und verschlang ein Königreich nach dem anderen. Jede Flamme erlosch, und ihre Herrscher wurden zu Dienern der Dunkelheit: den **Bossen** der Regionen.

### 3.3 Sieben Königreiche, sechs Regionen

Die Dunkelheit hat die Grenzen der Welt verformt. Aus sieben Königreichen wurden **sechs Regionen**:

- **Karvath und Ostrel** führten seit Generationen Krieg. Als die Dunkelheit kam, kämpften sie weiter, statt sich zu verbünden. Ihr Blut tränkte die Ebenen so tief, dass beide Reiche zu einer einzigen Region verschmolzen: den **Blutlanden**. Der **Blood Judge** richtet dort über die Toten beider Kronen und hütet deshalb **zwei** Kronen.
- **Nhal** ist keine Region mehr im eigentlichen Sinn, sondern der **Abgrund** selbst: das Loch, aus dem die Dunkelheit kam.
- Alle übrigen Königreiche entsprechen je einer Region.

Damit gilt: **6 Regionen = 7 Königreiche**, und es gibt **7 Kronen**, verteilt auf 6 Regionen.

### 3.4 Der Letzte Funke – wer ist der Spieler?

Als die letzte Flamme erlosch, vereinten sich die Reste aller sieben Lichter zu einem einzigen, winzigen Funken: dem **Letzten Funken**. Er überlebte in den Ruinen einer Kapelle am Rand der Welt, dem **Refugium** (`sanctum`; Teil der ersten spielbaren Version, Milestone 3, DECISIONS Q21).

Der Funke kann nicht selbst kämpfen. Er weckt die **Echos gefallener Helden** der sieben Königreiche und bindet sich an sie. Wer den Funken trägt, ist ein **Funkenträger** (`sparkbearer`). Die 28 Klassen sind die Echos dieser Helden: Krieger, Magier und Klingenmagier aus allen Reichen.

- **Stirbt ein Funkenträger**, kehrt der Funke ins Refugium zurück. Er ist geschwächt, aber er erinnert sich. Das erklärt die Meta-Progression: Was der Funke lernt, bleibt.
- **Besiegt ein Funkenträger einen Boss**, holt er dessen Krone zurück. Im Refugium entzündet sich eine der Sieben Flammen neu. Das ist der sichtbare Story-Fortschritt.
- **Ziel des Spiels:** alle sieben Kronen zurückholen und The Origin im Abgrund vernichten (oder, im geheimen Ende, ihre Macht übernehmen, siehe 10.6).

### 3.5 Erzählweise

- Die Geschichte wird **knapp und atmosphärisch** erzählt: kurze Texttafeln beim ersten Betreten einer Region und nach Bosssiegen, Beschreibungstexte von Relikten und Klassen sowie Inschriften im Refugium.
- Es gibt keine langen Zwischensequenzen. Ein Run beginnt nach höchstens zwei Klicks.
- Jede Krone schaltet einen Lore-Eintrag frei (Details: `PROGRESSION_SYSTEM.md`).

---

## 4. Regionen

### 4.1 Übersicht

| # | Region | ID | Königreich | Thema und Motive | Stimmung | Leitfarben (Richtwert) | Schwierigkeit | Boss |
|---|---|---|---|---|---|---|---|---|
| 1 | **Verlorener Wald** | `lost_forest` | Veyrwald | verfluchte Bäume, Wurzelgräber, Nebel, Irrlichter | beklemmend, still, verloren | verrottetes Grün, Anthrazit, Nebelgrau | 1 – Einstieg | **Bone King** |
| 2 | **Versunkenes Königreich** | `sunken_kingdom` | Ysmar | überflutete Kathedralen, schwarzes Wasser, Glocken unter Wasser | kalt, melancholisch | kaltes Blau, Schwarz, verwittertes Gold | 2 | **Fallen Queen** |
| 3 | **Blutlande** | `bloodlands` | Karvath und Ostrel | Schlachtfelder, Pfähle, zerbrochene Banner, blutroter Mond | wütend, gewalttätig | Blutrot, Anthrazit, Rost | 3 | **Blood Judge** |
| 4 | **Ewige Asche** | `eternal_ash` | Pyrrhen | erloschene Schmieden, Ascheregen, glimmende Risse | erstickend, heiß | Anthrazit, Glut, verwittertes Gold | 4 | **Devourer** |
| 5 | **Verdammnis** | `damnation` | Auralis | verfallene Kathedralen, Käfige voller Seelen, gefallene Heilige | sakral, entweiht, wahnsinnig | dunkles Violett, verwittertes Gold, Schwarz | 5 | **The Silent Choir** (bestätigt, Q3) |
| 6 | **Abgrund** | `abyss` | Nhal | schwebende Trümmer, Leere, verdrehte Schwerkraft, Augen in der Dunkelheit | kosmischer Schrecken | Schwarz, dunkles Violett, kaltes Blau | 6 – Finale | **The Origin** |

Die Leitfarben sind ein Richtwert. Die endgültige Palette pro Region legt `ART_DIRECTION.md` fest.

### 4.2 Reihenfolge und Freischaltung

- Region 1 ist von Beginn an offen.
- Region *n* + 1 wird freigeschaltet, wenn der Boss von Region *n* **mit einer beliebigen Klasse** besiegt wurde.
- Der **Abgrund** wird freigeschaltet, wenn **alle sechs Kronen der Regionen 1–5** zurückgeholt wurden (also alle fünf Bosse besiegt sind). Die siebte Krone, die von Nhal, hält The Origin.
- Freigeschaltete Regionen sind jederzeit frei wählbar.

### 4.3 Regionsidentität (Vorschlag)

Jede Region bringt **eine** eigene Umgebungsmechanik und ein **Regionsereignis** (siehe Zeitleiste in 7.2). Ausgestaltung und Werte: `ENEMY_BOSS_DESIGN.md`.

| Region | Umgebungsmechanik (Vorschlag) | Regionsereignis (Vorschlag) |
|---|---|---|
| Verlorener Wald | Nebelbänke verringern die Sicht leicht. Gegner bleiben als Umriss sichtbar. | **Nebelwand:** Ein Nebelring zieht sich zusammen und treibt Gegner nach innen. |
| Versunkenes Königreich | Flache Wasserflächen verlangsamen Spieler und Gegner um 15 %. | **Flut:** Teile der Karte werden für 30 s überflutet. |
| Blutlande | Blutlachen geben Gegnern, die darin stehen, +15 % Schaden. | **Blutmond:** 40 s lang +30 % Gegnerdichte und +30 % Essenz. |
| Ewige Asche | Glutrisse fügen allen, die darauf stehen, Schaden zu. | **Glutsturm:** angekündigte Aschesäulen fallen vom Himmel. |
| Verdammnis | Glockentürme lösen in Intervallen eine Schockwelle aus. | **Totenglocke:** Alle Gegner werden 20 s lang schneller. |
| Abgrund | Leerezonen ziehen Spieler und Gegner leicht an. | **Riss:** Der Bildschirm teilt sich in Zonen mit wechselnder Anziehung. |

**IDs** (verbindlich): Umgebungsmechaniken `fog_bank`, `shallow_water`, `blood_pool`, `ember_crack`, `bell_tower`, `void_zone`; Regionsereignisse `fog_wall`, `flood`, `blood_moon`, `ember_storm`, `death_knell`, `rift`.

### 4.4 Kartenprinzip

- Jede Region ist eine große, begrenzte, offene Fläche mit Hindernissen (Startwert 6000 × 6000 px). Der Spieler startet in der Mitte.
- Hindernisse blockieren Bewegung, aber nicht die Sicht. Kein Labyrinth.
- **Projektile und Hindernisse:** Projektile des Spielers fliegen durch Hindernisse; gegnerische Projektile werden von Hindernissen blockiert. Hindernisse sind damit Deckung für den Spieler (entschieden – siehe DECISIONS Q20 a; Kanon 8.5).
- Beim Bosskampf bildet sich um den Spieler eine **Arena** (Runenring, Startwert Radius 900 px), die bis zum Ende des Kampfes nicht verlassen werden kann.
- Details zu Größe und Aufbau regelt `ENEMY_BOSS_DESIGN.md` zusammen mit dem Gameplay Developer.

---

## 5. Bosse

Es gibt **6 Bosse für 6 Regionen**. Fünf sind vom Projektinhaber vorgegeben. Der sechste, **The Silent Choir** für die Verdammnis, war ein Vorschlag des Game Designers und ist **bestätigt** (entschieden – siehe DECISIONS Q3; geteilter Lebenspool laut DECISIONS 4, ENEMY E4).

| Region | Boss | ID | Herkunft (Lore) | Kampfthema (Richtung) | Phasen |
|---|---|---|---|---|---|
| Verlorener Wald | **Bone King** | `bone_king` | Der letzte König von Veyrwald, unter den Wurzeln begraben, erhebt sich aus seinem Grabhügel als Herr der Knochen. | Einführung in Bossmechaniken: Knochenwellen, beschworene Skelette, klare und langsame Angriffsankündigungen | 2 |
| Versunkenes Königreich | **Fallen Queen** | `fallen_queen` | Die Königin von Ysmar flutete ihr eigenes Reich, um die Dunkelheit aufzuhalten, und ertrank mit ihm. | Raumkontrolle: Wasserflächen, Gezeitenwellen, Wechsel zwischen Nah- und Fernkampf | 2 |
| Blutlande | **Blood Judge** | `blood_judge` | Der Richter, der den Krieg zwischen Karvath und Ostrel urteilen sollte. Er verurteilte beide Seiten zum ewigen Kampf. Er hütet **zwei** Kronen. | Urteile: markierte Zonen, Strafen für Fehlverhalten (z. B. Stillstehen), Blutpfähle | 3 |
| Ewige Asche | **Devourer** | `devourer` | Ein Wesen aus dem Abgrund, das die Schmiedeflamme Pyrrhens verschlang und seitdem alles frisst. | Hunger: verschlingt Gegner und Pickups, um zu wachsen, zieht an, Fläche um ihn herum wird gefährlich | 3 |
| Verdammnis | **The Silent Choir** (bestätigt, Q3) | `silent_choir` | Die Priester von Auralis sangen gegen die Dunkelheit, bis sie ihnen die Stimmen nahm. Ihre verstummten Seelen verschmolzen zu einem einzigen Wesen. | Rhythmus: Angriffe im Takt eines lautlosen Chorals, Ton-Ankündigungen (immer mit visuellem Gegenstück), mehrere Körper | 3 |
| Abgrund | **The Origin** | `the_origin` | Die uralte Dunkelheit selbst, Quelle allen Verfalls. Sie hält die Krone von Nhal. | Finale: greift Mechaniken aller vorherigen Bosse auf und verzerrt sie; Arena verändert sich | 3 |

- Bosse sind **eigene Entwürfe** und orientieren sich nicht an Bossen anderer Spiele.
- Jede Phase führt höchstens **eine** neue Mechanik ein. Phasenwechsel bei 66 % und 33 % Leben (bei 2 Phasen: bei 50 %).
- Jeder Region ist außerdem ein **Regionswächter** (Miniboss, `miniboss`) zugeordnet. Entwurf: `ENEMY_BOSS_DESIGN.md`.

---

## 6. Kernschleife und Meta-Schleife

### 6.1 Kernschleife im Run (Sekunden bis Minuten)

```
Bewegen und überleben → Waffen töten automatisch → Essenz einsammeln → XP
      ↑                                                                    ↓
Build wird stärker ← Upgrade wählen (1 aus 3) ←────────────── Level-up
```

- **Sekundentakt:** ausweichen, positionieren, Klassenfähigkeit auslösen.
- **Takt von 10–30 Sekunden:** Level-up mit Auswahl aus drei Optionen.
- **Minutentakt:** Elites, Altäre, Miniboss, Regionsereignis, Boss.

### 6.2 Run-Schleife (ca. 10 Minuten)

Charakterauswahl → Regionsauswahl → Gegnerwellen → XP → Level-ups (drei Optionen) → Elites, Truhen und Altäre → Miniboss → Boss → Belohnungen → Rückkehr ins Refugium.

### 6.3 Meta-Schleife (Runs bis Wochen)

```
Run beenden (Sieg oder Niederlage)
  → Lichtscherben, Funkenkerne, Kronen, Achievement-Fortschritt
  → im Refugium ausgeben: permanente Verbesserungen, Klassen, Spezialisierungen, Waffen, Relikte
  → neue Optionen und Regionen
  → nächster Run mit neuem Ziel
```

**Leitregel:** Meta-Progression **erweitert die Möglichkeiten** stärker, als sie die **Grundwerte** erhöht. Die Grundwerte steigen durch permanente Verbesserungen insgesamt höchstens um etwa +35 % (siehe 9.6). Das Können des Spielers bleibt entscheidend.

---

## 7. Run-Struktur

### 7.1 Ablauf

1. **Charakterauswahl:** Klasse (bestimmt Pfad, Startwaffe, Klassenfähigkeit, Ultimate, Klassenmerkmal) sowie ein optionales Start-Relikt, wenn es freigeschaltet ist.
2. **Regionsauswahl:** freigeschaltete Region, ab dem Endgame zusätzlich ein Nachtgrad (siehe 10.5).
3. **Run:** etwa 10 Minuten in allen Regionen, im Abgrund etwa 12 Minuten (entschieden – siehe DECISIONS Q18 a; Zeitleiste 7.2).
4. **Ende:** Sieg (Boss besiegt) oder Niederlage (Leben = 0 ohne Wiederbelebung) oder Aufgabe.
5. **Ergebnisbildschirm:** Statistik, Belohnungen, Fortschritt.

### 7.2 Zeitleiste eines Standard-Runs (Region 1–5)

Alle Zeiten sind Startwerte in aktiver Spielzeit. Wellenpläne pro Region: `ENEMY_BOSS_DESIGN.md`.

| Zeit | Phase / Ereignis | Inhalt | Ziel-Spielerlevel |
|---|---|---|---|
| 0:00–1:30 | **I – Erwachen** | schwache Schwarmgegner, geringe Dichte; schnelle erste Level-ups (alle ~10–15 s) | 1 → 6 |
| 1:30–3:00 | **II – Andrang** | erste Fernkämpfer und Ansturm-Gegner | 6 → 11 |
| 2:00 | Verderbnis-Altar 1 | nur wenn Verderbnis freigeschaltet ist, also ab dem Run nach dem ersten Run ≥ 5:00 (DECISIONS Q18 c; siehe `CORRUPTION_SYSTEM.md`) | |
| 2:30 | **Elite 1** | erstes Elite, lässt eine Elite-Truhe fallen | |
| 3:00–4:30 | **III – Schwarmflut** | Dichte steigt deutlich, Tanks erscheinen | 11 → 15 |
| 3:45 | Horde-Ereignis | Einkesselung: Gegnerring um den Spieler | |
| 4:00 (ca.) | Level 15 | **Spezialisierungswahl** (siehe 8.7) | 15 |
| 4:30 | **Regionswächter (Miniboss)** | normale Spawns auf 30 % reduziert; Sieg ergibt eine Relikt-Truhe | |
| nach Miniboss (spätestens 5:30) | Verderbnis-Altar 2 | | |
| 5:00–7:00 | **IV – Belagerung** | gemischte Wellen, Elites häufiger | 16 → 23 |
| 5:45 | **Elite 2** | | |
| 6:00 | **Regionsereignis** | siehe 4.3 | |
| 6:30 | Verderbnis-Altar 3 | | |
| 7:00–8:30 | **V – Letzte Finsternis** | höchste Dichte des Runs | 23 → 30 |
| 7:00 | **Elite 3** (Paar) | zwei Elites gleichzeitig | |
| 7:45 | Verderbnis-Altar 4 | | |
| 8:15 | Vorbote | Spawns ebben ab, Warnung (Ton, Himmel verdunkelt sich) | |
| 8:30 | **Boss** | Arena schließt sich, normale Spawns stoppen; Adds nur durch Bossmechaniken | ~30 |
| ~9:30–10:00 | **Sieg** | 10 s Ernte (alle Pickups werden eingesammelt), dann Ergebnis | |
| 11:30 | **Mitternacht** (Enrage) | Läuft der Bosskampf noch: Boss +50 % Schaden, +25 % Tempo. Kein Sofort-Tod. | |

**Abgrund:** Der Boss erscheint um 9:00. Der Kampf gegen The Origin dauert 150–210 s, ein Run also etwa 12 Minuten. Mitternacht kommt dort um 13:30. Längere Runs in späten Regionen gibt es nicht (entschieden – siehe DECISIONS Q18 a).

**Druckkurve:** Die Intensität steigt in Wellen an, nicht linear. Nach jedem Höhepunkt (Elite, Horde, Miniboss) folgen 15–20 s mit geringerer Dichte zum Einsammeln und Durchatmen.

### 7.3 Sieg und Niederlage

| Ausgang | Bedingung | Folge |
|---|---|---|
| **Sieg** | Boss besiegt | Ernte, Ergebnisbildschirm, volle Belohnung inklusive Siegbonus |
| **Niederlage** | Leben = 0 und keine Wiederbelebung (`revives` = 0) | „Der Funke erlischt.“ Ergebnisbildschirm mit Belohnung ohne Siegbonus |
| **Aufgabe** | Spieler bricht über das Pausenmenü ab | wie Niederlage |

- **Wiederbelebung:** Hat der Spieler `revives` > 0 (aus Meta oder Relikt), steht er mit 50 % Leben wieder auf, erhält 2 s Unverwundbarkeit und eine Schockwelle, die Gegner zurückstößt.
- Ein verlorener Run behält **alle** gesammelten Lichtscherben. Es gibt keinen Anreiz, absichtlich abzubrechen, aber auch keine Strafe, die Frust erzeugt.

### 7.4 Belohnungen am Run-Ende

| Belohnung | Quelle | Startwert |
|---|---|---|
| **Lichtscherben** (`lightshards`) | im Run eingesammelt | 100 % behalten |
| Siegbonus Lichtscherben | Boss besiegt | +150 × Regionsstufe (R1 = 150 … R6 = 900) |
| Verderbnis-Multiplikator | dauerhafter Verderbnispegel am Run-Ende | ×(1 + Pegel / 100), max. ×2,0 (siehe `CORRUPTION_SYSTEM.md`) |
| **Funkenkerne** (`spark_cores`) | Boss besiegt | erster Sieg pro Region: 3, danach 1; Verderbnis-Bonus siehe `CORRUPTION_SYSTEM.md` |
| **Krone** | erster Sieg über einen Boss | Story-Fortschritt, schaltet die nächste Region frei |
| Klassen-Meisterschaft (**Vorschlag**) | Run-Dauer, Kills, Sieg | Fortschritt pro Klasse (Details: `PROGRESSION_SYSTEM.md`) |
| Achievement-Fortschritt | diverse | siehe `PROGRESSION_SYSTEM.md` |

---

## 8. Kanon – verbindliche Begriffe und Regeln

Dieser Abschnitt ist **verbindlich** für alle Systemdokumente, Daten und den Code.

### 8.1 ID-Konventionen

- Alle IDs sind englisch, in **`snake_case`**, und eindeutig **innerhalb ihres Typs**. Beispiel: Die Klasse `bloodblade` und die Waffenfamilie `blood_blade` sind verschiedene Typen.
- In Daten wird empfohlen, IDs mit Typpräfix zu referenzieren (`class:bloodblade`, `weapon_family:blood_blade`). Die genaue Form legt `TECHNICAL_ARCHITECTURE.md` fest.
- Anzeigenamen sind Daten (lokalisierbar) und nie Bezeichner im Code.
- **Textfelder** sind Lokalisierungsschlüssel mit Endung `_key` (`name_key`, `description_key`, `flavor_key`). Ein Untertitel steht im eigenen Feld `subtitle_key`; er darf je Sprache leer sein (z. B. deutscher Untertitel der Verderbnisnamen, entfällt in der englischen Fassung; DECISIONS Q17 c, `CORRUPTION_SYSTEM.md` 13).
- **Inhalts-IDs sind global eindeutig:** Waffen, Fähigkeiten, Evolutionen, Passive, Relikte, Verderbnis-Verbesserungen, Klassenmerkmale, Spezialisierungen und Funkenbaum-Knoten dürfen untereinander keine gleiche ID tragen (sie erscheinen gemeinsam in Angeboten, Kodex und Statistik). Ein Validierungstest prüft das.
- Sound-Schlüssel sind ein eigener ID-Typ `sound` (Referenz z. B. `sound:sfx_player_dash`, Schema: `AUDIO_DESIGN.md`).
- Prozentwerte werden in Daten als Dezimalzahl gespeichert (0,15 = 15 %), Zeiten in Sekunden.
- **Längen** sind **Welteinheiten** (`u`). Die Angabe „px“ in allen Designdokumenten bedeutet Welteinheit. Die sichtbare Weltfläche ist für alle Auflösungen **fest 1920 × 1080 u** (fester Kamera-Zoom, kein Vorteil durch große Bildschirme). Das Verhältnis von Art-Pixeln zu Welteinheiten legt `ART_DIRECTION.md` fest.
- **Spieler-Grundtempo:** 200 u/s bei `move_speed` 1,00. Alle Gegnertempi beziehen sich darauf.

### 8.2 Pfade und Pfadregeln

| Pfad | ID | Kurzregel |
|---|---|---|
| **Way of Steel** | `steel` | rein physisch, **keine aktive Magie** |
| **Arcane Power** | `arcane` | reine Magie, **keine klassischen Nahkampfwaffen** und überhaupt keine physischen Waffen |
| **Union** | `union` | hybrid: Waffe und Magie verbunden |

Die Pfadregeln dieses Abschnitts sind vom Projektinhaber **bestätigt**: Union ohne Nekromantie, Verderbnismagie, Bögen und Armbrüste; `radiant` (Licht) ist für alle Pfade, auch Steel, **keine Magie** (entschieden – siehe DECISIONS Q13).

#### 8.2.1 Definition „aktive Magie“

Ein Effekt ist **aktive Magie**, wenn mindestens **eine** dieser Bedingungen zutrifft:

1. Er trägt den Tag `spell`.
2. Er ist einer **Magieschule** zugeordnet (Feld `school` ist gesetzt).
3. Er verbraucht **Mana** oder eine **Schulressource** (Seelen, Leichen, Leben als Zauberkosten, temporäre Verderbnis).
4. Er ist eine **Beschwörung** (`summon`).

Das gilt unabhängig davon, ob der Effekt per Taste, automatisch oder passiv ausgelöst wird. Angriffe **magischer und hybrider Waffen** sind deshalb aktive Magie (Pfadfilter), aber **keine Zauber** (Boni auf Zauber wirken nicht auf sie, siehe 8.7). Maßgeblich ist, was ein Objekt **ist** (`tags`, `school`, Kosten), nicht worauf es sich bezieht (`synergy_tags`, siehe 8.11).

**Keine aktive Magie** sind:
- **Lichtschaden** (`radiant`), also die Kraft des Letzten Funkens, die jeder Funkenträger in sich trägt (Lore: Der Funke ist Licht, kein erlernter Zauber).
- **Verderbnis-Verbesserungen** (`corruption_boon`). Sie sind Pakte mit dem Abgrund, keine gewirkten Zauber. Ihr Schaden hat die Art `corruption`.
- Physische Techniken, Auren ohne Schule (`aura` mit Tag `technique` oder `oath`), Relikteffekte ohne Schule.

#### 8.2.2 Way of Steel – was erlaubt ist

- Waffen: nur **physische** Waffenfamilien (siehe 8.14).
- Fähigkeiten: nur **Techniken** (`technique`) und Klassenpassive. Keine Zauber, keine Beschwörungen. Steel-Fähigkeiten kosten **nie Leben**; Kosten sind nur Kampfgeist und Abklingzeit.
- Schadensarten: `physical`, `radiant`, außerdem `corruption` **ausschließlich** über Pakte mit dem Abgrund: Verderbnis-Verbesserungen, Klassenreaktionen auf eine gewählte Verbesserung (z. B. Paladin mit Broken Oath) und verderbte Relikte. Alle drei haben keine Schule. `taint` bleibt ausschließlich der Verderbnismagie vorbehalten.
- Statuseffekte: nur nicht-magische (siehe 8.6, Spalte „Steel“).
- **Gefährten** (`companion`) sind erlaubt: nicht-magische Verbündete aus Fleisch und Blut, z. B. ein Jagdhund des Hunters. Sie sind keine Beschwörung.
- Relikte und Upgrades mit Schule, Zauber oder Mana werden Steel-Klassen **nie angeboten** (Pfadfilter in den Daten).

#### 8.2.3 Der Paladin ohne aktive Magie

Der Paladin ist ein **Eidkrieger**. Seine Kraft ist kein erlernter Zauber, sondern sein **Eid** auf den Letzten Funken. Durch den Eid fließt das Licht des Funkens in Waffe und Rüstung.

- Er wirkt **keine Zauber** und hat **kein Mana**. Seine Ressource ist `resolve` wie bei allen Steel-Klassen.
- Seine Lichteffekte verursachen `radiant`-Schaden, haben **keine Schule** und tragen die Tags `oath` und `radiant`.
- Erlaubt sind z. B. eine Eid-Aura (passiv, z. B. Schadensreduktion in der Nähe), Heilung über eigene Treffer (Treffer-Auslöser, kein Heilzauber) und Licht-Schockwellen als Teil von Hammerschlägen (Technik).
- Nicht erlaubt: frei geworfene Lichtgeschosse ohne Waffe, Beschwörungen, Heilzauber auf Tastendruck ohne Waffenbezug.
- **Abgrenzungsregel:** Jeder Paladin-Effekt geht von seiner Waffe, seinem Körper oder einer Aura um ihn aus. Er erzeugt nichts „aus dem Nichts“ an fernen Orten.

#### 8.2.4 Arcane Power – was erlaubt ist

- Waffen: nur **magische** Waffenfamilien (siehe 8.14).
- Fähigkeiten: nur **Zauber** und Klassenpassive. Keine Techniken.
- Schadensarten: alle außer `physical`. Auch Beschwörungen und Verwandlungen (z. B. Druidenformen) verursachen Schulschaden, nie `physical`.
- Zugang zu **allen sieben Magieschulen**.

#### 8.2.5 Union – was erlaubt ist

- Waffen: **physische Nahkampffamilien**, **hybride** Familien und ausgewählte **magische Nebenhandfamilien** (siehe 8.14). Keine Bögen und Armbrüste, keine Stäbe, keine Beschwörungskatalysatoren.
- Fähigkeiten: **Zauber und Techniken**.
- Schadensarten: alle.
- Magieschulen: **Elementarmagie, Blutmagie, Seelenmagie, Schattenmagie, Chaosmagie**. **Nekromantie** und **Verderbnismagie** bleiben reinen Magiern vorbehalten. Begründung: Union kanalisiert Magie durch Körper und Klinge. Armeen von Toten und die rohe Kraft des Abgrunds verlangen die völlige Hingabe eines reinen Magiers.
- Union-Klassen haben **keine Beschwörungen** (`summon`) und keine Gefährten.
- **Identitätsregel:** Jede Union-Klasse startet mit einer Waffe **und** mindestens einem Zauber oder einer Klassenfähigkeit mit Schule.

### 8.3 Spielerattribute

Basiswerte gelten für alle Klassen. Klassen verändern sie über Klassenwerte (`CLASS_SYSTEM.md`). Obergrenzen sind verbindlich, die Umsetzung erfolgt in `COMBAT_SYSTEM.md`.

| ID | Name | Definition | Basis | Obergrenze |
|---|---|---|---|---|
| `max_health` | Max. Leben | maximales Leben | 100 | – |
| `health_regen` | Regeneration | Leben pro Sekunde | 0 | – |
| `armor` | Rüstung | verringert erlittenen Trefferschaden (Formel: `COMBAT_SYSTEM.md`) | 0 | 75 % Schadensreduktion |
| `move_speed` | Bewegungstempo | Multiplikator auf die Grundgeschwindigkeit (200 u/s, siehe 8.1) | 1,00 | 1,60 |
| `damage` | Macht | globaler Schadensbonus, additiv | +0 % | – |
| `attack_speed` | Angriffstempo | Taktfrequenz von **Waffen** | +0 % | +150 % |
| `cooldown_reduction` | Abklingzeitreduktion | verkürzt Abklingzeiten von **Fähigkeiten** (Zauber, Techniken, Klassenfähigkeit, Ultimate) | 0 % | 50 % |
| `area` | Fläche | Größe von Flächen-, Aura- und Schlageffekten | +0 % | +150 % |
| `amount` | Anzahl | zusätzliche Projektile, Instanzen oder Beschwörungen | +0 | +6 |
| `duration` | Dauer | Dauer von Effekten, Zonen und Buffs | +0 % | +150 % |
| `projectile_speed` | Geschosstempo | Fluggeschwindigkeit von Projektilen | +0 % | +100 % |
| `crit_chance` | Kritische Chance | Chance auf kritischen Treffer | 5 % | 100 % |
| `crit_damage` | Kritischer Schaden | Schadensmultiplikator bei Krit | 150 % | 400 % |
| `pickup_radius` | Sammelradius | Radius, in dem Pickups angezogen werden | 1,00 (= 60 px) | 4,00 |
| `xp_gain` | Weisheit | Bonus auf erhaltene XP | +0 % | +100 % |
| `luck` | Glück | verschiebt Seltenheitswürfe und Dropchancen (Formel: `PROGRESSION_SYSTEM.md`) | 0 | 100 |
| `life_steal` | Lebensraub | Anteil des verursachten Schadens als Heilung | 0 % | 3 % |
| `spark_gain` | Funkenladung | Bonus auf die Ladung der Ultimate | +0 % | +150 % |
| `resource_gain` | Ressourcenfluss | Bonus auf Gewinn und Regeneration der Pfadressource | +0 % | +100 % |
| `revives` | Wiederbelebungen | Anzahl der Wiederbelebungen im Run | 0 | 2 |

**Regeln:**
- `attack_speed` wirkt nur auf Waffen, `cooldown_reduction` nur auf Fähigkeiten. Keine Überschneidung.
- Schadensboni werden innerhalb einer Gruppe addiert und zwischen Gruppen multipliziert. Die Gruppen und die Formel legt `COMBAT_SYSTEM.md` fest. Verderbnis-Schadensboni bilden eine eigene additive Gruppe, die bei +100 % gedeckelt ist (siehe `CORRUPTION_SYSTEM.md`).
- **Heilmultiplikator:** Heilungsreduktionen multiplizieren sich, die Gesamtheilung sinkt aber nie unter 25 % des Grundwerts. Ausnahme: Regeln, die eine bestimmte Heilquelle ausdrücklich abschalten (z. B. Bloodlust schaltet `health_regen` ab).
- **`area`:** +X % `area` vergrößert die **abgedeckte Fläche** um X %; lineare Maße (Radius, Länge, Breite) wachsen mit √(1 + X). Bei +150 % ist der Radius also etwa ×1,58.
- **`duration`** wirkt auf Effekte, Zonen und Buffs voll, auf **Statuseffekte** höchstens mit +50 % und **nicht** auf `stun`, `freeze` und `fear`.
- **`amount`** bei dauerhaften Beschwörungen einer Klasse (z. B. Summoner) darf laut Klassendaten in Schaden statt in zusätzliche Exemplare umgerechnet werden.
- **`life_steal`:** zusätzlich höchstens 4 % `max_health` pro Sekunde aus Lebensraub.
- **Schutz (`damage_reduction`)** ist ein **Kampf-Modifikator**, kein Attribut: additive Schutzeffekte (Eid-Aura, Block, Relikte), nicht über Level-ups steigerbar, **Deckel 40 %**, wirkt multiplikativ mit Rüstung. Details: `COMBAT_SYSTEM.md`.
- **Ausweichen (`dash`):** Grundmechanik aller Klassen mit **1 Ladung** und **3,0 s Abklingzeit** (verbindlich, DECISIONS Q6). Dauer und Unverwundbarkeit sind Startwerte (9.5), Umsetzung `COMBAT_SYSTEM.md`. Abweichungen (z. B. Hollow Crown ×2) nur ausdrücklich über Daten von Klassen, Upgrades oder Pakten; `cooldown_reduction` wirkt nicht auf das Ausweichen (es ist keine Fähigkeit).

### 8.4 Ressourcen

| ID | Name | Wer | Bereich | Grundregel (Startwerte) | Wofür |
|---|---|---|---|---|---|
| `health` | Leben | alle | 0 – `max_health` | Bei 0: Tod oder Wiederbelebung. Nach einem Treffer 0,5 s Unverwundbarkeit. | Überleben; Kosten der Blutmagie |
| `resolve` | Kampfgeist | **Steel** | 0–100, Start 0 | +1 pro Waffentreffer (max. +8/s aus Treffern), +3 pro erlittenem Treffer, +1 pro Kill. Nach 3 s ohne verursachten Treffer sinkt er um 10/s. | Klassenfähigkeit; Techniken und Passive, die mit Kampfgeist skalieren |
| `mana` | Mana | **Arcane** | 0–100, Start 100 | regeneriert 5/s. Treffer der magischen Waffe geben +1 (max. +5/s). | **Jeder Arcane-Zauber**, auch automatische, kostet Mana pro Auslösung (bestätigt, DECISIONS Q5); ebenso eine Arcane-Klassenfähigkeit. Reicht das Mana nicht, **wartet** ein automatischer Zauber, bis genug da ist. Er schlägt nie fehl. **Ausgenommen:** Ultimates (kosten nur Funke und Schulpreis) und Effekte von Klassenmerkmalen (`class_passive`). Union hat kein Mana: Union-Zauber kosten kein Mana, ihren Ausgleich regelt `MAGIC_SYSTEM.md`; die Union-Klassenfähigkeit kostet Resonanz. |
| `resonance` | Resonanz | **Union** | 0–100, Start 0 | +4, wenn ein physischer Treffer innerhalb von 1,5 s auf einen magischen folgt oder umgekehrt (max. +10/s); Treffer einer Hybridwaffe +2 (max. +6/s). Nach 4 s ohne Gewinn sinkt sie um 5/s. **Trefferklassen** siehe unten. | Klassenfähigkeit. Bei 100 löst sich automatisch **Einklang** aus (`attunement`, 6 s: +15 % Schaden, +15 % Angriffstempo), danach fällt Resonanz auf 0. |
| `spark` | Funke | alle | 0–100, Start 0 | +0,5 pro normalem Kill, +10 pro Elite, +25 pro Miniboss; Bonus über `spark_gain` | **Ultimate**, auslösbar bei 100 |

**Schulressourcen** (Namen verbindlich, Werte in `MAGIC_SYSTEM.md`):

| ID | Name | Schule | Grundregel |
|---|---|---|---|
| `health` (als Kosten) | Leben | Blutmagie | Blutzauber (und Blutklingen, `blood_blade`) kosten Leben statt oder zusätzlich zu Mana. Sie können nicht töten: Bei zu wenig Leben senken sie auf 1. **Automatische** Blutzauber warten unterhalb der **Blutschwelle** (Startwert 35 % max. Leben); Klassenfähigkeit und Ultimate dürfen bis 1 senken (Spielerentscheidung). |
| `corpses` | Leichen | Nekromantie | Getötete Gegner hinterlassen kurzzeitig Leichen (Weltobjekte, Startwert 5 s, max. 30 gleichzeitig), die Nekromantie verbraucht. |
| `souls` | Seelen | Seelenmagie | Zähler 0–20. Kills mit `soul_mark` oder Seelenzaubern geben Seelen. Seelenzauber verbrauchen oder skalieren damit. |
| `corruption_temporary` | Temporäre Verderbnis | Verderbnismagie | Verderbniszauber erhöhen den Verderbnispegel vorübergehend (siehe `CORRUPTION_SYSTEM.md`). |

Elementar-, Schatten- und Chaosmagie haben keine eigene Zählressource. Ihren „Preis“ legt `MAGIC_SYSTEM.md` als Mechanik fest (z. B. Varianz bei Chaos).

**Trefferklassen für Pfadressourcen** (verbindlich für Kampfgeist, Mana-Gewinn und Resonanz; Umsetzung `COMBAT_SYSTEM.md` 10):

| Klasse | Quelle |
|---|---|
| physisch | Treffer einer physischen Waffe; Treffer einer Technik mit `physical`-Schaden |
| magisch | Treffer einer magischen Waffe; **direkter** Treffer eines Zaubers (Projektil, Fläche, Kette, Strahl beim Auftreffen, Kegel, Umlauf); direkter Treffer eines Klassenmerkmals mit Schule |
| hybrid | Treffer einer Hybridwaffe (+2 Resonanz, zählt nicht für den Wechsel) |
| zählt nicht | Ticks von Zonen, Auren, Strahlen und Statuseffekten; `radiant`-Treffer ohne Waffe (z. B. Ultimate); Pakteffekte (z. B. Aschespur) |

- Die Klasse richtet sich nach der **Quelle**, nicht nach dem Schaden: Zusatzschaden (z. B. Verzauberung einer Union-Waffe) ändert die Klasse nie. Ein verzauberter physischer Treffer bleibt physisch.
- Kind-Effekte erben die Klasse ihres Wurzel-Effekts.

### 8.5 Schadensarten

Die Schadensarten sind ein geschlossener Union-Typ. Neue Arten gibt es nur über eine Kanon-Änderung.

| ID | Name | Quelle | Pfade | Typischer Status |
|---|---|---|---|---|
| `physical` | Physisch | Waffen, Techniken | Steel, Union | `bleed`, `stun`, `armor_break` |
| `fire` | Feuer | Elementarmagie | Arcane, Union | `burn` |
| `frost` | Frost | Elementarmagie | Arcane, Union | `chill` → `freeze` |
| `lightning` | Blitz | Elementarmagie | Arcane, Union | `shock` |
| `necrotic` | Nekrotisch | Nekromantie | Arcane | `rot` |
| `blood` | Blut | Blutmagie | Arcane, Union | `bleed` |
| `soul` | Seele | Seelenmagie | Arcane, Union | `soul_mark` |
| `shadow` | Schatten | Schattenmagie | Arcane, Union | `fear`, `curse` |
| `chaos` | Chaos | Chaosmagie | Arcane, Union | zufällig aus einer festen Liste (`MAGIC_SYSTEM.md`) |
| `corruption` | Verderbnis | Verderbnismagie; Verderbnis-Verbesserungen | Arcane (Magie); alle (nur über Verderbnis-Verbesserungen) | `taint` (nur durch Verderbnismagie) |
| `radiant` | Licht | der Letzte Funke: Ultimates, Paladin, funkenbezogene Upgrades und Relikte | alle | keiner (Wirkung gegen bestimmte Gegnertypen: `ENEMY_BOSS_DESIGN.md`) |

- `fire`, `frost` und `lightning` tragen zusätzlich den Sammeltag `elemental`.
- Ticks eines Statuseffekts, der durch einen **Chaos**-Treffer ausgelöst wurde, haben die Art `chaos`.
- Hybridwaffen verursachen geteilten Schaden: `physical` plus eine Schulart. Den Anteil legt `WEAPON_SYSTEM.md` fest.
- Gegner haben optionale **Resistenzen** pro Schadensart (Daten in `ENEMY_BOSS_DESIGN.md`, Formel in `COMBAT_SYSTEM.md`). Kein Gegner ist gegen `radiant` immun.

**Kampf-Grundregeln** (verbindlich, DECISIONS Q20):
- **Rüstung wirkt gegen alle Schadensarten** – beim Spieler wie bei Gegnern, nicht nur gegen `physical`. Sie reduziert Treffer, **nicht** die Ticks von Schaden über Zeit (Formel: `COMBAT_SYSTEM.md` 4.6). Gegen gepanzerte Gegner profitieren alle Pfade von `armor_break`; Magie hat keinen eingebauten Rüstungsvorteil.
- **Projektile und Hindernisse:** Projektile des Spielers (Waffen, Fähigkeiten, Beschwörungen, Gefährten) fliegen durch Hindernisse; **gegnerische Projektile werden von Hindernissen blockiert** (Deckung). Umsetzung über das Projektilfeld `blocked_by_obstacles` (Standard Spieler `false`, Gegner `true`; `COMBAT_SYSTEM.md`); Abweichungen einzelner Projektile nur ausdrücklich in deren Daten.

### 8.6 Basis-Statuseffekte

Gemeinsames Datenformat: `id`, `duration`, `tick_interval`, `stack_rule` (`refresh` | `stack` | `ignore`), `max_stacks`, Wirkung. Die folgenden Zahlen sind Startwerte, endgültige Werte stehen in `COMBAT_SYSTEM.md`.

| ID | Name | Quelle | Wirkung (Startwert) | Stapelregel | Steel | Gegen Spieler |
|---|---|---|---|---|---|---|
| `bleed` | Blutung | physical, blood | Schaden über Zeit: 2 s Dauer, Tick 0,5 s | `stack`, max. 10 | ja | ja |
| `burn` | Brand | fire | Schaden über Zeit: 3 s, Tick 0,5 s | `refresh` | nein | ja |
| `chill` | Kälte | frost | −10 % Tempo pro Stapel, 3 s | `stack`, max. 5 | nein | ja, max. −40 %, kein Erstarren |
| `freeze` | Erstarren | frost (bei 5 × `chill`) | handlungsunfähig 1,5 s; Bosse: stattdessen −30 % Tempo | `ignore` | nein | **nie** |
| `shock` | Schock | lightning | +15 % erlittener Blitzschaden, 3 s; springt beim Tod auf den nächsten Gegner über | `refresh` | nein | nein |
| `stun` | Betäubung | physical (Hämmer, Schilde), chaos | handlungsunfähig 0,6 s; Bosse: nur Stagger-Leiste | `ignore` | ja | **nie** |
| `slow` | Verlangsamung | diverse | −30 % Tempo, 2 s | `refresh` | ja | ja, max. −50 % insgesamt |
| `weaken` | Schwächung | physical (Schild, Knight), shadow | −25 % verursachter Schaden, 3 s | `refresh` | ja | nein |
| `armor_break` | Rüstungsbruch | physical | −10 % Rüstung pro Stapel, 4 s | `stack`, max. 5 | ja | nein |
| `mark` | Markierung | physical (Hunter, Duelist) | +15 % kritische Chance gegen das Ziel, 5 s | `refresh` | ja | nein |
| `rot` | Fäulnis | necrotic | Schaden über Zeit; Kill garantiert eine Leiche | `stack`, max. 5 | nein | ja, wirkt als −50 % Heilung |
| `curse` | Fluch | shadow, chaos | +15 % erlittener Schaden, 4 s | `refresh` | nein | ja, +10 % erlittener Schaden |
| `fear` | Furcht | shadow | Ziel flieht 1,5 s; Bosse immun | `ignore` | nein | **nie** |
| `soul_mark` | Seelenmal | soul | Kill gibt +1 Seele (`souls`) | `refresh` | nein | nein |
| `taint` | Befleckung | corruption | Schaden über Zeit; beim Tod springt er auf einen Gegner in der Nähe über | `stack`, max. 5 | nein (nur Verderbnismagie) | nein |

**Ergänzende Regeln:**
- **`stun`-Quellen des Spielers** sind abschließend: Waffen und Techniken der Familien `hammer` und `shield` sowie Chaos (Zufallsstatus). Fallen, Netze und Speere nutzen `slow`.
- Startwerte: `soul_mark` 5 s; `rot` 4 s, Tick 1 s (endgültig: `COMBAT_SYSTEM.md`).
- **Kontrolle nach Gegnerrang:** normale Gegner voll. `elite` und `abyss_herald`: Dauer von `stun`, `freeze`, `fear` ×0,5; Wirkung von `slow`/`chill` ×0,75. `miniboss` und `boss`: kein `stun` (nur Stagger-Leiste), statt `freeze` −30 % Tempo, immun gegen `fear`, `slow`/`chill` ×0,5.
- **Stagger-Leiste** (`stagger`): Boss-Mechanik für `miniboss` und `boss`, **kein Statuseffekt**. Betäubungen füllen sie; voll unterbricht sie einen staggerbaren Angriff. Mechanik: `COMBAT_SYSTEM.md`, Schwellen: `ENEMY_BOSS_DESIGN.md`. Zielwert: Ein Build mit Betäubungsquelle staggert einen R1-Boss etwa alle 25–35 s.
- **Gegner-Verstärkungen** (z. B. Nebelschleier, Kriegstrommel) sind eine eigene, nur Gegnern zugängliche Datenart, keine Statuseffekte und ohne `status_`-Tags.

**Fairnessregel:** Der Spieler wird **nie** betäubt, erstarrt oder in Furcht versetzt. Kontrollverlust des Spielers gibt es nur als angekündigte Verderbnis-Nachteile (siehe `CORRUPTION_SYSTEM.md`), als Verlangsamung (max. −50 %) und als **angekündigte Zugeffekte**, die schwächer als 60 % des Spieler-Grundtempos sind (≤ 120 u/s, z. B. Devourer, Leerezonen). Gegner stoßen den Spieler **nie** zurück. Keine spielrelevante Information wird ausschließlich über Ton vermittelt; jede akustische Ankündigung hat ein visuelles Gegenstück.

**Bewegungskontrolle (verbindlich, Abschlussrunde):**
- **Zugeffekte** (`pull`) auf den Spieler: höchstens **120 u/s je Quelle**; die **Summe aller gleichzeitig wirkenden Züge** ist ebenfalls auf **120 u/s** gedeckelt. Ist der Spieler verlangsamt, gilt zusätzlich: Die Zugsumme beträgt höchstens **60 % des aktuellen Spielertempos** (nach allen Verlangsamungen). So kann der Spieler sich jedem Zug immer aktiv entgegenbewegen.
- **Gegner-Effekte treffen Gegner nur mit Flag `hits_enemies`** (z. B. Erbfeinde, Umgebungsschaden). Ohne das Flag wirken Schaden, Status und Zug eines Gegner-Effekts ausschließlich auf den Spieler (`COMBAT_SYSTEM.md`, Pipeline-Schritt 2).
- **Ausweichsperre** (`dash_lock`) nur als angekündigter Verderbnis-Nachteil: höchstens **3 s je Sperre**, Ankündigung ≥ 0,5 s, mindestens 6 s Abstand zwischen zwei Sperren (`COMBAT_SYSTEM.md` 12.4).

### 8.7 Begriffe und Abgrenzungen

| Begriff | ID | Definition | Abgrenzung |
|---|---|---|---|
| **Waffe** | `weapon` | Ausrüstung einer Waffenfamilie, die **automatisch** in festem Takt angreift. Kategorie `physical`, `magical` oder `hybrid`. Belegt einen Waffen-Slot, hat Stufen und kann sich weiterentwickeln (Evolution). | Angriffe magischer Waffen tragen den Schul-Tag, aber **nicht** `spell`. Boni auf „Zauber“ wirken nicht auf Waffen. |
| **Fähigkeit** | `ability` | Oberbegriff für jeden von Klasse oder Upgrade gewährten Effekt mit eigener Wirkungsinstanz (Projektil, Fläche, Aura, Kette, Beschwörung, Buff), der keine Waffe ist. Auslösearten: `auto`, `active`, `ultimate`, `class_passive`. | Jede Fähigkeit ist entweder **Zauber** oder **Technik**, außer `class_passive`, das beides sein kann oder keines von beiden. |
| **Zauber** | `spell` | Fähigkeit mit gesetzter `school` und Tag `spell`. Gilt immer als aktive Magie. | nur Arcane und Union |
| **Technik** | `technique` | Fähigkeit ohne Schule, physisch oder `radiant`, Tag `technique`. | nur Steel und Union |
| **Klassenfähigkeit** | `class_ability` | **Die** aktive Fähigkeit der Klasse (Rechtsklick). Fest, nicht austauschbar. Kostet Pfadressource und hat eine Mindest-Abklingzeit. | nimmt keinen Fähigkeits-Slot ein |
| **Ultimate** | `ultimate` | Ultimative Fähigkeit der Klasse (Q), auslösbar bei Funke = 100. Eine pro Klasse, fest. | nimmt keinen Slot ein |
| **Klassenmerkmal** | `class_passive` | dauerhafte Eigenschaft der Klasse, z. B. der zusätzliche Waffen-Slot des Weaponmasters | nicht wählbar, kein Slot |
| **Passives Upgrade** | `passive` | Upgrade, das Attribute verändert oder eine Auslöserregel hinzufügt, **ohne eigene Wirkungsinstanz**. Belegt einen Passiv-Slot, hat Stufen. Grundsätzlich pfadneutral. | Erzeugt es Projektile, Flächen o. ä., ist es eine Fähigkeit und kein Passiv. |
| **Upgrade** | `upgrade` | jede Option in einer Level-up- oder Truhenauswahl: neue Waffe, Fähigkeit oder Passiv, eine Stufe mehr, eine Evolution oder eine Stufe der Klassenfähigkeit oder Ultimate | Oberbegriff, kein eigener Slot |
| **Evolution** | `evolution` | Verwandlung einer Waffe oder Fähigkeit auf Maximalstufe, wenn ihr Partner vorhanden ist. Partner ist **entweder eine bestimmte ID** (Passiv) **oder ein Attribut** (jedes Passiv, das dieses Attribut verändert). Relikte als Partner nur über den reservierten Thema-Tag `evolution_catalyst`. Erscheint als garantierte Option in der nächsten Level-up-Auswahl oder Elite-Truhe. | belegt denselben Slot wie das Original |
| **Relikt** | `relic` | einzigartiger Gegenstand mit Sonderregel, im Run gefunden (Truhen, Bosse). **Keine Stufen**. Der Pool wird über Meta-Progression erweitert. | Relikte unterliegen den Pfadfiltern. |
| **Verderbnis** | `corruption_boon` | riskante Verbesserung mit **Vorteil und Nachteil** und einem Verderbniswert, nur an Verderbnis-Altären erhältlich. Anzeigebegriff im Spiel: **„Pakt“**. | keine Magie; für alle Pfade; eigene Slots; Details: `CORRUPTION_SYSTEM.md` |
| **Verderbnispegel** | `corruption` | Summe der Verderbniswerte im Run (0–100), löst Schwellen aus | wird am Run-Ende zurückgesetzt |
| **Spezialisierung** | `specialization` | dauerhaft freigeschaltete Ausprägung einer Klasse. Sie wird **im Run bei Level 15** gewählt und verändert die Klassenfähigkeit, das Klassenmerkmal und den klassenspezifischen Upgrade-Pool. Startwert: 2 Spezialisierungen pro Klasse. Wahl im Run bestätigt (DECISIONS Q8): Der Dialog erscheint **immer** bei Level 15, **vor** der Level-up-Auswahl; Spezialisierung A ist wählbar, gesperrte weitere als Umriss mit Freischaltbedingung; die Wahl ist Pflicht (DECISIONS 5.1, DR C22). | Die **erste** kommt mit der Klasse, weitere über Meta; nur eine pro Run; keine Rückgängigmachung im Run |
| **Spielerzustand** | `player_state` | sichtbarer Zustand des Spielers, der **kein Statuseffekt** ist. Unterarten: `buff` (zeitlich, z. B. `attunement`, `shadow_veil`, `concealed`, `exposed`, `madness_episode`) `counter` (Stapelzähler einer Klasse oder Verbesserung, z. B. `frenzy`, `hunger`, `glory`) und `mode` (Zustand **ohne Dauer und ohne Stapel** mit fester Werteliste, genau ein Wert aktiv, z. B. `lead_element`, `druid_form`, `combat_stance`; `CLASS_SYSTEM.md` 1.11). Nicht durch fremde Systeme ausgebbar, keine neue Ressource. | Spezialisten dürfen Einträge in ihrem Bereich ergänzen und melden sie dem Game Designer; HUD, Events und Tests behandeln alle gleich |
| **Gefährte** | `companion` | nicht-magischer Verbündeter (nur Steel, z. B. Hund des Hunters) | keine Beschwörung |
| **Beschwörung** | `summon` | magisch erschaffener Verbündeter (nur Arcane) | gilt als aktive Magie |
| **Pickup** | `pickup` | einsammelbares Objekt in der Welt | siehe 8.10 |

**Regel zu Kills:** Kills durch Beschwörungen, Gefährten, Statuseffekte und Zonen **des Spielers** gelten als Kills des Spielers für alle Auslöser (`on_kill`). Kills durch Umgebungsgefahren (z. B. Glutrisse, Glockentürme) zählen nur, wenn der Spieler das Ziel in den letzten 2 s getroffen hat.

### 8.8 Slot-Limits und Stufen pro Run

| Bereich | Slots | Max. Stufe | Anmerkung |
|---|---|---|---|
| Waffen | **3** (inkl. Startwaffe) | 5 | Weaponmaster: 4. Gebrochener Eid (Verderbnis): +1 |
| Fähigkeiten (`auto`) | **3** | 5 | Steel: nur Techniken; Arcane: nur Zauber; Union: gemischt |
| Passive Upgrades | **4** | 5 | |
| Klassenfähigkeit | 1 (fest) | 3 | Stufen über klassenspezifische Upgrades |
| Ultimate | 1 (fest) | 3 | Stufen über klassenspezifische Upgrades |
| Relikte | **6** | – | |
| Verderbnis-Verbesserungen | **5** | – | Details: `CORRUPTION_SYSTEM.md` |
| Spezialisierung | 1 | – | Wahl bei Level 15 |

- „Max. Stufe“ ist eine **Obergrenze**; einzelne Waffen, Fähigkeiten oder Passive dürfen weniger Stufen haben (z. B. `multitude` 3).
- Insgesamt sind 56 Stufen möglich. Ein Run bietet etwa 30 Level-ups plus 3–6 Truhen. **Nicht alles kann maximiert werden**, das ist gewollt.
- Sind alle passenden Slots voll und alles maximiert, bietet die Auswahl **Ersatzbelohnungen** an (Startwert: 25 % Leben heilen oder 15 Lichtscherben).

### 8.9 Seltenheitsstufen

| ID | Name | Leitfarbe (Richtwert) | Gewicht bei Glück 0 | Verwendung |
|---|---|---|---|---|
| `common` | Gewöhnlich | helles Aschgrau (auf dunklem Grund lesbar) | 65 | passive Upgrades, Relikte |
| `rare` | Selten | kaltes Blau | 25 | passive Upgrades, Relikte |
| `epic` | Episch | dunkles Violett | 8 | passive Upgrades, Relikte |
| `legendary` | Legendär | verwittertes Gold | 2 | passive Upgrades, Relikte |
| `corrupted` | Verderbt | Blutrot mit verrottetem Grün | eigener Pool | Verderbnis-Verbesserungen, verderbte Relikte |

- Bei **passiven Upgrades** bestimmt die Seltenheit die Stärke der gewählten Stufe (Startwert: ×1,0 / ×1,3 / ×1,6 / ×2,0).
- Ganzzahlige Attribute (`amount`, `revives`) werden als Dezimalwert summiert; wirksam ist der abgerundete Gesamtwert.
- Bei Waffen- und Fähigkeitsstufen gibt es keine Seltenheit; jede Stufe ist fest definiert. **Waffen und Fähigkeiten als Ganzes haben ebenfalls keine Seltenheit**; wie oft sie angeboten werden, regelt `base_weight` (`PROGRESSION_SYSTEM.md`). Bestätigt: **keine sichtbaren Waffenseltenheiten** (entschieden – siehe DECISIONS Q14). Seltenheiten gibt es nur für **passive Upgrades und Relikte** (plus `corrupted` für Pakte und verderbte Relikte). Waffen tragen stattdessen `base_weight` (Startwerte 100 / 70 / 45, optional `complexity`; `WEAPON_SYSTEM.md`, DR C15).
- Relikte haben eine feste Seltenheit.
- `corrupted` wird nie normal gewürfelt.

### 8.10 Währungen und Pickups

**Währungen:**

| ID | Name | Art | Quelle | Verwendung |
|---|---|---|---|---|
| `essence` | Essenz | in-run | Essenzkugeln von Gegnern | wird sofort zu XP; verfällt am Run-Ende |
| `lightshards` | Lichtscherben | Meta, häufig | Pickups im Run, Siegbonus | permanente Verbesserungen, Waffen, Relikte im Pool, Komfort |
| `spark_cores` | Funkenkerne | Meta, selten | Bosse, Abgrundbote, Achievements | Klassen, Spezialisierungen, Endgame-Freischaltungen |
| `crowns` | Kronen | Story-Fortschritt (keine Währung) | erster Sieg über einen Boss | Regionen und Lore freischalten (7 insgesamt) |

Es gibt **keine** Währung, die im Run ausgegeben wird. Ein Run bleibt frei von Shop-Entscheidungen.

**Pickups:**

| ID | Name | Wirkung |
|---|---|---|
| `essence_orb` | Essenzkugel | XP; drei Größen (klein, mittel, groß) |
| `lightshard` | Lichtscherbe | +Lichtscherben |
| `heal_vial` | Heilphiole | heilt 25 % max. Leben (Startwert) |
| `spark_lure` | Funkensog | zieht alle Essenz und Pickups auf dem Bildschirm an |
| `chest_elite` | Elite-Truhe | eine Upgrade-Auswahl (1 aus 3) |
| `chest_relic` | Relikt-Truhe | Relikt (1 aus 3) |
| `chest_corrupted` | Verderbte Truhe | siehe `CORRUPTION_SYSTEM.md` |
| `corruption_altar` | Verderbnis-Altar | Interaktionsobjekt, siehe `CORRUPTION_SYSTEM.md` |
| `secret_shrine` | Geheimschrein | verstecktes Interaktionsobjekt für Geheimnisse (`PROGRESSION_SYSTEM.md`) |

`chest` ist der Oberbegriff (Objektart) der drei Truhen.

### 8.11 Tags für Synergien

Tags sind geschlossene Union-Typen in Kategorien. Spezialisten dürfen in ihrem Bereich **neue Tags der Kategorien „Waffenfamilie“ und „Form“** ergänzen, wenn sie sie in ihrem Dokument auflisten und dem Game Designer melden. Alle anderen Kategorien ändern sich nur über den Kanon.

| Kategorie | Tags |
|---|---|
| Pfad | `steel`, `arcane`, `union` |
| Objektart | `weapon`, `spell`, `technique`, `passive`, `relic`, `corruption_boon`, `class_ability`, `ultimate`, `summon`, `companion` |
| Waffenkategorie | `physical_weapon`, `magic_weapon`, `hybrid_weapon` |
| Waffenfamilie | siehe 8.14 (die ID der Familie ist zugleich ihr Tag) |
| Schadensart | die IDs aus 8.5 sowie `elemental` |
| Schule | `elemental_magic`, `necromancy`, `blood_magic`, `soul_magic`, `chaos_magic`, `shadow_magic`, `corruption_magic` |
| Form | `melee`, `projectile`, `aoe`, `aura`, `chain`, `beam`, `cone`, `orbit`, `zone`, `trap`, `rune`, `dash_effect`, `dot`, `stance`, `leap`, `transformation`, `buff`, `imbue` |
| Auslöser | `on_hit`, `on_crit`, `on_kill`, `on_damaged`, `on_dash`, `on_level_up`, `on_status_applied`, `timed` |
| Thema | `crit`, `defense`, `movement`, `heal`, `oath`, `radiant`, `resource`, `pickup` |
| Status | `status_` + Status-ID, z. B. `status_bleed`, `status_burn` |
| Gegnerart (`enemy_kind`) | `undead`, `spirit`, `abyssal`, `cursed_mortal`, `plant`, `beast`, `construct` – nur für Gegnerdaten und Bedingungen (z. B. „+Schaden gegen Untote“) |

**`tags` und `synergy_tags`:** `tags` beschreiben, was ein Objekt **ist** (Objektart, Schule, Form, Schadensart …); daraus folgen Pfadfilter und die Prüfung auf aktive Magie (8.2.1). Bezüge auf **andere** Objekte („stärkt Zauber“, „stärkt die Ultimate“, „wirkt mit Blutung“) stehen in **`synergy_tags`**. Dort dürfen alle Tags stehen, auch Objektart-Tags wie `spell` oder `ultimate`; sie machen das Objekt selbst nicht zu Magie. Angebotsgewichte dürfen beide Felder auswerten.

### 8.12 Magieschulen und Pfade

| Schule | ID | Schadensart | Thema | Preis (Richtung, Details: `MAGIC_SYSTEM.md`) | Arcane | Union | Steel |
|---|---|---|---|---|---|---|---|
| Elementarmagie | `elemental_magic` | fire, frost, lightning | Naturgewalten, Reaktionen zwischen Elementen | Mana; Elemente schwächen sich gegenseitig ab, wenn sie falsch kombiniert werden | ✓ | ✓ | – |
| Nekromantie | `necromancy` | necrotic | Tote erheben, Verfall | braucht Leichen | ✓ | – | – |
| Blutmagie | `blood_magic` | blood | Opfer, Lebensentzug | kostet Leben | ✓ | ✓ | – |
| Seelenmagie | `soul_magic` | soul | Seelen sammeln und entladen | Seelen müssen erst gesammelt werden | ✓ | ✓ | – |
| Chaosmagie | `chaos_magic` | chaos | rohe, instabile Kraft | hohe Varianz, Fehlschläge mit Nebenwirkungen | ✓ | ✓ | – |
| Schattenmagie | `shadow_magic` | shadow | Täuschung, Furcht, Unsichtbarkeit | stärker aus dem Verborgenen; schwächer bei Gegnerkontakt | ✓ | ✓ | – |
| Verderbnismagie | `corruption_magic` | corruption | die Kraft des Abgrunds | erhöht die temporäre Verderbnis (siehe `CORRUPTION_SYSTEM.md`) | ✓ | – | – |

**Angebotsregel für Zauber** (Startwert, Details: `PROGRESSION_SYSTEM.md`): Zauber der Primärschule einer Klasse haben Gewicht ×3, der Sekundärschule ×2, alle anderen pfad-erlaubten Schulen ×0,5.

### 8.13 Klassen

28 Klassen. Leitwaffen und Schulen sind ein Richtwert. Endgültige Werte, Fähigkeiten, Spezialisierungen und Freischaltbedingungen stehen in `CLASS_SYSTEM.md`.

#### Way of Steel (10)

| ID | Klasse | Start | Leitwaffen (Richtwert) | Rolle in einem Satz |
|---|---|---|---|---|
| `warrior` | Warrior | **Ja** | Schwert, Schild | Robuster Allrounder, der mit weiten Schwerthieben Raum schafft; die Einstiegsklasse. |
| `knight` | Knight | Nein | Schild, Schwert | Bollwerk, das Treffer blockt, Gegner schwächt und mit Kontern bestraft. |
| `paladin` | Paladin | Nein | Hammer, Schild | Eidkrieger, der das Licht des Funkens durch Waffe und Aura als `radiant`-Schaden entlädt und sich durch Treffer heilt, ganz ohne Zauber. |
| `berserker` | Berserker | Nein | Axt, Großschwert | Wird umso stärker, je weniger Leben er hat, und lebt vom Risiko. |
| `assassin` | Assassin | Nein | Dolch, Doppelklingen | Schneller Kritspezialist mit Blutung und Positionswechseln. |
| `weaponmaster` | Weaponmaster | Nein | alle physischen Familien | Hat einen vierten Waffen-Slot und wird für die Mischung verschiedener Waffenfamilien belohnt. |
| `gladiator` | Gladiator | Nein | Speer, Schild, Doppelklingen | Kombokämpfer, dessen Kills in schneller Folge Ruhm-Stapel aufbauen und ihn zur Schau tragen. |
| `duelist` | Duelist | Nein | Schwert, Dolch | Einzelziel-Spezialist gegen Elites und Bosse mit Parade und Riposte. |
| `spearmaster` | Spearmaster | Nein | Speer, Hellebarde | Kontrolliert die Distanz mit Reichweite und Durchschlag in Linien. |
| `hunter` | Hunter | Nein | Bogen, Armbrust | Fernkämpfer mit Fallen, Markierungen und einem Gefährten. |

#### Arcane Power (9)

| ID | Klasse | Start | Leitwaffen (Richtwert) | Schulen (primär / sekundär) | Rolle in einem Satz |
|---|---|---|---|---|---|
| `elementalist` | Elementalist | **Ja** | Stab | Elementar / – | Flächenmagier, der Feuer, Frost und Blitz zu Reaktionen kombiniert; die Einstiegsklasse für Magie. |
| `necromancer` | Necromancer | Nein | Beschwörungskatalysator, Zauberstab | Nekromantie / Schatten | Erhebt die Leichen der Gefallenen zu einer wachsenden, kurzlebigen Armee. |
| `warlock` | Warlock | Nein | Zauberstab, Arkaner Fokus | Verderbnis / Blut | Paktmagier, der Verderbnis als Treibstoff nutzt und dafür zusätzliche Verderbnis-Angebote erhält. |
| `arcanist` | Arcanist | Nein | Arkaner Fokus | Chaos / Elementar | Bändigt instabile Chaoskraft durch Präzision und verstärkt und verbindet eigene Zauber. |
| `druid` | Druid | Nein | Stab | Elementar / Nekromantie | Wandelt zwischen Wachstum und Verfall; Verwandlungen sind Zauber, keine Waffen. |
| `summoner` | Summoner | Nein | Beschwörungskatalysator | Seele / Chaos | Bindet wenige, mächtige Wesen an sich, braucht im Gegensatz zum Necromancer keine Leichen. |
| `illusionist` | Illusionist | Nein | Zauberstab, Arkaner Fokus | Schatten / Chaos | Verwirrt mit Trugbildern, Furcht und Täuschung, statt direkt zu kämpfen. |
| `runemage` | Runemage | Nein | Stab, Arkaner Fokus | Elementar / Chaos | Legt Runenfelder aus, die als Fallen auslösen, und kontrolliert so das Schlachtfeld. |
| `soul_mage` | Soul Mage | Nein | Seelenfokus | Seele / Verderbnis | Sammelt die Seelen der Gefallenen und entlädt sie in verheerenden Seelenzaubern. |

#### Union (9)

| ID | Klasse | Start | Leitwaffen (Richtwert) | Schulen (primär / sekundär) | Rolle in einem Satz |
|---|---|---|---|---|---|
| `magic_swordsman` | Magic Swordsman | **Ja** | Elementarklinge, Schwert | Elementar / – | Hält Klinge und Zauber im Gleichgewicht; die Einstiegsklasse für Union. |
| `battlemage` | Battlemage | Nein | Hammer, Arkaner Fokus | Chaos / Elementar | Nahkämpfer, der mitten im Getümmel explosive Zauber entlädt. |
| `runeknight` | Runeknight | Nein | Runenklinge, Schild | Elementar / Chaos | Gepanzerter Runenträger, dessen Runen schützen und mit seinen Schlägen detonieren. |
| `bloodblade` | Bloodblade | Nein | Blutklinge, Dolch | Blut / Schatten | Zahlt mit eigenem Leben für Blutmagie und holt es sich über Blutung zurück. |
| `shadowblade` | Shadowblade | Nein | Doppelklingen, Dolch | Schatten / Chaos | Springt mit Schattenschritten durch Gegnerreihen und schlägt aus dem Verborgenen zu. |
| `dragon_knight` | Dragon Knight | Nein | Speer, Hellebarde | Elementar (Feuer) / Blut | Schwer gepanzerter Lanzenträger mit Drachenblut und Feueratem-Kegeln. |
| `soul_warrior` | Soul Warrior | Nein | Großschwert, Seelenfokus | Seele / Blut | Kämpft Seite an Seite mit den gebundenen Seelen der Gefallenen, die seine Schläge verstärken. |
| `storm_knight` | Storm Knight | Nein | Hammer, Elementarklinge | Elementar (Blitz) / – | Schneller Ritter, dessen Schläge Kettenblitze durch Gegnergruppen jagen. |
| `arcane_duelist` | Arcane Duelist | Nein | Schwert, Zauberstab | Chaos / Seele | Fechter, der im Wechsel aus Stich und Zauber Einzelziele zerlegt und dabei Resonanz meistert. |

**Startklassen:** Warrior, Elementalist, Magic Swordsman, eine pro Pfad (bestätigt, DECISIONS Q7). Alle anderen werden über Meta-Progression freigeschaltet.

**Hunter-Regel** (DECISIONS Q7): Der **Hunter** wird kostenlos freigeschaltet, sobald ein Run **6:00** aktive Spielzeit erreicht (Bedingung `run_survived: 360`, `PROGRESSION_SYSTEM.md` 5.4), egal ob Sieg oder Niederlage. Damit kommt die Verderbnis (Run ≥ 5:00, DECISIONS Q18 c) in der Regel zuerst; diese Reihenfolge ist gewollt (DECISIONS 7, Nr. 11).

### 8.14 Waffenfamilien

| ID | Familie | Kategorie | Steel | Arcane | Union | Identität (Richtung, Details: `WEAPON_SYSTEM.md`) |
|---|---|---|---|---|---|---|
| `sword` | Schwerter | physisch | ✓ | – | ✓ | ausgewogene Bogenhiebe |
| `greatsword` | Großschwerter | physisch | ✓ | – | ✓ | langsame, weite Hiebe mit Wucht |
| `dagger` | Dolche | physisch | ✓ | – | ✓ | sehr schnell, kurz, kritlastig |
| `twin_blades` | Doppelklingen | physisch | ✓ | – | ✓ | Wirbel aus Doppelschlägen |
| `axe` | Äxte | physisch | ✓ | – | ✓ | Blutung, Wurf- oder Spaltangriffe |
| `spear` | Speere | physisch | ✓ | – | ✓ | Stoß in einer Linie, Durchschlag |
| `halberd` | Hellebarden | physisch | ✓ | – | ✓ | weiter Schwung plus Stoß, Kontrolle |
| `hammer` | Hämmer | physisch | ✓ | – | ✓ | langsam, Fläche, Betäubung |
| `shield` | Schilde | physisch | ✓ | – | ✓ | Schutz, Konter, Schildstoß |
| `bow` | Bögen | physisch | ✓ | – | – | Distanz, schnelle Projektile |
| `crossbow` | Armbrüste | physisch | ✓ | – | – | Distanz, langsame, durchschlagende Bolzen |
| `staff` | Stäbe | magisch | – | ✓ | – | starke Geschosse, Flächenwirkung |
| `wand` | Zauberstäbe | magisch | – | ✓ | ✓ | schnelle, schwache Geschosse |
| `arcane_focus` | Arkane Foki | magisch | – | ✓ | ✓ | umkreisende oder gezielte Arkanentladungen |
| `summoning_catalyst` | Beschwörungskatalysatoren | magisch | – | ✓ | – | erzeugt kurzlebige Beschwörungen als Angriff |
| `soul_focus` | Seelenfoki | magisch | – | ✓ | ✓ | Seelengeschosse, die Seelen sammeln |
| `rune_blade` | Runenklingen | hybrid | – | – | ✓ | Klinge, die bei Treffern Runen legt |
| `blood_blade` | Blutklingen | hybrid | – | – | ✓ | Klinge, die Leben kostet und Blut entzieht |
| `elemental_blade` | Elementarklingen | hybrid | – | – | ✓ | Klinge mit wechselndem Elementschaden |

- **Schulfilter:** Eine magische oder hybride Waffe ist nur für Pfade verfügbar, die ihre Schule nutzen dürfen (z. B. ein nekrotischer Zauberstab nur für Arcane).
- **Startwaffen** sind reguläre Waffen aus `WEAPON_SYSTEM.md`. Klassenspezifisches Verhalten liegt im Klassenmerkmal oder in allgemeinen Waffenparametern (z. B. erlaubte Elemente), nicht in klasseneigenen Sonderwaffen.

### 8.15 Gegnerrollen

Verbindliche Rollen-IDs für `ENEMY_BOSS_DESIGN.md`: `swarm` (Schwarm), `brute` (Tank), `ranged` (Fernkämpfer), `charger` (Ansturm), `support` (Unterstützer), `elite`, `miniboss` (Regionswächter), `boss`. Sondergegner aus der Verderbnis (keine Rollen, eigene Gegnerdefinitionen): `abyss_herald` (Abgrundbote, Kontrollregeln wie `elite`), `revenant` (Wiedergänger, trägt immer `source_enemy_id` und leitet seine Werte vom Original ab), siehe `CORRUPTION_SYSTEM.md`.

**Verbündete des Spielers** (Beschwörungen und Gefährten): Standardgrenze 12 gleichzeitig. Klassen dürfen laut Klassendaten mehr erlauben: dauerhaft höchstens 20, kurzzeitig (≤ 10 s) höchstens 24 (Startwerte, Bestätigung durch den Performance Engineer).

### 8.16 Regionen und Bosse (IDs)

| Reihenfolge | Region-ID | Boss-ID |
|---|---|---|
| 1 | `lost_forest` | `bone_king` |
| 2 | `sunken_kingdom` | `fallen_queen` |
| 3 | `bloodlands` | `blood_judge` |
| 4 | `eternal_ash` | `devourer` |
| 5 | `damnation` | `silent_choir` (bestätigt, DECISIONS Q3) |
| 6 | `abyss` | `the_origin` |

### 8.17 Kanon-Änderungen

- Neue Attribute, Ressourcen, Schadensarten, Statuseffekte, Währungen, Seltenheiten, Slot-Arten, Pfadregeln und Tag-Kategorien gibt es **nur** über eine Änderung dieses Dokuments durch den Game Designer.
- Spezialisten melden Bedarf mit Fundstelle, Problem und Vorschlag an den Project Director.
- Innerhalb ihres Bereichs entscheiden Spezialisten frei, z. B. über konkrete Waffen, Zauber, Gegner oder Relikte, solange der Kanon eingehalten wird.
- **Effekt-Bausteine:** Verbindlich sind die Bausteinarten (`kind`) aus `COMBAT_SYSTEM.md` 12. Andere Dokumente verwenden diese Namen; neue Arten oder Felder ergänzt der Combat & Weapon Specialist nach Abstimmung mit dem Magic & Ability Specialist.

### 8.18 Änderungsprotokoll des Kanons

| Datum | Nr. | Änderung | Anlass |
|---|---|---|---|
| 2026-12-02 | 8.18-1 | 8.14: Startwaffen sind reguläre Waffen aus `WEAPON_SYSTEM.md`; Schulfilter für magische und hybride Waffen | DESIGN_REVIEW C01, WEAPON W2 |
| 2026-12-02 | 8.18-2 | 8.17: Namen der Effekt-Bausteine aus `COMBAT_SYSTEM.md` 12 verbindlich; 2.3: Zielmodi `densest`, `most_status`, `self` für Fähigkeiten | C02, MAGIC K9 |
| 2026-12-02 | 8.18-3 | 8.4: Manaregel gilt für Arcane-Zauber und Arcane-Klassenfähigkeit, nicht für Ultimates, Klassenmerkmale und Union; Blutschwelle 35 % für automatische Blutzauber; Blutklingen dürfen Leben kosten | C03, CLASS K1, MAGIC K1, K6, WEAPON W4 |
| 2026-12-02 | 8.18-4 | 8.4: Trefferklassen für Pfadressourcen (nach Quelle; Zusatzschaden ändert nichts; Ticks zählen nie) | C04, COMBAT K5, CLASS K3, MAGIC K7 (angepasst) |
| 2026-12-02 | 8.18-5 | 8.1: Welteinheiten, feste Sichtfläche 1920 × 1080 u, Spieler-Grundtempo 200 u/s; global eindeutige Inhalts-IDs; ID-Typ `sound` | C05, C09, ART K1, AUDIO K2 |
| 2026-12-02 | 8.18-6 | 8.6: `stagger` als Boss-Mechanik mit Zielwert; Kontrollregeln nach Gegnerrang; `stun`-Quellen abschließend; Startwerte `soul_mark`/`rot`; Gegner-Verstärkungen als eigene Datenart | C06, C16, COMBAT K3, K7, ENEMY K1, K5, CLASS K6 |
| 2026-12-02 | 8.18-7 | 8.6/9.5: Deckel haben Vorrang vor Multiplikatoren, Bezug Referenzkurve, Mitternacht 60 %, angekündigte Zugeffekte ≤ 60 % Grundtempo, kein Zurückstoßen, keine Information nur über Ton | C07, C24, ENEMY K2–K4, AUDIO K1 |
| 2026-12-02 | 8.18-8 | 8.2.1/8.2.2: magische Waffen sind aktive Magie, keine Zauber; `corruption`-Schaden für Steel auch über Klassenreaktionen auf Pakte und verderbte Relikte; Steel-Fähigkeiten kosten nie Leben | C13, C18, PROGRESSION K3, CLASS K7 |
| 2026-12-02 | 8.18-9 | 8.3: Definitionen `area`, `duration` auf Status, `amount` bei dauerhaften Beschwörungen, Lebensraub-Sekundendeckel, Kampf-Modifikator `damage_reduction` (Deckel 40 %) | COMBAT K1, K2, K4, K6, CLASS K5 |
| 2026-12-02 | 8.18-10 | 8.5: Chaos-ausgelöste Status ticken als `chaos` | C19, MAGIC K8 |
| 2026-12-02 | 8.18-11 | 8.7: Spielerzustand (`player_state`: `buff`, `counter`); erste Spezialisierung mit der Klasse; Evolutionspartner ID oder Attribut, Angebot auch in Elite-Truhe; Anzeigebegriff „Pakt“; Kill-Regel für Umgebung | CLASS K2, K8, MAGIC K3, PROGRESSION K6, WEAPON W3, UI K6, C17, C23 |
| 2026-12-02 | 8.18-12 | 8.8/8.9: Max. Stufe als Obergrenze; ganzzahlige Attribute; Waffen und Fähigkeiten ohne Seltenheit (W1 abgelehnt); Leitfarbe `common` helles Aschgrau | PROGRESSION K4, K5, C15, ART K3 |
| 2026-12-02 | 8.18-13 | 8.10: Truhen-IDs `chest_elite`, `chest_relic`, `chest_corrupted`; `secret_shrine` | PROGRESSION K1, K2 |
| 2026-12-02 | 8.18-14 | 8.11: Form-Tags `stance`, `leap`, `transformation`, `buff`, `imbue`; Kategorie `enemy_kind`; Trennung `tags` / `synergy_tags` | CLASS K4, MAGIC K4, ENEMY K6, PROGRESSION K7, C09 |
| 2026-12-02 | 8.18-15 | 8.15: Sondergegner (Kontrollregeln Abgrundbote, `source_enemy_id`); Grenze für Verbündete 12 / 20 / 24 | ENEMY K8, C14 |
| 2026-12-02 | 8.18-16 | 1.3: Warnfarbe exklusiv; 2.3: UI-Aktions- und Einstellungs-IDs; 2.4: Tab pausiert nicht, Auto-Pause bei Fokusverlust; 4.3: IDs der Regionsmechaniken; 5: Ton-Ankündigungen mit visuellem Gegenstück; 10.2: `spark_tree`, `codex`; 11: MVP-Passive; 12.1 neue Datei `DESIGN_REVIEW.md` | ART K2, UI K1–K5, ENEMY K9, AUDIO K1, C09 |
| 2026-12-02 | 8.18-17 | Kopf: Verweis auf `DECISIONS.md` als verbindliche Entscheidungsliste; Status „Entscheidungen eingearbeitet“; neuer Abschnitt 1.5 (Herstellung prozedural per Code, Audio zur Laufzeit, Pixel-Art 640 × 360, kommerziell, Wortmarke auf Basis Cinzel, Deutsch zuerst) | DECISIONS Q1, Q2, Q4, Q11, Q15, Q16, Q17 d, Z2 |
| 2026-12-02 | 8.18-18 | 3.1, 4.1, 5, 8.16: Königreichsnamen, Wappen und The Silent Choir bestätigt („Vorschlag“ entfernt) | DECISIONS Q3, Q17 a/b |
| 2026-12-02 | 8.18-19 | 2.3, 8.3: Ausweichen 1 Ladung, 3,0 s Abklingzeit verbindlich im Kanon; `cooldown_reduction` wirkt nicht auf `dash` (wie `COMBAT_SYSTEM.md` 8.3); Stumm-Taste M, Schadenszahlen an; Gamepad nach der ersten spielbaren Version | DECISIONS Q6, Z3, Z4, Z5 |
| 2026-12-02 | 8.18-20 | 2.4: zentrale Spielzeitquelle mit globalem Zeitfaktor, keine Option „Spieltempo“ in der ersten spielbaren Version | DECISIONS Q22 |
| 2026-12-02 | 8.18-21 | 4.4, 8.5: Kampf-Grundregeln – Spielerprojektile fliegen durch Hindernisse, Gegnerprojektile werden blockiert; Rüstung wirkt gegen alle Schadensarten (nicht gegen DoT-Ticks) | DECISIONS Q20 |
| 2026-12-02 | 8.18-22 | 8.2: Pfadregeln bestätigt; 8.4: Manaregel bestätigt; 8.7: Spezialisierungsdialog immer bei Level 15 vor der Level-up-Auswahl (Pflicht), `player_state` `madness_episode`; 8.13: Startklassen bestätigt, Hunter-Regel (Run ≥ 6:00) | DECISIONS Q5, Q7, Q8, Q12, Q13, 5.1 |
| 2026-12-02 | 8.18-23 | 8.9: keine sichtbare Waffenseltenheit bestätigt; Seltenheiten nur für passive Upgrades und Relikte; Waffen `base_weight` | DECISIONS Q14, DR C15 |
| 2026-12-02 | 8.18-24 | 7, 9.1, 10.4–10.6: Run-Längen (Regionen ~10 min, Abgrund ~12 min), Verderbnis nach Run ≥ 5:00, Endgame nach der ersten spielbaren Version, Nachtsiegel kosten Funkenkerne, Meta-Inhalte nach ~15–18 h, Funkenbaum kostenlos zurücksetzbar und abschaltbar, geheimes Ende eingeplant | DECISIONS Q18, Q19, Z1 |
| 2026-12-02 | 8.18-25 | 11: „MVP“ = erste spielbare Version, erreicht über Milestone 2 (spielbarer Kern) und Milestone 3 (Verderbnis, Meta-Progression, Refugium); Gegner R1 plus Abgrundbote und Wiedergänger; Magie laut MAGIC M8; Vollversion 57 Waffen | DECISIONS Q21, Q9 |
| 2026-12-02 | 8.18-26 | 13: Fragen F1–F15 als entschieden markiert (Verweise auf DECISIONS) | DECISIONS Abschnitt 2, 8 |
| 2026-12-04 | 8.18-27 | 8.7: Unterart `mode` für `player_state` | Abschlussrunde (project-director); CLASS K9 |
| 2026-12-04 | 8.18-28 | 2.3: Aktions-ID `mute`, Einstellungs-ID `hit_stop`; 8.1: Textfelder `_key`, `subtitle_key` | Abschlussrunde (project-director); UI K9 |
| 2026-12-04 | 8.18-29 | 8.6: Bewegungskontrolle – Zugeffekte ≤ 120 u/s je Quelle und in Summe, bei Verlangsamung ≤ 60 % des aktuellen Tempos; Gegner-Effekte auf Gegner nur mit `hits_enemies`; `dash_lock` ≤ 3 s | Abschlussrunde (project-director); COMBAT 12.4, Pipeline-Schritt 2 |
| 2026-12-04 | 8.18-30 | 10.6: Bedingung „Der Schwarze Funke“ präzisiert (dauerhafter Pegel 100 beim Sieg über The Origin) | Abschlussrunde (project-director); DECISIONS 4 |

Grundlage der Einträge 8.18-1 bis 8.18-16: `DESIGN_REVIEW.md` (Konsistenzprüfung Phase C). Grundlage der Einträge ab 8.18-17: die Entscheidungen des Projektinhabers vom 2026-12-02 in `docs/DECISIONS.md` (Abschnitt 2 verbindlich, Abschnitt 4 vorläufige Standardentscheidungen). Die frühere Fragenliste in `DESIGN_REVIEW.md` Abschnitt 4 ist durch `DECISIONS.md` ersetzt.

---

## 9. Balancing-Zielwerte

Alle Werte sind Zielwerte für einen **Referenz-Build**: durchschnittliche, sinnvolle Auswahl, Region 1, ohne Meta-Verbesserungen, ohne Verderbnis. Sie dienen als Messlatte. Simulationen und Tests prüfen sie (Skill `game-balancing`).

### 9.1 Run-Dauer

| Ziel | Wert |
|---|---|
| Standard-Run (R1–R5) bis Sieg | 9:30–10:30 (bestätigt, DECISIONS Q18 a) |
| Abgrund-Run bis Sieg | 11:30–12:30 (bestätigt, DECISIONS Q18 a) |
| Erste Niederlagen von Einsteigern | typischerweise zwischen 3:00 und 7:00 |
| Zeit bis zur ersten Level-up-Auswahl | ≤ 10 s |

### 9.2 Level-Kurve

| Zeitpunkt | Ziel-Level |
|---|---|
| 1:00 | 5 |
| 2:30 | 10 |
| 4:00 | 15 (Spezialisierungswahl) |
| 5:45 | 20 |
| 7:15 | 25 |
| 8:30 (Boss) | 28–32 |

### 9.3 Referenz-Schaden (Einzelziel-DPS des Referenz-Builds)

| Zeitpunkt | Einzelziel-DPS |
|---|---|
| 0:00 | 20 |
| 2:30 | 60 |
| 4:30 | 130 |
| 7:00 | 250 |
| 8:30 | 350 |

Der Flächenschaden (Summe über alle getroffenen Gegner) liegt zur Spielmitte beim 5- bis 15-Fachen davon.

### 9.4 Time-to-Kill-Ziele

| Gegner | TTK mit Referenz-Build | Richtwert Leben (R1, abgeleitet) |
|---|---|---|
| `swarm` | ≤ 1 Treffer der Startwaffe bis 2:00; danach ≤ 0,5 s | 10 (0:00) → ~150 (8:00) |
| `brute`, `ranged`, `charger`, `support` | 1–3 s | 40 → ~700 |
| `elite` | 8–15 s | ~600 (2:30) → ~3000 (7:00) |
| `miniboss` (4:30) | 25–40 s | ~3500–5000 |
| Boss R1 (Bone King) | 60–90 s | ~20 000–28 000 |
| Boss R2–R5 | 75–120 s | über Regionsmultiplikator |
| The Origin (3 Phasen) | 150–210 s | über Regionsmultiplikator |

Leben und Werte legt `ENEMY_BOSS_DESIGN.md` fest, abgeleitet aus diesen Zielen.

### 9.5 Bedrohung für den Spieler

| Ziel | Wert |
|---|---|
| Startleben | 100 |
| Kontaktschaden `swarm` R1 | 4 (0:00) → 12 (8:00) |
| Kontaktschaden Standardgegner R1 | 8 → 20 |
| Größter angekündigter Bossangriff | ≤ 40 % des max. Lebens des Referenz-Builds (unter Mitternacht ≤ 60 %) |
| Größter nicht angekündigter Treffer | ≤ 15 % des max. Lebens des Referenz-Builds |
| Mindestdauer einer Angriffsankündigung | 0,6 s (normale Gegner), 1,0 s (Boss-Großangriffe) |
| „Stillstand-Test“ | Ein Spieler, der um 5:00 in R1 stillsteht, stirbt nach 5–8 s. |
| Unverwundbarkeit nach Treffer | 0,5 s |
| Ausweichen (`dash`) | 1 Ladung, Abklingzeit 3,0 s (verbindlich, DECISIONS Q6; Kanon 8.3); Dauer 0,2 s, 0,25 s Unverwundbarkeit (Startwerte) |

- **Vorrang der Deckel:** Die Deckel dieser Tabelle gelten **nach** allen Multiplikatoren (Region 9.6, Zeit, Nachtgrade, Verderbnis, Mitternacht) und begrenzen sie.
- **Bezugsgröße:** Referenzkurve des max. Lebens `(100 + 6,25 × Minute) × (1 + 0,07 × (Region − 1))` (Startwert aus `ENEMY_BOSS_DESIGN.md` 2.4, mit `PROGRESSION_SYSTEM.md` und `CLASS_SYSTEM.md` zu prüfen).
- **Mitternacht** ist eine bewusste Strafe: Der Deckel für angekündigte Angriffe steigt auf 60 %; es gibt weiterhin keinen Sofort-Tod.

### 9.6 Schwierigkeitskurve zwischen Regionen

| Region | Leben × | Schaden × | Dichte × | Neue Anforderung |
|---|---|---|---|---|
| 1 Verlorener Wald | 1,0 | 1,0 | 1,0 | Grundlagen |
| 2 Versunkenes Königreich | 1,3 | 1,2 | 1,1 | Raumkontrolle |
| 3 Blutlande | 1,6 | 1,4 | 1,2 | Aggressive Gegner, Bestrafungen |
| 4 Ewige Asche | 1,9 | 1,6 | 1,3 | Flächenschaden, Bewegung |
| 5 Verdammnis | 2,2 | 1,8 | 1,4 | Rhythmus und Muster lesen |
| 6 Abgrund | 2,6 | 2,0 | 1,5 | alles zusammen |

- Permanente Meta-Verbesserungen bringen **insgesamt höchstens etwa +35 %** effektive Stärke. Den Rest der Kurve trägt das Können des Spielers, die Build-Qualität und das Wissen über Freischaltungen.
- Aktive Gegner: Spitze R1 etwa 150, technische Obergrenze 300 (Performance).

### 9.7 Erfolgsquoten und Spielzeit (Ziele)

| Ziel | Wert |
|---|---|
| Bone King besiegt, genre-erfahrener Spieler | nach 1–3 Runs |
| Bone King besiegt, Einsteiger | nach 3–6 Runs |
| Erster Sieg über The Origin | nach 20–35 Stunden |
| Alle 28 Klassen freigeschaltet | nach 40–60 Stunden |
| Höchster Nachtgrad | nur für erfahrene Spieler, 80+ Stunden |

### 9.8 Grundregeln

- Kein Upgrade ist in jedem Build die beste Wahl.
- Multiplikative Boni werden gedeckelt (siehe 8.3) oder bewusst freigegeben und dokumentiert.
- Klassen werden nur innerhalb ihrer Rolle verglichen. Jede Klasse erreicht den Boss-Zielwert innerhalb von ±20 % des Referenz-Builds.
- Jede Balanceänderung wird mit altem Wert, neuem Wert und Begründung dokumentiert.

---

## 10. Progressionsrahmen

Dieser Abschnitt gibt den Rahmen vor. Inhalte, Kosten und Bedingungen regelt `PROGRESSION_SYSTEM.md`.

### 10.1 Run-Progression (wird am Ende verworfen)
XP und Level, gewählte Waffen, Fähigkeiten, Passive, Stufen, Evolutionen, Relikte, Spezialisierung, Verderbnis.

### 10.2 Meta-Progression (wird gespeichert)

| Bereich | Inhalt | Hauptwährung |
|---|---|---|
| **Klassenfreischaltungen** | 25 nicht-startende Klassen | Funkenkerne und/oder Bedingungen |
| **Waffenfreischaltungen** | neue Waffen pro Familie im Upgrade-Pool | Lichtscherben, Bedingungen |
| **Fähigkeiten** | neue Zauber und Techniken im Pool | Lichtscherben, Bedingungen |
| **Spezialisierungen** | 2 pro Klasse (Startwert) | Funkenkerne, Klassen-Meisterschaft (**Vorschlag**) |
| **Relikte** | Erweiterung des Relikt-Pools; Start-Relikt-Platz | Lichtscherben, Bedingungen |
| **Permanente Verbesserungen** | „Funkenbaum“ (`spark_tree`, bestätigt mit DECISIONS Q19 d) im Refugium: begrenzte Attributboni, Reroll-, Verbannen- und Überspringen-Ladungen, Start-Relikt, Wiederbelebung. **Jederzeit kostenlos zurücksetzbar und abschaltbar** (DECISIONS Q19 d). | Lichtscherben |
| **Regionen** | über Kronen (siehe 4.2) | – |
| **Achievements** | messbare Ziele; viele schalten Inhalte frei | – |
| **Geheimnisse** | versteckte Relikte, Lore-Fragmente, geheime Bedingungen | – |
| **Kodex** (`codex`) | Sammlung aller Lore-Einträge, Entdeckungen und bekannten Evolutionsrezepte | – |
| **Endgame** | Nachtgrade, Endlose Nacht, geheimes Ende (nach der ersten spielbaren Version, DECISIONS Q19 a) | Funkenkerne (Nachtsiegel, DECISIONS Q19 b) |

### 10.3 Auswahlhilfen im Run

- **Neu würfeln** (`reroll`), **Verbannen** (`banish`), **Überspringen** (`skip`): Ladungen pro Run. Startwert 0, über permanente Verbesserungen bis jeweils 3.

### 10.4 Freischaltungstempo
- Nach dem **ersten Run**, egal wie er ausgeht, ist mindestens eine permanente Verbesserung bezahlbar.
- In den ersten 5 Stunden wird etwa alle 1–2 Runs etwas Neues freigeschaltet.
- **Verderbnis** wird nach dem ersten Run freigeschaltet, der mindestens 5:00 gedauert hat (entschieden – siehe DECISIONS Q18 c; `CORRUPTION_SYSTEM.md` 5.1).
- **Hunter** wird nach dem ersten Run ≥ 6:00 freigeschaltet (DECISIONS Q7, Kanon 8.13).
- Der Lichtscherben-Bestand für Inhalte ist nach etwa **15–18 Stunden** ausgeschöpft; danach tragen Wiederaufbau und Endgame die Langzeitmotivation (entschieden – siehe DECISIONS Q19 c; Kostentabellen `PROGRESSION_SYSTEM.md`).

### 10.5 Endgame (bestätigt, DECISIONS Q19 – nach der ersten spielbaren Version)

- **Nachtgrade** (`night_tier` 1–10): werden nach dem ersten Sieg über The Origin freigeschaltet. Jeder Grad fügt einen dauerhaften Erschwernis-Modifikator hinzu und erhöht die Belohnungen (Startwert +15 % Lichtscherben pro Grad). Grade gelten pro Region. Die **Nachtsiegel** zum Freischalten der Grade kosten **Funkenkerne** (DECISIONS Q19 b; Details `PROGRESSION_SYSTEM.md`).
- **Endlose Nacht** (`endless_night`): Überlebensmodus ohne Boss mit Bestenliste (lokal). Erst nach der ersten spielbaren Version.
- Nachtgrade und Endlose Nacht sind **nicht** Teil der ersten spielbaren Version (Abschnitt 11); Speicherstand-Felder dürfen vorbereitet werden.

### 10.6 Geheimes Ende (eingeplant, DECISIONS Z1)

Wer The Origin besiegt, während die **dauerhafte Verderbnis** (`corruption_permanent`, `CORRUPTION_SYSTEM.md` 3.1) **100** beträgt, erlebt das Ende **„Der Schwarze Funke“**: Der Funkenträger vernichtet die Dunkelheit nicht, sondern wird zu ihr. Das schaltet ein besonderes Achievement und einen kosmetischen Effekt frei. Es ist keine Spielstärke.

**Bedingung präzisiert (vorläufig empfohlen, DECISIONS 4):** Maßgeblich ist der Wert im Moment des tödlichen Treffers auf The Origin. Es zählt nur der **dauerhafte** Pegel; temporäre Verderbnis aus Verderbnismagie zählt nicht, auch nicht, wenn der Gesamtpegel dadurch 100 erreicht. Da Verderbnis im Run endgültig ist (DECISIONS Q18 b), genügt es, den dauerhaften Pegel 100 irgendwann vor dem Sieg erreicht zu haben. Überschüssige Verderbniswerte verfallen (Deckel 100) und schaden nicht. Gleiche Regel wie Funkenkern-Bonus und Meta-Multiplikator (`CORRUPTION_SYSTEM.md` 8.2), damit kurzfristige Spitzen nicht ausgenutzt werden.

---

## 11. Erste spielbare Version (MVP-Umfang)

**Entschieden – siehe DECISIONS Q21.** Der MVP dieses Abschnitts **ist die „erste spielbare Version“**, auf die sich alle Entscheidungen „nach der ersten spielbaren Version“ beziehen (u. a. Q9 Fusionen, Q19 Endgame, Q22 Spieltempo, Z3 Gamepad). Sie wird in **zwei Milestones** erreicht. Zeitplan und Abnahme: `DEVELOPMENT_ROADMAP.md` (project-director).

### 11.1 Milestone 2 – spielbarer Kern

- Region 1 (Verlorener Wald) mit Gegnerwellen, Regionswächter `barrow_warden` und Boss **Bone King**.
- **Gegner:** die Gegner der Region 1 (7 Gegner, 2 Elites, Regionswächter, Boss) laut `ENEMY_BOSS_DESIGN.md` (DECISIONS Q21 b).
- **Kampf:** Schadensformel, Treffer, Projektile, Statuseffekte, Ausweichen (1 Ladung, 3 s), Kampf-Grundregeln aus Kanon 8.5 (DECISIONS Q20).
- **Level-up** mit Auswahl aus drei Optionen, Essenz und XP-Kurve.
- Die **3 Startklassen** (Warrior, Elementalist, Magic Swordsman), je eine Spezialisierung (Wahl bei Level 15).
- Je Pfad 4–5 Waffen (insgesamt **11 Waffen**, `WEAPON_SYSTEM.md` 11), 6–8 Fähigkeiten, 10 allgemeine Passive plus bis zu 4 magische Passive, 10 Relikte. Startwaffen: `ashen_longsword`, `cinder_staff`, `tristorm_blade` (siehe `DESIGN_REVIEW.md` C01).
- **Magie** für Elementalist und Magic Swordsman laut **MAGIC M8** (DECISIONS Q21 c): alle 6 Elementarzauber, `chaos_bolt`, `umbral_bolt`; magische Passive `prism_heart`, `spell_weave`, `mana_overflow`, `resonant_edge`. Nur Evolutionen, **keine Fusionen** (DECISIONS Q9).
- Steuerung mit Maus und Tastatur; Texte auf Deutsch als Lokalisierungsschlüssel (DECISIONS Q11).
- Grafik und Ton **prozedural per Code** (DECISIONS Q1, Q16): Pixel-Art aus Code/Daten, Klänge und Musik zur Laufzeit synthetisiert.
- Zentrale Spielzeitquelle mit globalem Zeitfaktor (2.4, DECISIONS Q22).

### 11.2 Milestone 3 – Verderbnis, Meta-Progression, Refugium

- **Verderbnis** mit 4 Verbesserungen im Startpool (Bloodlust, Shadowheart, Madness, Soul Hunger), allen Schwellen, 4 Altären pro Run, Freischaltung nach dem ersten Run ≥ 5:00 (DECISIONS Q18 c) und der Option `madness_no_mirror` (DECISIONS Q12).
- **Sondergegner:** Abgrundbote (`abyss_herald`) und Wiedergänger (`revenant`) (DECISIONS Q21 b). Damit der Wiedergänger vorkommt, enthält die erste spielbare Version zusätzlich **Restless Dead** (`restless_dead`) als erste über Meta freischaltbare Verbesserung (`CORRUPTION_SYSTEM.md` 5.1; Bedingung: `PROGRESSION_SYSTEM.md`).
- **Meta:** Lichtscherben, 10 permanente Verbesserungen im Funkenbaum (kostenlos zurücksetzbar und abschaltbar, DECISIONS Q19 d), Speichern und Laden (ein Spielstand).
- **Refugium** als Rückkehrort zwischen den Runs mit Funkenbaum und Charakterauswahl.

### 11.3 Nicht in der ersten spielbaren Version

Regionen 2–6 und ihre Bosse, die übrigen 25 Klassen (die Hunter-Regel aus 8.13 greift, sobald der Hunter umgesetzt ist), Fusionen (Q9), Nachtgrade und Endlose Nacht (Q19 a), Gamepad (Z3), Option „Spieltempo“ (Q22), Englisch (Q11), Druiden-Verwandlungen mit eigenen Sprites (DECISIONS 5.1, ART A7), verzerrte Gegner im Abgrund (ENEMY E7), Export/Import von Spielständen (UI O8), frei verschiebbares HUD (UI O16).

### 11.4 Vollversion (Umfang)

- 6 Regionen, 6 Bosse, 28 Klassen.
- **57 Waffen** – drei pro Familie (DECISIONS Q21 d).

---

## 12. Zuständigkeiten

| Dokument | Besitzer | Regelt im Detail |
|---|---|---|
| `GAME_DESIGN.md` | game-designer | Vision, Welt, Regionen, Bossliste, Run-Struktur, **Kanon**, Balancing-Zielwerte, Progressionsrahmen |
| `CORRUPTION_SYSTEM.md` | game-designer | Verderbnispegel, Schwellen, Altäre, Verderbnis-Verbesserungen, Abgrundbote, Wiedergänger (Verhaltensrahmen), Belohnungen für Verderbnis |
| `CLASS_SYSTEM.md` | class-system-specialist | alle 28 Klassen: Werte, Klassenfähigkeit, Ultimate, Klassenmerkmal, Startwaffe, Spezialisierungen, klassenspezifische Upgrades, Synergien, Freischaltbedingungen (mit Progression) |
| `COMBAT_SYSTEM.md` | combat-weapon-specialist | Schadensformel, Rüstung, Resistenzen, Krit, Schadensgruppen, Statuseffekt-Werte, Unverwundbarkeit, Ausweichen, Knockback, Treffer und Projektile |
| `WEAPON_SYSTEM.md` | combat-weapon-specialist | Waffenfamilien, konkrete Waffen, Angriffsformen, Stufen, Waffen-Evolutionen, Hybridschaden-Anteile, Datenformat |
| `MAGIC_SYSTEM.md` | magic-ability-specialist | sieben Schulen: Mechanik, Preis, Zauber, Mana-Kosten, Schulressourcen, Techniken (gemeinsam mit Klassen), Fähigkeits-Evolutionen, Effekt-Bausteine, Verderbnismagie (Schnittstelle zu `CORRUPTION_SYSTEM.md`) |
| `ENEMY_BOSS_DESIGN.md` | enemy-boss-designer | Gegner je Region, Rollen, KI, Wellenpläne, Regionswächter, Bosse und Phasen, Regionsereignisse, Werte für Abgrundbote und Wiedergänger |
| `PROGRESSION_SYSTEM.md` | roguelite-progression-specialist | XP-Kurve, Upgrade-Pool und Angebotsregeln, Truhen, Relikte, Meta-Währungsmengen, Funkenbaum, Freischaltungen, Achievements, Geheimnisse, Endgame, Speicherstand |
| `UI_UX_GUIDELINES.md` | ui-ux-designer | Menüs, HUD (Leben, Pfadressource, Funke, Verderbnis, XP, Timer, Slots), Level-up-, Altar- und Spezialisierungsdialog, Refugium, Barrierefreiheitsoptionen |
| `ART_DIRECTION.md` | art-director | Palette und Tokens, Region-, Schul-, Seltenheits- und Verderbnisfarben, Warnfarbe für Gefahren, Charakter- und Gegnerstil, Effektsprache |
| `AUDIO_DESIGN.md` | audio-designer | Musik je Region und Boss, Soundeffekte, Verderbnis-Klangschichten, Audio-Prioritäten |
| `TECHNICAL_ARCHITECTURE.md` | software-architect | Datenschemata, Event-Bus, ID-Referenzierung, Module |
| `DESIGN_REVIEW.md` | game-designer | Konsistenzprüfungen zwischen den Systemdokumenten, Entscheidungen und Korrekturaufträge |
| `DECISIONS.md` | project-director | zentrale Entscheidungsliste: Entscheidungen des Projektinhabers (verbindlich), vorläufige Standardentscheidungen, Zuordnung aller Quellfragen |

**Schnittstellen, die abgestimmt werden müssen:**
- Klassen ↔ Waffen ↔ Magie: Startwaffen und Schulen pro Klasse (Leitwerte in 8.13).
- Magie ↔ Verderbnis: temporäre Verderbnis und Skalierung (`CORRUPTION_SYSTEM.md`, Abschnitt 7).
- Gegner ↔ Verderbnis: Abgrundbote und Wiedergänger.
- UI ↔ Verderbnis ↔ Art ↔ Audio: Rückmeldung der Verderbnis.

---

## 13. Offene Fragen an den Projektinhaber (entschieden)

> **Stand 2026-12-02: Alle Fragen F1–F15 sind entschieden.** Die verbindlichen Entscheidungen stehen in `docs/DECISIONS.md` Abschnitt 2 (Zuordnung aller Quellfragen: DECISIONS Abschnitt 8). Die frühere Sammelliste in `DESIGN_REVIEW.md` Abschnitt 4 ist durch `DECISIONS.md` ersetzt. Die Fragen bleiben hier zur Nachvollziehbarkeit stehen. Neue Fragen an den Projektinhaber werden in `DECISIONS.md` gesammelt (ab Q23), nicht hier.

| # | Frage | Entscheidung |
|---|---|---|
| F1 | Ist der sechste Boss **The Silent Choir** für die Verdammnis in Ordnung? Alternative: Bone King wandert in die Verdammnis (Krypten), und der Verlorene Wald bekommt einen neuen Boss. | **entschieden – siehe DECISIONS Q3:** The Silent Choir ist der Boss der Verdammnis. |
| F2 | Sind die **Namen der sieben Königreiche** (Nhal, Veyrwald, Ysmar, Karvath, Ostrel, Pyrrhen, Auralis) gewünscht? | **entschieden – siehe DECISIONS Q17 (a, b):** Namen und Wappen bleiben; Logo: eigene Wortmarke auf Basis Cinzel (Q17 d). |
| F3 | Ist **Ausweichen** (`dash`) als Kernmechanik gewünscht? Es macht das Spiel actionlastiger als typische Survivors-likes. | **entschieden – siehe DECISIONS Q6:** ja, 1 Ladung, 3 s Abklingzeit (Kanon 8.3). |
| F4 | **Drei Startklassen** (eine pro Pfad) oder mehr, z. B. den Hunter als vierte für Fernkampf-Einsteiger? | **entschieden – siehe DECISIONS Q7:** drei Startklassen; Hunter frei nach dem ersten Run ≥ 6:00 (Kanon 8.13). |
| F5 | **Spezialisierung im Run bei Level 15** oder vor dem Run im Auswahlbildschirm? | **entschieden – siehe DECISIONS Q8:** im Run bei Level 15 (Kanon 8.7). |
| F6 | Union **ohne Nekromantie und Verderbnismagie** und **ohne Bögen und Armbrüste**: einverstanden? | **entschieden – siehe DECISIONS Q13:** ja. |
| F7 | **Lichtschaden (`radiant`)** für alle Pfade, auch Way of Steel, als nicht-magische Kraft des Funkens: einverstanden? Das ist die Grundlage für den Paladin. | **entschieden – siehe DECISIONS Q13:** ja, `radiant` ist keine Magie. |
| F8 | Sollen spätere Regionen **längere Runs** haben (z. B. 12–15 Minuten)? | **entschieden – siehe DECISIONS Q18 a:** alle ca. 10 Min., Abgrund ca. 12 Min. |
| F9 | Ist Verderbnis innerhalb eines Runs **endgültig**, oder soll es eine Läuterungsmöglichkeit geben? | **entschieden – siehe DECISIONS Q18 b:** endgültig, keine Läuterung. |
| F10 | Ist die **gespiegelte Steuerung** bei Madness gewünscht (mit Barrierefreiheits-Alternative)? | **entschieden – siehe DECISIONS Q12:** ja; Option `madness_no_mirror` mit alternativer negativer Konsequenz (`CORRUPTION_SYSTEM.md` 6.3). |
| F11 | Soll das **geheime Ende „Der Schwarze Funke“** eingeplant werden? | **entschieden – siehe DECISIONS Z1:** ja, eingeplant (10.6). |
| F12 | **Altersfreigabe und Blutdarstellung:** Gibt es Grenzen (Blutmenge, Option zum Abschalten)? | **entschieden – siehe DECISIONS Q10:** stilisiert, abschaltbar; Einstufung bei Veröffentlichung (DECISIONS 5.2). |
| F13 | **Sprachen:** nur Deutsch oder auch Englisch? | **entschieden – siehe DECISIONS Q11:** Deutsch zuerst, Englisch später; alle Texte als Schlüssel. |
| F14 | Kosten **automatische Zauber Mana** (Arcane-Identität: Mana-Management)? Alternative: Mana nur für die Klassenfähigkeit. | **entschieden – siehe DECISIONS Q5:** ja, für Arcane-Zauber (Union ohne Mana, Kanon 8.4). |
| F15 | **Endlose Nacht** und **Nachtgrade** als Endgame: gewünscht, oder andere Ideen? | **entschieden – siehe DECISIONS Q19:** ja, nach der ersten spielbaren Version; Nachtsiegel kosten Funkenkerne (10.5). |
