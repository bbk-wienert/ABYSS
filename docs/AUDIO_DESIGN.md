# Audiodesign

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Musik, Soundeffekte und Audioatmosphäre von ABYSS – THE LAST SPARK. Besitzer: **audio-designer**.

Dieses Dokument baut auf dem Kanon in `GAME_DESIGN.md` (Abschnitt 8, inkl. Änderungsprotokoll 8.18) und auf `CORRUPTION_SYSTEM.md` (Abschnitt 10.4) auf. Regionen, Bosse, Schadensarten, Statuseffekte, Magieschulen, Waffenfamilien, Gegnerrollen, Pickups und Verderbnisstufen verwenden ausschließlich die dort festgelegten IDs. Verbindliche Entscheidungen stehen in `DECISIONS.md`.

**Entscheidungsgrundlage (Stand 2026-12-02):**

| Entscheidung | Wirkung auf dieses Dokument |
|---|---|
| **Q16** (mit Q1, ersetzt Q15) | Musik **und** Klänge entstehen **vollständig per Code zur Laufzeit** (Web Audio API). Keine Audiodateien, keine Audio-Sprites, kein Streaming, keine neue Abhängigkeit. Klänge sind **Klang-Patches** (Daten), Musik besteht aus **Patterns und Schichten** (Daten), abgespielt von einer eigenen **Synth- und Sequencer-Schicht** (Abschnitt 8). Formate, Sprites, Dekodieren und Speicherbudget entfallen; an ihre Stelle tritt ein **CPU-Budget** (8.9). |
| **Q2** | Kommerzielle Veröffentlichung; keine NC-Lizenzen (Abschnitt 10). |
| **Q3** | The Silent Choir ist der Boss der Verdammnis (3.4). |
| **Q10** | Blut stilisiert und abschaltbar (`blood_display`); Blutklänge haben trockene Varianten (6.7, AN9). |
| **Q18** | Regionen ca. 10 min, Abgrund ca. 12 min (3.5). |
| **Q21** | MVP = `GAME_DESIGN.md` 11, über Milestone 2 und 3; Audio-Umfang in Abschnitt 11. |
| **Z2** | Musik ohne Gesangstexte; Vokalisen ohne Worte, synthetisch (1.4, 2.4). |
| **Z5** | Stummschaltung mit **M** (7.1). |
| **DR C12** / DECISIONS 4 (AF11) | Spiellogik-Takt führt: Verdammnis 72 BPM (`region_beat`), Silent Choir 72 / 84 / 96 BPM (`boss_beat`), Musik folgt (3.3.5, 3.4, 8.6). |

Kennzeichnungen:
- **Startwert** – Zahl als Ausgangspunkt. Sie steht später in den Audio-Daten (Klang-Patches, Musik-Daten; nicht im Code) und wird nach Playtests und Messungen angepasst.
- **Vorschlag** – Idee des Audio Designers, die andere Systeme berührt und abgestimmt werden muss.
- **Entschieden – siehe DECISIONS Qxx / DR Cxx** – durch den Projektinhaber bzw. die Schiedsregeln des Design Reviews festgelegt.
- **Klangvorbild** – Instrumentennamen (Orgel, Chor, Celesta …) beschreiben die angestrebte Klangfarbe. Umgesetzt werden sie als Synth-Patches (2.4), nicht als Aufnahmen.

---

## Inhalt

1. Klangidentität und Säulen
2. Instrumentierung und Klangpalette
3. Musik
4. Ambiente pro Region
5. Verderbnis akustisch
6. Soundeffekte
7. Mixing
8. Technische Umsetzung
9. Barrierefreiheit
10. Lizenzen und Herkunft
11. MVP-Umfang Audio (Vorschlag)
12. Test- und Abnahmekriterien
13. Annahmen über andere Systeme
14. Kanon-Änderungsvorschläge
15. Offene Fragen
16. Änderungsprotokoll

---

## 1. Klangidentität und Säulen

### 1.1 Leitbild

**„Ein einzelnes warmes Licht in einer verfallenen, kalten Kathedrale.“**

Die Welt klingt groß, hallend, verfallen und feindselig. Der Funke klingt klein, nah, warm und zerbrechlich. Je stärker der Spieler wird, desto mehr setzt sich der warme Klang gegen die Dunkelheit durch. Je tiefer er in die Verderbnis geht, desto kälter und verzerrter wird ausgerechnet dieser warme Klang.

### 1.2 Audio-Säulen

| # | Säule | Bedeutung | Prüffrage für jeden Sound |
|---|---|---|---|
| A1 | **Bedrückend** | Tiefe Register, langsame Bewegungen, viel Raum, wenig Höhenglanz in der Welt. Stille und Leere sind Gestaltungsmittel. | Fühlt sich die Welt ohne den Spieler bedrohlich an? |
| A2 | **Sakral-verfallen** | Orgeln, Glocken, Chöre und Kirchenräume, aber verstimmt, gebrochen, entweiht. Nichts klingt sauber oder triumphal, außer dem Funken. | Klingt es nach etwas Heiligem, das zerfallen ist? |
| A3 | **Der Funke ist warm** | Alles, was zum Letzten Funken gehört (Level-up, Lichtschaden, Ultimate, Lichtscherben, Refugium), nutzt die warme Klangfamilie und das **Funkenmotiv** (1.3). | Erkennt man ohne Bild, dass hier der Funke wirkt? |
| A4 | **Lesbarkeit im Chaos** | Gefahrensignale haben Vorrang vor allen Spielereffekten (Kanon-Säule 4). Viele gleiche Ereignisse werden zu einem Klang gebündelt. | Hört man eine Boss-Ankündigung bei 300 Gegnern? |
| A5 | **Macht wird hörbar** | Die Machtkurve des Runs (Kanon-Säule 1) ist auch akustisch spürbar: Waffen klingen auf höheren Stufen und nach Evolutionen voller und tiefer. | Klingt Minute 8 mächtiger als Minute 1? |

### 1.3 Leitmotive

| ID | Name | Gestalt (Richtung für die Komposition) | Verwendung |
|---|---|---|---|
| `spark_motif` | **Funkenmotiv** | Fünf Töne, aufsteigend und offen endend: Grundton – Quinte – Sexte – Quinte – Oktave. Hell instrumentiert (Celesta, Harfe, hohe Solo-Cello-Lage, Vokalise), in Dur oder lydischer Färbung gegen eine Moll-Umgebung. | Level-up (erste drei Töne), Ultimate bereit (vollständig), Krone zurückgeholt, Wiederbelebung, Widerstehen am Altar, Refugium, Hauptmenü. In jeder Region als Fragment eingewoben. |
| `spark_motif_dark` | **Getrübtes Funkenmotiv** | Wie oben, aber mit kleiner Sexte und Rückkehr zum Grundton: 1 – 5 – ♭6 – 5 – 1. Kühlere Klangfarbe, leicht verstimmt. | Ersetzt das Funkenmotiv ab Verderbnisstufe 2 (`defiled`). |
| `black_spark_motif` | **Schwarzer Funke** | Umkehrung abwärts: 8 – 4 – ♭3 – 4 – 1, tiefe Lage, verzerrter Chor. | Verderbnisstufe 4 (`abyss_touched`), geheimes Ende „Der Schwarze Funke“. |
| `origin_motif` | **Origin-Motiv** | Drei Töne, sehr tief und langsam: Grundton – Tritonus abwärts – kleine Sekunde abwärts. | Abgrund, The Origin, Vorbote vor jedem Boss (leise angedeutet), Abgrundbote. |

**Regel:** Die Motive sind eigene Entwürfe. Es werden keine Melodien, Harmoniefolgen oder markanten Klänge aus anderen Spielen, Filmen oder Musikstücken übernommen oder nachgeahmt (siehe Abschnitt 10).

### 1.4 Was ABYSS nicht klingt

- Keine heroische Orchesterfanfare im Stil großer Fantasy-Epen. Triumph gibt es nur leise und kurz (Bosssieg, Krone).
- Keine Chiptune- oder Arcade-Klänge, auch nicht für Pickups.
- Kein gesprochener Text und kein verständlicher Gesang. Stimmen sind Vokalisen, Flüstern und Chor ohne Worte – **synthetisch** erzeugt (Formantfilter, Abschnitt 2.4). Das spart Lokalisierung (Q11: Deutsch zuerst, Englisch später) und hält die Welt fremd. *Entschieden – siehe DECISIONS Z2, Q16.*
- Keine Schreckmomente ohne spielerische Ursache (keine „Jump Scares“).

---

## 2. Instrumentierung und Klangpalette

### 2.1 Drei Klangfamilien

| Familie | Zweck | Instrumente und Quellen |
|---|---|---|
| **Funke (warm)** | Spieler, Licht, Hoffnung | Celesta, Harfe, gestrichene Gläser, Solo-Cello in hoher Lage, weiche Knaben- oder Frauen-Vokalise, warme analoge Flächen, Funkenknistern, Glut |
| **Verfall (sakral)** | Welt, Regionen, Bosse | Pfeifenorgel (verstimmt, undichte Pfeifen), Männerchor tief, Frauenchor, große und kleine Glocken (auch unter Wasser oder gesprungen), Streicher (col legno, sul ponticello, Tremolo), Viola da Gamba, Drehleier, tiefes Blech (Posaune, Tuba), große Trommeln, Rahmentrommeln, Ketten, Ambosse, Knochen- und Holzperkussion |
| **Abgrund (kalt, fremd)** | Verderbnis, Abgrund, The Origin | Subbass-Drones, gestrichenes Metall, granular zerriebene Stimmen, rückwärts abgespielter Hall, Flüstern, Ringmodulation, Shepard-artige endlose Glissandi |

Die Instrumente in dieser Tabelle und in Abschnitt 3 sind **Klangvorbilder**. Umgesetzt werden sie als Synth-Patches nach Abschnitt 2.4 (*entschieden – siehe DECISIONS Q16*).

### 2.2 Bearbeitung und Raum

- **Räume:** große Steinhallen und Krypten für Musik und Welt. Hall entsteht live über **einen gemeinsamen Hall pro Bus** (`ConvolverNode` mit **prozedural erzeugter** Impulsantwort: gefiltertes Rauschen mit exponentiellem Abklingen, Länge und Färbung pro Region als Daten). Keine aufgenommenen Impulsantworten. SFX bekommen nur einen kurzen, trockenen Raum (eigener kurzer Hall oder keiner), damit sie im Gemenge nicht verschwimmen. Höchstens zwei Hallknoten gleichzeitig (CPU-Budget 8.9).
- **Verfall als Bearbeitung:** Bandsättigung (`WaveShaperNode` mit vorberechneter Kennlinie), leichte Tonhöhenschwankung („Wow and Flutter“: langsamer LFO auf `detune`), Knistern (zufällige kurze Rauschimpulse), abgeschnittene Höhen (Tiefpass).
- **Laptop-Lautsprecher:** Tiefe Klänge erhalten immer Obertöne zwischen 150 und 400 Hz, damit sie auch auf kleinen Lautsprechern wahrnehmbar sind (Zielplattform: durchschnittlicher Laptop, Kanon 2.2). In der Synthese: Subbass-Sinus immer mit einer gesättigten oder additiven Obertonschicht koppeln.

### 2.3 Tonarten und Tempi (Richtung)

Jede Region hat einen eigenen Modus, ein eigenes Grundtempo und eine eigene Leitfarbe im Klang (Abschnitt 3.3). Bossmusik bleibt im Modus ihrer Region, ist aber schneller und dichter. Stinger und Level-up-Klänge werden so gestimmt, dass sie zur jeweils laufenden Regionsmusik passen (Stimmung pro Region in den Musik-Daten: `music_key`, `mode`). Weil Motive und Stinger als **Tonstufen** relativ zu Grundton und Modus notiert sind (8.5), transponiert der Sequencer sie automatisch – es gibt keine Varianten pro Tonart.

### 2.4 Umsetzung der Klangvorbilder in Synthese

*Entschieden – siehe DECISIONS Q16.* Alle Klänge entstehen aus den Bausteinen in 8.3. Die Tabelle legt die Richtung je Klangvorbild fest; konkrete Werte stehen in den Patches.

| Klangvorbild | Synthese (Richtung) | Kosten |
|---|---|---|
| Celesta, Glocken, Glasharmonika, Funkenglocke | FM-Synthese (Träger + Modulator, nicht-ganzzahliges Verhältnis für Glocken) oder 3–5 additive Teiltöne mit exponentiellem Abklingen; Unterwasser: Tiefpass + langsames Vibrato | niedrig |
| Harfe, Pizzicato, gezupfte Saiten | Dreieck/Sägezahn mit schnell schließender Tiefpass-Hüllkurve, kurzer Anschlag aus Rauschen | niedrig |
| Pfeifenorgel (verstimmt, undicht) | eine `PeriodicWave` mit Fußlagen-Teiltönen (8', 4', 2 ⅔', 2') je Stimme, zwei leicht verstimmte Stimmen, Rauschanteil als „undichte Pfeife“, langsames Wow | niedrig bis mittel |
| Chor, Vokalise (ohne Worte, Z2) | 3–5 leicht verstimmte Sägezahn-Stimmen → 2–3 parallele Bandpässe (Formanten für Vokale wie „a“, „o“, „u“, **keine** Silben), Vibrato-LFO, weicher Einsatz | **hoch** (Stimmenlimit 8.9) |
| Flüstern, Atem, Hauchen | Rauschen durch Formant-Bandpässe mit zufälliger Hüllkurve | niedrig |
| Granular zerriebene Stimmen | Chor-Patch, Lautstärke durch schnelle zufällige Amplitudenmodulation zerhackt; alternativ vorgerendert (8.8) | mittel |
| Streicher (Fläche, Tremolo, sul ponticello) | 2–3 verstimmte Sägezähne → Tiefpass, langsamer Einsatz; Tremolo über LFO auf Gain; ponticello über Hochpass + Bandpass-Spitze | mittel |
| Blech, Hörner | Sägezahn → Tiefpass, dessen Frequenz mit der Hüllkurve öffnet („Blechanblasen“), leichte Sättigung | mittel |
| Trommeln, Pauke, Herzschlag | Sinus mit fallender Tonhöhen-Hüllkurve + kurzer Rauschimpuls; Pauke mit Resonanz-Bandpass | niedrig |
| Knochen, Holz, Ketten | kurzer gefilterter Rauschimpuls + 1–2 Resonanz-Bandpässe; Ketten als schnelle Folge solcher Impulse | niedrig |
| Amboss, Metall, gestrichenes Metall | inharmonische Teiltöne (Sinus) + Bandpass-Rauschen; gestrichen: langsamer Einsatz, Ringmodulation | mittel |
| Drones, Subbass, Bordun (Drehleier) | 2–4 Oszillatoren mit langsamen LFOs auf Tonhöhe und Filter; Bordun mit „Schnarre“-Rauschen | mittel (dauerhaft) |
| Wind, Wasser, Glut, Feuer | Rauschen (weiß, rosa, braun) durch langsam modulierte Band- und Tiefpässe; Tropfen: Sinus mit schneller Tonhöhenrampe aufwärts; Knistern: zufällige kurze Impulse | niedrig |
| Rückwärts-Hall, rückwärts gespielte Phrasen | anschwellende Hüllkurve in den Hall, oder einmalig vorgerendert und umgedreht (8.8) | niedrig (vorgerendert) |
| Ringmodulation | `GainNode`, dessen `gain` von einem Oszillator moduliert wird | niedrig |
| Shepard-Glissando | 6–8 Sinus im Oktavabstand mit glockenförmiger Lautstärkeverteilung, exponentiell gleitend | mittel |

**Qualitätsregel:** Ein Klangvorbild gilt als getroffen, wenn es in der Mischung seine Rolle erfüllt (Familie erkennbar, Säulen A1–A5), nicht wenn es eine Aufnahme nachahmt. Teure Patches (Chor, Shepard) haben eine einfachere Stufe für `audio_quality: low` (8.9).

---

## 3. Musik

### 3.1 Grundprinzipien

