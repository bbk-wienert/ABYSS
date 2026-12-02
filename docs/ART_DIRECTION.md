# Art Direction

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Visuelle Identität von **ABYSS – THE LAST SPARK**. Besitzer: **art-director**.

**Verbindliche Grundlage dieser Fassung:** `DECISIONS.md` (Abschnitt 2: Q1–Q22, Z1–Z5; Abschnitt 4: vorläufige Standardentscheidungen; Abschnitte 5 und 7) und `DESIGN_REVIEW.md` (Abschnitte 3 und 5). Wichtigste Folgen für dieses Dokument: Alle Grafiken entstehen **per Code bzw. aus Daten** (Q1, Abschnitt 9); **Pixel-Art** im Art-Raster 640 × 360 (Q4); kommerzielle Veröffentlichung, keine NC-Lizenzen (Q2); Blut stilisiert und abschaltbar (Q10); keine Waffenseltenheit (Q14); Logo als eigene Wortmarke auf Basis Cinzel (Q17d, Abschnitt 4.1). Querverweise: „DECISIONS Qxx“ = `DECISIONS.md`, „DR Cxx“ = `DESIGN_REVIEW.md`.

Dieses Dokument baut auf dem Kanon in `GAME_DESIGN.md` (Abschnitt 8) und auf `CORRUPTION_SYSTEM.md` (Abschnitt 10) auf. Alle IDs (Regionen, Bosse, Schadensarten, Statuseffekte, Seltenheiten, Schulen, Pfade, Gegnerrollen, Pickups) stammen aus dem Kanon. Token-IDs sind englisch, Beschreibungen deutsch.

Kennzeichnungen:
- **Vorgabe** – verbindlich für alle Assets und für die Umsetzung von Effekten und UI.
- **Empfehlung** – begründeter Vorschlag; Entscheidung liegt beim genannten Besitzer oder beim Projektinhaber.
- **Startwert** – Zahl als Ausgangspunkt; Performance- und Spieltests dürfen sie im genannten Rahmen anpassen.

---

## Inhalt

1. Visuelle Vision
2. Technischer Stil
3. Farbpalette und Design-Tokens
4. Typografie
5. Regionen
6. Charaktere, Gegner und Bosse
7. Effekte
8. UI-Stil (Vorgabe für den UI/UX Designer)
9. Asset-Pipeline
10. Annahmen über andere Systeme
11. Kanon-Änderungsvorschläge
12. Offene Fragen
13. Änderungsprotokoll

---

## 1. Visuelle Vision

### 1.1 Leitbild

**„Ein einzelner warmer Funke in einer kalten, verfallenen Welt.“**

ABYSS sieht aus wie eine Welt nach dem Erlöschen aller Lichter: Gothic-Ruinen, verfallene Kathedralen, verfluchte Wälder unter blutroten Monden, schwarze Rüstungen, Nebel, Asche und alte Runen. Alles ist dunkel, kalt, entsättigt und schwer. Nur der Funkenträger und das, was er erschafft oder einsammelt, leuchtet warm. Das Bild erzählt die Kernfantasie aus `GAME_DESIGN.md` 1.2 ohne Worte: Je mächtiger der Spieler wird, desto mehr Licht trägt er in die Dunkelheit.

### 1.2 Stilsäulen

| # | Säule | Bedeutung | Prüffrage für jedes Asset |
|---|---|---|---|
| 1 | **Warmer Funke, kalte Welt** | Warme, helle Töne gehören dem Spieler, dem Licht und der Belohnung. Die Welt und die Gegner sind kalt, dunkel und entsättigt. | Ist das Asset auf der richtigen Seite des Kontrasts? |
| 2 | **Verfall mit Würde** | Gothic-Architektur, Gold, Wappen und Runen sind alt, gesprungen und verwittert, aber erkennbar einst prächtig. Kein Comic-Grusel, kein Ekel um seiner selbst willen. | Erzählt das Asset vom Verlust von etwas Großem? |
| 3 | **Klare Silhouette** | Jede Figur ist als schwarze Fläche erkennbar. Form schlägt Detail. | Erkenne ich das Asset als einfarbige Silhouette in Originalgröße? |
| 4 | **Eine Gefahrensprache** | Gegnerische Gefahren sehen in allen Regionen gleich aus (Signalrot, Saum, Schraffur, Füllung). | Kann man diese Grafik mit einem Telegraph verwechseln? Wenn ja: ändern. |
| 5 | **Eigenständig** | Eigene Formen, eigene Figuren, eigene Ornamente. Genre-Konventionen ja, Kopien nein. | Könnte jemand sagen „das ist doch aus Spiel X“? Wenn ja: verwerfen. |

### 1.3 Kontrast-Prinzip: warmer Funke gegen kalte Dunkelheit

**Vorgabe:**

| Bereich | Farbtemperatur | Helligkeit (CIE L*) | Sättigung |
|---|---|---|---|
| Boden und Hintergrund | kalt oder neutral (Region) | 3–20 | niedrig |
| Hindernisse und Requisiten | kalt oder neutral | 10–35, Oberkante bis 45 | niedrig bis mittel |
| Gegner (Körper) | kalt, entsättigt | 20–55 | niedrig bis mittel |
| Gegner-Akzente (Augen, Runen) | kalt (Ruhe) → Signalrot (Angriff) | bis 75 | mittel |
| **Spieler, Gefährten, Beschwörungen** | **warm** (Saum und Funke) | 45–95 | mittel bis hoch |
| **Spieler-Effekte** | je Schadensart (Abschnitt 7.2) | 50–95 | hoch |
| **Gegnerische Gefahren** | **Signalrot** mit hellem Innensaum | Saum 55, Innensaum 87 | maximal |
| **Pickups** | hell, je Art | Kern ≥ 80 | mittel bis hoch |
| UI-Text | Knochenweiß, Gold | ≥ 70 auf Flächen ≤ 15 | niedrig |

- **Warme, helle Töne** (Farbton 20°–60°, L* > 70) sind reserviert für: den Funken, den Spielersaum, `radiant`, `fire`-Effekte des Spielers, Lichtscherben, Funkensog, Seltenheit `legendary` und den UI-Fokus. Die Umgebung benutzt sie nie großflächig. Einzige Ausnahme sind die Glutrisse der Ewigen Asche (Abschnitt 5.5), die als Umweltgefahr gekennzeichnet sind.
- **Der Funke ist immer sichtbar.** Jeder Funkenträger trägt einen warm leuchtenden Punkt am Körper (Abschnitt 6.1). Auch auf Verderbnisstufe 4 bleibt der Spielersaum warm.

### 1.4 Lesbarkeit vor Atmosphäre

**Vorgabe:** Wenn Atmosphäre und Lesbarkeit kollidieren, gewinnt die Lesbarkeit. Prüffrage aus `GAME_DESIGN.md` 1.3, Säule 4: Erkennt man es in einem Screenshot mit 200 Gegnern?

**Prioritäten der Sichtbarkeit** (1 = höchste):

1. Gegnerische Angriffsankündigungen (Telegraphs) und gegnerische Projektile
2. Der Spieler (Figur, Saum, Lebensstatus)
3. Pickups im Sichtbereich
4. Elites, Miniboss, Boss
5. Normale Gegner
6. Spieler-Effekte (Waffen, Zauber, Zonen)
7. Umgebung, Partikel, Atmosphäre

Daraus folgen diese Regeln:
- Kein Effekt einer niedrigeren Stufe darf eine höhere Stufe verdecken. Die Render-Reihenfolge in Abschnitt 2.8 setzt das technisch um.
- Atmosphärische Effekte (Nebel, Dunkelheit, Vignette, Farbverschiebung der Verderbnis) wirken **nie** auf Telegraphs, gegnerische Projektile, Pickups im Sichtbereich und den Spielersaum (`CORRUPTION_SYSTEM.md` 10.3).
- **Graustufen-Regel:** Die Hierarchie aus 1.3 muss in Graustufen allein über die Helligkeit funktionieren. Farbe ist eine zusätzliche, keine alleinige Information.
- **Farbe nie allein:** Gefahren, Seltenheiten, Schadensarten, Statuseffekte und Verderbnisstufen haben immer zusätzlich eine eigene Form, ein Symbol (Glyphe) oder ein Muster.

---

## 2. Technischer Stil

### 2.1 Vorgabe: Pixel-Art mit weichem Licht

**Vorgabe (entschieden – DECISIONS Q4):** **Pixel-Art** in niedriger Basisauflösung, ganzzahlig hochskaliert, kombiniert mit einer weichen, additiven **Lichtebene** (Funkenlicht, Glühen) und Nebelschichten. Kein HD-2D mit Normal-Maps. Die Pixel-Art wird **nicht von Hand gezeichnet**, sondern von Claude Code bzw. den Agenten als Daten (Pixelraster, Formparameter) und Generator-Code erstellt (DECISIONS Q1; Pipeline in Abschnitt 9).

| Kriterium | Pixel-Art (empfohlen) | HD-2D-Sprites (hochaufgelöst, gemalt, mit 3D-Licht) |
|---|---|---|
| **Asset-Aufwand** | gering bis mittel. 28 Klassen, 6 Regionen und Dutzende Gegner sind für ein kleines Team machbar. Varianten über Farbtausch (Palette-Swap) und Overlays. | sehr hoch. Jede Figur braucht hochaufgelöste Frames und meist Normal-Maps; Varianten sind teuer. |
| **Performance im Browser** | sehr gut. Kleine Texturen, wenige Atlases, Batching in Phaser (WebGL), geringer Speicher. 300 Gegner sind unkritisch. | höher. Große Texturen, mehr Speicher und Ladezeit, Per-Pixel-Licht (Phaser Light2D) kostet pro Lichtquelle. |
| **Download-Größe** | klein (PNG-Atlases mit wenigen Farben komprimieren gut). | groß. |
| **Lesbarkeit** | starke Silhouetten, klare Farbflächen, harte Kanten. Ideal für dichte Gegnermassen. | detailreich, aber Details gehen bei 300 Gegnern unter. |
| **Stilkonsistenz** | Master-Palette erzwingt Konsistenz, auch bei mehreren Agenten und Generatoren. | schwerer konsistent zu halten. |
| **Atmosphäre** | über Lichtebene, Nebel, Partikel und Farbabstimmung erreichbar. | stark, aber teuer. |

**Begründung:** ABYSS lebt von Gegnermassen, Lesbarkeit und Build-Vielfalt, nicht von Nahaufnahmen. Pixel-Art liefert die beste Kombination aus Aufwand, Performance und Lesbarkeit. Die düstere Stimmung entsteht durch Licht, Palette und Partikel, nicht durch Auflösung. Bestätigt durch den Projektinhaber (DECISIONS Q4, ehemals offene Frage A1). Zusätzlicher Vorteil unter Q1: Kleine, palettenindizierte Raster lassen sich gut per Code erzeugen, variieren (Farbtausch, Overlays) und automatisch prüfen (9.6).

**Pixel-Art-Regeln (Vorgabe):**
- Nur Farben der **Master-Palette** (alle Tokens aus Abschnitt 3.2 bis 3.4; Ziel ≤ 96 Farben). Neue Farben nur über dieses Dokument. Ausnahme: Licht- und Glühmasken (2.6) sind Graustufen-Alphamasken, die zur Laufzeit mit einem Token eingefärbt werden.
- **Keine Mischpixel:** Figuren, Tiles und Requisiten werden nie nicht-ganzzahlig skaliert oder gedreht. Effekte und Projektile dürfen gedreht werden; längliche Projektile (Pfeile, Bolzen, Lanzen) werden bevorzugt in 16 Richtungen **vorerzeugt** (der Generator rastert die Form je Winkel neu, statt ein fertiges Bild zu drehen).
- 1 Art-Pixel breite Umrisslinie (Outline), Regeln in 6.1 und 6.3.
- Kantenglättung (Anti-Aliasing) nur gezielt und sparsam (im Rezept ausdrücklich gesetzte Zwischenpixel, nie automatisch). Dithering nur auf großen, statischen Flächen (Boden, Hintergrund), nie auf bewegten Figuren.
- **Lichtrichtung:** Hauptlicht kommt von **oben links** (Mond oder Himmel). Lichtkanten oben links, Schatten unten rechts. Gilt für alle Sprites, Icons und UI-Ornamente.

### 2.2 Perspektive

**Vorgabe:** **Top-down mit 3/4-Ansicht.** Der Boden wird senkrecht von oben gesehen, Figuren und Requisiten leicht von vorn-oben (man sieht Gesicht und Oberseite). Tiefensortierung nach der y-Koordinate des Fußpunkts. Keine Isometrie.

- **Blickrichtung:** Figuren werden **seitlich nach rechts** gezeichnet und für links gespiegelt (2 Richtungen). Die Blickrichtung folgt `facing` aus `GAME_DESIGN.md` 2.3. Vier Richtungen nur für Bosse, wenn ihre Mechanik es verlangt (entschieden – DECISIONS Abschnitt 4, ART A4).
- Waffenangriffe werden als eigene Effekt-Sprites in Zielrichtung gezeichnet, nicht als Teil der Körperanimation. So passt jede Waffe zu jeder Klasse.

### 2.3 Basisauflösung und Welteinheiten

**Vorgabe (entschieden – DECISIONS Q4; Kanon 8.1 / DR C05; ART K1 angenommen):**

| Begriff | Wert | Bedeutung |
|---|---|---|
| **Logische Sichtfläche** | 1920 × 1080 Welteinheiten (u) | Alle Weltmaße im Kanon und in allen Designdokumenten sind **Welteinheiten**; „px“ bedeutet dort immer Welteinheit `u` (Kanon 8.1, 8.18-5). Beispiele: Sammelradius 60, Arena-Radius 900, Karte 6000 × 6000, Spieler-Grundtempo 200 u/s. Jeder Spieler sieht unabhängig von der Bildschirmauflösung dieselbe Fläche. |
| **Art-Raster** | 640 × 360 Art-Pixel | 1 Art-Pixel = **3 u** (Verhältnis legt dieses Dokument fest, DR C05). Alle Sprite-Größen in diesem Dokument sind **Art-Pixel**; „px“ in Sprite-, Saum- und Icon-Angaben dieses Dokuments meint Art-Pixel, in UI-Angaben (Schriftgrößen, Abschnitt 4) Bildschirmpixel bei 1080p. |
| **Skalierung** | ganzzahlig: 1280 × 720 → ×2, 1920 × 1080 → ×3, 2560 × 1440 → ×4, 3840 × 2160 → ×6 | Darstellung mit Nearest-Neighbor-Filter (Phaser `pixelArt: true`). |
| **Andere Fenstergrößen** | größter ganzzahliger Faktor, Rest als dunkler, ornamentierter Rand | Option „Bildschirm füllen“: nicht-ganzzahlige Skalierung, leicht weicher (entschieden – DECISIONS Abschnitt 4, ART A3). |
| **React-UI** | native Bildschirmauflösung | HUD und Menüs werden nicht mit dem Spielbild skaliert, sondern über die UI-Skalierung (`UI_UX_GUIDELINES.md`). |

Beispiele: Sammelradius 60 u = 20 Art-Pixel; Arena-Radius 900 u = 300 Art-Pixel (die Arena füllt fast die halbe Bildbreite); Karte 6000 u = 2000 Art-Pixel.

**Hinweis Bewegung:** Positionen werden in Welteinheiten gerechnet und erst beim Zeichnen auf Bildschirmpixel gerundet (nicht auf Art-Pixel). So bleibt Bewegung bei langsamem Tempo flüssig. Entscheidung: gameplay-developer.

**Technische Umsetzung des Art-Rasters (offen, technischer Punkt – DECISIONS Abschnitt 6 „Q4 (Rendering)“):** interne Zeichenfläche 640 × 360 mit ganzzahliger Skalierung **oder** große Zeichenfläche mit 3×-Sprites. Vorgabe aus Sicht der Art Direction für beide Wege: Sprites liegen in den Atlases in **Art-Pixel-Größe (×1)** und werden beim Zeichnen ganzzahlig vergrößert; die Rundung der Positionen erfolgt auf Bildschirmpixel (siehe oben). Entscheidung: software-architect mit art-director und gameplay-developer.

### 2.4 Sprite-Größen pro Objektklasse

Alle Angaben in Art-Pixeln. „Frame“ ist die Zellgröße im Atlas, „Körper“ die sichtbare Figur.

| Objektklasse | Frame | Körper (B × H) | Bemerkung |
|---|---|---|---|
| Spieler (alle Klassen) | 32 × 32 | 12–16 × 20–24 | Waffe als eigener Effekt-Sprite |
| Gefährte (`companion`, z. B. Hund des Hunters) | 24 × 24 | 12–18 × 10–14 | Spielersaum (6.1) |
| Beschwörung (`summon`) klein / groß | 16 × 16 / 32 × 32 | 8–14 / 18–28 | Spielersaum, leicht transparent (6.1) |
| Gegner `swarm` | 16 × 16 | 8–14 × 8–14 | immer **kleiner** als der Spieler |
| Gegner `ranged`, `charger`, `support` | 24 × 24 | 14–20 × 16–22 | |
| Gegner `brute` | 32 × 32 bis 48 × 48 | 22–40 | |
| `elite` | wie Grundgegner | wie Grundgegner | Elite-Kennzeichnung als Overlay (6.4); optional eigene größere Variante |
| `abyss_herald` | 48 × 48 | 24 × 36 | eigener Sprite |
| `revenant` | wie Original | wie Original | Overlay (6.4) |
| `miniboss` | 64 × 64 | 40–56 | |
| `boss` | 128 × 128 bis 192 × 192 | je Boss (6.6) | Mehrteilige Bosse aus Teil-Sprites |
| Spieler-Projektile | 8 × 8 bis 16 × 16 | 4–14 | heller Kern |
| Gegner-Projektile | 8 × 8 bis 16 × 16 | **mindestens 6** | dunkler Kern, Signalsaum (7.5) |
| `essence_orb` klein / mittel / groß | 8 × 8 | 3 / 5 / 7 | Größe = Wert |
| `lightshard` | 8 × 12 | 7 × 9 | |
| `heal_vial` | 8 × 12 | 6 × 10 | |
| `spark_lure` | 12 × 12 | 10 × 10 | |
| `chest` (Elite / Relikt / verderbt) | 24 × 24 | 16 × 14 / 18 × 16 / 18 × 16 | |
| `corruption_altar` | 32 × 48 | 24 × 40 | |
| Bodentiles | 16 × 16 | – | Varianten pro Tile mindestens 4 |
| Requisiten (Hindernisse) | 16 × 16 bis 64 × 96 | – | Kollision getrennt definiert |
| Bodendekale (Blut, Risse, Runen) | 16 × 16 bis 64 × 64 | – | |
| Schatten (Klecks) | 3 Größen: 12 × 4, 20 × 6, 32 × 10 | – | ein Sprite pro Größenklasse, keine Skalierung |
| Status-Pips über Gegnern | 7 × 7 | – | Glyphen aus 7.3 |
| UI-Icons (Upgrades, Relikte, Fähigkeiten) | 24 × 24 | – | in React ganzzahlig skaliert (×2 / ×3) |
| UI-Status-Icons | 16 × 16 | – | |

### 2.5 Animationsumfang

**Startwerte** für Frames pro Animation. Wiedergabe: Figuren 8–12 Bilder/s, Effekte 12–20 Bilder/s.