1. **Vertikale Schichtung im Run:** Jede Regionsmusik besteht aus **vier Schichten** (`l0`–`l3`), die je nach Intensität ein- und ausgeblendet werden. Jede Schicht ist eine Spur im **Sequencer** (8.5, 8.6) mit eigenem Instrument-Patch und eigenen Patterns. Alle Schichten hängen an derselben Musikuhr; eine stumme Schicht wird nicht gespielt (spart CPU), ihre Position läuft aber mit, sodass sie taktgenau einsetzt.
2. **Horizontale Abfolge bei Bossen:** Bossmusik besteht aus Intro, einem Pattern-Satz pro Phase, Übergangs-Stingern und einer Enrage-Schicht.
3. **Lange, nicht-adaptive Stücke** (Hauptmenü, Ergebnisbildschirme) sind ebenfalls Musik-Daten und laufen über denselben Sequencer. Streaming entfällt (*entschieden – siehe DECISIONS Q16*).
4. **Stille ist erlaubt:** Die ersten Sekunden eines Runs, der Vorbote und der Tod des Funkens arbeiten bewusst mit Leere.
5. **Gameplay hängt nie von der Musik ab.** Takt und Rhythmus von Bossangriffen gibt die Spiellogik vor; die Musik folgt ihr (Abschnitt 3.4, The Silent Choir; *entschieden – siehe DR C12*).
6. **Variation statt Schleife:** Weil Musik aus Patterns besteht, wählt der Sequencer an Phrasengrenzen zwischen Varianten (8.5). Ein 10-Minuten-Run (Abgrund ca. 12 min, Q18) klingt so nicht nach einer 40-s-Schleife.

### 3.2 Hauptmenü, Refugium und Bildschirme außerhalb des Runs

| ID | Ort | Beschreibung | Technik |
|---|---|---|---|
| `music_main_theme` | Hauptmenü | Leere Kathedrale bei Nacht. Ein einzelner Funke (Celesta, Glut) spielt das vollständige Funkenmotiv gegen tiefe, langsame Orgel- und Chorflächen. Etwa 2:30 bis zur Wiederholung, mit Pattern-Varianten. 60 BPM, a-Moll mit lydischer Aufhellung beim Motiv. | Sequencer |
| `music_sanctum` | Refugium, Charakter- und Regionsauswahl | Ruhig, intim, Kapelle am Rand der Welt. **Wächst mit den Kronen:** eine Grundschicht (Harfe, leise Orgel, Knistern der Funkenflamme) plus bis zu **sieben Flammenschichten**, eine pro zurückgeholter Krone. Jede Schicht stammt aus dem Klang ihres Königreichs (z. B. Bassflöte für Veyrwald, Unterwasserglocke für Ysmar, gedämpfte Trommel für Karvath/Ostrel). Mit allen sieben Kronen erklingt das Funkenmotiv vollständig und warm. 66 BPM. | Sequencer, bis zu 8 Schichten (*entschieden – siehe DECISIONS 4, AF8*) |
| `music_results_victory` | Ergebnisbildschirm nach Sieg | Kurzes, gefasstes Stück (ca. 40 s, wiederholt): Funkenmotiv in voller Länge, leise Triumphfarbe, Orgel in Dur. | Sequencer |
| `music_results_defeat` | Ergebnisbildschirm nach Niederlage | „Der Funke erlischt“: fragile Celesta, einzelne Töne des Funkenmotivs mit langen Pausen, aber **kein Hohn**: Der Funke kehrt zurück (Kanon 3.4). Ca. 40 s, wiederholt. | Sequencer |
| `music_lore_card` | Texttafeln (Regionseintritt, nach Bosssieg) | keine eigene Musik; die laufende Musik wird gedämpft (−6 dB), dazu ein regionsspezifischer Stinger (3.6). | – |

**Hinweis Refugium:** Die Flammenschichten sind Pattern-Spuren von je 8 Takten (Startwert). Sie belegen keinen Speicher, aber Stimmen: Mit allen sieben Kronen laufen bis zu 8 Schichten. Das liegt außerhalb des Runs und innerhalb des Musik-Stimmenlimits (8.9); jede Flammenschicht spielt dafür höchstens 2 Stimmen gleichzeitig.

### 3.3 Regionsmusik

Alle Regionen verwenden dieselben vier Schicht-IDs: `music_<region_id>_l0` … `music_<region_id>_l3`. Dazu kommt optional die Verderbnisvariante `music_<region_id>_corrupted` (Abschnitt 5).

| Schicht | Rolle | Stereobild |
|---|---|---|
| `l0` – **Grund** | Drone, Fläche, Raum; trägt die Stimmung ohne Rhythmus | breit (gespreizte Stimmen) |
| `l1` – **Puls** | Perkussion und rhythmisches Ostinato; **einzige Schicht mit Pulsfunktion** (taktgekoppelte Regionen: 3.3.5) | mittig |
| `l2` – **Harmonie** | Streicher, Orgel oder Chor; harmonische Bewegung | mittig, leicht gespreizt |
| `l3` – **Führung** | Melodie, Motiv, Höhepunkt | breit |

Pattern-Länge: **ganzzahlige Taktzahl** (Startwert 4 Takte pro Pattern, Phrase 4 Takte, 2–4 Varianten pro Schicht). Alle Schichten einer Region teilen Tempo, Taktart und Phrasenraster. Die frühere Festlegung „Loop 32–48 s, alle Schichten exakt gleich lang“ entfällt, weil die Schichten über die gemeinsame Musikuhr synchron bleiben (*entschieden – siehe DECISIONS Q16*).

#### 3.3.1 Verlorener Wald (`lost_forest`)

| Merkmal | Festlegung |
|---|---|
| Thema | „Verloren im Nebel“: etwas Lebendiges, das schon lange tot ist. Beklemmend, still. |
| Tempo / Takt / Modus | 70 BPM, 4/4 mit verschleppten Vierteln, d-dorisch, kippt in den Höhepunkten nach d-Moll |
| Instrumente | Bassflöte, Drehleier-Bordun, gezupfte Bratschen, Knochen- und Holzperkussion, gehauchte Stimmen, Celesta |
| `l0` Grund | Nebel-Drone, Drehleier-Bordun, Wind durch hohle Stämme |
| `l1` Puls | trockene Holz- und Knochenschläge, leiser Rahmentrommel-Herzschlag (nicht mit dem Verderbnis-Herzschlag verwechselbar: dumpf, ohne Doppelschlag) |
| `l2` Harmonie | Bratschen pizzicato als Ostinato, später Tremolo |
| `l3` Führung | Bassflöten-Melodie, Männerchor summt; Funkenmotiv als Celesta-Fragment (drei Töne), das im Nebel abbricht |
| Miniboss-Variante | `l3` wird durch tiefe Trommel und Chorruf ersetzt (`music_lost_forest_guardian`, eigener Pattern-Satz im selben Raster) – Regionswächter `barrow_warden` (MVP, Q21) |

#### 3.3.2 Versunkenes Königreich (`sunken_kingdom`)

| Merkmal | Festlegung |
|---|---|
| Thema | „Glocken unter Wasser“: kalte Trauer um ein Reich, das sich selbst opferte |
| Tempo / Takt / Modus | 63 BPM, 6/8 (Wellenbewegung), cis-Moll äolisch |
| Instrumente | gedämpfte Unterwasserglocken (Tiefpass), Glasharmonika, Frauenchor-Vokalise, gedämpfte Orgel, Streicher, Wassertropfen-Perkussion |
| `l0` Grund | tiefe, gefilterte Orgelfläche, Wasserrauschen |
| `l1` Puls | Tropfen und gedämpfte Pauke im Wiegetakt |
| `l2` Harmonie | Streicher in langen Bögen, Glasharmonika |
| `l3` Führung | Frauenstimme (Vokalise), Funkenmotiv als Unterwasserglocke |
| Miniboss-Variante | `music_sunken_kingdom_guardian`: Glockenschläge ohne Filter, hart |

#### 3.3.3 Blutlande (`bloodlands`)

| Merkmal | Festlegung |
|---|---|
| Thema | „Zwei Kronen, ein Krieg ohne Ende“: Wut, Gewalt, Sinnlosigkeit |
| Tempo / Takt / Modus | 116 BPM, 4/4; zwei Trommelgruppen im **Polyrhythmus 3 gegen 4** (Karvath gegen Ostrel), e-phrygisch |
| Instrumente | Kriegstrommeln, tiefes Blech, Männerchor mit rhythmischen Rufen ohne Worte, verzerrte Streicher, Kettenschläge, Hörner |
| `l0` Grund | tiefe Blechfläche, Wind über dem Schlachtfeld |
| `l1` Puls | Trommelgruppe Karvath (Vierer), später Gruppe Ostrel (Dreier) dazu |
| `l2` Harmonie | Streicher-Ostinato, Tremolo |
| `l3` Führung | Hornruf, Chorrufe; Funkenmotiv als gebrochene Blechfanfare |
| Regionsereignis | Blutmond: Stinger und `l3` mit +2 dB, Trommeln doppelt (Abschnitt 3.5) |

#### 3.3.4 Ewige Asche (`eternal_ash`)

| Merkmal | Festlegung |
|---|---|
| Thema | „Die erloschene Schmiede“: Hitze, Ersticken, gewaltige Maschinen ohne Herren |
| Tempo / Takt / Modus | 96 BPM, 4/4, schwer und gestampft, f-phrygisch dominant |
| Instrumente | Ambosse und Metallplatten als Perkussion, tiefes Blech, Bariton-Saiten, industrielle Drones, Feuerknistern als Rhythmus, Blasebalg-Atem |
| Klangregel | wenig Höhen (Tiefpass ab ca. 8 kHz in der Mischung), druckvolle Mitten: Das Ohr soll „keine Luft bekommen“ |
| `l0` Grund | Glut-Drone, Blasebalg |
| `l1` Puls | Amboss-Rhythmus, Hammerschläge |
| `l2` Harmonie | tiefe Bläser-Cluster |
| `l3` Führung | Bariton-Saiten-Melodie; Funkenmotiv als nachklingender Amboss-Oberton |

#### 3.3.5 Verdammnis (`damnation`)

| Merkmal | Festlegung |
|---|---|
| Thema | „Entweihter Choral“: Heiligkeit, die in Wahnsinn kippt |
| Tempo / Takt / Modus | **72 BPM, 4/4**, gekoppelt an den Choraltakt der Spiellogik (`region_beat`); Kirchenmodi (mixolydisch), die durch Tritoni verzerrt werden. Ungerade Gruppierungen (7/8-Phrasen) **nur** in `l2` und `l3`, die keine Pulsfunktion haben; sie werden an jeder Phrasengrenze (4 Takte) auf den Taktbeginn neu ausgerichtet. *Entschieden – siehe DR C12, DECISIONS 4 (AF11).* (Früherer Stand: 84 BPM, wechselnd 4/4 und 7/8.) |
| Instrumente | große Orgel, großer gemischter Chor, Glocken, rückwärts abgespielte Chorphrasen, Streicher, Pauken |
| `l0` Grund | Orgelpunkt, Hall einer riesigen Kathedrale |
| `l1` Puls | Glockenschläge als Taktgeber, Pauken – **exakt auf den Schlägen von `region_beat`**, Schlag 1 betont (passt zu den Glockentürmen, die auf Schlag 1 läuten, `ENEMY_BOSS_DESIGN.md` 5) |
| `l2` Harmonie | Choral, der mitten im Satz abbricht (Vorbereitung auf The Silent Choir) |
| `l3` Führung | Sopran-Vokalise; Funkenmotiv im Chor, das in Rückwärts-Hall zerfällt |
| Regionsereignis | Totenglocke: eigener Glockenstinger, Musik 20 s lang mit **Achtel-Unterteilung im Puls** (Tempo bleibt 72 BPM, der Spiellogik-Takt ändert sich nicht) |
| Taktkopplung | Der Sequencer übernimmt Tempo und Schlagphase aus `region_beat` (8.6). Ist Audio stumm, blockiert oder pausiert, ändert sich am Takt der Gegner nichts. Der Takt ist immer auch sichtbar (Glockentürme, Bodenmarken; Kanon 8.6). |

#### 3.3.6 Abgrund (`abyss`)

| Merkmal | Festlegung |
|---|---|
| Thema | „Kosmischer Schrecken“: Leere, verdrehte Schwerkraft, ein Ort älter als die Welt |
| Tempo / Takt / Modus | kein fühlbarer Takt in `l0`; Puls 60 BPM in `l1`; atonal mit Origin-Motiv als Zentrum |
| Instrumente | Subbass-Drones mit Obertönen, gestrichenes Metall, granular zerriebene Stimmen, Shepard-artige endlose Glissandi, verzerrte Zitate aller Regionsinstrumente |
| `l0` Grund | Leere-Drone, ferne Stimmen |
| `l1` Puls | langsamer, tiefer Schlag wie ein riesiges Herz (nicht mit dem Verderbnis-Herzschlag verwechselbar: einfacher Schlag, sehr tief, 60 BPM) |
| `l2` Harmonie | Fragmente der fünf Regionsthemen, verzerrt und übereinander |
| `l3` Führung | Origin-Motiv im tiefen Blech; Funkenmotiv nur als ferner, gefilterter Schimmer |

### 3.4 Bossmusik

Jeder Boss hat eigene Musik mit folgendem Aufbau (IDs pro Boss, `<boss_id>` nach Kanon 8.16):

| ID | Zweck | Länge (Startwert) |
|---|---|---|
| `music_boss_<boss_id>_intro` | Auftritt beim Schließen der Arena, einmalig | 2–4 Takte (ca. 4–8 s) |
| `music_boss_<boss_id>_p1` … `_p3` | Pattern-Satz pro Phase (2 oder 3 Phasen laut Kanon 5), mit Varianten | 8–16 Takte je Pattern-Durchlauf |
| `stinger_boss_<boss_id>_phase` | Übergang bei Phasenwechsel | 1–2 Takte (2–3 s) |
| `music_boss_<boss_id>_enrage` | Mitternacht: zusätzliche Schicht über der laufenden Phase (doppelte Perkussion, Glockenschläge) | gleiches Raster wie die Phase |
| `music_boss_<boss_id>_echo` | Abgrundecho (Verderbnisstufe 4): ersetzt den Phasen-Pattern-Satz durch eine verdorbene Variante | optional (Vorschlag) |
| `stinger_boss_<boss_id>_defeat` | Bosssieg, leitet in die Ernte über | 4–6 s |

| Boss | ID | Phasen | Musikalisches Konzept | Signaturklang |
|---|---|---|---|---|
| **Bone King** | `bone_king` | 2 | Totenmarsch eines begrabenen Königs. Orgel und tiefer Männerchor, Knochenperkussion. Phase 2 bricht in ein schnelleres, wütenderes Tempo aus (70 → 92 BPM). Einführungsboss: klar strukturierte, gut zählbare Takte. | Knochenrasseln als Hi-Hat, Grabglocke |
| **Fallen Queen** | `fallen_queen` | 2 | Verzerrter Walzer (3/4) einer ertrunkenen Königin. Harfe und Solostimme, die wie durch Wasser klingt. Phase 2: Nahkampfwechsel, der Walzer wird von Gezeitenwellen-Perkussion zerrissen. | gefilterte Solostimme, Wasserwand-Rauschen |
| **Blood Judge** | `blood_judge` | 3 | Gerichtsverhandlung: Ein Richterhammer schlägt den Takt. Pauken und Blech, Männerchor mit rhythmischen Urteilsrufen. Jede Phase fügt eine Trommelgruppe hinzu (eine Krone pro Phase, die dritte ist das Urteil). | Richterhammer auf Holz, Kettenschlag |
| **Devourer** | `devourer` | 3 | Hunger als Musik: tiefe Bläser, die mit jeder Phase tiefer und dichter werden. Parameter **Wachstum**: Je größer der Devourer, desto stärker der Tiefpass auf den Höhen und desto lauter `l0` (Vorschlag: Event mit Wachstumswert). | Schlucken und Mahlen als dezente Perkussion, Schmiedefeuer |
| **The Silent Choir** | `silent_choir` | 3 | „Lautloser Choral“: Der Chor singt, aber an den Stellen, an denen Angriffe einschlagen, **verstummt er**. Die Stille ist die Ankündigung. Tempo kommt aus der Spiellogik (`boss_beat`), fest pro Phase: **72 / 84 / 96 BPM** (*entschieden – siehe DR C12, DECISIONS 4 (AF11)*; gilt, sobald `ENEMY_BOSS_DESIGN.md` die Mindestankündigungen in ganzen Schlägen nachweist, sonst gilt das dort festgelegte Tempo). Vor jedem Einschlag ein kurzer Ankündigungston (Telegraph, Abschnitt 6.12). Boss der Verdammnis bestätigt (*DECISIONS Q3*). | abgerissene Chorakkorde, Stimmgabel-Ankündigungston |
| **The Origin** | `the_origin` | 3 | Finale. Phase 1: Origin-Motiv allein, riesig und leer. Phase 2: verzerrte Zitate der fünf Bossmusiken (passend zu den aufgegriffenen Mechaniken). Phase 3: Das **Funkenmotiv** stemmt sich vollständig gegen das Origin-Motiv; wenn der Boss unter 10 % Leben fällt, gewinnt das Funkenmotiv die Oberhand. | Shepard-Glissando, Origin-Motiv im Subbass |

**Regel für The Silent Choir (und für den Choraltakt der Verdammnis):** *Entschieden – siehe DR C12.*

1. **Die Spiellogik besitzt den Takt.** Tempo pro Phase steht in den Bossdaten (`ENEMY_BOSS_DESIGN.md` 6.6), nicht in den Musik-Daten. Die Spiellogik meldet jeden Schlag als Event `boss_beat` (Region: `region_beat`) mit mindestens `beat_index`, `beat_in_bar`, `bpm` und `phase` (Arbeitsnamen; endgültig `TECHNICAL_ARCHITECTURE.md`).
2. **Die Musik folgt.** Musik-Daten mit `tempo_source: 'boss_beat'` bzw. `'region_beat'` haben kein eigenes Tempo. Der Sequencer übernimmt `bpm` und richtet seine Schlagphase nach den Events aus (Phasenregelung, 8.6): kleine Abweichungen werden über eine Tempo-Korrektur von höchstens ±2 % ausgeglichen, größere (> 50 ms) per hartem Neuansatz am nächsten Taktbeginn. Beim Phasenwechsel übernimmt der Stinger den Tempowechsel; die neue Phase beginnt auf Schlag 1 des neuen Tempos.
3. **Mitternacht** ändert laut `ENEMY_BOSS_DESIGN.md` die Ankündigungsdauern nicht; die Musik ändert das Tempo nur, wenn die Spiellogik ein anderes `bpm` meldet. Eigene Tempoänderungen hat die Musik in taktgekoppelten Kämpfen nie.
4. **Pause, Dialog, Hit-Stop:** Während die Spielzeit steht (Pause, Dialog, Hit-Stop 40 ms laut DECISIONS 4, C5), läuft die gedämpfte Musik frei weiter (3.7). Nach dem Fortsetzen richtet der Sequencer sich am nächsten `boss_beat` mit Schlag 1 neu aus (Crossfade 0,3 s). Ein globaler Zeitfaktor (Q22) wirkt über das gemeldete `bpm` automatisch mit.
5. **Ist Audio stumm oder blockiert, ändert sich am Kampf nichts.** Jede tonale Ankündigung hat ein visuelles Gegenstück (Abschnitt 9; Kanon 8.6, DR C24).
6. **Ankündigungstöne** (`beat_warning`, Telegraphs) werden nicht quantisiert: Sie starten mit dem Telegraph-Event der Spiellogik. Nur die Musik wird ausgerichtet.

**Regionswächter (`miniboss`):** keine eigene Musik. Beim Erscheinen spielt `stinger_miniboss_<region_id>`, und `l3` der Regionsmusik wird durch die Guardian-Variante (`music_<region_id>_guardian`) ersetzt, bis der Wächter fällt.

### 3.5 Adaptive Musik entlang der Run-Zeitleiste

#### 3.5.1 Intensitätsstufen

| Stufe | ID | Aktive Schichten | Charakter |
|---|---|---|---|
| 0 | `calm` | `l0` | Atempause, Run-Beginn, Vorbote |
| 1 | `stir` | `l0` + `l1` | Erwachen, geringe Dichte |
| 2 | `press` | `l0` + `l1` + `l2` | Andrang, mittlere Dichte |
| 3 | `surge` | alle vier | Schwarmflut, Belagerung, Höhepunkte |

#### 3.5.2 Berechnung (Startwerte)

Die Intensität `I` (0–1) wird **zweimal pro Sekunde** neu berechnet:

```
I = clamp01( 0.45 * phase_base + 0.40 * density + 0.15 * danger )

phase_base: I Erwachen 0.15 | II Andrang 0.35 | III Schwarmflut 0.55 | IV Belagerung 0.65 | V Letzte Finsternis 0.80
density:    min(1, aktive Gegner im erweiterten Bildschirmbereich / 150)   (150 = Spitze R1, Kanon 9.6)
danger:     1.0 wenn Leben < 30 %; 0.5 wenn ein elite oder miniboss aktiv ist; sonst 0
```

| Stufe | Eintritt bei | Austritt unter |
|---|---|---|
| 1 `stir` | I ≥ 0.15 | I < 0.10 |
| 2 `press` | I ≥ 0.40 | I < 0.32 |
| 3 `surge` | I ≥ 0.65 | I < 0.55 |

- **Aufwärts:** Wechsel zum nächsten Taktbeginn, Schicht blendet in 2 s ein.
- **Abwärts:** erst wenn `I` **8 s lang** unter der Austrittsschwelle liegt, und nur an einer Phrasengrenze (alle 4 Takte); Schicht blendet in 4 s aus.
- So folgt die Musik der Druckkurve aus Kanon 7.2 (Wellen statt linear) und erzeugt die gewünschten Atempausen nach Höhepunkten.

#### 3.5.3 Ereignisse auf der Zeitleiste

| Zeit (Kanon 7.2) | Ereignis | Musikreaktion |
|---|---|---|
| 0:00 | Run-Start | 3 s Stille mit Ambiente, dann `l0`; Stinger `stinger_run_start` (Funkenmotiv, 3 Töne) |
| 2:00, nach Miniboss, 6:30, 7:45 | Verderbnis-Altar erscheint | keine Musikänderung; Altar hat eigenen räumlichen Klang (6.13) |
| 2:30 / 5:45 / 7:00 | Elite | `stinger_elite_spawn`, Intensität für 20 s mindestens Stufe 2 |
| 3:45 | Horde-Ereignis | `stinger_horde`, Stufe 3 erzwungen für die Dauer des Ereignisses |
| ca. 4:00 | Spezialisierungswahl | Dialog-Verhalten (3.7), danach Stinger `stinger_specialization` |
| 4:30 | Regionswächter | `stinger_miniboss_<region_id>`, `l3` → Guardian-Variante, mindestens Stufe 2 |
| 6:00 | Regionsereignis | Stinger des Ereignisses, Musikreaktion laut 3.3 und 6.11 |
| 8:15 | **Vorbote** | Regionsmusik blendet über 6 s auf Stille aus, `stinger_herald_of_boss` (Origin-Motiv leise angedeutet, tiefe Glocke), Ambiente wird dünner (Himmel verdunkelt sich) |
| 8:30 | Boss | `music_boss_<boss_id>_intro`, dann `_p1` |
| Phasenwechsel | Boss 66 % / 33 % (bzw. 50 %) | Stinger sofort, neue Phasenschleife ab ihrem eigenen Taktbeginn |
| 11:30 (Abgrund 13:30) | **Mitternacht** (Enrage) | `stinger_midnight` (ein einzelner, sehr tiefer Glockenschlag mit Nachhall), `music_boss_<boss_id>_enrage` kommt hinzu |
| Sieg | Boss besiegt | `stinger_boss_<boss_id>_defeat`, dann `music_harvest` (10 s Ernte: warmes Funkenmotiv, ruhig) |
| Niederlage | Leben = 0 | Musik und Welt in 1,5 s per Tiefpass-Sweep auf Stille, `stinger_spark_dies` (einzelne fragile Note), dann Ergebnisbildschirm |
| Wiederbelebung | `revives` > 0 | `stinger_revive` (Funkenmotiv vollständig, aufflammend), Musik kehrt in 1 s zurück |

**Abgrund:** Der Boss erscheint um 9:00. Der Vorbote beginnt entsprechend um 8:45. Der Kampf gegen The Origin dauert 150–210 s, der Run also ca. 12 Minuten (*entschieden – siehe DECISIONS Q18 a*); alle anderen Regionen ca. 10 Minuten. Die Bossmusik von `the_origin` braucht deshalb genug Pattern-Varianten pro Phase für etwa 60–90 s ohne hörbare Wiederholung.

### 3.6 Übergänge und Stinger

| Übergang | Methode | Dauer (Startwert) |
|---|---|---|
| Hauptmenü → Refugium | Crossfade | 2,0 s |
| Refugium → Run (Ladebildschirm) | Ausblenden, Stille während des Ladens, Run-Start-Stinger | 1,5 s aus |
| Schicht ein / aus | Lautstärkerampe am Taktbeginn | 2 s / 4 s |
| Regionsmusik → Boss | Ausblenden (Vorbote), Stinger, Bossintro | 6 s aus |
| Phase → Phase | Stinger überdeckt den Schnitt, neue Schleife ab Taktbeginn | sofort |
| Boss → Ernte | Sieges-Stinger, Crossfade auf `music_harvest` | 1 s |
| Run → Ergebnis | Crossfade | 2 s |
| Pause | Tiefpass auf 800 Hz und −6 dB, Welt-SFX pausiert | 0,3 s |

**Stinger-Regeln:**
- Stinger liegen auf dem Musik-Bus, sind kurz (≤ 6 s) und in der Tonart der laufenden Region gestimmt. Sie sind kurze Musik-Patterns in Tonstufen; der Sequencer transponiert sie in `music_key`/`mode` der laufenden Musik (2.3, 8.5).
- Höchstens **ein** Stinger gleichzeitig. Ein neuer Stinger höherer Wichtigkeit bricht einen laufenden ab (Ausblenden 0,2 s); ein gleich- oder niederrangiger wird verworfen.
- Rangfolge: Niederlage/Sieg > Mitternacht > Vorbote > Bossphase > Miniboss > Horde > Elite > Verderbnis-Stufenwechsel > Run-Start.

**Allgemeine Stinger-IDs:** `stinger_run_start`, `stinger_elite_spawn`, `stinger_horde`, `stinger_miniboss_<region_id>`, `stinger_specialization`, `stinger_region_event_<region_id>`, `stinger_herald_of_boss`, `stinger_midnight`, `stinger_revive`, `stinger_spark_dies`, `stinger_crown_restored`, `stinger_region_enter_<region_id>`, `stinger_corruption_tier_up`, `stinger_corruption_tier_down`.

### 3.7 Musik bei pausierenden Dialogen

Level-up-Auswahl, Spezialisierungswahl, Truhen und Altäre pausieren das Spiel (Kanon 2.4).

| Dialog | Musik | Ambiente | Welt-SFX |
|---|---|---|---|
| Level-up, Truhe | läuft weiter, Tiefpass 1,2 kHz, −4 dB | −6 dB | pausiert |
| Spezialisierungswahl | wie Level-up, zusätzlich Funkenmotiv-Fläche (`amb_specialization_choice`) | −6 dB | pausiert |
| Verderbnis-Altar | Tiefpass 600 Hz, −8 dB, Verstimmung −20 Cent | ersetzt durch `amb_altar_dialog` (Flüstern, tiefer Puls) | pausiert |
| Pausenmenü | Tiefpass 800 Hz, −6 dB | −10 dB | pausiert |

Laufende Schleifen der Welt (Auren, Zonen) werden pausiert, nicht gestoppt, damit sie nach dem Dialog nahtlos weiterlaufen.

---

## 4. Ambiente pro Region

Jede Region hat ein **Grundbett** (`amb_<region_id>_bed`) und **Spot-Klänge** (`amb_<region_id>_spot_*`), die zufällig in Abständen und an zufälligen Stereopositionen erklingen. Dazu kommen Klänge der Umgebungsmechanik (Kanon 4.3).

Das Grundbett ist **generativ** (*entschieden – siehe DECISIONS Q16*): 2–4 Generatoren (gefiltertes Rauschen, Drones) mit langsamen, zufällig driftenden LFOs, zwei leicht gegeneinander gepannte Rauschquellen für Breite. Es gibt keine Schleife und damit keine hörbare Wiederholung. Spot-Klänge sind gewöhnliche Klang-Patches (meist vorgerendert, 8.8).

| Region | Grundbett | Spot-Klänge (Auswahl, Abstand 6–20 s) | Umgebungsmechanik |
|---|---|---|---|
| `lost_forest` | Nebelwind, knarrende Äste, fernes Wasser | Irrlicht-Summen, Rabenflügel, splitterndes Holz, ferner Ruf ohne Worte | Nebelbänke: Bett wird dumpfer (Tiefpass), solange der Spieler im Nebel ist |
| `sunken_kingdom` | Wasserbewegung, tiefe Strömung, Tropfen in Hallräumen | Unterwasserglocke, Holzbalken ächzt, Luftblasen | Wasserflächen: Schritte werden zu Waten (`sfx_player_step_water`) |
| `bloodlands` | Wind über offenem Feld, flatternde Fahnenreste | fernes Kampfgeschrei (gefiltert), Krähen, Kettengeklirr, Pfähle knarren | Blutlachen: dumpfes Blubbern, wenn Gegner darin stehen und gestärkt werden (`amb_bloodlands_pool`, P4) |
| `eternal_ash` | Glutknistern, tiefes Brummen der Erde, Ascheregen (Rauschen) | Funkenflug, berstendes Gestein, ferner Amboss | Glutrisse: Zischen; steht der Spieler darauf, Warnton (`sfx_hazard_ember_crack`, P1) |
| `damnation` | Hall einer riesigen Kathedrale, Seelenflüstern aus Käfigen | Kette eines Käfigs, gesprungene Glocke, ferne Orgeltöne | Glockentürme: Ankündigung der Schockwelle (`sfx_hazard_bell_tower_charge`, P1) und Auslösen (`sfx_hazard_bell_tower_wave`) |
| `abyss` | Leere-Drone, keine natürlichen Geräusche, ferne Stimmen rückwärts | Trümmer kollidieren, ein Auge öffnet sich (feuchtes Knistern), Schwerkraftsog | Leerezonen: anziehendes Brummen, lauter je näher (`amb_abyss_void_zone`) |
| Refugium (`sanctum`) | Funkenflamme knistert, Wind durch Ruinen, alte Kapelle | Holz ächzt, Funkenflug, Flammen der zurückgeholten Kronen (eine Schicht pro Krone, vgl. 3.2) | – |

**Regeln:**
- Ambiente liegt auf dem Ambiente-Bus und wird bei hoher Intensität automatisch leiser (Stufe 3: −4 dB), damit es nicht mit dem Kampf konkurriert.
- Spot-Klänge sind P4 und haben eine Gesamtgrenze von 2 gleichzeitig.
- Sie dürfen nie wie ein Gefahrensignal klingen (keine aufsteigenden Töne, keine Glockenschläge im Rhythmus eines Telegraphs; Ausnahme: Glockenturm als echte Mechanik).

---

## 5. Verderbnis akustisch

Grundlage: `CORRUPTION_SYSTEM.md` 10.4. Leitmotiv: **Das warme Licht des Funkens wird mit steigender Verderbnis kälter und dunkler.**

### 5.1 Klangschichten pro Stufe

Die Schichten folgen der **Verderbnisstufe** (`corruption_tier`, mit Hysterese laut `CORRUPTION_SYSTEM.md` 4.2), nicht dem rohen Pegel. Sie liegen auf dem Ambiente-Bus (Unterbus `corruption`). Wie bei den Stufeneffekten **ersetzt** jede Stufe die vorherige Kombination; die Tabelle zeigt den vollständigen Zustand.

| Stufe | ID | Aktive Schichten | Musik | Funkenklänge |
|---|---|---|---|---|
| 0 | `pure` | – | unverändert | warm (`spark_motif`) |
| 1 | `tainted` | `amb_corruption_whisper` (leises Flüstern) | unverändert | Funkenknistern flackert (kleine Aussetzer) |
| 2 | `defiled` | Flüstern + `amb_corruption_drone` (dumpfes Dröhnen) | leicht gedämpft (−1 dB in den Höhen) | `spark_motif_dark` |
| 3 | `lost` | Flüstern + Dröhnen + `amb_corruption_heartbeat` (Doppelschlag-Herzschlag, 64 BPM) | **Tiefpass 4 kHz**, leichte Tonhöhenschwankung (±8 Cent, 0,2 Hz) | `spark_motif_dark` |
| 4 | `abyss_touched` | Dröhnen + Herzschlag + `amb_corruption_choir` (dissonanter Chor); das Flüstern geht im Chor auf | **„verdorbene“ Variante:** `l3` wird durch `music_<region_id>_corrupted` ersetzt, dazu Tiefpass 3 kHz, Verstimmung ±20 Cent, leichte Sättigung | `black_spark_motif` |