| Objekt | Idle | Bewegung | Angriff (Aufbau / Ausführung / Erholung) | Treffer | Tod | Sonstiges |
|---|---|---|---|---|---|---|
| Spieler | 4 | 6 | – (Waffen sind Effekte) | 2 | 8 | Ausweichen 3, Klassenfähigkeit 4, Ultimate 6 |
| Gefährte | 4 | 6 | 2 / 2 / 1 | – | 4 | |
| Beschwörung | 2–4 | 4 | 2 / 2 / 1 | – | gemeinsamer Auflöse-Effekt | |
| `swarm` | – | 4 | Kontakt, keine eigene Animation | Tint | **gemeinsamer** Asche-Zerfall (4 Frames, Farbe je Region) | |
| `ranged`, `charger`, `support` | 2 | 4–6 | 3 / 2 / 2 | Tint | 4–6 | |
| `brute` | 2 | 6 | 4 / 2 / 3 | Tint | 6 | |
| `miniboss` | 4 | 6 | pro Angriff 4–6 / 3 / 2 | Tint | 8–10 | Auftritt 6 |
| `boss` | 6 | 6 | pro Angriff 4–6 / 3–4 / 2–3 | Tint | 12–16 | Auftritt 8, Phasenwechsel 8–12 |
| Pickups | 4 (Schweben, Glanz) | – | – | – | Einsammeln 3 | |

- **Treffer-Rückmeldung** bei Gegnern ohne eigene Frames: 1 Frame (≤ 60 ms) Weißblitz (`color.base.bone_050`) über Shader oder Tint, dazu leichter Rückstoß.
- **Aufwand senken:** Spielerkörper werden pro Pfad aus einer **Grundfigur** (gemeinsames Skelett und Bewegungsablauf) plus klassenspezifischen Overlays (Kopf, Schultern, Umhang) gebaut. Gegnervarianten einer Region teilen Bewegungsabläufe.
- Der Aufbau eines Gegnerangriffs (Windup) muss mindestens so lange dauern wie die Telegraph-Mindestdauer aus `GAME_DESIGN.md` 9.5 (0,6 s normal, 1,0 s Boss-Großangriff).

### 2.6 Licht und Schatten

**Empfehlung (technisch abzustimmen mit performance-engineer und gameplay-developer):**

- **Dunkelheitsebene:** eine bildschirmfüllende Multiplikationsebene in der Umgebungsfarbe der Region (`color.region.<id>.ambient`). Mindesthelligkeit der Umgebung **55 %** (Abgrund **50 %**). Gegner außerhalb des Funkenlichts bleiben dadurch immer erkennbar.
- **Funkenlicht:** ein additiver, weicher Radialverlauf um den Spieler (Startwert Radius 240 u), Farbe `color.player.light`. Hebt die Helligkeit in seinem Radius auf 100 %.
- **Weitere Lichter:** additive Glüh-Sprites (Projektile, Pickups, Glutrisse, Kerzen). **Kein** Per-Pixel-Licht mit Normal-Maps.
- **Schatten:** ovale Schattenkleckse unter allen Figuren (`color.base.void`, Deckkraft 0,35). Keine dynamischen Schatten.
- Licht- und Nebelebenen werden in Art-Auflösung gerendert oder bewusst weich gehalten; harte Licht-Treppen sind zu vermeiden.

### 2.7 Kamera und Bildschirm-Effekte

- **Bildschirmwackeln:** Startwerte 1 Art-Pixel (Spieler getroffen), 2 Art-Pixel (Elite-Tod, Ultimate), 3 Art-Pixel (Boss-Großangriff). Dauer ≤ 0,25 s. Abschaltbar (`UI_UX_GUIDELINES.md`).
- **Vollbild-Blitze:** höchstens 3 pro Sekunde, Helligkeitssprung ≤ 25 %, nie rein weiß über den ganzen Bildschirm. Treffer-Blitze einzelner Sprites zählen nicht als Vollbildblitz.
- **Treffer-Vignette:** Wird der Spieler getroffen, pulst der Bildrand einmal in `color.blood_400` (Deckkraft ≤ 0,25, 0,2 s). Kein Signalrot, damit Telegraphs eindeutig bleiben.

### 2.8 Render-Reihenfolge (Ebenen)

**Vorgabe**, von unten nach oben:

| # | Ebene | Inhalt |
|---|---|---|
| 1 | Boden | Tiles, Wasser |
| 2 | Bodendekale | Blutlachen, Risse, Runen, Wege |
| 3 | Nebel unten | große, langsame Nebelschichten |
| 4 | Spieler-Bodenzonen | Auren, Flächen, Aschespur; **Deckkraft ≤ 0,5** |
| 5 | **Gegnerische Telegraphs (Füllung)** | Füllung und Schraffur |
| 6 | Pickups | Essenz, Lichtscherben, Phiolen, Truhen, Altar |
| 7 | Schatten | Schattenkleckse |
| 8 | Figuren (y-sortiert) | Requisiten, Gegner, Spieler, Gefährten, Beschwörungen |
| 9 | Spieler-Projektile und -Effekte | Deckkraft-Obergrenze 0,85; Option „Spieler-Effekt-Deckkraft“ 100 / 70 / 40 % |
| 10 | **Gegnerische Projektile** | immer über Spieler-Effekten |
| 11 | **Telegraph-Saum** | der Saum jedes Telegraphs wird hier ein zweites Mal gezeichnet, damit er nie verdeckt ist |
| 12 | Schadenszahlen, Status-Pips | |
| 13 | Licht- und Dunkelheitsebene, Nebel oben (≤ 0,15) | wirkt **nicht** auf die Ebenen 10–12 und nicht auf den Spielersaum |
| 14 | Bildschirm-Effekte | Vignette, Verderbnis-Farbverschiebung, Randhinweise |
| 15 | React-UI | HUD, Dialoge (eigene DOM-Ebene) |

Hinweis zu Ebene 6: Pickups liegen unter den Figuren, haben aber einen Leuchtpunkt in Ebene 13, damit sie auch unter Gegnermassen sichtbar bleiben.

---

## 3. Farbpalette und Design-Tokens

### 3.1 Token-Format

- **Benennung:** `color.<gruppe>.<name>` in `snake_case`, z. B. `color.damage.fire`, `color.rarity.legendary`.
- **Eine Quelle:** Alle Tokens stehen in **einer** Datendatei (Empfehlung: JSON). Daraus werden erzeugt:
  - CSS-Variablen für React: `--color-damage-fire`
  - TypeScript-Konstanten für Phaser: `0xFF7A2E`
  - die **Palettentabelle der Sprite-Generatoren** (Index ↔ Token ↔ Hex, Abschnitt 9.4); optional eine `.hex`-Datei zur Ansicht
- Die Sprite-Generatoren lesen die Palette **aus derselben Token-Datei**. Ändert sich ein Token, werden die betroffenen Atlases neu erzeugt (9.4).
- Besitz: Die Token-Inhalte gehören dem art-director; die vorläufige `src/ui/styles/tokens.css` aus M1 geht ab M2 an den art-director über (DECISIONS Abschnitt 6, TA T1).
- **Keine Hex-Werte im Code** außerhalb der Token-Datei (Skill `dark-fantasy-art-direction`).
- Deckkraft wird nicht in den Farbwert geschrieben, sondern als eigener Token (`opacity.*`) oder am Verwendungsort aus einem Token gewählt.
- Ort und Erzeugung der Dateien legt `TECHNICAL_ARCHITECTURE.md` fest. Besitzer der Inhalte: art-director.

### 3.2 Grundpalette (`color.base.*`)

Abgeleitet aus den Vorgaben des Projektinhabers: Schwarz, Anthrazit, Blutrot, dunkles Violett, kaltes Blau, verrottetes Grün, verwittertes Gold. Ergänzt um Funke und Glut (Leitmotiv Licht), Rost (Blutlande), Asche und Knochen (Text, Neutraltöne). Zahl im Namen: 100 = hell, 900 = dunkel.

| Familie | Token | Hex | Verwendung |
|---|---|---|---|
| **Schwarz** | `color.base.void` | `#07060A` | Leere des Abgrunds, Schatten |
| | `color.base.black` | `#0B0A0E` | Outlines, Kerne gegnerischer Projektile, Schrift-Kontur |
| **Anthrazit** | `color.base.anthracite_900` | `#16161C` | UI-Hintergrund, dunkelster Boden |
| | `color.base.anthracite_800` | `#1F1F27` | UI-Flächen, Buttons |
| | `color.base.anthracite_700` | `#2B2B35` | Requisiten, Rüstungsschatten |
| | `color.base.anthracite_600` | `#3A3A46` | schwarze Rüstung, Mitteltöne |
| | `color.base.anthracite_500` | `#4E4E5C` | schwarze Rüstung, Lichtkante |
| **Asche und Knochen** | `color.base.ash_600` | `#6E6874` | deaktivierter Text, Stein |
| | `color.base.ash_500` | `#9A949C` | gedämpfter Text, Nebel |
| | `color.base.ash_400` | `#B4AEB5` | Sekundärtext, `common` |
| | `color.base.bone_100` | `#E8E0CF` | Haupttext, Knochen |
| | `color.base.bone_050` | `#F4EEE2` | Treffer-Blitz, hellste Lichter |
| **Blutrot** | `color.base.blood_900` | `#2A0A0E` | dunkle Flecken |
| | `color.base.blood_800` | `#4A0F17` | Blutlachen |
| | `color.base.blood_700` | `#6E1018` | Stoffe, Banner |
| | `color.base.blood_600` | `#8E1A2A` | Glanz auf Blut |
| | `color.base.blood_500` | `#A3192A` | Akzente |
| | `color.base.blood_400` | `#C8243A` | Lebensleiste, Treffer-Vignette |
| | `color.base.blood_300` | `#E8576C` | Blut-Text, Verderbt-Text |
| **Dunkles Violett** | `color.base.violet_900` | `#1E1028` | Verdammnis, Abgrund |
| | `color.base.violet_800` | `#2C1740` | |
| | `color.base.violet_700` | `#3B1F4E` | Roben, Rauch |
| | `color.base.violet_600` | `#4E2A68` | |
| | `color.base.violet_500` | `#5E3380` | Verderbnis-Rauch |
| | `color.base.violet_400` | `#8250AE` | Akzente, Wiedergänger-Glühen |
| | `color.base.violet_300` | `#A97BD6` | Elite-Saum, Fluch |
| **Kaltes Blau** | `color.base.blue_900` | `#0C1A28` | tiefes Wasser |
| | `color.base.blue_800` | `#122638` | |
| | `color.base.blue_700` | `#173A57` | Wasser |
| | `color.base.blue_600` | `#1F5078` | |
| | `color.base.blue_500` | `#2C6A96` | Wasserglanz |
| | `color.base.blue_400` | `#4A8FC2` | Mondkanten, Sogzonen |
| | `color.base.blue_300` | `#7DB6E0` | kalte Lichter |
| **Verrottetes Grün** | `color.base.rot_900` | `#141C0F` | Waldboden dunkel |
| | `color.base.rot_800` | `#1C2716` | |
| | `color.base.rot_700` | `#2A3A1C` | Moos |
| | `color.base.rot_600` | `#3A5022` | |
| | `color.base.rot_500` | `#4C6B2A` | |
| | `color.base.rot_400` | `#6E8F3A` | Fäulnis-Akzente |
| | `color.base.rot_300` | `#9CB65A` | Sporen, Pilzlicht |
| **Verwittertes Gold** | `color.base.gold_900` | `#2E2410` | |
| | `color.base.gold_800` | `#463619` | |
| | `color.base.gold_700` | `#5E4A1F` | UI-Innenlinien, Intarsien |
| | `color.base.gold_600` | `#7E6228` | |
| | `color.base.gold_500` | `#9C7A35` | Rüstungsbesatz, UI-Rahmen |
| | `color.base.gold_400` | `#C9A04E` | UI-Hover, Pfad Steel |
| | `color.base.gold_300` | `#E2C27A` | Überschriften, Akzenttext |
| **Rost** | `color.base.rust_700` | `#4A2618` | Schlamm |
| | `color.base.rust_500` | `#8A4A2A` | Pfähle, Rüstungsrost |
| | `color.base.rust_300` | `#B87048` | Rüstungsbruch |
| **Glut** | `color.base.ember_700` | `#9E3A17` | erkaltete Glut |
| | `color.base.ember_500` | `#E8642A` | Glutrisse |
| | `color.base.ember_300` | `#FF9A55` | Glutkern |
| **Funke** | `color.base.spark_500` | `#FFB347` | Funkenlicht |
| | `color.base.spark_300` | `#FFD98A` | Spielersaum, UI-Fokus |
| | `color.base.spark_100` | `#FFF4D6` | Funkenkern |
| **Signal** (nur Gefahr) | `color.base.signal_red` | `#FF2B2B` | **ausschließlich** gegnerische Gefahren |
| | `color.base.signal_red_light` | `#FFD0C4` | Telegraph-Innensaum |
| | `color.base.signal_red_text` | `#FF6B5E` | Warntext im UI |

### 3.3 Semantische Tokens

Semantische Tokens verweisen auf Grundfarben oder definieren eigene Werte, die zur Master-Palette gehören.

#### 3.3.1 Spieler, Gefahr, Sicherheit, Mechanik

| Token | Hex / Verweis | Verwendung |
|---|---|---|
| `color.player.outline` | → `spark_300` `#FFD98A` | 1-px-Saum um Spieler, Gefährten, Beschwörungen; **nie** verändert |
| `color.player.core` | → `spark_100` `#FFF4D6` | Funkenpunkt am Körper |
| `color.player.light` | → `spark_500` `#FFB347` | Farbe des Funkenlichts |
| `color.player.hurt` | → `blood_400` `#C8243A` | Treffer-Vignette |
| `color.danger.rim` | → `signal_red` `#FF2B2B` | Saum von Telegraphs und gegnerischen Projektilen |
| `color.danger.rim_inner` | → `signal_red_light` `#FFD0C4` | 1-px-Innensaum für Graustufen-Lesbarkeit |
| `color.danger.fill` | → `signal_red` | Telegraph-Füllung, Deckkraft 0,15 → 0,40 |
| `color.danger.hatch` | → `signal_red` | Schraffur, Deckkraft 0,30 |
| `color.danger.core` | → `black` `#0B0A0E` | Kern gegnerischer Projektile |
| `color.danger.text` | → `signal_red_text` `#FF6B5E` | Warnungen im UI |
| `color.safe.rim` | → `bone_100` `#E8E0CF` | Saum sicherer Zonen (Punktmuster, keine Schraffur) |
| `color.mechanic.pull` | → `blue_400` `#4A8FC2` | Sog- und Leerezonen (keine Schadenszonen) |
| `color.mechanic.arena` | → `gold_400` `#C9A04E` | Runenring der Boss-Arena (blockiert, verletzt nicht) |
| `color.mechanic.slow_water` | → `blue_500` `#2C6A96` | Kante verlangsamender Wasserflächen |

**Reservierungsregel (Vorgabe, Kanon 1.3 / 8.18-16; ART K2 angenommen; DECISIONS Abschnitt 4, MAGIC M6):** `signal_red` und die `color.danger.*`-Tokens werden **nur** für gegnerische Gefahren und Umweltgefahren benutzt. Spieler-Effekte, UI-Dekoration, Umgebung, Seltenheiten und die Augen des Spielers (auch auf Verderbnisstufe 3, siehe 3.3.7) verwenden sie nie. Feuer und Blut halten Abstand dazu (3.3.4).

**Alternative Gefahrenfarbe** (Barrierefreiheitsoption, entschieden – DECISIONS Abschnitt 4, ART A8; Startwerte):

| Token | Hex | Ersetzt im Modus „alternative Gefahrenfarbe“ |
|---|---|---|
| `color.danger_alt.rim` | `#FF4FD8` | `danger.rim`, `danger.fill`, `danger.hatch` |
| `color.danger_alt.rim_inner` | `#FFE0F6` | `danger.rim_inner` |

Im Alternativmodus gilt die Reservierungsregel für `danger_alt.*`. Weil `damage.chaos` (`#F056C4`) davon kaum zu unterscheiden ist (ΔE₀₀ 3,4), wechselt Chaos in diesem Modus auf `color.damage.chaos_alt` (3.3.4).

#### 3.3.2 Pickups (`color.pickup.*`)

| Token | Hex | Form | Hinweis |
|---|---|---|---|
| `color.pickup.essence` | `#7FE8FF` | Raute 3 / 5 / 7 px, die große mit Ring | kalter Lichtkern; schwebt 1 px bei 2 Hz |
| `color.pickup.essence_glow` | `#C9F6FF` | Glanzpunkt | alle 1,5 s versetzt |
| `color.pickup.lightshard` | `#FFF1C2` | Kristallsplitter, senkrecht | warm, hellster Pickup |
| `color.pickup.heal` | `#9EF0A0` | Phiole mit Kreuzrune | einziges helles Grün im Spiel |
| `color.pickup.spark_lure` | → `spark_500` `#FFB347` | Funkenstern mit 4 Strahlen | pulsiert 1 Hz |
| `color.pickup.chest` | → `gold_400` `#C9A04E` | Truhe mit Eisenbeschlag | Elite-Truhe |
| `color.pickup.chest_relic` | → `rarity.legendary` `#E8B54A` | Truhe mit Kronensiegel | Relikt-Truhe |
| `color.pickup.chest_corrupted` | → `rarity.corrupted` + `rarity.corrupted_accent` | Truhe mit Dornen und Rissen | |
| `color.pickup.altar` | → `violet_400` + `blood_300` | Altar mit schwebendem Dornenring | |

**Regel:** Jeder Pickup hat (1) einen Kern mit L* ≥ 80, (2) eine schwarze 1-px-Outline, (3) eine Schwebe- oder Glanzanimation. Umgebungslichter (Irrlichter, Kerzen, Seelen in Käfigen) verwenden **nie** Pickup-Farben, schweben nicht und sind dunkler.

#### 3.3.3 Seltenheiten (`color.rarity.*`)

Kanon 8.9. Farbe plus Form (Rahmen und Pips, siehe 8.4), weil `rare` und `epic` bei Deuteranopie nahezu gleich aussehen.

- Leitfarbe `common` ist **helles Aschgrau** `#B4AEB5` (Kanon 8.9 / 8.18-12; ART K3 angenommen).
- Seltenheiten gibt es nur für **passive Upgrades, Relikte** und `corrupted` (Verderbnis-Verbesserungen, verderbte Relikte). **Waffen und Fähigkeiten haben keine Seltenheit** und daher keine Seltenheitsfarbe, keine Pips und keinen Seltenheitsrahmen (entschieden – DECISIONS Q14, DR C15).

| Token | Hex | Pips | Rahmenmerkmal |
|---|---|---|---|
| `color.rarity.common` | `#B4AEB5` | 0 | schlichte Linie |
| `color.rarity.rare` | `#4FA3F0` | 1 | Runenkerben an den Ecken |
| `color.rarity.epic` | `#B07CF0` | 2 | Spitzbogen-Ornamente an den Seiten |
| `color.rarity.legendary` | `#E8B54A` | 3 | Kronenornament oben, Goldschimmer ≤ 1 Hz |
| `color.rarity.corrupted` | `#E8576C` | Dornensiegel | gezackter, gesprungener Rahmen mit Dornen |
| `color.rarity.corrupted_accent` | `#8FB83A` | – | Fäulnisadern im verderbten Rahmen |