- Ein- und Ausblenden der Schichten: 1,5 s.
- **Stufenwechsel:** `stinger_corruption_tier_up` bzw. `stinger_corruption_tier_down`, **höchstens einmal pro 2 s** (Kanon `CORRUPTION_SYSTEM.md` 4.2). Die Klangschichten selbst folgen der Stufe ohne Sperre.
- **Temporäre Verderbnis** (Verderbnismagie) wirkt über die Stufe genauso. Zusätzlich gibt es beim Anstieg einen sehr leisen, gedrosselten Klang (`sfx_resource_corruption_temporary_rise`, höchstens alle 1,5 s).
- **Verdorbene Variante:** `music_<region_id>_corrupted` ist ein Pattern-Satz für `l3` (umgestimmte Intervalle, Tritoni, andere Patch-Parameter), keine Datei. **Fallback:** Fehlt er (z. B. im MVP), entsteht der Effekt nur über die Filterkette (Tiefpass, Verstimmung, Sättigung) auf dem Musik-Bus.
- **Priorität:** Verderbnis-Schichten sind P4 und werden von allen Warnsignalen (P0/P1) um weitere 6 dB abgesenkt (Kanon `CORRUPTION_SYSTEM.md` 10.4: niedrigere Priorität als Warnsounds).
- **Heilungsklänge** werden ab Stufe 2 kühler (Variante `_dark`), weil Heilung dort reduziert ist; so wird der Nachteil hörbar.

### 5.2 Ereignisse der Verderbnis

| ID | Ereignis | Klang | Prio |
|---|---|---|---|
| `sfx_corruption_altar_spawn` | Altar erscheint | tiefes, gerichtetes Flüstern aus der Richtung des Altars, 2 s | P1 |
| `amb_corruption_altar_idle` | Altar steht (Schleife, räumlich) | pulsierendes Murmeln, lauter je näher | P4 |
| `sfx_corruption_altar_fading` | letzte 10 s des Altars | Flüstern wird brüchig und leiser, einmalig zu Beginn der 10 s | P3 |
| `sfx_corruption_altar_vanish` | Altar verschwindet | Ausatmen | P4 |
| `sfx_corruption_dialog_open` | Altardialog öffnet sich | Einsaugen, tiefer Ton | UI |
| `sfx_corruption_pact_sealed` | Pakt geschlossen | **tiefer Akkord mit verzerrtem Chor** (Kanon), 3 s | P1 |
| `sfx_corruption_resist` | Widerstehen | warmer Akkord mit Funkenmotiv (erste drei Töne), Heilklang | P1 |
| `sfx_corruption_bloodlust_warning` | Bloodlust: 3-s-Timer läuft ab, Lebensentzug beginnt | trockenes, schnelles Pochen, solange der Entzug läuft | P1 |
| `sfx_corruption_bloodlust_frenzy_max` | Raserei erreicht 25 Stapel | kurzer, gepresster Schrei-Akkord ohne Worte | P3 |
| `sfx_corruption_shadowheart_veil_ready` | Schattenschleier geladen | leises Einatmen, dunkle Hülle | P3 |
| `sfx_corruption_shadowheart_veil_break` | Treffer negiert | dumpfes Zerplatzen (ersetzt den Treffer-Klang) | P1 |
| `sfx_corruption_madness_warning` | Madness-Ankündigung | **anschwellendes Flüstern über 2 s** (Kanon) | P1 |
| `amb_corruption_madness_phase` | Wahnphase (4 s) | Flüstern in beiden Ohren, Stereobild schwankt (bei Mono-Option nur Lautstärke) | P2 |
| `sfx_corruption_madness_end` | Wahnphase endet | Ausatmen, Stille | P3 |
| `sfx_corruption_soul_fragment_pickup` | Seelenfragment eingesammelt | kurzes, gläsernes Hauchen, Tonhöhe steigt mit Hunger-Abbau | P3 |
| `amb_corruption_hunger_high` | Hungerleiste ≥ 70 | **Magenknurren, Puls** (Kanon), Schleife | P1 |
| `sfx_corruption_hunger_full` | Hungerleiste = 100 | tiefer, gequälter Ton, einmalig | P1 |
| `sfx_corruption_hollow_crown_dash_denied` | Ausweichen noch nicht bereit | leises, metallisches Klacken (nur bei Tastendruck) | UI |
| `sfx_corruption_revenant_rise` | Wiedergänger erhebt sich | violettes Glühen: Knochenknirschen mit Hall, 2 s | P3 |
| `amb_corruption_cinder_trail` | Aschespur (Schleife beim Bewegen) | leises Glutrieseln | P4 |
| `amb_corruption_cinder_still` | Cinder Veins: Stillstand | **Zischen und Knistern** (Kanon), solange der Entzug läuft | P1 |
| `amb_corruption_abyss_gaze` | Abyss Gaze aktiv | sehr leises Ohrensausen am Rand, Höhen leicht gedämpft | P4 |
| `sfx_corruption_black_covenant_cost` | Ultimate kostet Leben | schwarze Entladung: Riss, tiefer Schlag, Ultimate-Klang wird dunkel überlagert | P2 |
| `sfx_corruption_broken_oath_slot` | Waffen-Slot gewonnen, Passiv-Slot verloren | Kette reißt, Glocke verstummt | P2 |
| `sfx_corruption_herald_approach` | Abgrundbote naht (3 s vorher) | **eigenes Leitmotiv** (Origin-Motiv, Blech und Chor), aus Richtung des Erscheinens | P0 |

---

## 6. Soundeffekte

### 6.1 ID-Schema

```
<typ>_<bereich>_<subjekt>_<ereignis>[_<variante>]
```

| Teil | Werte | Beispiel |
|---|---|---|
| `typ` | `sfx` (Effekt), `ui` (Oberfläche), `amb` (Ambiente/Schleife), `music`, `stinger` | `sfx` |
| `bereich` | `player`, `weapon`, `impact`, `spell`, `technique`, `form`, `summon`, `companion`, `status`, `resource`, `role`, `enemy`, `boss`, `telegraph`, `hazard`, `event`, `pickup`, `progression`, `corruption`, `ultimate`, `class` | `weapon` |
| `subjekt` | Kanon-ID (z. B. Waffenfamilie, Schadensart, Status, Rolle, Boss) oder konkrete Daten-ID | `twin_blades` |
| `ereignis` | `attack`, `hit`, `cast`, `apply`, `loop`, `death`, `spawn`, `windup`, … | `attack` |
| `variante` | optional: `evolved`, `dark`, `small`, `large`, `cluster` | `evolved` |

- Alle IDs sind englisch und `snake_case` (Kanon 8.1). Zusammengesetzte Kanon-IDs (`twin_blades`, `soul_mark`) bleiben unverändert erhalten; Bezeichner werden nie zerlegt, sondern immer als Ganzes nachgeschlagen.
- Referenz in Daten mit Typpräfix, z. B. `sound:sfx_weapon_sword_attack` (ID-Typ `sound`, Kanon 8.1 / 8.18-5; genaue Form: `TECHNICAL_ARCHITECTURE.md`).
- Jede Sound-ID ist **ein Klang-Patch** (8.4). Varianten sind Parameter-Variationen desselben Patches (`variants`), keine Dateien. Dateinamen und Sprite-Einträge entfallen (*entschieden – siehe DECISIONS Q16*).
- **Fallback-Kette:** konkreter Schlüssel aus den Daten (z. B. eine bestimmte Waffe) → Familien- bzw. Rollen-Schlüssel → allgemeiner Schlüssel (`sfx_impact_physical`). Fehlt alles, bleibt es still und im Entwicklungsmodus erscheint eine Warnung. Nie ein Absturz.

### 6.2 Prioritätsstufen

| Stufe | ID | Inhalt | Verhalten |
|---|---|---|---|
| P0 | `critical` | Boss-Großangriffsankündigungen, Spieler-Tod, Mitternacht, Abgrundbote naht, Leben kritisch | wird nie verworfen; verdrängt bei Bedarf niedrigere Stimmen; löst Ducking aus |
| P1 | `alert` | normale Gegner-Telegraphs, Spieler erleidet Treffer, Level-up, Elite erscheint, Ultimate bereit, Verderbnis-Warnungen | verdrängt P3/P4; leichtes Ducking |
| P2 | `player` | eigene Aktionen: Klassenfähigkeit, Ultimate, Ausweichen, Waffenangriffe, Zauber | normaler Vorrang |
| P3 | `feedback` | Treffer, Kills, Statuseffekte, Pickups | wird gebündelt (7.3) und als Erstes gekürzt |
| P4 | `ambient` | Gegner-Laute im Leerlauf, Schritte, Spot-Klänge, Verderbnis-Schichten | wird bei Platzmangel zuerst verworfen |

UI-Klänge haben einen eigenen Bus und eigene Stimmen und konkurrieren nicht mit dem Spiel.

### 6.3 Variation und Wiederholungsschutz

| Parameter | Bedeutung | Standard (Startwert) |
|---|---|---|
| `variants` | Anzahl der Parameter-Varianten des Patches (z. B. andere Filterfrequenz, Hüllkurve, Rauschanteil; bei vorgerenderten Patches je Variante ein Puffer, 8.8). Ersetzt das frühere Feld `samples`. | 3 für häufige Klänge, 1 für seltene |
| `pitch_range` | zufällige Tonhöhenänderung | ±5 % (häufige Treffer ±8 %) |
| `volume_range` | zufällige Lautstärkeänderung | ±1,5 dB |
| `no_repeat` | dieselbe Variante nicht zweimal hintereinander | an |
| `min_interval` | Mindestabstand zwischen zwei Starts derselben ID | 0,04 s (Treffer), 0,1 s (Rest) |
| `voice_limit` | maximale gleichzeitige Instanzen dieser ID | siehe Tabellen |
| `steal` | was passiert, wenn das Limit erreicht ist | `oldest` (älteste ersetzen), `quietest` (leiseste ersetzen) oder `reject` (neue verwerfen) |

Abkürzungen in den Tabellen: **Var** = Varianten/Tonhöhe, **VL** = Voice-Limit.

### 6.4 Spieler

| ID | Ereignis | Klang | Prio | Var | VL |
|---|---|---|---|---|---|
| `sfx_player_step` | Schritt (nur bei Bewegung, gedrosselt auf 3/s) | leise, pro Region andere Oberfläche (`_water` im Versunkenen Königreich) | P4 | 4 / ±6 % | 1 |
| `sfx_player_dash` | Ausweichen | kurzer Luftstoß mit warmem Funkenschweif | P2 | 3 / ±4 % | 1 |
| `sfx_player_dash_ready` | Ausweichen wieder bereit | sehr leises Glimmen (Option, Standard aus) | P3 | 1 | 1 |
| `sfx_player_hurt_small` | Treffer < 10 % max. Leben | dumpfer Schlag, Funke flackert | P1 | 3 / ±5 % | 1, `min_interval` 0,15 s |
| `sfx_player_hurt_large` | Treffer ≥ 10 % max. Leben | schwerer Schlag, kurzes Absacken der Höhen in der gesamten Mischung (0,2 s) | P1 | 2 | 1 |
| `amb_player_low_health` | Leben < 30 % | Schleife: flackernder Funke, schwerer Atem; Musik −2 dB mit Tiefpass 5 kHz. **Bewusst kein Herzschlag** (der gehört der Verderbnisstufe 3). | P0 | 1 | 1 |
| `sfx_player_heal` | Heilung (ab spürbarer Menge, gedrosselt) | warmer, aufsteigender Hauch; ab Verderbnis 2 Variante `_dark` | P3 | 2 | 1 |
| `sfx_player_invulnerable_block` | Treffer während Unverwundbarkeit | keiner (bewusst still, sonst Lärm) | – | – | – |
| `sfx_player_death` | Leben = 0 | Funke erlischt: Knistern bricht ab, tiefer Atemzug, Stille | P0 | 1 | 1 |
| `sfx_player_revive` | Wiederbelebung | Aufflammen, Schockwelle, mit `stinger_revive` | P0 | 1 | 1 |

### 6.5 Pfadressourcen und Ultimate

| ID | Ereignis | Klang | Prio | VL |
|---|---|---|---|---|
| `sfx_resource_resolve_full` | Kampfgeist erreicht 100 (Steel) | Schwertscheide, kurzer Atemstoß | P3 | 1 |
| `sfx_resource_mana_insufficient` | Zauber wartet auf Mana (Arcane) | sehr leises, gedämpftes Ploppen, höchstens alle 2 s | P4 | 1 |
| `sfx_resource_resonance_attunement` | Einklang ausgelöst (Union) | zwei Töne treffen sich zu einem reinen Intervall, Glanz | P2 | 1 |
| `sfx_resource_attunement_end` | Einklang endet | Intervall verklingt | P3 | 1 |
| `sfx_resource_spark_ready` | Funke = 100, Ultimate bereit | **vollständiges Funkenmotiv** (Celesta + Harfe), 1,5 s | P1 | 1 |
| `sfx_ultimate_spark_release` | Ultimate ausgelöst (gemeinsame Schicht aller Klassen) | Funkenmotiv als Akkord, Lichtausbruch | P2 | 1 |
| `sfx_ultimate_<class_id>_cast` | klassenspezifischer Ultimate-Klang | aus den Klassendaten (`CLASS_SYSTEM.md`); Fallback `sfx_ultimate_<path>_cast` mit `steel`, `arcane`, `union` | P2 | 1 |
| `sfx_class_ability_<class_id>` | Klassenfähigkeit | aus den Klassendaten; Fallback `sfx_class_ability_<path>_fallback` | P2 | 2 |
| `sfx_class_ability_denied` | Klassenfähigkeit nicht bereit (Taste gedrückt) | leises Klacken, höchstens alle 0,5 s | UI | 1 |

### 6.6 Waffenfamilien

Jede Familie hat einen Angriffs- (`sfx_weapon_<family>_attack`) und einen Trefferklang (`sfx_weapon_<family>_hit`). Konkrete Waffen dürfen über ihre Daten eigene Schlüssel setzen. Ab Stufe 4 und nach einer Evolution wird die Variante `_evolved` verwendet (tiefer, voller, länger; Säule A5).

**Standardwerte:** Angriff P2, 3 Varianten, ±6 %, VL 3, `steal: oldest`. Treffer P3, 3 Varianten, ±8 %, VL 4, gebündelt (7.3).

| Familie | Angriff | Treffer | Abweichung vom Standard |
|---|---|---|---|
| `sword` | heller, kurzer Luftschnitt mit Metallzischen | Schnitt in Fleisch/Rüstung | – |
| `greatsword` | tiefer, langer Schwung mit Gewicht und Nachschwingen | schwerer Spalthieb | Angriff VL 2 |
| `dagger` | sehr kurzes, hohes Zischen, leise | feiner Stich | Angriff VL 2, `min_interval` 0,06 s, −3 dB |
| `twin_blades` | Doppelschnitt (zwei Transienten im Abstand von 40 ms) | doppelter Schnitt | – |
| `axe` | grober, ungleichmäßiger Schwung; Wurf: rotierendes Surren | Spaltung, Holz und Knochen | Wurf-Schleife VL 3 |
| `spear` | gerichteter Stoß, kurzes Zischen | Durchschlag („Ratschen“) | – |
| `halberd` | zweiteilig: Schwung, dann Stoß | schwerer Schnitt mit Nachhall | Angriff VL 2 |
| `hammer` | tiefer Luftdruck | dumpfer Schlag mit Boden-Rumpeln; bei `stun` zusätzlich Klingeln | Angriff VL 2, Treffer VL 3 |
| `shield` | Schildstoß: Holz und Metall | Rammen; Blocken: metallisches Klirren (`sfx_weapon_shield_block`, P2) | – |
| `bow` | Sehnenschnalzen, kurzer Pfeilflug | Einschlag Pfeil | – |
| `crossbow` | mechanisches Klacken, schwerer Bolzen | Durchschlag, Holzsplitter | Angriff VL 2 |
| `staff` | resonanter Holz-Kristall-Ton, tiefe Entladung | Treffer über Schadensart (6.7) | – |
| `wand` | kurzes, gläsernes Pling | Treffer über Schadensart | `min_interval` 0,05 s, −3 dB |
| `arcane_focus` | summende Orbit-Schleife (`sfx_weapon_arcane_focus_loop`) oder gezielte Entladung | Treffer über Schadensart | Schleife VL 1 (Lautstärke steigt mit Anzahl) |
| `summoning_catalyst` | Beschwörungshauch | Treffer der Beschwörung über Schadensart | siehe 6.9 |
| `soul_focus` | hohles, gehauchtes Geschoss, Seelenwispern | Treffer über `soul` | – |
| `rune_blade` | Klinge plus glockenartiger Runen-Oberton | Schnitt; Rune gelegt/detoniert über Form `rune` | – |
| `blood_blade` | nasser Schnitt mit Puls; Lebenskosten-Klang `sfx_weapon_blood_blade_cost` (P3, VL 1) | Schnitt plus `blood` | – |
| `elemental_blade` | Klinge plus Elementschicht, die mit dem aktuellen Element wechselt (`fire`, `frost`, `lightning`) | Schnitt plus Elementtreffer | – |

**Physische Treffer** nutzen den Trefferklang der Familie. **Magische Waffen** nutzen den Trefferklang ihrer Schadensart (6.7). **Hybridwaffen** spielen beide Schichten, die Schulschicht −3 dB.

### 6.7 Schadensarten (Treffer-Schichten)

`sfx_impact_<damage_type>` – allgemeine Trefferschicht pro Schadensart. Standard: P3, 3 Varianten, ±8 %, VL 4, gebündelt.

| ID | Schadensart | Klang |
|---|---|---|
| `sfx_impact_physical` | `physical` | dumpfer Fleisch-/Rüstungstreffer (Fallback, wenn die Familie keinen eigenen hat) |
| `sfx_impact_fire` | `fire` | Fauchen, Aufflammen, Knistern |
| `sfx_impact_frost` | `frost` | Kristallsplittern, Knirschen |
| `sfx_impact_lightning` | `lightning` | kurzer Knall mit Zischen (ohne grelle Höhen über 10 kHz) |
| `sfx_impact_necrotic` | `necrotic` | modriger Hauch, Knochenknacken |
| `sfx_impact_blood` | `blood` | nasser Spritzer; bei „Blut aus“ (`blood_display`, *entschieden – siehe DECISIONS Q10*) trockene Variante `_muted` (dumpfer Ichor-Treffer ohne Spritzgeräusch). Gilt auch für `bleed`, Blutklingen und Blutmagie-Treffer; die Spielinformation (Treffer, Kosten) bleibt hörbar. |
| `sfx_impact_soul` | `soul` | hohles Hauchen, Glasklang |
| `sfx_impact_shadow` | `shadow` | rückwärts eingesaugter Hall |
| `sfx_impact_chaos` | `chaos` | zufällig aus einem Pool aller Elementklänge mit großer Tonhöhenspanne (±20 %), leicht verzerrt |
| `sfx_impact_corruption` | `corruption` | verzerrtes Flüstern mit tiefem Knirschen |
| `sfx_impact_radiant` | `radiant` | **warmer Glockenschlag mit Funkenglanz**; in der Tonart des Funkenmotivs gestimmt (Säule A3) |
| `sfx_impact_crit` | kritischer Treffer (Zusatzschicht) | heller, trockener „Snap“; P3, VL 2, `min_interval` 0,08 s |

### 6.8 Magieschulen, Zauber und Techniken

Ein Zauber klingt aus drei Schichten: **Schule** (Auslösen) + **Form** (6.9) + **Schadensart** (Treffer). Konkrete Zauber können eigene Schlüssel setzen (`MAGIC_SYSTEM.md`).

| ID | Schule | Klang beim Wirken | Schulressource / Besonderheit | Prio | VL |
|---|---|---|---|---|---|
| `sfx_spell_fire_cast`, `sfx_spell_frost_cast`, `sfx_spell_lightning_cast` | `elemental_magic` | je Element: Anfachen / Eishauch / Aufladen | `sfx_spell_elemental_reaction` (Reaktion zweier Elemente, P2, VL 2) | P2 | 3 |
| `sfx_spell_necromancy_cast` | `necromancy` | Knochenrasseln, Grabeshauch | `sfx_resource_corpse_consume` (Leiche verbraucht, P3, VL 2) | P2 | 3 |
| `sfx_spell_blood_magic_cast` | `blood_magic` | Aderlass: nasser Puls | `sfx_resource_blood_cost` (Leben als Kosten, P3, VL 1, `min_interval` 0,3 s) | P2 | 3 |
| `sfx_spell_soul_magic_cast` | `soul_magic` | Seelenwispern, gläserner Chor | `sfx_resource_soul_gain` (P3, VL 2, Tonhöhe steigt mit Seelenzahl 0–20), `sfx_resource_soul_release` (Entladung, P2) | P2 | 3 |
| `sfx_spell_chaos_magic_cast` | `chaos_magic` | instabil: zufällige Tonhöhe und Klangfarbe | `sfx_spell_chaos_misfire` (Fehlschlag mit Nebenwirkung, P2, VL 1) | P2 | 3 |
| `sfx_spell_shadow_magic_cast` | `shadow_magic` | Einsaugen, Flüstern | `sfx_spell_shadow_stealth_enter`, `_exit` (P2, VL 1) | P2 | 3 |
| `sfx_spell_corruption_magic_cast` | `corruption_magic` | tiefes Reißen, verzerrter Chor | `sfx_resource_corruption_temporary_rise` (5.1) | P2 | 3 |
| `sfx_technique_generic` | Techniken (ohne Schule) | physischer Kraftakt, Atemstoß; Paladin-Techniken mit `radiant` erhalten die Funkenglocke als Zusatzschicht | – | P2 | 3 |

Automatische Zauber, die sehr häufig auslösen, verwenden −3 dB und `min_interval` 0,1 s.

### 6.9 Formen, Beschwörungen und Gefährten

| ID | Form (Kanon 8.11) | Klang | Prio | VL |
|---|---|---|---|---|
| `sfx_form_projectile_launch` | `projectile` | kurzer Abschuss (nur, wenn Waffe/Zauber keinen eigenen Klang hat) | P2 | 3 |
| `sfx_form_aoe_burst` | `aoe` | Druckwelle, tief | P2 | 2 |
| `amb_form_aura_loop` | `aura` | leise Schleife, Lautstärke nach Anzahl der Auren | P4 | 2 |
| `sfx_form_chain_jump` | `chain` | Springen von Ziel zu Ziel, steigende Tonhöhe je Sprung | P3 | 3 |
| `amb_form_beam_loop` | `beam` | anhaltender Strahl | P2 | 2 |
| `sfx_form_cone_burst` | `cone` | gerichteter Stoß | P2 | 2 |
| `amb_form_orbit_loop` | `orbit` | rotierendes Surren, Tempo folgt der Umlaufgeschwindigkeit | P4 | 1 |
| `amb_form_zone_loop` | `zone` | Flächenschleife, leiser bei vielen Zonen | P4 | 2 |
| `sfx_form_trap_arm`, `sfx_form_trap_trigger` | `trap` | Scharfmachen (leise) / Auslösen | P3 / P2 | 2 / 3 |
| `sfx_form_rune_place`, `sfx_form_rune_detonate` | `rune` | Runen-Glockenton / Detonation | P3 / P2 | 2 / 3 |
| `sfx_form_dash_effect` | `dash_effect` | Zusatzschicht zum Ausweichen | P2 | 1 |
| – | `dot` | keine Tick-Klänge an Gegnern (siehe 6.10) | – | – |
| – | `melee` | über Waffenfamilie | – | – |
| `sfx_summon_spawn`, `sfx_summon_expire` | Beschwörung (`summon`) | Erscheinen / Zerfallen; Necromancer-Untote: `sfx_summon_rise` | P3 | 2 |
| `sfx_summon_attack` | Angriff einer Beschwörung | leise, eigene Klangfarbe pro Schule | P3 | 3 |
| `sfx_companion_<companion_id>_attack`, `_hurt` | Gefährte (`companion`) | z. B. Biss und Knurren des Jagdhunds; keine magische Klangfarbe | P3 | 2 |

### 6.10 Statuseffekte

**Grundregel gegen Lärm:** Statuseffekte erzeugen **keine** Tick-Klänge an Gegnern. Ein Anwendungsklang erklingt nur
- wenn der Status **den Spieler** trifft,
- bei der **ersten** Anwendung auf ein `elite`, `miniboss` oder `boss`,
- oder bei besonderen Auslösern (Zerspringen, Überspringen, Maximalstapel).

Standard: P3, 2 Varianten, VL 2, `min_interval` 0,15 s.

| ID | Status | Klang beim Anwenden | Besondere Klänge | Am Spieler |
|---|---|---|---|---|
| `sfx_status_bleed_apply` | `bleed` | nasses Tropfen | – | leises Tropfen alle 0,5 s (Tick), VL 1 |
| `sfx_status_burn_apply` | `burn` | Aufflammen | – | Schleife `amb_status_burn_player` (Knistern) |
| `sfx_status_chill_apply` | `chill` | Frosthauch | – | Eisknistern, wird mit Stapeln dichter |
| `sfx_status_freeze_apply` | `freeze` | Einfrieren mit Knirschen | `sfx_status_freeze_shatter` (Tod eines erstarrten Gegners, VL 3) | – (Spieler erstarrt nie) |
| `sfx_status_shock_apply` | `shock` | Zischen | `sfx_status_shock_jump` (Überspringen beim Tod, VL 2) | – |
| `sfx_status_stun_apply` | `stun` | kurzes Klingeln | Boss: `sfx_boss_stagger_break` (6.12) | – |
| `sfx_status_slow_apply` | `slow` | zähes Dröhnen | – | dumpfer Hinweisklang, einmalig |
| `sfx_status_weaken_apply` | `weaken` | dumpfes Absacken | – | – |
| `sfx_status_armor_break_apply` | `armor_break` | Metallknacken | `sfx_status_armor_break_full` (5 Stapel) | – |
| `sfx_status_mark_apply` | `mark` | heller Zielton | – | – |
| `sfx_status_rot_apply` | `rot` | modriges Blubbern | – | gedämpfter Heil-Fehlklang bei Heilung |
| `sfx_status_curse_apply` | `curse` | tiefes Murmeln | – | Murmeln am Rand, einmalig |
| `sfx_status_fear_apply` | `fear` | geisterhaftes, kurzes Aufheulen | – | – (Spieler nie in Furcht) |
| `sfx_status_soul_mark_apply` | `soul_mark` | Hauch mit Glas | Kill mit Seelenmal → `sfx_resource_soul_gain` | – |
| `sfx_status_taint_apply` | `taint` | verzerrtes Flüstern | `sfx_status_taint_jump` (Überspringen, VL 2) | – |

### 6.11 Gegnerrollen, Regionsereignisse und Gefahren

**Rollen-Standards** (`sfx_role_<role>_<event>`). Konkrete Gegner setzen eigene Schlüssel über ihre Daten (`sfx_enemy_<enemy_id>_<event>`, `ENEMY_BOSS_DESIGN.md`); fehlen sie, gilt der Rollen-Standard.

| Rolle | Ereignisse und Klang | Prio | VL |
|---|---|---|---|
| `swarm` | `death`: kurzer, dünner Zerfall (gebündelt, 7.3); `idle`: leises Zischeln/Krabbeln, höchstens 2 auf dem Bildschirm; **kein** eigener Angriffsklang (Kontakt hört man am Spieler) | P3 / P4 | 4 / 2 |
| `brute` | `step`: schwerer Schritt (nur der nächste Brute); `windup`: Telegraph-Klang (6.12); `attack`: Schlag; `death`: schwerer Fall | P4 / P1 / P3 / P3 | 1 / 2 / 2 / 3 |
| `ranged` | `windup`: Aufladen; `fire`: Abschuss; `projectile_loop`: nur bei langsamen, großen Geschossen | P1 / P3 / P4 | 3 / 3 / 2 |
| `charger` | `windup`: Schnauben und Scharren (eindeutig anders als `brute`); `charge`: anrollendes Trampeln; `impact` | P1 / P2 / P3 | 2 / 2 / 2 |
| `support` | `cast`: Stärkungs- oder Heilpuls (Gegner-Klangfarbe, kalt); `death` | P3 | 2 |
| `elite` | `spawn`: `stinger_elite_spawn` + räumlicher Ruf; `aura_loop`: bedrohliches Brummen; `windup`: Telegraph; `death`: großer Zerfall + Truhe | P1 / P4 / P1 / P1 | 1 / 2 / 2 / 2 |
| `miniboss` | `spawn`: Stinger + Ruf; `windup`: Telegraph (große Angriffe als `major`); `death`: großer Zerfall mit Nachhall | P1 / P1–P0 / P1 | 1 |
| `boss` | siehe 6.12 | – | – |
| `abyss_herald` | `approach`: `sfx_corruption_herald_approach` (P0, 3 s vorher, gerichtet); `presence_loop`: tiefer Chor; `windup`: Telegraph; `death`: Riss, Stille | P0 / P1 / P1 / P1 | 1 |
| `revenant` | `rise`: `sfx_corruption_revenant_rise`; `death`: Rollenklang des Originals mit violettem Hall (`_revenant`-Variante über Filter und Hall, kein eigener Patch nötig) | P3 | 2 |

**Regionsereignisse** (`sfx_event_<region_id>_<event>`):

| Region | Ereignis | Start | Schleife während des Ereignisses | Ende |
|---|---|---|---|---|
| `lost_forest` | Nebelwand | `stinger_region_event_lost_forest` (tiefer Chor, Wind schwillt an) | `amb_event_lost_forest_fog_wall` (Wind, der sich zusammenzieht; wird lauter, je enger der Ring) | Windstoß verebbt |
| `sunken_kingdom` | Flut | Glockenschlag unter Wasser, anschwellendes Rauschen (2 s Vorwarnung, P1) | `amb_event_sunken_kingdom_flood` | Wasser läuft ab |
| `bloodlands` | Blutmond | tiefer Hornruf, Trommelschlag | `amb_event_bloodlands_blood_moon` (fernes Kampfgeschrei, verstärkte Trommeln in der Musik) | Hornruf verklingt |
| `eternal_ash` | Glutsturm | Grollen, Himmel reißt auf | pro Aschesäule ein Telegraph (`sfx_telegraph_zone`, P1, VL 4) und ein Einschlag | Grollen verebbt |
| `damnation` | Totenglocke | großer, gesprungener Glockenschlag | `amb_event_damnation_death_knell` (Glocke alle 4 s, Gegner-Laute schneller) | letzter Glockenschlag |
| `abyss` | Riss | Reißen des Bildschirms: Riss-Klang, Sog | `amb_event_abyss_rift` pro Zone mit Richtung (Anziehung hörbar als Panning) | Zuschnappen |

**Weitere Spielwelt-Ereignisse:** `sfx_event_horde_ring` (Einkesselung 3:45, P1), `sfx_event_arena_close` (Runenring schließt sich, P1), `sfx_event_arena_wall_touch` (Spieler berührt den Arenarand, P3, VL 1).

### 6.12 Bosse und Angriffsankündigungen (Telegraphs)

#### 6.12.1 Telegraph-Klangsprache

Alle Angriffsankündigungen folgen **einer** gemeinsamen, sofort erkennbaren Klangsprache. Der Spieler lernt sie beim Bone King und erkennt sie bei jedem späteren Boss wieder.

1. **Beginn = Ankündigung:** Der Klang startet exakt mit der visuellen Ankündigung.
2. **Steigende Spannung:** Tonhöhe und Filter steigen über die **ganze** Ankündigungsdauer an. Die Dauer kommt aus den Gegnerdaten; der Klang wird per Parameter-Automatisierung auf jede Dauer gestreckt. Telegraph-Patches werden deshalb immer **live** synthetisiert (`render: 'live'`, 8.3), nie vorgerendert.
3. **Zündmoment:** 0,2 s vor dem Auslösen ein kurzer, trockener „Tick“ (bei allen Telegraphs gleich). Danach folgt der Angriff.
4. **Boss-Klangfarbe:** Über dem gemeinsamen Grundklang liegt eine Schicht in der Klangfarbe des Bosses (z. B. Knochenrasseln beim Bone King).
5. **Richtung:** Telegraphs werden nach Position gepannt. Telegraphs außerhalb des Bildschirms werden **nicht** gekürzt, sondern am Bildschirmrand verortet und haben ein visuelles Randsymbol (Abschnitt 9).