#### 3.3.4 Schadensarten (`color.damage.*`)

Alle elf kanonischen Schadensarten (Kanon 8.5). Der Wert ist die Leitfarbe für Effekte und Schadenszahlen. Glyphen siehe 7.2.

| Token | Hex | L* | Glyphe |
|---|---|---|---|
| `color.damage.physical` | `#EDE6D6` | 91 | Klinge |
| `color.damage.fire` | `#FF7A2E` | 66 | Flammenzunge |
| `color.damage.frost` | `#5CCBF2` | 77 | Sechseck-Kristall |
| `color.damage.lightning` | `#F2EC6A` | 92 | Zickzack |
| `color.damage.necrotic` | `#97C03F` | 73 | Schädel |
| `color.damage.blood` | `#B81E45` | 41 | Tropfen |
| `color.damage.soul` | `#5CF0C2` | 86 | Seelenflamme (umgekehrte Träne) |
| `color.damage.shadow` | `#8A93C4` | 62 | Sichelmond |
| `color.damage.chaos` | `#F056C4` | 61 | gebrochener Stern |
| `color.damage.corruption` | `#A65CF0` | 54 | Dornenring |
| `color.damage.radiant` | `#FFC247` | 82 | Funkenraute mit vier Strahlen |
| `color.damage_number.blood` | → `blood_300` `#E8576C` | 57 | Ersatz für Schadenszahlen (`blood` ist für Text zu dunkel) |
| `color.damage.chaos_alt` | `#FFBBCC` | 81 | Ersatz für `chaos` **nur** im Modus „alternative Gefahrenfarbe“ (3.3.1); Glyphe unverändert. Startwert: ΔE₀₀ ≥ 24 zu allen Schadensarten und zu `danger_alt.rim`, auch unter simulierter Protanopie/Deuteranopie (≥ 24,9) |

- Abgrenzung `blood` ↔ `danger`: `blood` ist dunkler und bläulicher (L* 41 gegen 55, Farbabstand ΔE₀₀ 20). Blut-Effekte sind Tropfen und Fäden, nie geometrische Bodenflächen mit Saum.
- Abgrenzung `corruption` ↔ `shadow`: `corruption` ist gesättigtes Violett, `shadow` entsättigtes, kaltes Graublau.
- `fire` und `radiant` sind die einzigen warmen Schadensarten neben dem Funken und gehören zum Spieler. Gegner, die „Feuer“ verwenden, folgen trotzdem der Gefahrensprache (7.5).

#### 3.3.5 Magieschulen (`color.school.*`)

Kanon 8.12. Schulfarbe = Farbe ihrer Schadensart. Verwendung: Rahmenakzente von Zauber-Icons, Runenlinien auf Union-Waffen, Robenakzente.

| Token | Hex / Verweis | Glyphe |
|---|---|---|
| `color.school.elemental_magic` | dreigeteilt: `damage.fire` / `damage.frost` / `damage.lightning`; einfarbiger Ersatz `#E8823A` | Dreieck mit drei Segmenten |
| `color.school.necromancy` | → `damage.necrotic` `#97C03F` | Schädel |
| `color.school.blood_magic` | → `damage.blood` `#B81E45` (Text: `blood_300`) | Tropfen im Kreis |
| `color.school.soul_magic` | → `damage.soul` `#5CF0C2` | Seelenflamme |
| `color.school.chaos_magic` | → `damage.chaos` `#F056C4` | gebrochener Stern |
| `color.school.shadow_magic` | → `damage.shadow` `#8A93C4` | Sichelmond |
| `color.school.corruption_magic` | → `damage.corruption` `#A65CF0` | Dornenring |

Schul-Glyphen stehen in einem **runden** Rahmen, Schadensart-Glyphen ohne Rahmen. So sind Schule und Schadensart auch bei gleicher Farbe unterscheidbar.

#### 3.3.6 Pfade und Ressourcen

| Token | Hex / Verweis | Glyphe / Verwendung |
|---|---|---|
| `color.path.steel` | → `gold_400` `#C9A04E` | Schild mit Klinge |
| `color.path.arcane` | `#6FA8DC` | Auge in einem Stern |
| `color.path.union` | `#C77A90` | gekreuzte Klinge und Rune |
| `color.resource.health` | → `blood_400` `#C8243A` | Lebensleiste |
| `color.resource.resolve` | → `gold_400` `#C9A04E` | Kampfgeist (Steel) |
| `color.resource.mana` | `#4F8FE0` | Mana (Arcane) |
| `color.resource.resonance` | `#C77A90` | Resonanz (Union) |
| `color.resource.spark` | → `spark_500` `#FFB347` | Funke (Ultimate) |
| `color.resource.xp` | → `pickup.essence` `#7FE8FF` | XP-Leiste |
| `color.resource.souls` | → `damage.soul` | Seelenzähler |

#### 3.3.7 Verderbnis (`color.corruption.*`)

Umsetzung von `CORRUPTION_SYSTEM.md` 10.1: Verlauf von dunklem Violett (Stufe 1) zu Blutrot (Stufe 4), zusätzlich Muster.

| Token | Hex | Verwendung | Muster in der Leiste | Stufen-Glyphe |
|---|---|---|---|---|
| `color.corruption.tier_0` | → `spark_300` `#FFD98A` | Stufe 0 `pure` (Symbol) | – | ganze Funkenraute |
| `color.corruption.tier_1` | `#8E5CC0` | Stufe 1 `tainted` | einfache Diagonalschraffur | Funkenraute mit einem Riss |
| `color.corruption.tier_2` | `#B04A9E` | Stufe 2 `defiled` | Kreuzschraffur | Raute mit Dornenring |
| `color.corruption.tier_3` | `#D0405F` | Stufe 3 `lost` | Dornenmuster | Raute mit Auge |
| `color.corruption.tier_4` | `#E8303A` | Stufe 4 `abyss_touched` | Risse | schwarze Flamme |
| `color.corruption.temporary` | → `tier`-Farbe, Deckkraft 0,6 | temporärer Anteil | grobe Schraffur über der Füllung | – |
| `color.corruption.black_flame` | `#1A0F1F` | Kern des schwarzen Funkens | – | – |
| `color.corruption.black_flame_rim` | → `tier_4` | Saum des schwarzen Funkens | – | – |
| `color.corruption.vein` | → `violet_700` `#3B1F4E` | dunkle Adern auf der Figur | – | – |
| `color.corruption.smoke` | → `violet_500` `#5E3380` | Rauch (Stufe 2+) | – | – |
| `color.corruption.eye` | → `tier_3` `#D0405F` (dunkles Rosenrot, L* 49) | **Augen der Spielfigur** ab Stufe 3 `lost` (`CORRUPTION_SYSTEM.md` 10.2); **nie** Signalrot, **nie** für Gegneraugen | – | – |
| `color.corruption.gaze_outline` | → `bone_100` `#E8E0CF` | Umriss von Gegnern und Spieler-Projektilen außerhalb des Abyss-Gaze-Sichtfelds (7.6); Option „hoher Kontrast“: 2 px | – | – |

`tier_4` liegt nahe an `signal_red`. Es wird nur im HUD und als 1–2-px-Saum der schwarzen Flamme benutzt, nie als Bodenfläche.

**Augenfarbe Stufe 3 (Vorgabe, DR C20; ART K5 angenommen):** `color.corruption.eye` ist dunkler und weniger gesättigt als `signal_red` (L* 49 gegen 55; ΔE₀₀ 16,4 bei normalem Farbsehen, 18,7 bei Protanopie, 15,3 bei Deuteranopie). Verwechslung mit dem Angriffssignal der Gegner (rote Augen, 6.4) ist zusätzlich ausgeschlossen, weil die Augen der Spielfigur immer innerhalb des warmen Funkensaums liegen, nicht pulsieren und als 1-Art-Pixel-Punkte gezeichnet werden. Ein leichtes, gleichmäßiges Glühen ist erlaubt, aber nur als kleine Alphamaske in `corruption.eye` (keine `danger.*`-Farbe, kein Pulsieren).

#### 3.3.8 UI (`color.ui.*`)

| Token | Verweis | Verwendung |
|---|---|---|
| `color.ui.bg` | `anthracite_900` | Bildschirmhintergrund |
| `color.ui.panel` | `anthracite_900`, Deckkraft 0,92 | Panels im Spiel |
| `color.ui.surface` | `anthracite_800` | Buttons, Karten |
| `color.ui.line_inner` | `gold_700` | Innenlinie der Rahmen |
| `color.ui.line_outer` | `black` | Außenlinie |
| `color.ui.ornament` | `gold_500` | Ornamente |
| `color.ui.ornament_hover` | `gold_400` | Hover |
| `color.ui.focus` | `spark_300` | Fokusring (2 px) |
| `color.ui.text_primary` | `bone_100` | Haupttext |
| `color.ui.text_secondary` | `ash_400` | Sekundärtext |
| `color.ui.text_muted` | `ash_500` | Hinweise |
| `color.ui.text_disabled` | `ash_600` | deaktiviert |
| `color.ui.text_accent` | `gold_300` | Überschriften |
| `color.ui.text_warning` | `danger.text` | Warnungen |
| `color.ui.heal_number` | `pickup.heal` | Heilzahlen „+12“ |

#### 3.3.9 Deckkraft (`opacity.*`, Startwerte)

| Token | Wert |
|---|---|
| `opacity.player_ground_zone_max` | 0,50 |
| `opacity.player_effect_max` | 0,85 |
| `opacity.telegraph_fill_start` / `_end` | 0,15 / 0,40 |
| `opacity.telegraph_hatch` | 0,30 |
| `opacity.shadow_blob` | 0,35 |
| `opacity.fog_top_max` | 0,15 |
| `opacity.summon_body` | 0,85 |

#### 3.3.10 Regionsfarben

Siehe Abschnitt 5. Schema: `color.region.<region_id>.<rolle>` mit den Rollen `floor`, `floor_alt`, `detail`, `obstacle`, `accent`, `ambient`, `particle`, `rim_light`.

### 3.4 Kontrast- und Farbabstandsprüfung

Berechnet mit der WCAG-2.x-Formel (relative Luminanz) und CIEDE2000; Farbenblindheit simuliert nach Machado et al. (2009), Schweregrad 1,0. Grenzwerte: Text ≥ **4,5:1** (WCAG AA), großer Text und Grafiken ≥ **3:1** (WCAG 1.4.3 / 1.4.11).

**Text auf UI-Flächen:**

| Vordergrund | auf `anthracite_900` | auf `anthracite_800` | Urteil |
|---|---|---|---|
| `bone_100` (Haupttext) | 13,72 | 12,46 | AA, AAA |
| `ash_400` (Sekundärtext) | 8,29 | 7,53 | AA, AAA |
| `ash_500` (gedämpft) | 6,08 | 5,52 | AA |
| `ash_600` (deaktiviert) | 3,34 | 3,03 | nur für deaktivierte Elemente (von WCAG ausgenommen) |
| `gold_300` (Akzent) | 10,49 | 9,53 | AA, AAA |
| `gold_400` | 7,40 | 6,72 | AA |
| `rarity.common` | 8,29 | 7,53 | AA |
| `rarity.rare` | 6,72 | 6,10 | AA |
| `rarity.epic` | 5,99 | 5,44 | AA |
| `rarity.legendary` | 9,56 | 8,68 | AA, AAA |
| `rarity.corrupted` | 5,16 | 4,68 | AA |
| `rarity.corrupted_accent` | 7,79 | 7,08 | AA |
| `danger.text` | 6,45 | – | AA |
| `path.arcane` / `path.union` | 7,13 / 5,67 | 6,47 / 5,15 | AA |
| `damage.corruption` | 4,64 | 4,22 | AA nur auf `anthracite_900`; auf helleren Flächen nur für großen Text |
| `signal_red` | 4,83 | 4,39 | **nicht** als Fließtext; dafür `danger.text` |
| `gold_300`-Fläche mit `anthracite_900`-Text | 10,49 | – | AA (z. B. aktive Buttons) |

**Grafiken im HUD (≥ 3:1):** Verderbnisfarben `tier_1`–`tier_4` auf `anthracite_900`: 3,81 / 3,71 / 3,93 / 4,22. Erfüllt. Ressourcen auf `anthracite_900` / `anthracite_800`: `resource.mana` 5,44 / 4,94, `school.elemental_magic` (Ersatz) 6,59 / 5,99. **Achtung:** `resource.health` (`blood_400`) erreicht auf `anthracite_800` nur 2,94. Deshalb gilt für die Lebensleiste: Hintergrund `anthracite_900` (3,23) und 1-px-Rahmen `black`, zusätzlich Segmentstriche, damit der Füllstand nicht allein über Farbe gelesen wird.

**Schadenszahlen** (mit 1-px-Kontur `black`; Kontrast gegen `black`): alle Werte ≥ 5,0, außer `damage.blood` (3,11). Deshalb nutzen Blut-Zahlen `color.damage_number.blood` (5,65).

**Welt (gegen die Bodenfarben aller sechs Regionen):**

| Element | Kontrast (min–max über alle Regionen) |
|---|---|
| Spielersaum `spark_300` | 11,9 – 14,4 |
| Telegraph-Saum `signal_red` | 4,3 – 5,2 |
| Telegraph-Innensaum `signal_red_light` | 11,5 – 13,9 |
| Essenz `pickup.essence` | 11,4 – 13,8 |

**Farbabstand der elf Schadensarten** (plus `signal_red`): kleinster Abstand bei normalem Farbsehen ΔE₀₀ = **16,2** (`lightning` ↔ `necrotic`); alle anderen Paare ≥ 16,5. Unter simulierter Farbenblindheit fallen einzelne Paare unter 10, z. B. `fire` ↔ `necrotic` bei Deuteranopie (3,2), `necrotic` ↔ `radiant` bei Protanopie (4,1), `shadow` ↔ `chaos` bei Deuteranopie (4,1). **Deshalb sind die Glyphen und Formsprachen aus 7.2 verpflichtend.** Farbe allein trägt die Unterscheidung nicht.

**Seltenheiten:** `rare` ↔ `epic` bei Deuteranopie ΔE₀₀ = 0,8 (nicht unterscheidbar) → Pips und Rahmenmerkmale aus 3.3.3 sind verpflichtend.

Die Prüfung wird bei jeder Änderung der Token-Datei wiederholt (Abnahmecheckliste 9.7). Empfehlung an qa-test-engineer: automatisierter Kontrasttest auf die Token-Datei.

---

## 4. Typografie

Alle Schriften stehen unter der **SIL Open Font License 1.1 (OFL)**, sind über Google Fonts erhältlich und dürfen frei verwendet und eingebettet werden. Die Lizenz ist vor der Übernahme je Schrift im Original zu prüfen und als `OFL.txt` neben die Schriftdateien zu legen.

**Entschieden (DECISIONS Abschnitt 5.1, ART A6; Q1 + Q2):** Cinzel, Alegreya Sans und Alegreya sind auch bei kommerzieller Veröffentlichung zulässig, **selbst gehostet**, Lizenzdatei beigelegt. Schriften sind die einzigen zulässigen freien Fremdinhalte; alle Grafiken entstehen per Code (Abschnitt 9). Widerspricht der Projektinhaber, wird eine eigene Pixelschrift nötig.

| Rolle | Schrift | Lizenz | Verwendung | Größen (bei 1080p, UI-Skalierung 100 %) |
|---|---|---|---|---|
| **Titel und Überschriften** | **Cinzel** | OFL 1.1 | Hauptmenü, Bildschirmtitel, Kartenköpfe, Bossnamen | 24–48 px, Versalien, Laufweite +5 % |
| **Fließtext und UI** | **Alegreya Sans** | OFL 1.1 | Beschreibungen, Werte, Menüs, Tooltips | 16 px Standard, **mindestens 14 px**; Zahlen 18 px |
| **Lore und Flavor-Text** | **Alegreya** (Serifen, kursiv) | OFL 1.1 | Zitate von Verderbnis, Relikten, Lore-Tafeln | 16–18 px |
| **Zahlen in der Spielwelt** | **eigene Bitmap-Pixelschrift** (5 × 7 Art-Pixel, Ziffern, `+`, `!`, `%`) | eigenes Asset (per Code aus Glyphenrastern erzeugt, 9.4) | Schadenszahlen, Stapelzahlen | 1 × bzw. 1,5 × (Krit) |
| **Logo / Wortmarke** | **eigene Wortmarke auf Basis Cinzel**, Fraktur-Anmutung nur als selbst gezeichneter Akzent (entschieden – DECISIONS Q17d) | eigenes Asset; Cinzel OFL 1.1 als Grundlage | Titelbildschirm, Store, Favicon | Briefing 4.1 |

UnifrakturMaguntia wird **nicht** eingebunden (ehemals Vorschlag für das Logo; durch Q17d nicht mehr nötig).

**Regeln:**
- Schriften werden **selbst gehostet** (`woff2` im Projekt). Kein Laden von Google-Servern zur Laufzeit (Datenschutz, Offline-Betrieb, keine externen Dienste ohne Zustimmung).
- Umlaute und ß sind vor der Freigabe in jeder Schrift zu prüfen.
- Schadenszahlen in Phaser als **BitmapText** (deutlich günstiger als dynamischer Text). Eine eigene Pixelschrift vermeidet Lizenzfragen bei der Umwandlung einer OFL-Schrift.
- Zeilenhöhe 1,4 für Fließtext. Kein Fließtext in Versalien. Keine Fraktur für lesbaren Text.
- Textfarben und Kontraste: Abschnitt 3.3.8 und 3.4.
- Deutsch zuerst, Englisch später (DECISIONS Q11): Alle drei Schriften decken Umlaute und ß ab; die Prüfung ist Teil der Abnahme.

### 4.1 Logo-Briefing (Wortmarke, DECISIONS Q17d)

| Punkt | Vorgabe |
|---|---|
| **Inhalt** | Hauptzeile **ABYSS**, Unterzeile **THE LAST SPARK**. Der Titel bleibt in allen Sprachen englisch. |
| **Grundlage** | Versalien von **Cinzel** (Proportionen, Serifen, Kontrast). Die Buchstaben werden als **eigene Vektorpfade** nachgebaut und verändert (Ligaturen, gekürzte oder verlängerte Serifen); die OFL erlaubt das für Grafiken, die Wortmarke selbst ist kein Schriftderivat. Unterzeile in Cinzel mit Laufweite +20–30 %. |
| **Fraktur-Akzent** | nur als Akzent: gebrochene Bögen bzw. Dornenspitzen an **einer** Stelle (z. B. Anstrich des A oder Abschluss des Y), selbst gezeichnet. Die Hauptzeile muss ohne den Akzent und bei 32 px Höhe lesbar sein. Keine Fraktur-Grundschrift. |
| **Leitmotiv** | **der Funke**: eine kleine Funkenraute (Glyphe aus 3.3.4 `radiant`) als einziges warmes Element, z. B. im Schnittpunkt des Y oder als Querstrich des A. Alles andere kalt bzw. neutral (Stilsäule 1). |
| **Farben** | Hauptvariante `bone_100` mit Kontur `black` auf `anthracite_900`, Funke `spark_300` mit Kern `spark_100`; Goldvariante `gold_300`/`gold_500` für Titelbildschirm. **Pflicht:** einfarbige Variante (hell auf dunkel, dunkel auf hell). Kein `signal_red`. |
| **Formate** | SVG (Vektor, Store und Titelbildschirm), Pixel-Variante im Art-Raster (z. B. 192 × 48 Art-Pixel) für Szenen in Phaser, **Bildmarke** allein (Funkenraute im Spitzbogen) als Favicon und App-Symbol (16, 32, 48, 192, 512 px). |
| **Herstellung** | per Code (SVG-Pfade als Daten, Pixel-Variante über den Sprite-Generator, Abschnitt 9). Herkunft im Asset-Register (9.5). |
| **Prüfung** | Graustufen, Lesbarkeit bei 32 px und 16 px (Bildmarke), Eigenständigkeit (keine Ähnlichkeit mit Logos anderer Spiele oder Marken). Vor der Veröffentlichung **Markenrecherche** für Name und Logo durch den Projektinhaber (Q2, kommerziell). |

---

## 5. Regionen

### 5.1 Gemeinsame Regeln

- Jede Region hat einen eigenen Farbschwerpunkt, aber **dieselbe Helligkeitshierarchie** (1.3). Boden L* 3–20, Hindernisse 10–35.
- Hindernisse haben eine **hellere Oberkante** (Lichtkante oben links) und einen dunklen Fuß, damit sie sich vom Boden lösen.
- **Gegner-Kantenlicht:** In jeder Region bekommen Gegner eine 1-px-Lichtkante oben links in `color.region.<id>.rim_light`. Kein Signalrot, kein Warmton.
- **Regionsmechaniken** (`GAME_DESIGN.md` 4.3) haben eine eigene, eindeutige Darstellung. Nur Mechaniken, die **Schaden** verursachen, nutzen die Gefahrensprache (7.5).
- Boden: mindestens 4 Varianten pro Grund-Tile, dazu Übergangs-Tiles und Dekale, damit auf 2000 × 2000 Art-Pixeln keine sichtbaren Muster entstehen.
- Partikel-Mengen unterliegen dem Budget (7.7).

### 5.2 Verlorener Wald (`lost_forest`)

| Aspekt | Vorgabe |
|---|---|
| **Farbschwerpunkt** | verrottetes Grün, Anthrazit, Nebelgrau |
| **Tokens** | `floor` `#1C2118`, `floor_alt` `#232A1E`, `detail` → `rot_700`, `obstacle` → `anthracite_700` mit `rot_600`-Moos, `accent` → `rot_400`, `ambient` `#7C8A86`, `particle` `#8A9088` (Nebel), `rim_light` `#A8B8A8` |
| **Motive** | verfluchte, verdrehte Bäume mit hohlen Astlöchern; **Wurzelgräber** (Grabsteine, die von Wurzeln umschlungen und angehoben werden); erloschene Jagdlaternen; Jagdschreine von Veyrwald mit zerbrochenen Geweihopfern; Knochentotems als Vorbote des Bone King |
| **Bodentiles** | moosige Erde, schwarzes Laub, Wurzelgeflecht (Dekal), nasse Steinplatten alter Pfade, aufgeworfene Graberde |
| **Requisiten** | tote Stämme (Hindernis), Wurzelbögen, Grabsteine, Jagdschreine, umgestürzte Palisaden, Pilzringe |
| **Lichtstimmung** | kaltes, grünlich-graues Mondlicht von oben links, geringe Umgebungshelligkeit (55 %), Nebel schluckt die Ferne |
| **Partikel** | langsame Nebelbänke (große Sprites, wenige), fallendes dunkles Laub, Sporen (`rot_300`, schwach), seltene Irrlichter (blasses Grün `#B8D8C0`, Deckkraft ≤ 0,5, schweben **nicht** wie Pickups) |
| **Mechanik-Darstellung** | Nebelbänke: Gegner darin bleiben als Umriss sichtbar (Umriss in `rim_light`, Augen sichtbar). **Nebelwand:** Ring aus dichtem Nebel mit klarer Innenkante in `bone_100` (gestrichelt), sich zusammenziehend; keine Gefahrenfarbe, solange sie keinen Schaden macht |

### 5.3 Versunkenes Königreich (`sunken_kingdom`)

| Aspekt | Vorgabe |
|---|---|
| **Farbschwerpunkt** | kaltes Blau, Schwarz, verwittertes Gold |
| **Tokens** | `floor` `#121B24`, `floor_alt` `#182433`, `detail` → `blue_700`, `obstacle` → `anthracite_600` mit `gold_600`-Resten, `accent` → `gold_500`, `ambient` `#6E86A8`, `particle` → `blue_300`, `rim_light` `#9CC4E4` |
| **Motive** | überflutete Kathedralenschiffe, Säulen aus schwarzem Wasser, **Glocken unter Wasser**, ertrunkene Statuen, Seepocken auf vergoldetem Stein, zerbrochene Buntglasfenster, gesunkene Prozessionsboote |
| **Bodentiles** | nasse Steinplatten, Mosaikboden mit Goldresten, flaches Wasser (eigene Tiles), Algenteppiche |
| **Requisiten** | Säulenstümpfe, halb versunkene Glocken, Kirchenbänke, Reliquienschreine, Ankerketten |
| **Lichtstimmung** | kaltes Blau, langsame Lichtreflexe (Kaustik als wenige, große additive Sprites), Gold glänzt punktuell |
| **Partikel** | Nieselregen (schräg, dünn), aufsteigende Blasen aus dem Wasser, Tropfen, Dunst |
| **Mechanik-Darstellung** | **Flaches Wasser** (−15 % Tempo): eigene Tile-Familie, deutlich dunkler und blauer als der Boden, mit 1-px-Kante in `mechanic.slow_water` und Wellenringen an Figuren darin. **Flut:** Wasser breitet sich mit sichtbarer Front aus; die betroffenen Bereiche werden 2 s vorher mit `mechanic.slow_water` umrandet |

### 5.4 Blutlande (`bloodlands`)

| Aspekt | Vorgabe |
|---|---|
| **Farbschwerpunkt** | Blutrot, Anthrazit, Rost; **blutroter Mond** |
| **Tokens** | `floor` `#2A1416`, `floor_alt` `#33201A` (Schlamm), `detail` → `rust_700`, `obstacle` → `anthracite_700` mit `rust_500`, `accent` → `rust_500`, `ambient` `#A07070`, `particle` `#7A5A50` (Staub), `rim_light` `#B89090` |
| **Motive** | zertrampelte Schlachtfelder, Pfahlreihen, zerbrochene Banner der beiden Kronen (Karvath: schwarz-rot mit Turmsiegel; Ostrel: anthrazit-gold mit Radsiegel; **bestätigt** – DECISIONS Q17b), Belagerungstrümmer, Massengräber, Schwerter im Boden |
| **Bodentiles** | Schlamm, zertretenes Gras, Blutlachen (Dekal), Wagenspuren, Asche verbrannter Lager |
| **Requisiten** | Pfähle, Bannerstangen, umgestürzte Belagerungstürme, Waffenhaufen, Galgen |
| **Lichtstimmung** | Der Mond ist in der Draufsicht nicht sichtbar. Er wirkt über **rotes Kantenlicht** von oben links und **Spiegelungen in Blutlachen** (ein heller, runder Glanzpunkt). Dunst über dem Boden |
| **Partikel** | rotbrauner Staub, Glut verbrannter Banner, vereinzelte Krähen als Umgebungstiere (fliegen beim Näherkommen auf) |
| **Mechanik-Darstellung** | **Blutlachen** (+15 % Gegnerschaden): dunkel (L* < 20), organisch geformt, glänzend, **ohne** Saum, Schraffur oder Animation. So sind sie nie mit Telegraphs verwechselbar. Gegner in Lachen bekommen einen roten Glanz an den Füßen. **Blutmond:** Umgebungsfarbe wird 40 s lang roter (`ambient` → `#B06060`), Telegraphs und Spielersaum bleiben unverändert |

### 5.5 Ewige Asche (`eternal_ash`)

| Aspekt | Vorgabe |
|---|---|
| **Farbschwerpunkt** | Anthrazit, Glut, verwittertes Gold |
| **Tokens** | `floor` `#26201C`, `floor_alt` `#2E2722`, `detail` → `ember_700`, `obstacle` → `anthracite_600` mit `gold_600`, `accent` → `ember_500`, `ambient` `#8A7A70`, `particle` `#8A8480` (Asche), `rim_light` `#C0A080` |
| **Motive** | erloschene Riesenschmieden, Ambosse, gewaltige Ketten, erkaltete Ströme aus Metall, Statuen von Schmieden mit leeren Händen, eingestürzte Schlote |
| **Bodentiles** | Ascheboden, erstarrte Schlacke, Pflaster aus Schmiedeplatten, Glutrisse (eigene Tiles) |
| **Requisiten** | Ambosse, Schmelztiegel, Kettenhaufen, Schlote, Statuen |
| **Lichtstimmung** | gedämpft, rauchig; Licht kommt vor allem **von unten** aus den Glutrissen. Hauptlicht von oben links bleibt schwach erhalten |
| **Partikel** | Ascheregen (fallende graue Flocken), aufsteigende Glutfunken, Hitzeflimmern **nur** über Glutrissen und nur als einfacher Sprite-Effekt (kein Vollbild-Shader) |
| **Mechanik-Darstellung** | **Glutrisse** sind eine **Umweltgefahr**: Kern `ember_300`, Rand `ember_500`, dazu **ein 1-px-Saum in `danger.rim`**, der mit 1 Hz pulst. **Glutsturm:** jede Aschesäule bekommt einen Standard-Kreistelegraph (7.5) |

### 5.6 Verdammnis (`damnation`)

| Aspekt | Vorgabe |
|---|---|
| **Farbschwerpunkt** | dunkles Violett, verwittertes Gold, Schwarz |
| **Tokens** | `floor` `#1E1724`, `floor_alt` `#261D2E`, `detail` → `gold_700` (Intarsien), `obstacle` → `anthracite_600` mit `violet_700`, `accent` → `violet_400`, `ambient` `#7A6A90`, `particle` → `ash_500`, `rim_light` `#B8A8D0` |
| **Motive** | verfallene Kathedralen mit gebrochenem Maßwerk, **Käfige voller Seelen**, gestürzte Heiligenstatuen, Weihrauchfässer, Chorgestühl, Glockentürme, Gebetsketten |
| **Bodentiles** | Kathedralenboden mit Goldintarsien, gesprungene Grabplatten, Teppichreste, Kerzenwachs (Dekal) |
| **Requisiten** | Säulen mit Maßwerk, Seelenkäfige, Heiligenstatuen (kopflos), Kerzenständer, Lesepulte |
| **Lichtstimmung** | violette Grundstimmung, **goldene Lichtschächte** durch zerbrochene Fenster (statische additive Verläufe, Deckkraft ≤ 0,12), Kerzenlicht punktuell |
| **Partikel** | Kerzenasche, schwarze Federn, Weihrauchschwaden, schwach leuchtende Seelen in Käfigen (blasses Lavendel `#D8CCF0`, nicht `damage.soul`) |
| **Mechanik-Darstellung** | **Glockentürme:** 1,0 s vor der Schockwelle schwingt die Glocke sichtbar, dann ein Ring-Telegraph (7.5) vom Turm aus. **Totenglocke:** die Vignette pulst im Takt (≤ 1 Hz) in `violet_700`; Gegner bekommen kurze Bewegungsschlieren |

### 5.7 Abgrund (`abyss`)

| Aspekt | Vorgabe |
|---|---|
| **Farbschwerpunkt** | Schwarz, dunkles Violett, kaltes Blau |
| **Tokens** | `floor` `#17141F` (Trümmerboden), `floor_alt` `#1E1A28`, `detail` → `violet_800`, `void` → `void`, `obstacle` → `anthracite_700` mit `blue_700`, `accent` → `violet_500`, `ambient` `#5A5A78`, `particle` → `blue_300`, `rim_light` → `blue_400` |
| **Motive** | schwebende Trümmer aller Regionen (Wurzeln, Kathedralenteile, Glocken, Ketten), Reste des Thrones von Nhal, **Augen in der Dunkelheit**, verdrehte Schwerkraft |
| **Bodentiles** | zersprungene Felsinseln über der Leere, Kanten mit 1-px-Kaltlicht (`blue_400`), durch Risse sichtbare Leere |
| **Requisiten** | schwebende Trümmerblöcke, umgedrehte Säulen, gebrochene Kronenfragmente |
| **Lichtstimmung** | fast kein Umgebungslicht (50 %). Das Funkenlicht dominiert. Kaltes Kantenlicht von **unten** aus der Leere |
| **Partikel** | „nach oben fallender“ Staub, Leere-Funken, langsame Verzerrungsringe (wenige, große Sprites) |
| **Mechanik-Darstellung** | **Leerezonen** (Sog): Spirale in `mechanic.pull` mit nach innen wandernden Partikeln, kein Signalrot. **Riss:** Zonen werden durch leuchtende Trennlinien in `blue_300` markiert, Sogrichtung mit Pfeilpartikeln. **Augen** sind Hintergrund: größer als Gegner, unscharf, ohne Outline, langsames Blinzeln, nie im Spielfeld |

### 5.8 Refugium (`sanctum`, Hub)

Ruinen einer Kapelle am Rand der Welt; der einzige warme Ort. Sieben Feuerschalen stehen für die Sieben Flammen; jede zurückgeholte Krone entzündet eine davon (`GAME_DESIGN.md` 3.4). Farbschwerpunkt: Anthrazit, verwittertes Gold, Funkenlicht. Mit jeder Krone wird das Bild etwas wärmer und heller.

---

## 6. Charaktere, Gegner und Bosse

### 6.1 Funkenträger: gemeinsame Regeln

- **Funkensaum:** 1-px-Outline in `color.player.outline` um Spieler, Gefährten und Beschwörungen. Nur Verbündete tragen ihn. Er wird durch keinen Effekt verändert.
- **Funkenpunkt:** Jeder Funkenträger trägt den Funken sichtbar als 1–2 Art-Pixel großen Punkt in `color.player.core` mit kleinem Glühen. Ort je Pfad (6.2).
- **Größe:** Körper 20–24 Art-Pixel hoch. Damit ist der Spieler größer als jeder `swarm`-Gegner und ungefähr so groß wie Standardgegner.
- **Rüstungen** sind schwarz (`anthracite_600`–`anthracite_500`) mit Besatz aus verwittertem Gold. Stoffe in Blut, Violett oder Blau, stark entsättigt.
- **Beschwörungen** (`summon`) haben zusätzlich Deckkraft 0,85 und einen kleinen Funkenpunkt über dem Kopf. So sind sie trotz untoter oder dämonischer Gestalt sofort als Verbündete erkennbar.
- **Unverwundbarkeit nach Treffer** (0,5 s): kein schnelles Blinken, sondern halbtransparente Figur (0,6) mit unverändertem Saum.

### 6.2 Silhouettenregeln der drei Pfade

| Pfad | Grundform | Silhouette | Material | Funkenpunkt | Leitmotiv |
|---|---|---|---|---|---|
| **Way of Steel** (`steel`) | **Trapez ▽** – breite Schultern, schwerer Oberkörper | kantig, symmetrisch, große sichtbare Waffe (≥ 60 % der Körperhöhe) | schwarze Platte, Kettenhemd, Leder, Gold nur als Besatz | **Funkenherz:** glühender Schlitz in Brustplatte oder Visier | Eid, Stahl, Last; keine schwebenden oder leuchtenden Teile außer Funke und `radiant` |
| **Arcane Power** (`arcane`) | **Dreieck △** – schmal oben, weit unten | fließend, hohe Kopfbedeckung (Kapuze, Kragen, Hut), Robe mit Sekundärbewegung (2 Frames) | Stoff, Knochen, Glas, schwebende Foki | in der Hand, im Fokus oder in einer Laterne | Wissen, Preis, Kontrolle; Schulfarbe in Säumen und Fokus |
| **Union** (`union`) | **Raute ◇** – mittelbreit, asymmetrisch | eine Seite gepanzert, die andere Stoff oder Rune | halbe Platte, Robe, Runenlinien auf der Waffe | im Knauf oder in der Klinge | Gleichgewicht; Runenlinien der Waffe leuchten in Schulfarbe |

**Prüfung:** Werden die drei Startklassen (Warrior, Elementalist, Magic Swordsman) als schwarze Silhouetten nebeneinander gelegt, muss der Pfad ohne Farbe erkennbar sein.

### 6.3 Leitmotive der Klassen (Richtwert)

Jede Klasse bekommt **ein** unverwechselbares Silhouettenmerkmal am Kopf oder an den Schultern, **einen** Farbakzent aus der Palette und ihre Leitwaffe (Kanon 8.13). Die folgende Tabelle ist ein Vorschlag für `CLASS_SYSTEM.md` und die Sprite-Erstellung.

| Klasse | Silhouettenmerkmal | Farbakzent |
|---|---|---|
| `warrior` | offener Helm mit Nackenschutz, Rundschild | Gold, verblasster Wappenrock |
| `knight` | geschlossener Helm mit **Spitzbogen-Sehschlitz**, Turmschild; schwerste Silhouette | Gold |
| `paladin` | glockenförmiger Helm, goldener Ring hinter dem Kopf (Eid), Hammer | `radiant` |
| `berserker` | kein Helm, wirre Mähne, schwarze Bandagen, gebückte Haltung, Axt | Blutrot |
| `assassin` | Kapuze, Halbmaske, schmalste Silhouette, zwei Dolche | Anthrazit, Blutrot |
| `weaponmaster` | Waffengestell auf dem Rücken mit mehreren sichtbaren Griffen (Fächerform) | Gold, Rost |
| `gladiator` | Kamm aus Kettengliedern auf dem Helm, Rundschild, Speer | Rost, Gold |
| `duelist` | Krempenhut, schlanke vertikale Linie, Rapier | Blutrot |
| `spearmaster` | Speer oder Hellebarde überragt den Körper deutlich (Diagonale) | Anthrazit, Gold |
| `hunter` | Fellumhang mit Kapuze, Bogen; Begleithund | verrottetes Grün |
| `elementalist` | hoher Kragen, Stab mit drei schwebenden Elementsteinen | Elementar dreigeteilt |
| `necromancer` | zerfetzte Robe, Knochenschulter, Rippenamulett mit Funke | `necrotic` |
| `warlock` | Ketten mit Siegeln, eine schwarz verbrannte Hand | `corruption`, Blutrot |
| `arcanist` | zwei kreisende Runenringe um den Oberkörper | `chaos` |
| `druid` | Kapuze aus Ästen, Moosmantel; Verwandlungen als eigene Sprite-Sätze (**nach der ersten spielbaren Version** – DECISIONS 5.1, ART A7) | `necrotic`, Elementar |
| `summoner` | Seelenkäfig an einer Kette, schwebende Siegel | `soul` |
| `illusionist` | Maske mit zwei Gesichtern, kreisende Spiegelscherben | `shadow` |
| `runemage` | kreisende Runensteine, leuchtende Tätowierungen | Elementar, `chaos` |
| `soul_mage` | Schleier, Laterne mit wirbelnden Seelen | `soul` |
| `magic_swordsman` | linke Seite Halbplatte, rechte Seite Robe, Klinge mit Elementrinne | Elementar |
| `battlemage` | übergroße Schulterplatte, schwebender Fokus neben dem Hammer | `chaos` |
| `runeknight` | Runenschild, Runen auf der Rüstung leuchten | Elementar |
| `bloodblade` | blutrote Schärpe, Halbmaske, Blutklinge mit Rinne | `blood` |
| `shadowblade` | Schattentuch, das von den Schultern raucht, Doppelklingen | `shadow` |
| `dragon_knight` | Schuppenpanzer, Helm mit schnauzenförmigem Visier, Lanze | `fire`, Blutrot |
| `soul_warrior` | Großschwert, gebundene Seelen als Fäden um den Körper | `soul` |
| `storm_knight` | Blitzableiter-Spitzen an den Schulterplatten, Hammer | `lightning` |
| `arcane_duelist` | asymmetrischer Umhang, Rapier und Zauberstab | `chaos`, `soul` |