| ID | Verwendung | Mindestdauer (Kanon 9.5) | Prio | VL |
|---|---|---|---|---|
| `sfx_telegraph_minor` | Angriffe normaler Gegner (`brute`, `ranged`, `charger`, `elite`) | 0,6 s | P1 | 4 (gebündelt nach Typ) |
| `sfx_telegraph_major` | Boss-Großangriffe | 1,0 s | **P0** | 2 |
| `sfx_telegraph_zone` | Bodenmarkierung (Fläche, Säule, Urteil) | laut Daten | P1 | 4 |
| `sfx_telegraph_volley` | Projektilsalve | laut Daten | P1 | 2 |
| `sfx_telegraph_tick` | Zündmoment (gemeinsam) | 0,2 s vor Auslösen | wie Eltern-Telegraph | 4 |

Konkurrieren viele `minor`-Telegraphs, spielt höchstens einer pro Gegnertyp und je 0,25 s (die Optik zeigt alle).

#### 6.12.2 Bossklänge

Gemeinsame Ereignisse pro Boss (`sfx_boss_<boss_id>_<event>`): `intro` (Auftritt, P0), `hurt_heavy` (größerer Treffer, gedrosselt auf 1/s, P3), `phase` (Phasenwechsel-Schrei, P0), `stagger_break` (Stagger-Leiste gebrochen, P1), `enrage` (Mitternacht, P0), `death` (P0), `echo_attack` (zusätzliche Angriffsvariante unter Abgrundecho, P0). Dazu die mechanikspezifischen Klänge, deren endgültige Liste aus `ENEMY_BOSS_DESIGN.md` folgt:

| Boss | Klangfarbe der Telegraph-Schicht | Mechanikklänge (Richtung, Kanon 5) |
|---|---|---|
| `bone_king` | Knochenrasseln, Grabglocke | `bone_wave` (Knochenwelle, rollendes Klappern), `summon_skeletons` (Aufbrechen der Erde), `crown_slam` |
| `fallen_queen` | gefilterte Frauenstimme, Wasser | `tide_wave` (Gezeitenwelle, aufsteigendes Rauschen), `flood_zone`, `melee_shift` (Wechsel in den Nahkampf, Rauschen bricht ab) |
| `blood_judge` | Richterhammer auf Holz | `verdict_mark` (markierte Zone, Hammerschlag pro Markierung), `penalty` (Strafe für Stillstehen: scharfer Doppelschlag, P0), `blood_stake` (Pfahl bricht aus dem Boden) |
| `devourer` | Schlucken, Mahlen, Schmiedefeuer | `devour` (verschlingt Gegner/Pickups, gedrosselt), `pull_loop` (Sog, Lautstärke nach Zugkraft), `growth` (Wachsen, tiefer werdend), `hazard_ground` |
| `silent_choir` | Stimmgabel-Ton, abgerissener Chorakkord | `beat_warning` (Ankündigungston vor jedem Schlag, im Bosstakt), `silent_strike` (Einschlag = plötzliche Stille im Chor + trockener Schlag), `body_shift` (Wechsel zwischen Körpern, räumlich) |
| `the_origin` | Subbass, Origin-Motiv | `void_rift`, `gravity_shift`, sowie verzerrte Varianten der Mechanikklänge der fünf anderen Bosse (Tonhöhe −5 Halbtöne, Rückwärtshall) |

### 6.13 Pickups

| ID | Pickup (Kanon 8.10) | Klang | Prio | Var | VL |
|---|---|---|---|---|---|
| `sfx_pickup_essence_small` / `_medium` / `_large` | `essence_orb` | **Funkenleiter:** Glasige Töne aus der Tonleiter des Funkenmotivs. Innerhalb von 0,3 s steigt jeder weitere Pickup um einen Leiterton (max. 8 Stufen, dann von vorn). Größere Kugeln klingen tiefer und voller. | P3 | Leiter statt Zufall | 3 (klein), 2 (mittel/groß) |
| `sfx_pickup_lightshard` | `lightshard` | heller Kristallklang mit warmem Nachglanz | P3 | 2 / ±3 % | 2 |
| `sfx_pickup_heal_vial` | `heal_vial` | Glas, dann warmer Heilhauch; ab Verderbnis 2 `_dark` | P2 | 1 | 1 |
| `sfx_pickup_spark_lure` | `spark_lure` | anschwellender Sog, alle Pickups ziehen zum Spieler; die Einsammelklänge werden zu `sfx_pickup_essence_cluster` gebündelt | P2 | 1 | 1 |
| `sfx_pickup_essence_cluster` | Bündel bei Massen-Einsammeln | glitzernde Kaskade, Länge nach Menge (0,5–2 s) | P3 | 2 | 1 |
| `sfx_pickup_chest_drop` | `chest` erscheint | schwerer Aufprall mit hellem Klingen | P2 | 1 | 1 |
| `sfx_pickup_chest_open_elite` / `_relic` / `_corrupted` | `chest` öffnen | Holz und Schloss; Relikt mit Glockenglanz; verderbt mit Flüstern | P2 | 1 | 1 |
| `sfx_pickup_soul_fragment` | Seelenfragment (Soul Hunger) | siehe `sfx_corruption_soul_fragment_pickup` | – | – | – |

### 6.14 Level-up und Progression im Run

| ID | Ereignis | Klang | Prio |
|---|---|---|---|
| `sfx_progression_level_up` | Level-up | Funkenmotiv (erste drei Töne), Aufflammen; Variante je Verderbnisstufe (warm → `_dark` → `_black`) | P1 |
| `ui_upgrade_choice_open` | Auswahl öffnet sich | Pergament und Glimmen | UI |
| `ui_upgrade_hover` | Option markiert | leises Klicken, Tonhöhe je Seltenheit | UI |
| `ui_upgrade_select_common` / `_rare` / `_epic` / `_legendary` / `_corrupted` | Option gewählt | aufsteigend prächtiger; `legendary` mit vollem Funkenmotiv; `corrupted` mit verzerrtem Chor. Seltenheit nur bei Passiven und Relikten (`PROGRESSION_SYSTEM.md` 2.5.7); Waffen- und Fähigkeitsstufen haben keine sichtbare Seltenheit (*DECISIONS Q14*) und nutzen `_common` bzw. bei Evolution `sfx_progression_evolution_acquired`. | UI |
| `ui_upgrade_reroll` / `_banish` / `_skip` | Auswahlhilfen | Karten mischen / Verbrennen / Weglegen | UI |
| `sfx_progression_evolution_ready` | Evolution verfügbar (garantierte Option) | Glockenschlag mit aufsteigendem Glanz | P1 |
| `sfx_progression_evolution_acquired` | Evolution gewählt | Verwandlung: Klang der Waffe wird tiefer und voller (Übergang zu `_evolved`) | P1 |
| `sfx_progression_specialization` | Spezialisierung gewählt | mit `stinger_specialization` | P1 |
| `sfx_progression_relic_acquired` | Relikt erhalten | dunkle Glocke, Funkenglanz | P1 |
| `sfx_progression_replacement_reward` | Ersatzbelohnung (Heilung oder Lichtscherben) | wie Heilphiole bzw. Lichtscherbe | P2 |

### 6.15 UI (React-Oberfläche)

UI-Klänge sind kurz (≤ 0,4 s), trocken, leise (Spitze −9 dBFS) und klanglich aus der Funke-Familie (Glut, Glas, Pergament, Holz). Sie verwenden den Bus `ui`, VL 2 pro ID, `min_interval` 0,05 s.

| ID | Ereignis |
|---|---|
| `ui_hover` | Element markiert (Maus oder Tastatur) |
| `ui_confirm` | bestätigen |
| `ui_back` | zurück / abbrechen |
| `ui_tab_switch` | Reiter wechseln |
| `ui_toggle_on` / `ui_toggle_off` | Schalter |
| `ui_slider_tick` | Schieberegler (Lautstärkeregler spielen eine Vorschau ihres Busses) |
| `ui_denied` | nicht möglich (zu wenig Währung, gesperrt) |
| `ui_purchase` | Lichtscherben ausgegeben (permanente Verbesserung) |
| `ui_unlock` | Klasse, Waffe, Relikt usw. freigeschaltet |
| `ui_achievement` | Achievement erreicht |
| `ui_pause_open` / `ui_pause_close` | Pausenmenü |
| `ui_build_overview_open` | Build-Übersicht (Tab) |
| `ui_notification` | allgemeiner Hinweis |
| `ui_run_start` | Run bestätigt (geht in `stinger_run_start` über) |
| `ui_title_ignite` | Titelbildschirm: erste Interaktion, der Funke entzündet sich (entsperrt zugleich das Audio, 8.7) |
| `stinger_crown_restored` | Krone eingesetzt, eine Flamme im Refugium entzündet sich neu (großer Moment, Musik-Bus) |

---

## 7. Mixing

### 7.1 Bus-Struktur

```
master  (Benutzerregler, Limiter, Mono-Option)
├── music      (Benutzerregler)  – Regionsschichten, Bossmusik, Stinger, Menümusik
├── sfx        (Benutzerregler)
│   ├── alerts    – P0/P1: Telegraphs, Spielertreffer, Warnungen
│   ├── player    – P2: eigene Aktionen
│   ├── world     – P3/P4: Treffer, Kills, Gegner, Pickups
├── ambience   (Benutzerregler)
│   ├── region    – Grundbett, Spots, Umgebungsmechanik, Regionsereignis-Schleifen
│   └── corruption – Verderbnis-Schichten
└── ui         (Benutzerregler)
```

| Bus | Standard-Regler (Startwert) | Interner Grundpegel |
|---|---|---|
| `master` | 80 % | 0 dB |
| `music` | 70 % | −4 dB |
| `sfx` | 80 % | 0 dB (`alerts` +2 dB, `player` 0 dB, `world` −3 dB) |
| `ambience` | 70 % | −8 dB (`corruption` −2 dB relativ) |
| `ui` | 70 % | −6 dB |

- **Reglerkurve:** Regler 0–100 % werden logarithmisch umgesetzt (0 % = stumm, sonst −40 dB bis 0 dB). So wirkt die Mitte des Reglers auch hörbar wie „halb so laut“.
- Alle Werte werden gespeichert und wirken sofort (Skill `game-accessibility`).
- Zusätzlich gibt es **Stumm** (Taste **M**, *entschieden – siehe DECISIONS Z5*; Tastenbelegung in `UI_UX_GUIDELINES.md`) und **Ton im Hintergrund** (Standard aus: Tab nicht sichtbar → alles stumm).
- **Stumm spart CPU:** Stumm schaltet den Master in 0,05 s auf 0. Bleibt der Ton länger als 2 s stumm (oder ist der Tab im Hintergrund), hält der AudioDirector den Sequencer an und versetzt den `AudioContext` in `suspend()`. Beim Aufheben: `resume()`, Musik setzt am nächsten Taktbeginn wieder ein (taktgekoppelt: am nächsten `boss_beat`/`region_beat` mit Schlag 1). Die Spiellogik bemerkt davon nichts.

### 7.2 Prioritäten und Ducking

| Auslöser | Abgesenkt wird | Absenkung | Einschwingen / Ausklingen |
|---|---|---|---|
| P0 (`critical`) | `music`, `world`, `player`, `ambience` | −6 dB / −6 dB / −3 dB / −8 dB | 0,03 s / 0,4 s |
| P1 Spielertreffer, Telegraph | `world`, `ambience.corruption` | −3 dB / −6 dB | 0,03 s / 0,25 s |
| Stinger | `music` (laufende Schichten) | −4 dB | 0,1 s / 1,0 s |
| Ultimate (Spieler) | `world` | −4 dB | 0,05 s / 0,8 s |
| Level-up / Dialog | siehe 3.7 | – | – |
| Leben < 30 % | `music` | −2 dB, Tiefpass 5 kHz | 0,5 s / 1,0 s |

- Ducking wird über Lautstärkerampen der Bus-Knoten umgesetzt (keine Kompressor-Seitenkette nötig).
- Mehrere gleichzeitige Ducking-Quellen addieren sich **nicht**; es gilt die stärkste Absenkung pro Bus.
- Option **„Warnsignale hervorheben“**: `alerts` +3 dB, Ducking durch P0/P1 zusätzlich −3 dB.

### 7.3 Verhalten bei maximaler Gegnerdichte

Zielszenario: 300 aktive Gegner (Kanon 2.2), Minute 8, Flächenbuild, Verderbnisstufe 4.

1. **Globales Stimmenbudget (Startwert):** höchstens **40 gleichzeitige SFX-Stimmen** (ohne Musik, Ambiente, UI), davon höchstens **12 live synthetisiert** (Telegraphs, parametrische Schleifen; 8.3). Reserviert: 4 für P0, 6 für P1. Ist das Budget voll, verdrängt ein neuer Klang die älteste Stimme der niedrigsten Priorität; gibt es keine niedrigere, wird der neue Klang verworfen (P0 verdrängt immer). Verdrängte Stimmen werden in 15 ms ausgeblendet (kein Knacken). Die Limits für Musik und Ambiente stehen in 8.9.
2. **Starts pro Frame:** höchstens **12** neue SFX-Stimmen pro Frame; der Rest wird nach Priorität verworfen (P3/P4 zuerst). Das schützt Leistung (jeder Start erzeugt Web-Audio-Quellknoten, 8.10) und Ohr.
3. **Bündelung (Aggregation):** Treffer- und Kill-Ereignisse derselben ID werden in Fenstern von **50 ms** gesammelt und als **eine** Stimme abgespielt:
   ```
   gain = base_gain * min(1.0, 0.55 + 0.15 * log2(n))      n = Ereignisse im Fenster
   ```
   Ab `n ≥ 8` wird die Variante `_cluster` gewählt (dichter, breiter Klang statt vieler Einzelklänge). Die Stereoposition ist der Schwerpunkt der Ereignisse.
4. **Kill-Kaskade:** Bei mehr als **15 Kills/s** ersetzt `sfx_role_swarm_death_cluster` alle Einzel-Kill-Klänge von `swarm`.
5. **Bildschirmgrenze:** P3/P4-Klänge außerhalb von 1,2 × Bildschirmbreite werden nicht gestartet. P0/P1 werden nie aus diesem Grund verworfen.
6. **Lautstärke nach Entfernung:** innerhalb des Bildschirms 0 bis −6 dB zum Rand hin; Panning nach horizontaler Position (max. 70 % zur Seite, nie ganz einseitig).
7. **Gegner-Leerlauflaute:** insgesamt höchstens 2 gleichzeitig, gewählt aus den nächsten Gegnern.
8. **Limiter als letzte Absicherung**, nicht als Mittel: Der Master-Limiter (7.4) soll im Zielszenario höchstens 3 dB Pegelreduktion erreichen. Mehr bedeutet einen Mischfehler, der in den Daten behoben wird.

### 7.4 Lautheitsziel

| Größe | Ziel (Startwert) |
|---|---|
| Gesamtmischung, Run-Mitschnitt 10 Min., Standardregler | **−16 LUFS** integriert (±1 LU) |
| Spitzenpegel Master | ≤ **−1 dBTP** |
| Master-Limiter | Schwelle −3 dBFS, Verhältnis 20:1, Einschwingen 3 ms, Ausklingen 250 ms (Web Audio `DynamicsCompressorNode`; kein echter Brickwall, daher zusätzliche Reserve) |
| Musik (alle Schichten zusammen, Stufe 3) | Musik-Bus vor dem Benutzerregler ca. −18 LUFS integriert, Spitzen ≤ −1 dBTP (eingestellt über `gain_db` der Instrumente und Schichten in den Musik-Daten) |
| Ambiente-Grundbett | −30 LUFS integriert |
| SFX-Patches | jeder Patch für sich auf Spitze ca. −3 dBFS ausgelegt (Prüfung beim Vorrendern, 8.8); die Lautheit im Spiel kommt aus `volume_db` im Patch |
| UI | Spitze −9 dBFS |
| Lautheitsabstand | Musik im Kampf etwa 6 LU unter den Spitzen der Spieler-SFX; Warnsignale (P0) mindestens 6 dB über dem `world`-Bus |