### 6.4 Gegner: Formensprache pro Rolle

**Grundregeln für alle Gegner (Vorgabe):**
- Kalt, dunkel, entsättigt (1.3). Keine warmen hellen Töne, kein Funkensaum.
- 1-px-Outline in `black`, dazu Kantenlicht oben links in `color.region.<id>.rim_light`.
- **Augen** sind der wichtigste Akzent: in Ruhe kalt und blass (`rim_light` der Region); **während des Angriffsaufbaus glühen sie in `danger.rim`**. Das ist die kleinste Stufe der Gefahrensprache. Rot glühende Augen sind deshalb **exklusiv** das Angriffssignal der Gegner: Die Spielfigur (Verderbnisstufe 3) nutzt `corruption.eye` (3.3.7), und unter Abyss Gaze werden Gegner außerhalb des Sichtfelds **ohne Augen** gezeigt (7.6; DR C20).
- Gegnerdesigns sind eigene Entwürfe pro Region, abgeleitet aus Lore und Motiven von Abschnitt 5 (z. B. Wurzelleichen im Wald, ertrunkene Chorknaben im Versunkenen Königreich). Konkrete Gegner legt `ENEMY_BOSS_DESIGN.md` fest.

| Rolle | Formensprache | Größe | Bewegung | Lesbarkeitsmerkmal |
|---|---|---|---|---|
| `swarm` | klein, rund, geduckt, viele Beine oder Fetzen; einfache Form | kleinste Klasse | ruckartig, in Masse | liest sich als **Fläche**, nicht als Individuum; dunkelster Gegnertyp |
| `brute` | **Quadrat** – massig, blockartig, breiter Stand | groß | langsam, schwer | Masse und Breite |
| `ranged` | **senkrechtes Rechteck** – groß und dünn, Emitter (Auge, Laterne, Bogen) deutlich sichtbar | mittel | hält Abstand | Emitter leuchtet beim Aufbau auf |
| `charger` | **Keil** – waagerecht, nach vorn geneigt, Hörner oder Klingen vorn | mittel | Stillstand, dann Sprint | Linien-Telegraph vor dem Ansturm |
| `support` | **Kreis mit Aufsatz** – schwebend, Halo, Banner oder Glocke | mittel | bleibt hinter anderen | sichtbarer Aura-Ring (`gold_600`, Punktmuster) um gestärkte Gegner |

### 6.5 Elite, Miniboss und Sondergegner

| Typ | Kennzeichnung (Vorgabe) |
|---|---|
| `elite` | (1) **Dornenkrone-Rune** schwebt über dem Kopf (Glyphe, 9 × 7 Art-Pixel), (2) 1-px-Saum in `violet_300`, (3) langsam aufsteigende Aura-Partikel (≤ 4/s), (4) kleine Lebensleiste über der Figur. Grundsprite wie der Basisgegner, wahlweise eine eigene größere Variante. |
| `miniboss` | eigener Sprite (64 × 64), Namensbanner beim Auftritt, Lebensleiste im HUD (`UI_UX_GUIDELINES.md`), dunkler Runenkreis am Boden unter der Figur |
| `boss` | eigener Sprite (6.6), Bossleiste, Namensbanner, **Runenkreis am Boden**, der die Trefferfläche zeigt, Auftrittsanimation |
| `abyss_herald` | eigener Sprite: **schwarze Silhouette** (`corruption.black_flame`) mit Rissen in `damage.corruption`, Elite-Saum und eigene Glyphe (Auge im Dornenring); zieht einen kurzen Ascheschweif |
| `revenant` | Sprite des Originals, Deckkraft 0,8, **Doppelbild-Kante** in `ash_400` (1 px versetzt), violettes Bodenglühen (`violet_400`) beim Aufstehen (2 s, `CORRUPTION_SYSTEM.md` 6.6) |

### 6.6 Bosse: visuelles Konzept

Alle Bosse sind eigene Entwürfe (Kanon `GAME_DESIGN.md` 5). Jeder Boss hat **eine** Grundsilhouette, die über alle Phasen erkennbar bleibt, und eine Signatur-Telegraphform. Mechaniken legt `ENEMY_BOSS_DESIGN.md` fest; die Konzepte hier sind anpassbar.

| Boss | Silhouette und Konzept | Palette | Phasen (visuell) | Signatur |
|---|---|---|---|---|
| **Bone King** (`bone_king`) | Riesiger Skelettkönig, durch dessen Knochen Wurzeln gewachsen sind. Seine Krone besteht aus **eingewachsenen Fingerknochen und Wurzeln**. Im Brustkorb hängt eine erloschene Laterne: die Flamme von Veyrwald. 128 × 128. | Knochen (`bone_100`–`ash_500`), Moos `rot_500`, Anthrazit | P1: halb im Grabhügel, langsam, Wurzeln halten ihn. P2 (50 %): reißt sich los, Wurzeln fallen ab, Knochensplitter kreisen um ihn | Knochenwellen als Linien-Telegraphs aus dem Boden; beschworene Skelette steigen aus Wurzelgräbern |
| **Fallen Queen** (`fallen_queen`) | Ertrunkene Königin; Haar und Schleppe schweben, als wäre sie noch unter Wasser. Die Schleppe ist schwarzes Wasser, das in Pfützen auf den Boden fließt. Krone aus korrodiertem Gold mit Seepocken, kleine Glocken am Saum. 128 × 160. | kaltes Blau, Schwarz, verwittertes Gold | P1: schreitet, Wasser folgt ihr. P2 (50 %): Krone zerbricht zur Hälfte, ihr Körper wird teilweise zu Wasser, Glocken läuten bei jedem Angriff | Gezeitenwellen als breite Rechteck-Telegraphs; Wasserflächen mit `mechanic.slow_water` |
| **Blood Judge** (`blood_judge`) | Hagerer, überlanger Richter in schwerem Talar, Augenbinde aus getränktem Stoff. Trägt eine **Waage mit zwei Kronen** in den Schalen (Karvath und Ostrel). 128 × 192, betont vertikal. | Blutrot, Anthrazit, Rost | P1: urteilt mit der Waage. P2 (66 %): Pfähle wachsen um die Arena. P3 (33 %): Augenbinde fällt, darunter zwei leere, glühende Augenhöhlen; die Waage kippt endgültig | „Urteile“: markierte Zonen mit Waagen-Glyphe; Bestrafungen für Stillstand werden als Ring um den Spieler angekündigt |
| **Devourer** (`devourer`) | Gewaltiges, aschehäutiges Maul auf kurzen Beinen; durch Risse im Bauch sieht man die verschluckte Schmiedeflamme Pyrrhens glühen. **Wächst** in drei Stufen (96 → 128 → 160) – drei eigene Sprite-Sätze, keine Skalierung. | Anthrazit, Glut, verwittertes Gold | P1–P3: jede Phase eine Größenstufe; Glut im Inneren wird heller, Risse breiter | Sog-Kegel vor dem Maul (`mechanic.pull` plus Gefahrensaum, weil Schaden folgt); verschlingt Pickups sichtbar |
| **The Silent Choir** (`silent_choir`, **bestätigt** – DECISIONS Q3) | Drei bis fünf schwebende Priestergestalten mit zugenähten Mündern, verbunden durch einen goldenen Heiligenschein-Ring, der sie wie ein einziges Wesen zusammenhält. Je Körper 48 × 64. | dunkles Violett, verwittertes Gold, Schwarz | P1: Körper im Kreis. P2: Ring zerbricht, Körper trennen sich. P3: verbleibende Körper verschmelzen zu einer größeren Gestalt | **Rhythmus sichtbar machen:** jeder „Ton“ ist ein Ring-Telegraph, dessen Füllung im Takt wächst; ein kleines Taktsymbol über jedem Körper zeigt, wer als Nächstes „singt“ |
| **The Origin** (`the_origin`) | Formlose Dunkelheit: ein Gebilde aus Leere voller Augen, dessen Geometrie sich verschiebt; in seiner Mitte schwebt die Krone von Nhal. Mehrteilig (Kern 192 × 192 plus Teile). Er **schluckt Licht**: In seiner Nähe wird der Funkenlichtradius kleiner (Mindesthelligkeit bleibt). | Schwarz, dunkles Violett, kaltes Blau; Krone in gedämpftem Gold | P1: Kern und Tentakel aus Leere. P2: zitiert verzerrt Formen früherer Bosse (Wurzeln, Wasser, Pfähle, Glut, Chorring) in Schwarz-Violett. P3: Arena zerfällt in Trümmerinseln | Telegraphs aller früheren Bosse in einheitlicher Gefahrensprache, nur ihre Form erinnert an den Ursprung |

**Abgrundecho** (`CORRUPTION_SYSTEM.md` 9.3): Bosse mit Abgrundecho tragen zusätzlich schwarze Flammen am Rand der Silhouette (`corruption.black_flame` mit `tier_4`-Saum). Ihre zusätzliche Angriffsvariante nutzt die Standard-Gefahrensprache.

---

## 7. Effekte

### 7.1 Grundregeln

1. **Saum-Regel:** Nur gegnerische Gefahren tragen einen **Signalrot-Saum**. Spieler-Effekte tragen nie Signalrot.
2. **Kern-Regel:** Spieler-Projektile haben einen **hellen Kern** (L* ≥ 80) und einen farbigen Rand. Gegnerische Projektile haben einen **dunklen Kern** (`danger.core`), einen Signalrot-Saum und einen 1-px-Innensaum in `danger.rim_inner`. Ausnahme `shadow` und `corruption` beim Spieler: dunkler Körper, aber ein heller, gesättigter Rand (L* ≥ 55) und nie Signalrot.
3. **Spieler-Effekte** liegen unter gegnerischen Gefahren (2.8) und sind in der Deckkraft begrenzt.
4. **Schadensart** wird durch Farbe **und** Formsprache **und** Glyphe erkennbar (7.2).
5. **Blitzen:** Effekte flackern höchstens mit 3 Hz.
6. Elementreaktionen (`MAGIC_SYSTEM.md`) zeigen beide beteiligten Farben in **geteilter Geometrie** (z. B. halb Flamme, halb Kristall), nicht als Mischfarbe.

### 7.2 Effektsprache pro Schadensart und Magieschule

| Schadensart (Schule) | Formsprache | Bewegung | Partikel | Licht | Aufprall | Glyphe |
|---|---|---|---|---|---|---|
| `physical` | harte Bogen-Schlieren, gerade Stöße | schnell, 2–3 Frames | Funken (2–4 px), Staub | keins | kurzer heller Strich, Staubwolke | Klinge |
| `fire` (`elemental_magic`) | züngelnde, unregelmäßige, aufsteigende Formen | flackernd, steigt | Glut steigt, Rauch | warm, klein | Stichflamme, dann Rauch | Flammenzunge |
| `frost` (`elemental_magic`) | kristallin, scharfkantig, sechseckig | langsam, starr | Eissplitter fallen, Reif | kalt, klein | sternförmiger Splitterbruch | Sechseck-Kristall |
| `lightning` (`elemental_magic`) | gezackte Linien, Ketten von Ziel zu Ziel | sofort, 1–2 Frames | Funkenbögen | hell, kurz | Verästelung am Ziel | Zickzack |
| `necrotic` (`necromancy`) | tropfend, zerfließend, nach unten sinkend | träge | Sporen, Knochensplitter | **keins** (matt) | Fäulnisfleck am Boden (kurz) | Schädel |
| `blood` (`blood_magic`) | flüssige Bögen, Tropfen, Fäden, die zum Spieler zurückfließen | schwungvoll | Tropfen mit Glanzpunkt | dunkler Glanz | Spritzer (bei „Blut aus“: Ichor, 7.8) | Tropfen |
| `soul` (`soul_magic`) | geisterhafte Schweife, Spiralen, Schleier | gleitend, wellig | Wisps | weich | Seelenblitz nach oben | Seelenflamme |
| `shadow` (`shadow_magic`) | Rauchklauen, dunkler Körper, kalter heller Rand | lautlos, plötzlich | Rauchfetzen | dunkelt ab, Rand hell | Riss aus Dunkelheit | Sichelmond |
| `chaos` (`chaos_magic`) | fraktale Splitter, wechselnde Formen | zitternd, unstet | Splitter wechselnder Größe | pulsierend (≤ 3 Hz) | unregelmäßige Explosion | gebrochener Stern |
| `corruption` (`corruption_magic`, Pakte) | schwarze Flammen, Dornen, Risse | kriechend | Ascheflocken | dunkel mit violettem Rand | Risse im Boden (kurz) | Dornenring |
| `radiant` (Funke) | klare Geometrie: Strahlen, Ringe, Halos | ruhig, mächtig | goldene Funken | **stark, warm** | Lichtring | Funkenraute |

**Schadenszahlen** (standardmäßig an, abschaltbar – entschieden: DECISIONS Z4, ART A9):
- Farbe = `color.damage.<art>` (Blut: `damage_number.blood`), 1-px-Kontur `black`, eigene Bitmap-Pixelschrift.
- **Kritischer Treffer:** 1,5-fache Größe, Kontur in `spark_300`, `!` hinter der Zahl.
- **Geteilter Schaden** (Hybridwaffen): eine Zahl in der Farbe des größeren Anteils mit der Glyphe des kleineren.
- Zusammenfassen: Treffer auf dasselbe Ziel innerhalb von 150 ms werden addiert. Höchstens 50 Zahlen gleichzeitig (7.7).
- Heilung: `ui.heal_number` mit `+`. Erlittener Schaden des Spielers wird nicht als Zahl über der Figur gezeigt (Lebensleiste und Treffer-Vignette reichen).

### 7.3 Statuseffekt-Indikatoren

Jeder Status hat eine **eigene Glyphen-Form**. Kein Statuspaar unterscheidet sich nur durch die Farbe.

| Status | Glyphe (Form) | Farbe | Darstellung am Gegner | Stapel |
|---|---|---|---|---|
| `bleed` | Tropfen | `damage.blood` | dunkle Tropfen fallen (≤ 2/s) | Zahl am Pip |
| `burn` | Flammenzunge | `damage.fire` | 2–3 Flammenpixel auf dem Kopf | – |
| `chill` | Sechseck | `damage.frost` | Blautönung 8 % je Stapel, Reifkante | Punkte 1–5 |
| `freeze` | Raute mit Eisblock-Rahmen | `damage.frost` + `bone_100` | Eisblock-Overlay, Animation angehalten | – |
| `shock` | Zickzack | `damage.lightning` | kleiner Bogen springt alle 0,4 s | – |
| `stun` | Ring aus drei Punkten | `bone_100` | rotierender Ring über dem Kopf | – |
| `slow` | Sanduhr | `blue_300` | Laufanimation verlangsamt, Schliere hinter der Figur | – |
| `weaken` | zerbrochene Klinge | `ash_500` | Entsättigung 30 % | – |
| `armor_break` | gesprungener Schild | `rust_300` | Splitter bei jedem Stapel | Punkte 1–5 |
| `mark` | Kreis mit vier Kerben | `gold_300` | Rune am Boden unter dem Ziel | – |
| `rot` | Schädel | `damage.necrotic` | grüne Flecken, Fliegenpixel | Punkte 1–5 |
| `curse` | Siegel mit umgekehrtem Auge | `violet_300` | Siegel kreist langsam über dem Kopf | – |
| `fear` | aufgerissenes Auge | `damage.shadow` | Zittern, dunkler Schleier | – |
| `soul_mark` | Seelenflamme | `damage.soul` | kleines Dochtlicht über dem Kopf | – |
| `taint` | Dornenring | `damage.corruption` | schwarz-violette Adern | Punkte 1–5 |

**Anzeige-Regeln (Vorgabe):**
- **Normale Gegner:** höchstens **2 Status-Pips** (7 × 7) über dem Kopf, nach Priorität (Kontrollstatus vor Schaden über Zeit vor Markierungen); höchstens **eine** Tönung gleichzeitig (Priorität: `freeze` > `chill` > `weaken` > Rest).
- **Elites, Miniboss, Boss:** alle Status als Icon-Reihe an der Lebensleiste (UI).
- **Spieler:** Status, die ihn treffen können (`bleed`, `burn`, `chill`, `slow`, `rot`, `curse`), als 16 × 16-Icons im HUD mit Restdauer; am Modell nur eine leichte Tönung, die den Saum nie verändert.
- Verderbnis-Anzeigen der Verbesserungen (Raserei, Schleier, Hunger usw.) gestaltet `UI_UX_GUIDELINES.md` mit Glyphen aus dieser Formensprache.

### 7.4 Treffer und Tod

- Gegner-Treffer: Weißblitz 1 Frame, Rückstoß, Funken in der Farbe der Schadensart (≤ 3 Partikel).
- `swarm`-Tod: gemeinsamer Asche-Zerfall (4 Frames, Farbe = `color.region.<id>.particle`), ≤ 3 Partikel.
- Elite-Tod: eigener Zerfall, Dornenkrone zerbricht, Bildschirmwackeln 2 px.
- Spieler-Tod: Figur fällt, der Funke löst sich und fliegt nach oben aus dem Bild („Der Funke erlischt.“).

### 7.5 Telegraph-Standard (einheitliche Gefahrensprache)

**Vorgabe für alle gegnerischen Angriffe, Regionsgefahren und Bossmechaniken.**

**Aufbau eines Boden-Telegraphs:**

| Element | Darstellung |
|---|---|
| **Saum** | 2 Art-Pixel `danger.rim`, erscheint **sofort vollständig** in der endgültigen Form und Größe |
| **Innensaum** | 1 Art-Pixel `danger.rim_inner` innen am Saum (macht den Telegraph in Graustufen und auf roten Böden lesbar) |
| **Schraffur** | Diagonalschraffur 45°, 1 px breit, Abstand 4 px, `danger.hatch` (Deckkraft 0,30) |
| **Füllung** | `danger.fill`, wächst vom Ursprung (Kreis: von der Mitte; Linie und Kegel: vom Angreifer aus) bis zum Saum. **Erreicht die Füllung den Saum, löst der Angriff aus.** Deckkraft steigt von 0,15 auf 0,40 |
| **Auslösung** | 1 Frame Aufhellen der ganzen Fläche in `danger.rim_inner` (≤ 60 ms), dann Treffereffekt; Telegraph verschwindet in 0,15 s |
| **Puls** | Saum pulst höchstens mit 2 Hz in der Helligkeit (kein Blinken) |

**Formen:**

| Form | Verwendung |
|---|---|
| Kreis | Einschläge, Aschesäulen, Sprünge |
| Kegel | Atem-, Schwung- und Sogangriffe |
| Linie / Rechteck | Anstürme (`charger`), Knochenwellen, Gezeitenwellen, Strahlen |
| Ring (Donut) | Schockwellen von außen nach innen oder innen nach außen (Glockentürme, Chor) |
| Kreuz / Muster | Bossmuster aus mehreren Grundformen |
| Ganze Arena | Saum am Bildschirmrand plus **sichere Zonen** (siehe unten) |

**Sichere Zonen:** Saum in `safe.rim`, **Punktmuster** statt Schraffur, keine Füllung. Nie Signalrot.

**Stufen:**

| Stufe | Mindestdauer (`GAME_DESIGN.md` 9.5) | Zusätze |
|---|---|---|
| Normaler Gegner | 0,6 s | Augen glühen in `danger.rim` |
| Elite, Miniboss | 0,6–1,0 s | wie normal, Telegraph etwas breiterer Saum (3 px) |
| Boss-Großangriff | **1,0 s** | Runen-Glyphe in der Mitte, **Randpfeil** in `danger.rim` am Bildschirmrand, wenn der Ursprung außerhalb des Bildes liegt; Tonsignal (`AUDIO_DESIGN.md`) |

**Gegnerische Projektile:** dunkler Kern, Signalrot-Saum, 1-px-Innensaum, mindestens 6 Art-Pixel groß, kurzer Schweif. Die Schadensart darf als Tönung im Kern oder in den Partikeln erscheinen, nie anstelle des Saums.

**Nahkampf und Kontakt:** Angriffsaufbau als Pose (2.5) plus rote Augen. Bei größeren Gegnern zusätzlich ein Kreis- oder Kegel-Telegraph.

**Fernkampf-Aufbau:** Der Emitter leuchtet auf, dazu eine dünne Ziellinie in `danger.rim` (Deckkraft 0,5) bei gezielten Schüssen.

**Umweltgefahren** (z. B. Glutrisse): dauerhafte Gefahren tragen einen pulsierenden 1-px-Saum in `danger.rim` (1 Hz), ihre Füllung bleibt in Regionsfarbe.

**Schutz der Lesbarkeit:** Telegraph-Saum in Ebene 11 (2.8), unberührt von Licht, Nebel, Vignette, Verderbnis-Farbverschiebung und Abyss Gaze (`CORRUPTION_SYSTEM.md` 6.8, 12.6).

### 7.6 Verderbnis-Stufen visuell

Umsetzung von `CORRUPTION_SYSTEM.md` 10. Leitmotiv: Das warme Licht des Funkens wird kälter und dunkler. Effekte einer Stufe **ersetzen** die der vorigen.

**Spielfigur:**

| Stufe | Veränderung | Werte (Startwerte) |
|---|---|---|
| 0 `pure` | Funkenpunkt warm, Licht `player.light` | Lichtradius 100 % |
| 1 `tainted` | dunkle Adern (`corruption.vein`) als Overlay; Funke flackert | Flackern ±15 % Helligkeit, ≤ 2 Hz |
| 2 `defiled` | violetter Rauch steigt auf (`corruption.smoke`); Funkenlicht wird kühler | ≤ 4 Rauchpartikel/s; Lichtfarbe 30 % in Richtung `#D8C8E8` |
| 3 `lost` | Augen glühen in `corruption.eye` (dunkles Rosenrot, **nie** Signalrot, kein Pulsieren; 3.3.7), Risse in der Rüstung (Overlay); Licht kleiner | Lichtradius 85 % |
| 4 `abyss_touched` | **schwarzer Funke:** Funkenpunkt wird `corruption.black_flame` mit Saum `black_flame_rim`, Ascheschweif | ≤ 8 Aschepartikel/s; Lichtradius 75 %, Lichtfarbe `#B8A8C8` |

Auf jeder Stufe gilt: **Spielersaum unverändert**, Mindesthelligkeit der Umgebung unverändert. Die Overlays (Adern, Risse) sind pro Pfad-Grundfigur einmal zu zeichnen und passen auf alle Klassen des Pfades.

**HUD:** Farben, Muster und Stufen-Glyphen aus 3.3.7. Dauerhafter Anteil gefüllt, temporärer Anteil schraffiert (`CORRUPTION_SYSTEM.md` 10.1). Bei Stufenwechsel ein kurzes Aufleuchten der Stufen-Glyphe (höchstens einmal pro 2 s). Detail: `UI_UX_GUIDELINES.md`.

**Umgebung:**

| Stufe | Farbverschiebung (Tönungsebene) | Vignette (Deckkraft) | Umgebungspartikel | Sonstiges |
|---|---|---|---|---|
| 0 | – | 0,10 (Grundwert) | ×1,0 | – |
| 1 | 5 % in Richtung `violet_700` | 0,15 | ×1,15 | – |
| 2 | 10 % in Richtung `violet_600` | 0,25 | ×1,3 | – |
| 3 | 12 % `violet_600` + 4 % `blood_700` | 0,35 | ×1,5 | Mond- und Kantenlicht färbt sich blutrot (wo vorhanden) |
| 4 | 12 % `violet_600` + 8 % `blood_700` | 0,45 | ×1,75 | gelegentlich Ascheflocken in `corruption.black_flame` |

- Umsetzung über eine **einfache Tönungsebene** (Vollbild-Rechteck, Multiplikation oder Overlay), kein teurer Post-Processing-Shader.
- Die Partikel-Faktoren gelten **innerhalb** der Obergrenze aus 7.7 (`CORRUPTION_SYSTEM.md` 10.3).
- Option „Verderbnis-Bildeffekte reduzieren“: Farbverschiebung, Vignette und Verzerrung je −50 % (`CORRUPTION_SYSTEM.md` 12.9).
- **Nie betroffen:** Telegraphs, gegnerische Projektile, Pickups im Sichtbereich, Spielersaum.

**Pakt-spezifische Darstellungen** (Rahmen, Detail mit UI/UX und Gameplay):
- Shadowheart-Schleier: dunkle Hülle um den Spieler (`violet_800`, Deckkraft 0,4) mit hellem Rand in `damage.shadow`; der Spielersaum liegt darüber.
- Madness-Wahnphase: Bildrand pulst in `violet_500` (≤ 2 Hz), Randverzerrung höchstens 2 % der Bildbreite, nur im äußeren Rand.
- **Abyss Gaze** (`CORRUPTION_SYSTEM.md` 6.8; DR C20): dunkle Vignette ab 55 % des Bildschirmradius. Außerhalb davon:
  - **Gegner** nur als **heller Umriss** in `corruption.gaze_outline` (1 px; Option „hoher Kontrast“, Einstellung `high_contrast_outlines`: 2 px), Innenfläche in der Vignettenfarbe, **ohne Augen und ohne Augenleuchten** – auch nicht während eines Angriffsaufbaus. Elite-Rune und Boss-Runenkreis bleiben als Umriss erkennbar.
  - **Spieler-Projektile und -Effekte** ebenfalls nur als Umriss.
  - **Telegraphs (Saum, Innensaum, Schraffur, Füllung), gegnerische Projektile, Ziellinien von Fernkämpfern und Randpfeile** werden **voll und unverändert über der Vignette** gezeigt (Ebenen 5, 10, 11). Damit bleibt jede Gefahr lesbar, obwohl die Augen fehlen.
  - Pickups und Altäre außerhalb sind nicht sichtbar (Altar über den HUD-Pfeil).
- Cinder Veins: Aschespur als Bodenzone (Ebene 4) in `anthracite_500` mit Glutkörnern in `damage.corruption`, **kein** Signalrot.
- Restless Dead: violettes Bodenglühen (`violet_400`), 2 s.

### 7.7 Budget-Regeln für Partikel und Licht

**Startwerte**, endgültig festgelegt vom performance-engineer.

| Bereich | Obergrenze (gleichzeitig aktiv) | Bei Überschreitung |
|---|---|---|
| **Partikel gesamt** | **1200** | Abbau nach Priorität (unten) |
| davon gegnerische Angriffe und Telegraphs | 200 reserviert | **werden nie gekürzt** |
| davon Spieler-Waffen und -Zauber | 600 | ältere Partikel sterben früher, Emissionsrate sinkt |
| davon Treffer und Tode | 250 | `swarm`-Tode ohne Partikel, nur Sprite-Zerfall |
| davon Umgebung (inkl. Verderbnis) | 150 | wird zuerst gekürzt |
| Emitter gleichzeitig | 40 | |
| Additive Licht-Sprites sichtbar | 48 | kleinste und fernste zuerst aus |
| Schadenszahlen sichtbar | 50 | Zusammenfassen, dann älteste ausblenden |
| Nebelschichten (bildschirmgroß) | 3 | |

- **Abbau-Priorität** (zuerst gekürzt → nie gekürzt): Umgebung → Tode → Treffer → Spieler-Effekte → Elites und Bosse → gegnerische Gefahren.
- Partikel-Texturen kommen aus dem Kern-Atlas, maximal 8 × 8 Art-Pixel, Objekt-Pooling (Skill `game-performance`).
- Keine Emission außerhalb des Bildschirms (Ausnahme: Randpfeile).
- **Überzeichnung:** höchstens 3 bildschirmgroße transparente Ebenen übereinander (Nebel, Dunkelheit, Vignette/Tönung).
- Option **Partikeldichte** 100 / 60 / 30 %: wirkt auf alle Bereiche außer den gegnerischen Gefahren.

### 7.8 Barrierefreiheit der Effekte

Optionen (Umsetzung und Menü: `UI_UX_GUIDELINES.md`):
- **Blut** (entschieden – DECISIONS Q10; ART K4 angenommen, Kanon 8.18): Standard **an, stilisiert** (Tropfen, Fäden, flache Lachen; keine Zerstückelung, keine Innereien; Leichen bleiben nicht liegen, Gegner zerfallen, 7.4). Option **„Blut aus“** (Einstellungs-ID `blood_display`, Kanon 2.3): Blutpartikel und Spritzer werden zu schwarzem Ichor (`anthracite_700` mit `ash_600`-Glanz). Blutlachen in den Blutlanden bleiben als Mechanik sichtbar, aber als dunkle, entsättigte Lachen. `blood`-Zauber behalten ihre Farbe, verlieren aber Spritzer. Blutmotive in Gegner-Sprites (z. B. Trommel des `war_drummer`) haben eine „Blut aus“-Variante (DECISIONS 5.1, ENEMY E6).
- Bildschirmwackeln: Standard **70 %** (DECISIONS Abschnitt 4, COMBAT C7; Playtest), Stufen 100 / 70 / 50 / 0 %.
- Blitz- und Flackereffekte reduzieren: Flackern aus, Vollbild-Aufhellungen aus.
- Spieler-Effekt-Deckkraft: 100 / 70 / 40 %.
- Partikeldichte: 100 / 60 / 30 %.
- **Alternative Gefahrenfarbe** (entschieden – DECISIONS Abschnitt 4, ART A8): Magenta-Weiß für Menschen mit Protanopie (`color.danger_alt.rim` `#FF4FD8`, `color.danger_alt.rim_inner` `#FFE0F6`, 3.3.1). Schraffur und Innensaum bleiben, damit die Form allein schon ausreicht. In diesem Modus wechselt `damage.chaos` auf `damage.chaos_alt` (3.3.4). Einstellung: `danger_color_variant` (`UI_UX_GUIDELINES.md`). Der Art Director liefert **eine** Alternative (Magenta-Weiß); die dort vorgesehene „Alternative 2“ entfällt, bis ein Bedarf belegt ist (Signalrot ist bei Deuteranopie und Tritanopie über Helligkeit, Innensaum und Schraffur lesbar). Meldung an ui-ux-designer.
- Verderbnis-Bildeffekte reduzieren, Abyss Gaze hoher Kontrast (7.6).

---

## 8. UI-Stil (Vorgabe für den UI/UX Designer)

Layout, Abläufe und Komponenten bestimmt `UI_UX_GUIDELINES.md`. Dieses Kapitel legt den **Look** fest.

### 8.1 Grundsätze

- **Gothic, nicht verspielt:** Spitzbögen, Maßwerk, Runen und verwittertes Gold, aber sparsam. Ornamente sitzen an Ecken und Kanten, nie im Lesefeld.
- **Dunkle Flächen, helle Information:** Flächen in `ui.panel` / `ui.surface`, Text in `ui.text_*`. Gold nur für Rahmen, Überschriften und Hervorhebung.
- **Im Kampf zurückhaltend:** HUD-Elemente ohne große Ornamente, halbtransparent, an den Bildrändern. Ornamente nur in Menüs und Dialogen.
- UI-Grafiken sind **Pixel-Art** im selben Stil wie das Spiel (9-Slice-Rahmen), ganzzahlig skaliert. Text ist echte Vektorschrift (Abschnitt 4).

### 8.2 Rahmen und Ornamente

| Element | Gestaltung |
|---|---|
| **Panel** | Fläche `ui.panel`; Außenlinie 1 px `ui.line_outer`; Innenlinie 1 px `ui.line_inner`, 2 px eingerückt; Ecken mit **Maßwerk-Eckstück** (8 × 8 Art-Pixel, Dreipass-Motiv) in `ui.ornament` |
| **Kopfleiste** | oben **Spitzbogen-Abschluss**, Titel in Cinzel, `ui.text_accent` |
| **Trennlinie** | dünne Goldlinie mit Rune in der Mitte |
| **Button** | Fläche `ui.surface`, Rahmen `gold_500`; Hover: Rahmen `ui.ornament_hover`, leichtes Funkenglühen innen; Fokus: zusätzlich 2-px-Ring `ui.focus` (Kontrast ≥ 3:1); gedrückt: Fläche `anthracite_700`; deaktiviert: Text `ui.text_disabled`, ohne Ornament |
| **Level-up-Karte** | Rahmen nach Seltenheit (8.4) nur bei Passiven und Relikten; Waffen und Fähigkeiten erhalten einen **neutralen Rahmen** nach Typ (Linie `gold_700`, ohne Pips; DECISIONS Q14); Kopf mit Icon (24 × 24, ×3), Name, Typ-Glyphe (Waffe / Zauber / Technik / Passiv / Relikt), Stufe „alt → neu“ |
| **Verderbnis-Dialog** | eigener Rahmen: gezackt, gesprungen, Dornen an den Ecken, Fläche mit schwachem `violet_900`-Verlauf, Akzent `rarity.corrupted`; Vorteil mit Glyphe „Funke“ in `gold_300`, Nachteil mit Glyphe „Dorn“ in `danger.text` |
| **Tooltip** | kleines Panel ohne Eckornamente, Innenlinie `gold_700` |
| **Leisten** | Rahmen 1 px `black`, Hintergrund `anthracite_900` (Kontrast der Füllung ≥ 3:1, siehe 3.4), Füllung in `color.resource.*`; Segmentstriche alle 10 % (Leben) bzw. an Schwellen (Verderbnis 25/50/75/100) |

### 8.3 Icons

- **Größe:** 24 × 24 Art-Pixel (Upgrades, Relikte, Fähigkeiten), 16 × 16 (Status, kleine Hinweise), 7 × 7 (Welt-Pips).
- **Stil:** 1-px-Outline in `black`, Licht von oben links, höchstens 6 Farben plus Akzent der Schule oder Schadensart, Motiv zentriert mit 2 px Rand.
- **Typen und Erkennungsmerkmal:**

| Typ | Motiv | Erkennungsmerkmal |
|---|---|---|
| Waffe | Silhouette der Waffenfamilie | Familienform (Kanon 8.14) |
| Zauber | Effektmotiv | Schul-Glyphe im runden Rahmen unten rechts |
| Technik | Bewegungs- oder Waffenmotiv | eckiger Rahmen unten rechts |
| Passiv | Attributsymbol | kein Rahmen, Symbol auf Steinplatte |
| Relikt | Gegenstand (Artefakt, Reliquie) | Seltenheitspips |
| Verderbnis | Paktmotiv | schwarz-roter Dornenrahmen |
| Status | Glyphe aus 7.3 | Form |

- **Glyphen-Satz:** Schadensarten (7.2), Schulen (3.3.5), Status (7.3), Pfade (3.3.6), Verderbnisstufen (3.3.7), Seltenheitspips (3.3.3) bilden einen gemeinsamen Satz für UI und Welt. Jede Glyphe muss bei 7 × 7 und bei 16 × 16 erkennbar sein.

### 8.4 Seltenheitsrahmen

Nur für **passive Upgrades, Relikte** und `corrupted`-Inhalte. **Keine Seltenheitsrahmen für Waffen und Fähigkeiten** (entschieden – DECISIONS Q14, DR C15; WEAPON W1 abgelehnt). Deren Karten und Icons tragen den neutralen Typrahmen (8.2, 8.3).

| Seltenheit | Rahmen | Pips | Effekt |
|---|---|---|---|
| `common` | schlichte Linie in `rarity.common` | 0 | – |
| `rare` | Linie in `rarity.rare`, Runenkerben an den vier Ecken | 1 | – |
| `epic` | wie `rare`, zusätzlich Spitzbogen-Ornamente an den Seiten, Linie in `rarity.epic` | 2 | – |
| `legendary` | wie `epic`, zusätzlich **Kronenornament** oben, Linie in `rarity.legendary` | 3 | Goldschimmer ≤ 1 Hz |
| `corrupted` | gezackter, gesprungener Rahmen mit Dornen, `rarity.corrupted` mit Adern in `rarity.corrupted_accent` | Dornensiegel | langsames Pulsieren der Adern |

---

## 9. Asset-Pipeline

**Grundsatz (entschieden – DECISIONS Q1, Q2; Abschnitt 5.2):** Alle Grafiken – Sprites, Tiles, Effekte, Icons, UI-Rahmen, Glyphen, Bitmap-Schrift, Logo – entstehen **per Code aus Daten**, geschrieben von Claude Code bzw. den Agenten. Es gibt **keine** fremden Asset-Pakete, **keine** externen KI-Bildgeneratoren (ohne gesonderte Freigabe des Projektinhabers), keine nachgezeichneten Vorlagen aus anderen Spielen und keine getrennten Quelldateien von Zeichenprogrammen (DECISIONS 5.1, ART A12). Einzige freie Fremdinhalte sind die OFL-Schriften (Abschnitt 4). Die Quelle jeder Grafik ist Code und Daten im Repository.

### 9.1 Benennungsregeln

**Schema:** `<kategorie>_<subjekt>[_<variante>]_<aktion>[_<richtung>]_<frame>`

- Alles `snake_case`, englisch, nur `a–z`, `0–9`, `_`.
- `<subjekt>` ist die **Kanon-ID** (Klasse, Region, Boss, Status, Schadensart, Pickup) oder die ID aus dem zuständigen Dokument (Gegner aus `ENEMY_BOSS_DESIGN.md`, Waffen aus `WEAPON_SYSTEM.md`).
- `<frame>` zweistellig ab `00`. Richtungen: `r` (rechts, Standard; links wird gespiegelt), bei Bedarf `u`, `d`.
- Animationsschlüssel in Phaser = Dateiname ohne Frame: `char_warrior_run`.