Gemessen wird mit einem LUFS-Messgerät an einem Mitschnitt des Browser-Ausgangs (Testfall in Abschnitt 12). Weil es keine gemasterten Dateien gibt, gilt die Lautheit erst in der laufenden Mischung als geprüft. Hilfsmittel: ein Entwicklungs-Werkzeug im Repository rendert Patches und Musikausschnitte per `OfflineAudioContext` und misst Spitze und RMS (keine neue Abhängigkeit, Vorschlag).

---

## 8. Technische Umsetzung

### 8.1 Architektur (Vorschlag, Abstimmung mit `TECHNICAL_ARCHITECTURE.md`)

- **`AudioDirector`** (Modul im Audiobereich, Besitzer audio-designer): einziger Ort, der Klänge startet. Er abonniert Events vom Event-Bus und setzt sie in Klänge um. Spiellogik, Gegner, Waffen und React-UI rufen **nie** direkt Audio auf (CLAUDE.md: Kommunikation nur über den Event-Bus).
- **`AudioManifest`** (Daten): pro Sound-ID Datei oder Sprite-Eintrag, Bus, Priorität, `volume_db`, Variation, `voice_limit`, `steal`, `min_interval`, Schleife (`loop`, `loop_start`, `loop_end`), räumlich ja/nein, Bündelung ja/nein, `caption_key`, `visual_cue`.
- **Sound-Schlüssel in fremden Daten:** Waffen, Zauber, Gegner, Bosse, Klassen und Verderbnis-Verbesserungen tragen nur Schlüssel (z. B. `sfx_attack`, `sfx_hit`, `sfx_cast`, `sfx_death`) – keine Lautstärken oder Dateipfade. Diese stehen ausschließlich im Manifest.
- **Musiksteuerung:** `MusicController` (Teil des AudioDirectors) hält den Takt (Musikuhr auf Basis von `AudioContext.currentTime`), schaltet Schichten zu Taktgrenzen und berechnet die Intensität (3.5).
- **Testbarkeit:** Intensitätsberechnung, Prioritäts- und Stimmenverwaltung, Bündelung und Fallback-Kette sind reine Logik ohne Web-Audio-Abhängigkeit und werden mit Unit-Tests geprüft (Abschnitt 12).

### 8.2 Web Audio API und Phaser Sound

| Aufgabe | Umsetzung |
|---|---|
| Laden und Dekodieren | Phaser-Loader (`load.audio`, `load.audioSprite`); für vorab geholte Bossmusik `WebAudioSoundManager.decodeAudio` mit selbst geladenem `ArrayBuffer` (8.6) |
| Abspielen | Phaser `WebAudioSoundManager`; pro Sound-ID ein Pool vorab erzeugter Sound-Instanzen in Größe des `voice_limit` (keine Instanz-Erzeugung im Spielverlauf) |
| Busse | eigene `GainNode`s pro Bus; Sound-Instanzen werden an ihren Bus statt an den Phaser-Master angeschlossen (**zu prüfen:** Zugriff auf die internen Knoten der Phaser-Sound-Instanz; Alternative: eigene schlanke Abspielschicht direkt auf Web Audio mit Phasers dekodierten Puffern aus dem Cache) |
| Panning | `pan` der Phaser-Sounds (`StereoPannerNode`) |
| Filter, Verstimmung | `BiquadFilterNode` pro Bus (Tiefpass für Pause, Dialoge, Verderbnis, wenig Leben); `detune` der Quellen |
| Limiter | `DynamicsCompressorNode` vor dem Ausgang |
| Telegraph-Rampen | `AudioParam`-Automatisierung (`linearRampToValueAtTime`) auf Tonhöhe und Filter, gestreckt auf die Ankündigungsdauer |
| Menümusik (Stream) | `HTMLAudioElement` → `MediaElementAudioSourceNode` → Bus `music`; außerhalb des Phaser-Soundmanagers |
| Abtastrate | `AudioContext` mit 44,1 kHz anfordern und Phaser per Spielkonfiguration übergeben (spart gegenüber 48 kHz etwa 8 % Speicher, Abschnitt 8.7) |

### 8.3 Formate und Browser-Kompatibilität

Zielbrowser: aktuelle Chrome, Edge, Firefox; Safari nur ohne Mehraufwand (Kanon 2.2).

| Format | Rolle | Begründung |
|---|---|---|
| **OGG (Vorbis)** | Primärformat für alles | in Chrome, Edge und Firefox unterstützt, gute Qualität pro Byte, sauberere Schleifen als MP3 |
| **M4A (AAC)** | Fallback, vor allem für Safari | breite Unterstützung |
| MP3 | nicht verwendet | Encoder-Lücken am Dateianfang stören Schleifen; kein Vorteil gegenüber AAC |
| WAV | nur Arbeitsdateien, nie ausgeliefert | zu groß |

- Der Phaser-Loader erhält beide URLs (`[ogg, m4a]`) und wählt die erste unterstützte.
- **Qualität (Startwerte):** Musik Vorbis q5 Stereo (ca. 160 kbit/s), Schichten in Mono q4; SFX Mono q4 (ca. 64–80 kbit/s); Ambiente Mono q3. AAC entsprechend 128 / 96 / 64 kbit/s.
- **Schleifen:** Schleifenpunkte stehen in Sekunden im Manifest (`loop_start`, `loop_end`) und werden über Web-Audio-Pufferschleifen umgesetzt. So stören Encoder-Vor- und Nachlauf nicht. Alle Schichten einer Region werden aus demselben Projekt mit identischer Länge exportiert.
- **Arbeitsdateien:** 48 kHz / 24 bit WAV im Quellordner, getrennt vom ausgelieferten Ordner (Pfade: `TECHNICAL_ARCHITECTURE.md`; Vorschlag: Quellen außerhalb von `public/`).

### 8.4 Audio-Sprites

Viele kurze Effekte werden zu wenigen Sprite-Dateien zusammengefasst (weniger Anfragen, ein Dekodiervorgang):

| Sprite | Inhalt | Geschätzte Länge (Mono) |
|---|---|---|
| `sprite_ui` | alle `ui_*` | 10 s |
| `sprite_core` | Spieler, Pickups, Level-up, Ressourcen, Telegraph-Grundklänge, Schadensarten, Statuseffekte, Formen, Verderbnis-Ereignisse | 50 s |
| `sprite_path_steel` / `_arcane` / `_union` | Waffenfamilien, Schulen und Techniken, die dem Pfad erlaubt sind (Kanon 8.2, 8.14) | je 60–70 s |
| `sprite_region_<region_id>` | Gegner, Miniboss, Umgebungsmechanik, Regionsereignis | 50 s |
| `sprite_boss_<boss_id>` | Bossklänge | 20 s |

- 50 ms Stille zwischen Einträgen, damit Encoder-Überhänge nicht in den Nachbarklang laufen.
- Format der Sprite-Beschreibung: Phaser-kompatibles JSON. Das Werkzeug zum Erzeugen der Sprites wäre eine **neue Entwicklungsabhängigkeit** und braucht die Freigabe des Projektinhabers (Offene Frage AF4).
- Musik, Ambiente-Betten und Stinger sind **keine** Sprites (eigene Dateien, eigene Schleifen).

### 8.5 Autoplay-Regel

- Browser erlauben Ton erst nach einer Benutzerinteraktion. Der `AudioContext` startet „suspended“.
- Der **Titelbildschirm** verlangt ohnehin eine Interaktion („Taste drücken oder klicken“). Diese entsperrt den Ton; als Belohnung entzündet sich der Funke hörbar (`ui_title_ignite`), danach startet `music_main_theme`.
- Bis zur Entsperrung werden keine Klänge gestartet und keine Fehler geworfen. Ereignisse in dieser Zeit werden verworfen (Musik wird nachgeholt, SFX nicht).
- Wird der Kontext später erneut angehalten (z. B. Browser-Energiesparen), zeigt die Oberfläche einen kleinen Hinweis „Ton pausiert – klicken zum Fortsetzen“ (Umsetzung UI).
- **Tab im Hintergrund:** Ton aus (Option „Ton im Hintergrund“), Spiel pausiert laut Gameplay-Regeln.

### 8.6 Lazy Loading und Ladeplan

| Zeitpunkt | Laden | Freigeben |
|---|---|---|
| Start der App | `sprite_ui`; `music_main_theme` als Stream | – |
| Refugium | `music_sanctum` (Grundschicht + Flammenschichten), Refugium-Ambiente | – |
| Ladebildschirm vor dem Run | `sprite_core`, `sprite_path_<path>`, `sprite_region_<region_id>`, `music_<region_id>_l0`–`l3`, Guardian-Variante, Ambiente der Region, Verderbnis-Schichten (nur wenn Verderbnis freigeschaltet), allgemeine Stinger | Refugium-Musikschichten |
| Run ab 6:00 (Regionsereignis) | Bossmusik und `sprite_boss_<boss_id>` werden **nur heruntergeladen** (komprimiert, kein Dekodieren) | – |
| Vorbote (8:15) | Regionsmusik blendet aus → Regionsschichten freigeben → Bossmusik und Boss-Sprite dekodieren (typisch < 1 s) | `music_<region_id>_*` |
| Verderbnisstufe 3 erreicht | `music_<region_id>_corrupted` laden und dekodieren | – |
| Rückkehr ins Refugium | – | alle Run-Assets |

- **Fallback:** Ist die Bossmusik beim Schließen der Arena noch nicht dekodiert, laufen `stinger_herald_of_boss` und ein Ambiente-Drone weiter, bis sie bereit ist. Es wird nie auf Audio gewartet.
- Dekodieren nur in Ladebildschirmen, Dialogpausen oder ruhigen Momenten (Vorbote), nie in Spitzen.

### 8.7 Speicherbudget

Dekodierter Ton liegt unkomprimiert im Speicher (32-bit Float): bei 44,1 kHz etwa **10,6 MB pro Minute Mono** und **21,2 MB pro Minute Stereo**.

| Posten (im Run, Spitze) | Annahme | Speicher (ca.) |
|---|---|---|
| Regionsmusik `l0`–`l3` | 40 s; `l0`, `l3` Stereo; `l1`, `l2` Mono | 42 MB |
| Verderbnisvariante `_corrupted` | 40 s Mono, nur ab Stufe 3 | 7 MB |
| Stinger | ca. 12 × 3 s, Stereo | 13 MB |
| SFX-Sprites (core, path, region) | ca. 170 s Mono | 30 MB |
| Ambiente | 30 s Bett + 15 s Spots, Mono | 8 MB |
| Verderbnis-Schichten | 4 × 20 s Mono | 14 MB |
| UI | 10 s Mono | 2 MB |
| **Summe Spitze im Run** | Regionsmusik und Bossmusik nie gleichzeitig (8.6) | **ca. 116 MB** |
| Bossphase stattdessen | 3 × 32 s Stereo + Intro + Boss-Sprite | ca. 41 MB statt 42 MB |

- **Budget (Startwert): höchstens 120 MB dekodierter Ton, Ziel ≤ 100 MB.** Endgültig legt es der Performance Engineer fest.
- **Hebel**, falls das Budget zu groß ist: kürzere Schleifen (32 s), mehr Mono-Schichten, Stinger in Mono, Abtastrate des Kontexts auf 32 kHz (spart weitere 27 %, kostet Höhen über 16 kHz).
- **Download-Budget (Startwert):** erster Start ≤ 2 MB Ton (UI-Sprite; Menümusik streamt), pro Region ≤ 8 MB, pro Boss ≤ 3 MB.
- Speicher darf über mehrere Runs nicht wachsen: Run-Assets werden bei Rückkehr ins Refugium aus dem Phaser-Cache entfernt.

### 8.8 Leistung

- Ziel: Audio-Logik (Event-Auswertung, Bündelung, Stimmenverwaltung) **unter 0,5 ms pro Frame** im Hauptthread bei 300 Gegnern.
- Ereignisse aus heißen Pfaden (Treffer, Kills, Pickups) werden **gebündelt** gemeldet oder im AudioDirector ohne Objekt-Erzeugung pro Ereignis gesammelt (vorab angelegte Zähler pro ID).
- Keine neuen Objekte, Closures oder Arrays pro Klangstart im Spielverlauf; Phaser-Sound-Instanzen kommen aus dem Pool (8.2).
- Intensität und Ducking werden höchstens zweimal pro Sekunde bzw. ereignisgesteuert neu berechnet, nicht jeden Frame.

### 8.9 Einstellungen und Speicherung

Gespeichert werden (Speicherort und Format: `PROGRESSION_SYSTEM.md` / `TECHNICAL_ARCHITECTURE.md`):

`volume_master`, `volume_music`, `volume_sfx`, `volume_ambience`, `volume_ui`, `mute`, `audio_mono`, `audio_in_background`, `audio_highlight_alerts`, `audio_reduce_corruption_layers`, `audio_reduce_dynamics`, `audio_dash_ready_cue`, `sound_captions`.

---

## 9. Barrierefreiheit

**Grundsatz (Vorschlag als Kanon-Ergänzung, Abschnitt 14):** Keine spielrelevante Information wird **ausschließlich** über Ton vermittelt. Jeder wichtige Klang hat ein visuelles Gegenstück.

### 9.1 Visuelle Gegenstücke wichtiger Klänge

| Klang | Visuelles Gegenstück | Zuständig für die Optik |
|---|---|---|
| Telegraphs (`sfx_telegraph_*`) | Bodenmarkierung / Ankündigungsform; außerhalb des Bildschirms Randsymbol mit Richtung | art-director, enemy-boss-designer |
| Zündmoment (`sfx_telegraph_tick`) | Markierung füllt sich vollständig bzw. blitzt einmal auf (unter 3 Hz) | art-director |
| The Silent Choir: Takt und Ankündigungston | sichtbarer Taktring um den Boss, der zum Schlag hin schrumpft | art-director, enemy-boss-designer |
| Leben kritisch (`amb_player_low_health`) | Lebensleiste pulsiert, dunkler Bildrand | ui-ux-designer |
| Spielertreffer | Treffer-Aufblitzen der Figur, Lebensleiste | gameplay-developer, ui-ux-designer |
| Level-up, Evolution, Ultimate bereit | HUD-Hinweis, Ultimate-Symbol glüht | ui-ux-designer |
| Elite / Miniboss / Abgrundbote erscheint | HUD-Hinweis mit Richtungspfeil (Abgrundbote: Kanon `CORRUPTION_SYSTEM.md` 9.1) | ui-ux-designer |
| Altar erscheint / verblasst | HUD-Pfeil; Altar verblasst sichtbar | ui-ux-designer, art-director |
| Madness-Ankündigung | HUD-Countdown, violett pulsierender Rand (Kanon) | ui-ux-designer |
| Soul Hunger ≥ 70, Cinder Veins Stillstand, Bloodlust-Entzug | jeweilige HUD-Anzeige (Kanon `CORRUPTION_SYSTEM.md` 10.1) | ui-ux-designer |
| Vorbote, Mitternacht | Himmel verdunkelt sich; Text-Hinweis „Mitternacht“ und Boss-Symbol | ui-ux-designer, art-director |
| Regionsereignis | Text-Hinweis und sichtbare Umgebungsveränderung | ui-ux-designer, art-director |
| Glockenturm-Ankündigung, Glutriss unter dem Spieler | sichtbare Aufladung bzw. Glühen | art-director |

### 9.2 Klang-Hinweise (Untertitel für Geräusche)

- Option **„Klang-Hinweise“** (`sound_captions`, Standard aus): kurze Texte für P0- und P1-Klänge sowie Regionsereignisse, z. B. „[Glocke läutet]“, „[Etwas Großes naht ▸]“.
- Jeder Hinweis hat einen Richtungspfeil (links, rechts, oben, unten), wenn der Klang eine Position hat.
- Höchstens 3 Hinweise gleichzeitig, Anzeigedauer 2,5 s, gleiche Hinweise werden zusammengefasst („×3“).
- Texte sind Lokalisierungsschlüssel (`caption_key` im Manifest). Darstellung, Position und Schriftgröße: `UI_UX_GUIDELINES.md`.

### 9.3 Weitere Audio-Optionen