| Kategorie | Präfix | Beispiel |
|---|---|---|
| Spielerklasse | `char` | `char_warrior_run_03` |
| Pfad-Grundfigur, Overlay | `char_base`, `char_overlay` | `char_base_steel_idle_00`, `char_overlay_corruption_t1_veins_00` |
| Gefährte | `companion` | `companion_hunter_hound_run_02` |
| Beschwörung | `summon` | `summon_skeleton_attack_01` |
| Gegner | `enemy` | `enemy_lost_forest_<enemy_id>_attack_02` |
| Elite-Overlay | `elite` | `elite_crown_rune_00` |
| Miniboss | `miniboss` | `miniboss_lost_forest_<id>_slam_04` |
| Boss | `boss` | `boss_bone_king_p2_slam_03` |
| Sondergegner | `enemy_special` | `enemy_special_abyss_herald_run_01` |
| Projektil | `proj` | `proj_player_fire_bolt_00`, `proj_enemy_orb_00` |
| Effekt | `fx` | `fx_frost_impact_02`, `fx_telegraph_hatch` |
| Statusglyphe | `status` | `status_bleed_7`, `status_bleed_16` (Größe statt Frame) |
| Pickup | `pickup` | `pickup_essence_orb_large_01` |
| Tile | `tile` | `tile_sunken_kingdom_water_a_02` |
| Requisit | `prop` | `prop_bloodlands_stake_03` |
| Dekal | `decal` | `decal_bloodlands_pool_02` |
| Licht | `light` | `light_radial_soft` |
| UI | `ui` | `ui_frame_rarity_legendary`, `ui_corner_tracery` |
| Icon | `icon` | `icon_weapon_sword_<weapon_id>`, `icon_relic_<relic_id>` |
| Hintergrund, Lore | `bg` | `bg_sanctum_flame_04` |

### 9.2 Atlases

| Atlas | Inhalt | Wann geladen |
|---|---|---|
| `atlas_core` | Pickups, Schatten, gemeinsame Effekte aller Schadensarten, Telegraph-Elemente, Status-Pips, Elite- und Verderbnis-Overlays, Bitmap-Schrift, Licht-Sprites | immer |
| `atlas_class_<class_id>` | Klassen-Overlays und Klasseneffekte; die Pfad-Grundfigur liegt in `atlas_path_<path_id>` | bei Run-Start für die gewählte Klasse |
| `atlas_weapons` | Waffen-Effekt-Sprites aller Familien | immer (Upgrades sind zufällig) |
| `atlas_region_<region_id>` | Tiles, Requisiten, Dekale, Gegner, Miniboss der Region | bei Run-Start für die Region |
| `atlas_boss_<boss_id>` | Boss-Sprites und -Effekte | bei Run-Start, im Hintergrund |
| `ui_icons` | Icons und UI-Grafiken für React (Spritesheet, CSS) | beim Start der App |

**Regeln (Startwerte):**
- Höchstens **2048 × 2048** pro Atlasseite (breite WebGL-Kompatibilität). Mehrseitige Atlases sind erlaubt.
- Format: **PNG-32**, verlustfrei; keine verlustbehaftete Kompression für Pixel-Art. WebP verlustfrei optional nach Messung.
- Padding 2 px, Extrude 1 px, Trimmen erlaubt, Drehen im Atlas **nicht** erlaubt.
- **Pivot:** Figuren am Fußpunkt (unten Mitte der Füße), Projektile und Effekte in der Mitte. Der Pivot steht in den Atlasdaten.
- Packwerkzeug: **eigener Packer** im Generator (einfacher Regal-Packer, 9.4), erzeugt das von Phaser lesbare JSON-Hash-Format. Keine neue Abhängigkeit; falls doch eine nötig wird, entscheidet der web-platform-engineer mit dem Projektinhaber (`CLAUDE.md`).

### 9.3 Ordnerstruktur (Vorschlag, abzustimmen mit software-architect)

```
tools/art/                        Generator-Code, wird nicht ausgeliefert
  core/                           Palette (aus der Token-Datei), Raster, Formen-Rasterizer,
                                  Pässe (Outline, Kantenlicht, Schatten, Dithering), Animation,
                                  Seed-Zufall, PNG-Encoder (node:zlib), Atlas-Packer, Prüfungen
  generators/                     je Kategorie: characters, companions, summons, enemies, bosses,
                                  tiles, props, decals, fx, projectiles, pickups, glyphs, icons,
                                  ui, font, logo, lights
  recipes/                        Rezepte als Daten (TS/JSON): Pixelraster, Formparameter,
                                  Overlays, Animationen, Seeds – je Kategorie und Kanon-ID
  review/                         erzeugte Kontaktbögen für die Sichtprüfung (nicht ausgeliefert,
                                  nicht eingecheckt)
public/assets/                    ausgelieferte, ERZEUGTE Dateien
  atlases/                        atlas_*.png, atlas_*.json, atlas_*.provenance.json
  ui/                             ui_icons.png und .json, 9-Slice-Rahmen, logo.svg
  fonts/                          *.woff2 und OFL.txt je Schrift
  ASSET_REGISTER.json             Herkunft aller ausgelieferten Grafiken (9.5), erzeugt
src/…/tokens                      Token-Datei und erzeugte Konstanten (Ort laut TECHNICAL_ARCHITECTURE.md)
src/game/assets/                  Asset-Manifest, Keys, Laufzeit-Platzhalter (bestehend, TA 14.4)
tests/art/                        automatische Prüfungen der Rezepte und Ausgaben (9.6)
```

Ein Ordner `art/` mit Quelldateien von Zeichenprogrammen entfällt (DECISIONS 5.1, ART A12).

### 9.4 Prozedurale Erzeugung: Rezepte, Generatoren, Build oder Laufzeit

**Rezept-Arten** (Daten, von Agenten geschrieben; alle palettenindiziert):

| Art | Inhalt | Typische Verwendung |
|---|---|---|
| **Pixelraster** | Zeichenketten-Raster, ein Zeichen = ein Paletten-Schlüssel (z. B. `.` transparent, `k` = `black`, `g` = `gold_500`), plus Legende | Glyphen (7 × 7, 16 × 16), Bitmap-Schrift 5 × 7, Gesichter, Embleme, kleine Pickups, Elite-Rune, Wappen |
| **Formrezept** | Grundformen in Art-Pixeln (Ellipse, Polygon, Linie, Bogen, Ring, Spline), je Form ein Rampen-Token (z. B. `anthracite_700 → 500`), pixelgenau ohne Kantenglättung gerastert | Figurenteile, Requisiten, Projektile (je Winkel neu gerastert), Telegraph-Elemente, Effekte, Icons |
| **Teilfigur und Overlay** | Pfad-Grundfigur aus benannten Teilen (Kopf, Rumpf, Arme, Beine, Umhang) mit Ankerpunkten; Klassen-, Verderbnis- und Elite-Overlays an diesen Ankern | 28 Klassen aus 3 Grundfiguren (2.5), Verderbnis-Overlays je Pfad (7.6), Farbvarianten ab Mastery Rang 2 (DECISIONS 4, CLASS O8) |
| **Animation** | Schlüsselbilder je Teil: **ganzzahlige** Versätze, Teiltausch, Frame-Zahl nach 2.5; keine Drehung und Skalierung von Figurenteilen (2.1) | Idle, Bewegung, Angriff, Tod |
| **Rauschen und Streuung** | Seed-gesteuertes, kachelbares Rauschen, auf eine Palettenrampe quantisiert; Streuregeln für Dekale | Bodentiles (≥ 4 Varianten je Seed), Moos, Risse, Asche, Wasser |
| **Masken** | Graustufen-Alphamasken (Radialverlauf, Glühen, Nebel), zur Laufzeit mit Token eingefärbt | Licht-Sprites, Glühen, Nebelschichten (Ausnahme von der Palettenregel, 2.1) |
| **Vektor** | SVG-Pfade als Daten | Logo und Bildmarke (4.1) |

**Pässe des Generators** (feste Reihenfolge, für alle Kategorien gleich): Rastern → Palettenrampen und Lichtrichtung oben links (2.1) → Kantenlicht (`rim_light` der Region bzw. Funkensaum `player.outline` für Verbündete) → Outline (`black` bzw. Funkensaum) → optional Dithering (nur statische Flächen) → Palettenprüfung → Frames schneiden, Pivot setzen (9.2) → Packen in Atlases → PNG und JSON schreiben → Herkunft schreiben (9.5) → Kontaktbögen für die Prüfung (9.6).

**Determinismus (Vorgabe):** Gleiche Rezepte, gleiche Token-Datei, gleicher Seed und gleiche Generator-Version erzeugen **bitgleiche** Ausgaben. Zufall nur über einen Seed-Zufallsgenerator im Generator, nie `Math.random`.

**Build-Zeit oder Laufzeit – Vergleich:**

| Kriterium | A: Generator-Skripte zur Build-Zeit (PNG-Atlases) | B: Erzeugung zur Laufzeit in Phaser (`CanvasTexture`, `generateTexture`, dynamischer Atlas) |
|---|---|---|
| Ladezeit und Start | keine Erzeugungskosten; normale Atlases, Browser-Cache | Erzeugung bei jedem Start (Hunderte Frames); verlängert den Ladebildschirm, besonders auf schwachen Laptops |
| Laufzeit-Performance | optimal: wenige Atlasseiten, Batching | gleich, wenn sauber in einen Atlas gerendert; sonst viele Einzeltexturen |
| Download | PNGs mit wenigen Farben, klein | minimal (nur Rezepte und Code) |
| Prüfbarkeit | Ausgaben als Dateien: Sichtprüfung, Kontaktbögen, Bild-Diff im Review, automatische Prüfungen auf den PNGs | Prüfung nur über die Rezepte oder im Browser; Tests in jsdom ohne Canvas schwierig |
| WebGL-Kontextverlust | Phaser lädt Texturen neu | alle Texturen müssen neu erzeugt werden (TA: `contextlost`-Behandlung) |
| Iteration | Generator neu starten (Sekunden), Vite lädt neu | sofort sichtbar |
| Abhängigkeiten | keine (Node-Bordmittel: `node:zlib`, `node:fs`) | keine |
| Varianten (Farbtausch, Klassenfarben) | vorab erzeugt, nur für die gewählte Klasse geladen | flexibel, kostet aber Startzeit oder einen Shader |

**Empfehlung (abzustimmen mit software-architect und performance-engineer):** **Hybrid mit Schwerpunkt Build-Zeit.**
1. Ein **gemeinsamer Generator-Kern** in TypeScript **ohne DOM- und Phaser-Abhängigkeit** (Rezept → indizierter Pixelpuffer `Uint8Array` → RGBA). Er ist in Vitest direkt testbar.
2. **Produktion:** ein Build-Skript (Vorschlag `npm run art:build`) erzeugt aus dem Kern PNG-Atlases, Phaser-JSON, Herkunftsdatei und Kontaktbögen. Ausführung von TypeScript ohne neue Abhängigkeit (z. B. Typ-Stripping von Node ab Version 24 oder über die vorhandene Vite/Vitest-Kette) – Entscheidung software-architect und web-platform-engineer.
3. **Laufzeit-Erzeugung** nur für: Platzhalter (bestehend, `BootScene`), einfache Masken, Debug-Ansichten und optional eine **Entwicklungs-Vorschau** von Rezepten im Dev-Server. Nicht für den Kernbestand.
4. **Erzeugte Dateien einchecken** (Empfehlung): Dev-Server und Build funktionieren ohne Vorstufe, Änderungen sind im Review als Bild sichtbar. Ein Test erzeugt neu und vergleicht die Hashes („Ausgaben aktuell“). Alternative: Erzeugung im `prebuild`/`predev`, Ausgaben nicht eingecheckt.

### 9.5 Lizenz- und Herkunftsdokumentation

**Vorgabe:** Kein Asset gelangt ins Projekt ohne Herkunftseintrag. Bei erzeugten Grafiken schreibt **der Generator** den Eintrag selbst (`atlas_*.provenance.json` je Atlas, zusammengeführt in `public/assets/ASSET_REGISTER.json`; Ort final mit software-architect). Schriften werden von Hand eingetragen.

| Feld | Inhalt |
|---|---|
| `file` | Pfad der ausgelieferten Datei bzw. Atlas und Frame-Name |
| `origin` | `procedural` (per Code aus Rezept erzeugt; Regelfall), `own_vector` (Logo-Pfade), `licensed` (nur Schriften) |
| `generator` | Skript und Version, z. B. `tools/art/generators/enemies.ts@1.3.0` |
| `recipe` | Pfad und ID des Rezepts, z. B. `tools/art/recipes/enemies/lost_forest/rootling.ts#rootling` |
| `seed` | Seed-Wert (bei seedfreien Rezepten `0`) |
| `palette_hash` | Hash der Token-Datei zum Zeitpunkt der Erzeugung |
| `recipe_hash` / `output_hash` | Hash von Rezept und Ausgabe (Determinismus-Prüfung) |
| `author` | `Claude Code (art-director)` bzw. erstellender Agent; Projekt als Rechteinhaber |
| `license` | `proprietary-own` (eigene Inhalte) bzw. `OFL-1.1` (Schriften) |
| `source_url`, `attribution` | nur bei Schriften |
| `date_generated` | Datum der Erzeugung |

Beispiel im Klartext: „`atlas_region_lost_forest` / `enemy_lost_forest_rootling_run_02` – generiert von `tools/art/generators/enemies.ts` 1.3.0 aus Rezept `rootling`, Seed 4711, Palette `a3f9…`.“

**Regeln:**
- Grafiken stammen ausschließlich aus Generator-Code und Rezepten dieses Repositorys (DECISIONS Q1). Fremde Assets, externe Bild-KI und Fremdpakete nur mit **gesonderter Zustimmung des Projektinhabers** (Rolle art-director, `CLAUDE.md`).
- Rezepte werden ohne Vorlage aus anderen Spielen geschrieben: kein Abtippen fremder Sprites in Pixelraster, keine Übernahme unverwechselbarer Designs, Figuren oder Logos – auch nicht als Platzhalter.
- Lizenzen mit Einschränkungen (NC, ND, unklare Herkunft) sind ausgeschlossen (DECISIONS Q2).
- Platzhalter sind einfache geometrische Formen in Token-Farben und tragen den Präfix `placeholder_`. Unter Q1 ist das die erste Stufe der Produktionsregel: Ein Platzhalter wird später durch ein vollständiges Rezept ersetzt, nicht durch eine fremde Grafik.
- Ein Credits-Abschnitt nennt die Schriften (OFL) und „Grafiken prozedural erzeugt“.

### 9.6 Qualitätskontrolle (automatisch und per Sichtprüfung)

Automatische Prüfungen laufen in Vitest auf dem Generator-Kern bzw. den erzeugten Puffern (`tests/art/**`, Besitz art-director mit qa-test-engineer):

| Prüfung | Methode | Grenzwert |
|---|---|---|
| **Palette** | jedes deckende Pixel ∈ Master-Palette (Masken ausgenommen) | 0 Fremdfarben |
| **Raster und Größe** | Frame-Größe und Körper-Begrenzungsrahmen gegen 2.4; keine halbtransparenten Pixel in Figuren | Tabelle 2.4 |
| **Reservierte Farben** | kein `signal_red`/`danger.*` außerhalb der Kategorien `fx_telegraph*`, `proj_enemy*`, Umweltgefahren; keine warmen hellen Töne (1.3) in Gegner- und Umgebungs-Sprites | 0 Treffer |
| **Graustufen** | Umrechnung in L* (CIE); mittlere und maximale Helligkeit je Kategorie gegen die Bänder aus 1.3 (z. B. Boden L* 3–20, Gegnerkörper 20–55, Pickup-Kern ≥ 80) | Bänder 1.3 |
| **Silhouette** | Alphamaske als Schwarzfläche (×1); Überdeckung (IoU) zwischen Grundfiguren der drei Pfade und zwischen Gegnern einer Region | Warnung bei IoU > 0,85 |
| **Farbenblindheit** | Simulation nach Machado et al. (2009) für Protanopie, Deuteranopie, Tritanopie auf Token-Paaren (3.4) und auf Kontaktbögen | Paare ohne Glyphe/Form-Unterschied: ΔE₀₀ ≥ 10 |
| **Kontrast** | WCAG-Formel auf der Token-Datei | Werte 3.4 |
| **Determinismus** | zweimal erzeugen, Hashes vergleichen; eingecheckte Ausgaben aktuell | bitgleich |
| **Animation** | Frame-Zahlen 2.5; Angriffsaufbau ≥ Telegraph-Mindestdauer bei der geplanten Bildrate | 2.5, 7.5 |

**Sichtprüfung** durch den art-director auf den erzeugten Kontaktbögen (`tools/art/review/`): Original ×1 und ×3, Graustufen, Silhouette, drei Farbenblindheits-Simulationen, Gegner auf den Böden aller Regionen, Gedränge-Testbild mit 200 Gegnern (Szene im Spiel, später als Playwright-Screenshot durch qa-test-engineer). Ergänzend: Chrome/Edge DevTools → Rendering → „Emulate vision deficiencies“ (Skill `game-accessibility`).

### 9.7 Abnahmecheckliste für jedes Asset

| # | Prüfung | Bestanden, wenn … |
|---|---|---|
| 1 | **Palette** | nur Farben der Master-Palette (automatische Prüfung 9.6 grün) |
| 2 | **Größe und Raster** | Frame- und Körpergröße nach 2.4; ganzzahlige Pixel, keine Mischpixel |
| 3 | **Lichtrichtung** | Licht oben links, Schatten unten rechts |
| 4 | **Outline** | Spieler und Verbündete: Funkensaum; Gegner: `black` plus Kantenlicht; Pickups: `black` |
| 5 | **Silhouette** | als einfarbige schwarze Fläche in Originalgröße (×1) erkennbar und von verwandten Assets unterscheidbar |
| 6 | **Graustufen** | Helligkeitshierarchie aus 1.3 stimmt; Gefahren, Spieler und Pickups bleiben in Graustufen vorne |
| 7 | **Farbenblindheit** | unter Protanopie, Deuteranopie und Tritanopie unterscheidbar durch Form, Glyphe oder Muster |
| 8 | **Reservierte Farben** | kein `signal_red` außerhalb gegnerischer Gefahren; keine warmen hellen Töne bei Gegnern und Umgebung |
| 9 | **Region-Test** | auf den Böden aller Regionen, in denen es vorkommt, lesbar |
| 10 | **Gedränge-Test** | im Testbild mit 200 Gegnern erkennbar (`GAME_DESIGN.md` 1.3, Säule 4) |
| 11 | **Animation** | Frame-Zahl nach 2.5; Angriffsaufbau ≥ Telegraph-Mindestdauer; kein Flackern > 3 Hz |
| 12 | **Benennung und Pivot** | Dateiname nach 9.1; Pivot nach 9.2 |
| 13 | **Atlas** | passt in den vorgesehenen Atlas, Seite ≤ 2048 × 2048 |
| 14 | **Herkunft** | vom Generator geschriebener Herkunftseintrag vollständig (Generator, Rezept, Seed, Hashes, 9.5); Ausgabe deterministisch; keine fremden Assets |
| 15 | **Eigenständigkeit** | keine Kopie oder offensichtliche Anlehnung an Figuren, Designs oder Grafiken anderer Spiele |
| 16 | **Neben Bestehendem** | wirkt neben vorhandenen Assets nicht als Fremdkörper (Skill `dark-fantasy-art-direction`) |

### 9.8 MVP-Asset-Umfang (Schätzung)

Für den MVP aus `GAME_DESIGN.md` 11 (= erste spielbare Version, entschieden – DECISIONS Q21: Milestone 2 spielbarer Kern, Milestone 3 Verderbnis und Meta). Spalte **MS**: Milestone, in dem die Grafik gebraucht wird (Platzhalter `placeholder_` sind bis dahin zulässig).