| Option | Wirkung |
|---|---|
| **Mono** (`audio_mono`) | Panning wird abgeschaltet und der Master auf Mono heruntergemischt (z. B. für einseitiges Hören oder einen Kopfhörer). Richtungsinformation bleibt über die visuellen Randsymbole erhalten. |
| **Warnsignale hervorheben** | `alerts` +3 dB, stärkeres Ducking aller anderen Busse (7.2) |
| **Verderbnis-Klangschichten reduzieren** | Verderbnis-Schichten −50 % (−6 dB), Musik-Verstimmung halbiert; entspricht der Bildoption „Verderbnis-Bildeffekte reduzieren“ (`CORRUPTION_SYSTEM.md` 12) |
| **Dynamik reduzieren** | zusätzlicher sanfter Kompressor auf dem Master: leise Klänge lauter, Spitzen leiser (für leise Umgebungen oder Hörgeräte) |
| **Ausweichen-bereit-Ton** | optionaler Hinweis, wenn `dash` wieder bereit ist |
| **Ton im Hintergrund** | Ton läuft weiter, wenn der Tab nicht sichtbar ist |

**Weitere Regeln:**
- Keine dauerhaften hohen Töne über 8 kHz, kein Tinnitus-Effekt, keine plötzlichen Lautstärkesprünge über +12 dB gegenüber der laufenden Mischung (außer P0-Signalen, die gewollt hervorstechen).
- Wahnphase (Madness): Das schwankende Stereobild wird bei Mono durch eine Lautstärkeschwankung ersetzt.
- Alle Optionen wirken sofort und werden gespeichert.

---

## 10. Lizenzen und Herkunft

### 10.1 Regeln

1. **Nur eigene oder nachweisbar korrekt lizenzierte Audiodateien** (Skill `game-audio-design`, CLAUDE.md).
2. **Kein Kopieren und keine Nachahmung** von Musik oder Klängen anderer Spiele, Filme oder Musikstücke. Auch als „Temp-Track“ oder Referenz zum Nachbauen sind sie verboten. Erlaubt sind allgemeine Genre-Mittel (Chor, Orgel, Glocken, Drones).
3. **Kein Herunterladen fremder Audiodateien ohne Zustimmung des Projektinhabers** (Rollendatei audio-designer). Jede neue Quelle wird vorher genehmigt.
4. Jede Datei, die ausgeliefert wird, hat einen **Herkunftseintrag** (10.3). Ohne Eintrag wird sie nicht eingebunden.
5. **KI-generierte Musik oder Klänge** nur mit ausdrücklicher Freigabe des Projektinhabers und nur, wenn die Nutzungsbedingungen des Werkzeugs eine kommerzielle Nutzung erlauben. Werkzeug, Version und Bedingungen werden im Herkunftseintrag dokumentiert.
6. **Platzhalter:** Für Prototypen und den frühen MVP dürfen Klänge im Code synthetisiert werden (Oszillatoren, Rauschen über Web Audio). Sie sind lizenzfrei und werden im Manifest als `placeholder` markiert.

### 10.2 Zulässige Quellen

| Quelle | Zulässig | Bedingungen |
|---|---|---|
| Eigene Aufnahmen und Kompositionen des Projekts | ja | Urheber im Eintrag nennen |
| Auftragsarbeiten | ja | schriftliche Übertragung der Nutzungsrechte für Spiele, inkl. Bearbeitung und kommerzieller Nutzung |
| CC0 / Public Domain | ja | Quelle und Lizenznachweis (Link + gesicherte Kopie der Lizenzangabe) |
| CC BY 4.0 | ja | Namensnennung in den Credits des Spiels, Änderungen kennzeichnen |
| Gekaufte lizenzfreie Bibliotheken | ja | Lizenz muss Nutzung in einem verbreiteten Spiel erlauben; Lizenztext und Kaufnachweis ablegen; Bibliotheks-Lizenzen, die nur Musikproduktionen erlauben, reichen **nicht** |
| CC BY-SA | nur mit Freigabe | Weitergabepflicht unter gleicher Lizenz kann das ganze Spiel betreffen |
| CC BY-NC, CC BY-ND | nein | NC verbietet kommerzielle Nutzung (Pläne offen), ND verbietet Bearbeitung |
| Unklare Lizenz, „frei im Netz gefunden“, Mitschnitte aus Spielen, Filmen oder Streams | **nein** | – |

### 10.3 Dokumentationsformat

Herkunftseinträge stehen als Daten in einer Liste (Vorschlag: `audio_sources`-Datei neben dem Audio-Manifest, Pfad: `TECHNICAL_ARCHITECTURE.md`). Pro Datei:

| Feld | Inhalt |
|---|---|
| `asset_id` | Sound-ID(s), die die Datei verwenden |
| `file` | Pfad der ausgelieferten Datei |
| `source_type` | `own`, `commissioned`, `cc0`, `cc_by`, `purchased`, `ai_generated`, `placeholder` |
| `author` | Urheber bzw. Rechteinhaber |
| `source_url` | Herkunft (falls vorhanden) |
| `license` | Lizenzname und Version |
| `license_proof` | Pfad zur gesicherten Lizenz, Rechnung oder Rechteübertragung |
| `attribution` | Text für die Credits (falls nötig) |
| `modifications` | Bearbeitungen (Schnitt, Effekte, Mischung) |
| `acquired_on` | Datum |
| `approved_by` | Freigabe durch den Projektinhaber (Name/Datum) |

Eine automatische Prüfung (QA) stellt sicher, dass jede Datei im Audio-Auslieferungsordner einen Eintrag hat und jeder `cc_by`-Eintrag in den Credits erscheint.

---

## 11. MVP-Umfang Audio (Vorschlag)

Passend zum MVP-Umfang in `GAME_DESIGN.md` 11:

- Hauptmenü- und Refugiumsmusik (Refugium zunächst nur Grundschicht + erste Flammenschicht), Ergebnis-Stücke.
- Verlorener Wald: vier Musikschichten, Guardian-Variante, Ambiente, Regionsereignis Nebelwand.
- Bone King: Intro, 2 Phasen, Phasen- und Sieges-Stinger, Enrage-Schicht.
- SFX: Spieler, Pickups, Level-up, UI, alle Schadensarten, alle Statuseffekte, Telegraph-Klangsprache, alle Gegnerrollen außer `abyss_herald`-Feinschliff.
- Waffenfamilien und Schulen der drei Startklassen (Warrior, Elementalist, Magic Swordsman) und der MVP-Waffen.
- Verderbnis: alle vier Stufen-Schichten (Variante `_corrupted` zunächst nur über Filter), Altar, die Ereignisse von Bloodlust, Shadowheart, Madness, Soul Hunger.
- Mixing mit allen Bussen, Stimmenbudget, Bündelung, Ducking, Mono-Option, Klang-Hinweise.
- Bis echte Assets vorliegen: synthetisierte Platzhalter (10.1, Punkt 6).

---

## 12. Test- und Abnahmekriterien

Für den QA & Test Engineer und für eigene Prüfungen:

| Bereich | Kriterium |
|---|---|
| Unit-Tests | Intensitätsberechnung inkl. Hysterese (3.5.2); Stimmenbudget und Verdrängung nach Priorität; Bündelungsformel; `min_interval`; Fallback-Kette; Stinger-Rangfolge; Verderbnis-Stufe → Schichten (inkl. 2-s-Sperre für Stinger) |
| Stresstest | Minute 8, 300 Gegner, Flächenbuild, Verderbnisstufe 4: kein Übersteuern (Master-Spitze ≤ −1 dBTP), Limiter-Reduktion ≤ 3 dB, nie mehr als 40 SFX-Stimmen |
| Hörbarkeit | Im Stresstest ist jeder `sfx_telegraph_major` hörbar (Pegel mindestens 6 dB über `world`) |
| Leistung | Audio-Logik < 0,5 ms pro Frame; keine GC-Spitzen durch Audio |
| Speicher | dekodierter Ton ≤ Budget (8.7); kein Anstieg über 5 aufeinanderfolgende Runs |
| Autoplay | vor der ersten Interaktion keine Fehler in der Konsole; Ton startet nach der Interaktion |
| Browser | Chrome, Edge, Firefox: alle Dateien laden (OGG); Safari-Stichprobe mit M4A |
| Schleifen | keine hörbaren Lücken oder Klicks an Schleifenpunkten; Schichten bleiben über 10 Min. synchron |
| Einstellungen | alle Regler und Optionen wirken sofort und überstehen einen Neustart; Mono summiert korrekt |
| Lautheit | Run-Mitschnitt −16 LUFS ±1 |
| Lizenzen | jede ausgelieferte Datei hat einen vollständigen Herkunftseintrag |

---

## 13. Annahmen über andere Systeme

| # | Annahme | Betrifft |
|---|---|---|
| AN1 | Es gibt einen Event-Bus mit Events für alle hier genannten Auslöser. Benötigt werden mindestens (Arbeitsnamen): `run_started`, `run_phase_changed`, `run_ended`, `game_paused`/`game_resumed`, `dialog_opened`/`dialog_closed` (mit Dialogart), `player_damaged` (Menge, Anteil am max. Leben), `player_health_changed`, `player_dashed`, `player_died`, `player_revived`, `weapon_attacked` (Waffen-ID, Position), `damage_dealt` (gebündelt: Schadensart, Krit, Position), `enemy_killed` (gebündelt: Rolle, Position), `status_applied` (Status, Ziel-Rolle, Ziel = Spieler ja/nein), `ability_cast` (Fähigkeits-ID, Schule, Form), `resource_threshold` (Ressource, Schwelle), `spark_ready`, `ultimate_used`, `telegraph_started` (Schwere, Dauer, Position, Quelle), `enemy_spawned` (nur `elite`, `miniboss`, `boss`, `abyss_herald`), `boss_phase_changed`, `boss_beat`, `boss_enraged`, `boss_defeated`, `region_event_started`/`_ended`, `altar_spawned`/`_expiring`/`_vanished`, `corruption_changed`, `corruption_tier_changed`, `boon_state_changed` (Bloodlust-Timer, Hunger usw.), `pickup_collected` (gebündelt), `level_up`, `upgrade_selected` (Seltenheit), `evolution_available`, `settings_changed`. Endgültige Namen: `TECHNICAL_ARCHITECTURE.md`. | software-architect |
| AN2 | Hochfrequente Ereignisse (Treffer, Kills, Pickups) können gebündelt pro Frame gemeldet werden, ohne pro Ereignis Objekte zu erzeugen. | software-architect, performance-engineer |
| AN3 | Waffen-, Zauber-, Gegner-, Boss-, Klassen- und Verderbnisdaten haben Felder für Sound-Schlüssel (z. B. `sfx_attack`, `sfx_hit`, `sfx_cast`, `sfx_death`, `sfx_telegraph`). | combat-weapon-specialist, magic-ability-specialist, enemy-boss-designer, class-system-specialist, game-designer |
| AN4 | Telegraph-Dauern stehen in den Gegnerdaten und werden beim Start der Ankündigung mitgeliefert. | enemy-boss-designer |
| AN5 | Der Kampf von The Silent Choir wird von einem festen, datengetriebenen Takt der Spiellogik gesteuert, nicht von der Musik. | enemy-boss-designer |
| AN6 | Die Phaser-Instanz (und damit ein einziger `AudioContext`) existiert ab App-Start, auch während der React-Menüs; andernfalls besitzt der AudioDirector den Kontext selbst und reicht ihn an Phaser weiter. | software-architect, web-platform-engineer |
| AN7 | Einstellungen werden lokal gespeichert; der Settings-Bildschirm stellt die Regler und Optionen aus 8.9 dar. | ui-ux-designer, roguelite-progression-specialist |
| AN8 | Die UI stellt Klang-Hinweise, Randsymbole für Gefahren außerhalb des Bildschirms und den Hinweis „Ton pausiert“ dar. | ui-ux-designer |
| AN9 | Die Option „Blutdarstellung reduzieren“ (Kanon F12) wird als Einstellung gemeldet; Blutklänge haben dann trockene Varianten. | game-designer, ui-ux-designer |
| AN10 | Der Devourer meldet seinen Wachstumswert als Event (für die Musikfilterung). | enemy-boss-designer |
| AN11 | Die Zahl aktiver Gegner im erweiterten Bildschirmbereich ist günstig abfragbar (z. B. aus dem Spatial Grid) für die Intensitätsberechnung. | gameplay-developer |
| AN12 | Die visuelle Ankündigung jeder Gefahr gibt es unabhängig vom Ton (Art Direction: Warnfarbe und Formsprache). | art-director |

---

## 14. Kanon-Änderungsvorschläge

| # | Fundstelle | Problem | Vorschlag |
|---|---|---|---|
| K1 | `GAME_DESIGN.md` 1.3 Säule 4 / 8.6 Fairnessregel | „Lesbarkeit im Chaos“ ist nur visuell formuliert. The Silent Choir nutzt Ton-Ankündigungen; ohne Regel könnte Spielinformation nur hörbar sein. | Ergänzung: „Keine spielrelevante Information wird ausschließlich über Ton vermittelt. Jede akustische Ankündigung hat ein visuelles Gegenstück.“ |
| K2 | `GAME_DESIGN.md` 8.1 ID-Konventionen | Sound-IDs sind kein eigener ID-Typ. | Typ `sound` mit dem Schema aus Abschnitt 6.1 aufnehmen (Referenz z. B. `sound:sfx_player_dash`). Die Schreibweise bleibt `snake_case`. |
| K3 | `CORRUPTION_SYSTEM.md` 13, Feld `sfx_key` | Ein einzelner Schlüssel reicht nicht: Viele Verbesserungen brauchen Auswahl-, Schleifen- und Warnklänge (z. B. Madness: Ankündigung, Phase, Ende). | Feld `sfx_keys` als Objekt (`on_select`, `loop`, `warning`, `end`), Inhalte laut 5.2. |
| K4 | `GAME_DESIGN.md` 7.2 Vorbote (8:15) | Der Vorbote ist der akustische Übergang zum Boss und der ideale Zeitpunkt zum Dekodieren der Bossmusik (8.6). Wird der Zeitpunkt verkürzt (< 10 s vor dem Boss), reicht das Zeitfenster eventuell nicht. | Festhalten: mindestens 10 s zwischen Vorbote und Boss-Erscheinen. |
| K5 | `CORRUPTION_SYSTEM.md` 10.4 Stufe 3 „Herzschlag“ | Herzschlag ist eine verbreitete Konvention für „wenig Leben“. Doppelbelegung würde verwirren. | Kein Eingriff in den Kanon nötig, aber festhalten: Der Herzschlag gehört **nur** der Verderbnisstufe 3/4; „wenig Leben“ nutzt flackernden Funken und Atem (6.4). |

---

## 15. Offene Fragen

| # | Frage | Arbeitsstand |
|---|---|---|
| AF1 | **Wer erstellt Musik und Klänge?** Eigene Produktion des Projektinhabers, Auftragskomposition, gekaufte Bibliotheken oder (mit Freigabe) KI-Werkzeuge? | offen; bis dahin synthetisierte Platzhalter |
| AF2 | **Kommerzielle Veröffentlichung geplant?** Davon hängt ab, ob CC BY-NC jemals zulässig wäre. | NC ausgeschlossen |
| AF3 | **Speicherbudget** von 120 MB dekodiertem Ton (Ziel 100 MB): mit dem Performance Engineer bestätigen. | Startwert 120 MB |
| AF4 | **Werkzeug für Audio-Sprites** (neue Entwicklungsabhängigkeit) oder manuelles Erstellen in einer Audiosoftware? | Freigabe nötig |
| AF5 | **Opus statt Vorbis** im OGG-Container (kleiner bei gleicher Qualität)? Nur, wenn alle Zielbrowser es in `decodeAudioData` zuverlässig unterstützen; Test in Milestone 1. | Vorbis |
| AF6 | **Safari-Unterstützung:** Reicht der M4A-Fallback, oder soll Safari gar nicht getestet werden? | M4A-Fallback, Stichprobe |
| AF7 | **Phaser-Interna:** Können Phaser-Sound-Instanzen sauber an eigene Bus-Knoten angeschlossen werden, oder braucht es eine eigene schlanke Abspielschicht? Prototyp in Milestone 1. | zu prüfen |
| AF8 | **Refugiumsmusik mit sieben Flammenschichten** (wächst mit den Kronen): gewünscht? | Vorschlag |
| AF9 | **Stimmen:** Bleibt es bei Vokalisen ohne Worte (kein Sprecher, keine Lokalisierung)? | ja |
| AF10 | **Stumm-Taste M** als Standardbelegung (kollidiert nicht mit Kanon 2.3)? | Vorschlag |
| AF11 | **The Silent Choir:** Soll der Bosstakt fest pro Phase sein (72/84/96 BPM), damit Musik und Kampf exakt zusammenpassen? Abstimmung mit dem Enemy & Boss Designer. | Vorschlag |