| Bereich | Umfang (Richtwert) | MS |
|---|---|---|
| Pfad-Grundfiguren | 3 × ca. 27 Frames | M2 |
| Klassen-Overlays | 3 Startklassen (Warrior, Elementalist, Magic Swordsman; DECISIONS Q7). Hunter (frei nach Run ≥ 6:00) und Druiden-Verwandlungen gehören **nicht** zum MVP (DECISIONS 5.1, ART A7) | M2 |
| Verderbnis-Overlays | 3 Pfade × 4 Stufen, inkl. Augen `corruption.eye` (Stufe 3) | M3 |
| Waffen-Effekte | **11 Waffen** des MVP inkl. Startwaffen `ashen_longsword`, `cinder_staff`, `tristorm_blade` (DECISIONS Q21 d; DR C01) | M2 |
| Fähigkeits-Effekte | Zauber laut MAGIC M8 (6 Elementarzauber, `chaos_bolt`, `umbral_bolt`; DECISIONS Q21 c), Steel-Techniken laut `CLASS_SYSTEM.md`/`MAGIC_SYSTEM.md`; dazu 3 Klassenfähigkeiten, 3 Ultimates | M2 |
| Gegner Region 1 | 7 Gegnertypen (`rootling`, `bog_wisp`, `barrow_skeleton`, `hollow_woodsman`, `thorn_spitter`, `antler_hound`, `fog_weaver`), 2 Elites mit **eigenen Sprites** (`rotbark_colossus`, `wisp_matron`) plus Elite-Kennzeichnung (6.5), Regionswächter `barrow_warden` (64 × 64, Klasse `miniboss` in 2.4) (DECISIONS Q21 b; IDs aus `ENEMY_BOSS_DESIGN.md`) | M2 |
| Sondergegner | `abyss_herald` (eigener Sprite), `revenant` (Overlay, 6.5) | M3 |
| Boss | `bone_king`, 2 Phasen | M2 |
| Region-Grafik | ca. 40 Tiles, 20 Requisiten, 15 Dekale (`lost_forest`), Nebelbänke und Nebelwand | M2 |
| Pickups, Telegraphs, Status | vollständiger Kernsatz; Truhen `chest_elite`, `chest_relic`, `chest_corrupted`; `corruption_altar` (M3) | M2/M3 |
| Icons | ca. 70: 11 Waffen und die MVP-Fähigkeiten (**ohne** Seltenheitsrahmen, Q14), 10 allgemeine + bis zu 4 magische Passive, 10 Relikte (mit Seltenheit), 4 Verderbnisse, Status | M2/M3 |
| UI | Rahmen, Buttons, Leisten, Karten (Typrahmen und Seltenheitsrahmen), Verderbnis-Dialog (M3), Spezialisierungsdialog (Level 15, DECISIONS Q8) | M2/M3 |
| Glyphen, Bitmap-Schrift | vollständiger Glyphensatz (8.3), Pixelschrift 5 × 7 | M2 |
| Logo | Wortmarke und Bildmarke (4.1) | M3 |
| Refugium | Grundbild mit sieben Feuerschalen (5.8) | M3 |

---

## 10. Annahmen über andere Systeme

| # | Annahme | Betroffenes Dokument / Besitzer |
|---|---|---|
| AN1 | Alle „px“-Angaben im Kanon sind Welteinheiten bei einer logischen Sichtfläche von 1920 × 1080 u, die für alle Auflösungen gleich bleibt. **Entschieden** – Kanon 8.1 / 8.18-5, DR C05, DECISIONS Q4. | `TECHNICAL_ARCHITECTURE.md`, `GAME_DESIGN.md` |
| AN2 | Phaser läuft mit dem WebGL-Renderer und `pixelArt: true`; Licht über additive Sprites, kein Light2D mit Normal-Maps. **Pixel-Art entschieden** (DECISIONS Q4); Renderweg des Art-Rasters ist technischer Punkt (DECISIONS 6, 2.3). | `TECHNICAL_ARCHITECTURE.md`, gameplay-developer, performance-engineer |
| AN3 | Design-Tokens kommen aus einer Quelle und werden für React (CSS-Variablen), Phaser (Zahlen) **und die Sprite-Generatoren** (Palettentabelle, 9.4) erzeugt. Inhalte besitzt der art-director (ab M2, DECISIONS 6 / TA T1), Ort und Build-Schritt der software-architect. | `TECHNICAL_ARCHITECTURE.md` |
| AN4 | Atlases werden pro Region, Klasse und Boss beim Run-Start geladen. | `TECHNICAL_ARCHITECTURE.md` |
| AN5 | Jeder gegnerische Angriff in `ENEMY_BOSS_DESIGN.md` nennt eine Telegraph-Form aus 7.5 und eine Dauer ≥ den Mindestwerten. | `ENEMY_BOSS_DESIGN.md` |
| AN6 | Elites sind Modifikatoren auf Grundgegnern (Overlay genügt). **Teilweise überholt:** `ENEMY_BOSS_DESIGN.md` definiert je Region eigene Elite-Gegner (R1: `rotbark_colossus`, `wisp_matron`) → eigene Sprites plus Elite-Kennzeichnung aus 6.5; Asset-Umfang 9.8 angepasst. | `ENEMY_BOSS_DESIGN.md` |
| AN7 | Die Render-Ebenen aus 2.8 sind technisch umsetzbar (Phaser-Layer bzw. Depth-Werte). | gameplay-developer |
| AN8 | Die Partikel- und Licht-Budgets aus 7.7 sind Startwerte; endgültige Werte legt der performance-engineer nach Messung fest. | performance-engineer |
| AN9 | Das HUD (React) zeigt Status-Icons, Verderbnisleiste, Stufen-Glyphen und Bossleisten mit den Tokens und Glyphen aus diesem Dokument. Barrierefreiheitsoptionen aus 7.8 werden im Einstellungsmenü angeboten. | `UI_UX_GUIDELINES.md` |
| AN10 | Telegraphs und Boss-Großangriffe haben passende Tonsignale; Verderbnis-Stufen haben Klangschichten. | `AUDIO_DESIGN.md` |
| AN11 | Elementreaktionen und die zufälligen Chaos-Status werden in `MAGIC_SYSTEM.md` benannt; ihre Darstellung folgt 7.1 (geteilte Geometrie) und 7.3. | `MAGIC_SYSTEM.md` |
| AN12 | Hybridwaffen haben einen dominanten und einen kleineren Schadensanteil (für die Schadenszahl-Regel in 7.2). | `WEAPON_SYSTEM.md` |
| AN13 | Druiden-Verwandlungen sind eigene Sprite-Sätze und erhöhen den Asset-Aufwand dieser Klasse deutlich. **Entschieden:** nach der ersten spielbaren Version; Kosten sind Agentenzeit (DECISIONS 5.1, ART A7). | `CLASS_SYSTEM.md` |
| AN14 | Die Datenfelder `vfx_key` (z. B. Verderbnis-Verbesserungen) verweisen auf Effekt-Namen nach 9.1. | alle Datendokumente |
| AN16 | Grafiken werden zur Build-Zeit von Generator-Skripten ohne neue Abhängigkeit erzeugt; Laufzeit-Erzeugung nur für Platzhalter, Masken und Vorschau (9.4). Ordner, Skriptausführung und ob erzeugte Dateien eingecheckt werden, legt der software-architect fest. | `TECHNICAL_ARCHITECTURE.md` (14.4), software-architect, web-platform-engineer, performance-engineer |
| AN15 | Der kosmetische Effekt des geheimen Endes („Der Schwarze Funke“) nutzt die Gestaltung der Verderbnisstufe 4 (schwarzer Funke) als dauerhaften Skin. Geheimes Ende eingeplant (DECISIONS Z1). | `PROGRESSION_SYSTEM.md` |

---

## 11. Kanon-Änderungsvorschläge

Meldung an den Project Director bzw. Game Designer (Kanon 8.17).

**Stand 2026-12-02: Alle fünf Vorschläge sind angenommen und erledigt** (DR 3.8). Neue Vorschläge dieser Fassung: keine; Meldungen an Nachbardokumente stehen im Änderungsprotokoll.

| # | Fundstelle | Problem | Vorschlag | Status |
|---|---|---|---|---|
| K1 | `GAME_DESIGN.md` 4.4, 8.3 (`pickup_radius`), 2.2 | „px“ ist mehrdeutig (Bildschirmpixel oder Spielwelt). Bei Pixel-Art mit Skalierung entstehen sonst unterschiedliche Sichtflächen je Auflösung. | Im Kanon festhalten: Weltmaße sind **Welteinheiten (u)**; die logische Sichtfläche ist 1920 × 1080 u für alle Auflösungen; 1 Art-Pixel = 3 u. | **erledigt** – Kanon 8.1 / 8.18-5, DR C05: px = Welteinheit `u`; Art-Pixel-Verhältnis 1 : 3 u bleibt bei ART (2.3) |
| K2 | `GAME_DESIGN.md` 1.3, Säule 4 | Die „einheitliche Warnfarbe“ ist nur im Skill genannt, nicht im Kanon. | Ergänzen: „Signalrot (`color.danger`) ist ausschließlich gegnerischen Gefahren und Umweltgefahren vorbehalten. Spieler-Effekte, Umgebung und UI-Dekoration verwenden es nie.“ | **erledigt** – Kanon 1.3 / 8.18-16; DECISIONS 4 (MAGIC M6): Signalrot reserviert |
| K3 | `GAME_DESIGN.md` 8.9, Leitfarbe `common` | „Anthrazit“ als Leitfarbe ist auf dunklem Hintergrund nicht lesbar. | Leitfarbe `common` in „helles Aschgrau“ ändern (`#B4AEB5`). | **erledigt** – Kanon 8.9 / 8.18-12: `common` = helles Aschgrau |
| K4 | `GAME_DESIGN.md` 2.1, F12 | Blutdarstellung „stilisiert, abschaltbar“ ohne Ersatz. | Ersatz festhalten: „Blut aus“ ersetzt Blut durch schwarzes Ichor; Mechaniken (Blutlachen) bleiben sichtbar (7.8). | **erledigt** – DECISIONS Q10 und 5.1 (ENEMY E6), Kanon 8.18; Einstellung `blood_display` (7.8) |
| K5 | `CORRUPTION_SYSTEM.md` 10.2, Stufe 3 („Augen glühen rot“) | Rote Augen sind bei Gegnern das Signal für einen Angriffsaufbau (7.5). | Klarstellung: Die Spieleraugen glühen in `color.corruption.eye` (ein dunkleres Rosenrot), nicht in Signalrot. Kein inhaltlicher Eingriff, nur Präzisierung. | **erledigt** – DR C20; `CORRUPTION_SYSTEM.md` 6.8 und 10.2 angepasst; hier 3.3.7, 6.4, 7.6 |

---

## 12. Offene Fragen

**Stand 2026-12-02: Alle Fragen A1–A12 sind entschieden.** Zurzeit ist keine Frage an den Projektinhaber offen. Offene **technische** Punkte (ohne Projektinhaber, DECISIONS 6): Renderweg des Art-Rasters (2.3), Grafik-Pipeline Build/Laufzeit und Ordner (9.3, 9.4), Stufen von `render_quality` (PERF O7), Klassenvorschau als Phaser-Szene oder vorgerendert (UI O10).

| # | Frage | Entscheidung |
|---|---|---|
| A1 | **Pixel-Art** (empfohlen) oder HD-2D-Sprites? | **entschieden – siehe DECISIONS Q4:** Pixel-Art, Art-Raster 640 × 360, 1 Art-Pixel = 3 u (2.1, 2.3) |
| A2 | **Wer erstellt die Assets?** Eigene Pixel-Art (Projektinhaber oder beauftragter Künstler), frei lizenzierte Pakete (z. B. CC0) als Platzhalter, oder generierte Grafiken? Fremde und generierte Assets brauchen die Zustimmung des Projektinhabers. | **entschieden – siehe DECISIONS Q1:** Claude Code / Agenten erzeugen alle Grafiken per Code aus Daten; keine fremden Assets (Abschnitt 9) |
| A3 | **Skalierung:** ganzzahlig mit dunklem Rand (scharf) als Standard, „Bildschirm füllen“ als Option? | **entschieden – siehe DECISIONS Abschnitt 4 (ART A3):** ja |
| A4 | **Blickrichtungen:** 2 (gespiegelt) für alle Figuren oder 4 für Spieler? | **entschieden – siehe DECISIONS Abschnitt 4 (ART A4):** 2; 4 nur für Bosse bei Bedarf |
| A5 | **Blut:** standardmäßig an oder aus? | **entschieden – siehe DECISIONS Q10:** an (stilisiert), Option „Blut aus“ mit Ichor (7.8) |
| A6 | **Schriften:** Cinzel, Alegreya Sans und Alegreya, selbst gehostet: einverstanden? | **entschieden – siehe DECISIONS 5.1 (Q1 + Q2):** ja, OFL, selbst gehostet (Abschnitt 4) |
| A7 | **Druiden-Verwandlungen** im Umfang nach dem MVP (eigene Sprite-Sätze)? | **entschieden – siehe DECISIONS 5.1 (Q1):** nach der ersten spielbaren Version |
| A8 | Soll eine **alternative Gefahrenfarbe** (Magenta-Weiß) als Barrierefreiheitsoption angeboten werden? | **entschieden – siehe DECISIONS Abschnitt 4 (ART A8):** ja (3.3.1, 7.8) |
| A9 | **Schadenszahlen** standardmäßig an? | **entschieden – siehe DECISIONS Z4:** an, abschaltbar |
| A10 | **Logo und Wortmarke:** eigene Gestaltung, mit Fraktur-Anmutung (UnifrakturMaguntia als Basis) oder ohne? | **entschieden – siehe DECISIONS Q17d:** eigene Wortmarke auf Basis Cinzel, Fraktur nur als Akzent; Briefing 4.1 |
| A11 | Sollen die **Wappen von Karvath und Ostrel** (Turm- und Radsiegel) als Lore-Vorschlag übernommen werden? | **entschieden – siehe DECISIONS Q17b:** übernommen (5.4) |
| A12 | Sollen Quelldateien (`art/`) im Repository liegen oder getrennt verwaltet werden? | **entschieden – siehe DECISIONS 5.1 (Q1):** entfällt; Quellen sind Code und Rezepte im Repository (9.3) |

---

## Änderungsprotokoll

| Datum | Abschnitt | Änderung | Grundlage |
|---|---|---|---|
| 2026-12-02 | Kopf | Status „Entwurf – Entscheidungen eingearbeitet“; verbindliche Grundlagen genannt | DECISIONS, DR 5 |
| 2026-12-02 | 2.1, 2.2, 2.3 | Pixel-Art als Vorgabe; Erstellung per Code; px = Welteinheit `u`, 1 Art-Pixel = 3 u; A3/A4 entschieden; Renderweg als technischer Punkt | DECISIONS Q1, Q4, 4, 6; DR C05; ART K1 |
| 2026-12-02 | 3.1 | Token-Datei speist auch die Palettentabelle der Generatoren; Besitzübergang `tokens.css` ab M2 | DECISIONS 6 (TA T1) |
| 2026-12-02 | 3.3.1, 3.3.4 | Reservierung Signalrot bestätigt; Tokens `danger_alt.*` und `damage.chaos_alt` (ΔE₀₀ `danger_alt` ↔ `chaos` nur 3,4) | ART K2, A8; DECISIONS 4 (MAGIC M6) |
| 2026-12-02 | 3.3.3, 8.2, 8.4 | `common` helles Aschgrau; keine Seltenheit und keine Seltenheitsrahmen für Waffen und Fähigkeiten; neutraler Typrahmen | DECISIONS Q14; DR C15; ART K3 |
| 2026-12-02 | 3.3.7, 6.4, 7.6 | `color.corruption.eye` präzisiert (Spieleraugen Stufe 3, nie Signalrot, ΔE-Nachweis); Token `corruption.gaze_outline`; Abyss Gaze: Gegner außerhalb als heller Umriss **ohne** Augen, Gefahren voll sichtbar | DR C20, 5 (Auftrag art-director); ART K5; CORRUPTION 6.8, 10.2 |
| 2026-12-02 | 4, 4.1 | OFL-Schriften bestätigt; UnifrakturMaguntia entfällt; Logo-Briefing (Wortmarke auf Basis Cinzel, Fraktur-Akzent, Funke als Leitmotiv) | DECISIONS 5.1 (A6), Q2, Q11, Q17d |
| 2026-12-02 | 5.4, 6.3, 6.6 | Wappen Karvath/Ostrel und Silent Choir bestätigt; Druiden-Verwandlungen nach dem MVP | DECISIONS Q17b, Q3, 5.1 (A7) |
| 2026-12-02 | 7.2, 7.8 | Schadenszahlen an (Z4); Blut stilisiert, „Blut aus“ (`blood_display`); Bildschirmwackeln Standard 70 %; alternative Gefahrenfarbe (`danger_color_variant`) | DECISIONS Q10, Z4, 4 (COMBAT C7, ART A8); ART K4 |
| 2026-12-02 | 9 (neu gefasst) | Prozedurale Pipeline: Rezepte, Generator-Kern, Build-Zeit-Erzeugung mit eigenem PNG-Encoder und Packer, Laufzeit nur für Platzhalter/Masken; Herkunft vom Generator (Skript, Rezept, Seed, Hashes); automatische Qualitätsprüfungen (Palette, Graustufen, Silhouette, Farbenblindheit, Determinismus); Ordner `art/` entfällt | DECISIONS Q1, Q2, 5.1 (A12), 5.2, 6 (Grafik-Pipeline) |
| 2026-12-02 | 9.8 | MVP-Umfang mit Milestone-Zuordnung: 11 Waffen, Zauber laut M8, R1-Gegner mit eigenen Elite-Sprites, `barrow_warden`, `bone_king`, `abyss_herald`, `revenant` | DECISIONS Q7, Q8, Q21; DR C01 |
| 2026-12-02 | 10, 11, 12 | AN1–AN3, AN6, AN13, AN15 aktualisiert, AN16 neu; K1–K5 als erledigt markiert; A1–A12 als entschieden markiert | DR 3.8, 5; DECISIONS 8 |

**Meldungen an Nachbardokumente (nicht in diesem Dokument zu ändern):**
- `UI_UX_GUIDELINES.md` (ui-ux-designer): `danger_color_variant` – nur **eine** Alternative (Magenta-Weiß) vom Art Director; Level-up-Karten von Waffen und Fähigkeiten ohne Seltenheitsrahmen (Q14).
- `CORRUPTION_SYSTEM.md` 6.8 (game-designer): „Gegner und Projektile außerhalb … nur als heller Umriss“ – präzisieren zu „Gegner und **Spieler**-Projektile“; gegnerische Projektile bleiben laut Fairness-Zeile voll sichtbar.
- `TECHNICAL_ARCHITECTURE.md` 14.4 (software-architect): Grafik-Pipeline nach 9.4 aufnehmen (Generator-Kern, `art:build`, Herkunftsdatei, Ordner `tools/art/`); Satz „Fremde oder generierte Assets nur mit Zustimmung“ an Q1 anpassen (prozedural erzeugte eigene Grafiken sind der Regelfall).
