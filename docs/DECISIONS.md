# Entscheidungsliste

> Status: zentrale Entscheidungsliste · Stand: 2026-12-04 · Besitzer: **project-director** (erstellt vom game-designer im Auftrag des project-director)

Diese Datei sammelt alle Fragen an den Projektinhaber aus allen Dokumenten in `docs/` und hält fest, was entschieden ist. Sie ersetzt die Fragenlisten in `DESIGN_REVIEW.md` Abschnitt 4 und die Abschnitte „Offene Fragen“ der Einzeldokumente **als Arbeitsgrundlage**. Die Einzeldokumente werden in der Korrekturrunde nachgezogen.

**Legende**

| Status | Bedeutung |
|---|---|
| **Verbindlich bestätigt** | Der Projektinhaber hat entschieden. Gilt für alle Agenten. Änderung nur durch den Projektinhaber. |
| **Vorläufig empfohlen** | Standardentscheidung mit der Empfehlung des zuständigen Agenten. Gilt, **solange der Projektinhaber nichts anderes sagt**. Kann jederzeit geändert werden. |
| **Offen** | Entscheidung des Projektinhabers nötig. Bis dahin arbeiten die Agenten mit der Empfehlung, legen aber nichts Unumkehrbares fest. |

**Nummerierung:** Q1–Q15 stammen aus `DESIGN_REVIEW.md` 4.1. Q1–Q14 sind bestätigt. **Q15** (Werkzeug für Audio-Sprites) ist nicht beantwortet und geht durch die Bestätigung von Q1 in **Q16** auf. Neue offene Fragen sind fortlaufend ab **Q16** nummeriert. Zusätzlich bestätigte Punkte aus `DESIGN_REVIEW.md` 4.2 tragen die Nummern **Z1–Z5**.

**Quellenkürzel:** GDD = `GAME_DESIGN.md`, CORRUPTION = `CORRUPTION_SYSTEM.md`, CLASS = `CLASS_SYSTEM.md`, COMBAT = `COMBAT_SYSTEM.md`, WEAPON = `WEAPON_SYSTEM.md`, MAGIC = `MAGIC_SYSTEM.md`, ENEMY = `ENEMY_BOSS_DESIGN.md`, PROGRESSION = `PROGRESSION_SYSTEM.md`, UI = `UI_UX_GUIDELINES.md`, ART = `ART_DIRECTION.md`, AUDIO = `AUDIO_DESIGN.md`, TA = `TECHNICAL_ARCHITECTURE.md`, PERF = `PERFORMANCE_REVIEW_M1.md`, DR = `DESIGN_REVIEW.md`.

## Inhalt

1. Übersicht
2. Verbindlich bestätigt
3. Offen – Entscheidung des Projektinhabers nötig (Q16–Q22)
4. Vorläufig empfohlen (Standardentscheidungen)
5. Durch Bestätigungen erledigt oder verändert
6. Technische Punkte ohne Entscheidung des Projektinhabers
7. Widersprüche zwischen Dokumenten (für die Korrekturrunde)
8. Zuordnung aller Quellfragen

---

## 1. Übersicht

Erfasst wurden **115 Fragen** aus den Abschnitten „Offene Fragen“ von GDD (F1–F15), CORRUPTION (V1–V7), CLASS (O1–O9), COMBAT (C1–C8), WEAPON (WQ1–WQ7), MAGIC (M1–M10), ENEMY (E1–E10), PROGRESSION (P1–P10), UI (O1–O16), ART (A1–A12) und AUDIO (AF1–AF11). Dazu kommen DR 4.1/4.2 (Q1–Q15, gruppierte Punkte), der zurückgestellte Vorschlag W5 (DR 3), TA 16.2 (T1–T9), PERF 7 (O1–O7 mit den Befunden P-M1, P-M2, P-L1–P-L6) und die offenen Punkte der Roadmap.

| Kategorie | Quellfragen | Ergebnis |
|---|---|---|
| Verbindlich bestätigt (durch Q1–Q14, Z1–Z5) | 27 | Abschnitt 2 |
| Durch Bestätigung erledigt oder verändert | 7 | Abschnitt 5 (plus Folgepunkte ohne eigene Frage-Nummer) |
| Vorläufig empfohlen (Standardentscheidung) | 54 (+ W5) | Abschnitt 4 |
| ~~Offen~~ → **bestätigt am 2026-12-02** | 21, zusammengefasst zu **7 Fragen (Q16–Q22)** | Abschnitt 2 (Begründungen in Abschnitt 3) |
| Technisch, ohne Projektinhaber | 6 (+ T1–T9, PERF O1–O7) | Abschnitt 6 |

**Ausgelassene Fragen in DR 4:** DR 4.1/4.2 hatte unter anderem COMBAT C1–C5, C7, C8, WEAPON WQ3–WQ7, CLASS O3, O4, O7–O9, MAGIC M1, M3, M6, M9, M10, ENEMY E8–E10, UI O1, O2, O4–O6, O14, O15 nicht aufgeführt. Sie sind hier eingeordnet. Zwei davon sind echte Grundsatzfragen und stehen jetzt in **Q20** (Projektile durch Hindernisse, Rüstung gegen alle Schadensarten). E10 und M8 stehen in **Q21** (Umfang).

---

## 2. Verbindlich bestätigt

Bestätigt durch den Projektinhaber am **2026-12-02**.

| Nr. | Entscheidung | Ursprüngliche Fragen | Betroffene Dokumente |
|---|---|---|---|
| **Q1** | Entwicklung vollständig mit Claude Code und KI-Agenten. Grafiken und Sounds sind **eigene bzw. prozedural (per Code) erzeugte** Inhalte. | DR Q1; ART A2; AUDIO AF1 | ART (Pipeline, Herkunft), AUDIO (Pipeline, Formate), TA (Assets), Roadmap M2 |
| **Q2** | **Kommerzielle Veröffentlichung** ist das Ziel. Keine NC-Lizenzen. | DR Q2; AUDIO AF2 | ART, AUDIO (Lizenzregeln) |
| **Q3** | **The Silent Choir** ist der sechste Boss (Verdammnis). | DR Q3; GDD F1; ENEMY E1 | GDD 5, ENEMY 6.6, AUDIO 3.4, PROGRESSION (`soul_warrior`, `choir_silence`), TA (T6) |
| **Q4** | **Pixel-Art**, Referenzauflösung (Art-Raster) **640 × 360**. | DR Q4; ART A1 | ART 2.3, TA (Rendering), ENEMY (Sichtfläche) |
| **Q5** | **Automatische Zauber verbrauchen Mana.** Gilt für Arcane-Zauber (Kanon 8.4, DR C03); Union bleibt ohne Mana. | DR Q5; GDD F14 | MAGIC 1.3–1.6, CLASS, UI (Manaleiste) |
| **Q6** | **Ausweichen (`dash`)**: 1 Ladung, 3 s Abklingzeit. | DR Q6; GDD F3 | COMBAT, CLASS, ENEMY (alle Angriffsmuster), UI |
| **Q7** | Drei Startklassen **Warrior, Elementalist, Magic Swordsman**. **Hunter** wird frei nach dem ersten Run ≥ 6:00. *Vorläufig (project-director, 2026-12-02): Hunter wird in Milestone 3 als erste freischaltbare Klasse umgesetzt, da erst dort die Meta-Progression existiert.* | DR Q7; GDD F4; CLASS O1 | CLASS, PROGRESSION 5.4 |
| **Q8** | **Spezialisierungswahl im Run auf Level 15.** | DR Q8; GDD F5 | CLASS, PROGRESSION 2.7, UI 8 |
| **Q9** | **Zauberfusionen** erst nach der ersten spielbaren Version. | DR Q9; MAGIC K2, M7 | MAGIC 15 |
| **Q10** | **Blut** stilisiert und abschaltbar. | DR Q10; GDD F12; ART A5 | ART, AUDIO (AN9), ENEMY (R3), UI (`blood_display`) |
| **Q11** | **Deutsch zuerst, Englisch später.** | DR Q11; GDD F13; UI O12 | UI (Textschlüssel, Schriften), alle Inhaltsdaten |
| **Q12** | **Madness** mit gespiegelter Steuerung; als Option eine **alternative negative Konsequenz** statt der Spiegelung. | DR Q12; GDD F10; CORRUPTION V2 | CORRUPTION 6, UI (`madness_no_mirror`) |
| **Q13** | Klassenpfadregeln: **Union ohne Nekromantie, Verderbnismagie, Bögen und Armbrüste**; `radiant` für Steel ist **keine Magie**. | DR Q13; GDD F6, F7 | GDD 8, CLASS, MAGIC, WEAPON |
| **Q14** | **Keine sichtbaren Waffenseltenheiten.** | DR Q14; WEAPON WQ2 (W1) | WEAPON 5–7, 10; UI (Karten) |
| **Z1** | Geheimes Ende **„Der Schwarze Funke“** wird eingeplant. | GDD F11 | GDD, PROGRESSION (Geheimnisse) |
| **Z2** | **Musik ohne Gesangstexte** (Vokalisen ohne Worte bleiben möglich). | AUDIO AF9 | AUDIO |
| **Z3** | **Gamepad** nach der ersten spielbaren Version. | UI O13 | UI, TA (Input) |
| **Z4** | **Schadenszahlen** standardmäßig an (abschaltbar). | UI O11; ART A9 | UI, ART |
| **Z5** | **Stummschaltung mit M.** | AUDIO AF10 | AUDIO, UI (Tastenbelegung) |
| **Q15** | Erledigt durch Q16: **kein Werkzeug für Audio-Sprites**, keine neue Abhängigkeit. | DR Q15; AUDIO AF4 | AUDIO |
| **Q16** | **Musik und Klänge werden vollständig per Code zur Laufzeit erzeugt** (Web Audio API), ohne Audiodateien und ohne Audio-Sprites; Klänge und Musik als Daten, eigene Synth- und Sequencer-Schicht. | AUDIO AF1, AF4 (an Q1 angepasst) | AUDIO (Technik, Formate, Lade- und Speicherbudget), TA (Audio-Schicht), PERF (CPU-Budget Audio) |
| **Q17** | (a) Namen der 7 Königreiche, (b) Wappen von Karvath und Ostrel, (c) englische Namen der Verderbnis-Verbesserungen mit deutschem Untertitel bleiben wie vorgeschlagen; (d) Logo: **eigene Wortmarke auf Basis Cinzel**, Fraktur nur als Akzent. | GDD F2; PROGRESSION P8; ART A10, A11; CORRUPTION V6 | GDD, PROGRESSION (Kronen-IDs), ART, CORRUPTION, UI (Titelbildschirm) |
| **Q18** | (a) Alle Regionen ca. **10 Minuten**, Abgrund ca. **12 Minuten**; (b) Verderbnis im Run **endgültig, keine Läuterung**; (c) Verderbnis erst **nach dem ersten Run ≥ 5:00**. | GDD F8, F9; CORRUPTION V1, V4 | GDD 7, CORRUPTION, ENEMY (Zeitleisten), AUDIO, PROGRESSION |
| **Q19** | (a) Endgame mit **Nachtgraden und Endloser Nacht nach der ersten spielbaren Version**; (b) Nachtsiegel kosten **Funkenkerne**; (c) Meta-Inhalte nach ca. **15–18 h** ausgeschöpft; (d) Funkenbaum **kostenlos zurücksetzbar und abschaltbar**. | GDD F15; PROGRESSION P2, P9, P10; DR C22 | PROGRESSION, UI (Funkenbaum), GDD |
| **Q20** | (a) **Spielerprojektile fliegen durch Hindernisse, Gegnerprojektile werden blockiert**; (b) **Gegnerrüstung wirkt gegen alle Schadensarten.** | COMBAT C1, C2 | COMBAT 4.6, ENEMY (Gegnerwerte), WEAPON, MAGIC |
| **Q21** | (a) Die **erste spielbare Version ist der MVP aus GDD 11**, erreicht als **Milestone 2** (spielbarer Kern) plus **Milestone 3** (Verderbnis und Meta); (b) Gegner im MVP: **Region 1 plus Abgrundbote und Wiedergänger**; (c) Zauberauswahl laut **MAGIC M8**; (d) Vollversion mit **57 Waffen** (3 pro Familie). | GDD 11; ENEMY E10; MAGIC M8; WEAPON WQ1; Roadmap | GDD 11, Roadmap, ENEMY, MAGIC, WEAPON, TA (Reihenfolge der Schemas T2, T7) |
| **Z6** | Geheimes Ende „Der Schwarze Funke“: The Origin wird besiegt, während die **dauerhafte** Verderbnis (`corruption_permanent`) **100** beträgt (Moment des tödlichen Treffers); temporäre Verderbnis zählt nicht. *Bestätigt am 2026-12-04.* | GDD 10.6, Z1 | GDD 10.6, CORRUPTION 8.2, PROGRESSION |
| **M2-F1** | **Rendering:** große Zeichenfläche 640·k × 360·k mit Kamera-Zoom k/3, Rundung auf Bildschirmpixel (TA 17.1). *Bestätigt am 2026-12-04.* | `MILESTONE_2_PLAN.md` 6; DECISIONS 6 (Q4 Rendering) | TA, ART, gameplay-developer |
| **M2-F2** | **Grafik-Pipeline zur Build-Zeit** (`npm run art:build`, Atlanten eingecheckt, Node-Flag `--experimental-strip-types`, keine neue Abhängigkeit; TA 17.2). *Bestätigt am 2026-12-04.* | `MILESTONE_2_PLAN.md` 6; DECISIONS 6 (Grafik-Pipeline) | TA, ART, web-platform-engineer |
| **M2-F3/F4** | Datei- und Testbesitz ab M2 (löst TA T2, T3) sowie Schritte und Prüfpunkte laut `MILESTONE_2_PLAN.md` 3–4. *Bestätigt am 2026-12-04.* | `MILESTONE_2_PLAN.md` 6 | `AGENT_RESPONSIBILITIES.md`, alle Agenten |
| **Q22** | **Keine Option „Spieltempo“ in der ersten spielbaren Version**; nach Playtests neu prüfen. Ein **globaler Zeitfaktor** wird trotzdem früh in der Architektur vorgesehen. | UI O9 | UI, TA |

---
## 3. Offen – Entscheidung des Projektinhabers nötig

> **Stand 2026-12-02: Alle Fragen Q16–Q22 sind beantwortet.** Der Projektinhaber hat jeweils die Empfehlung (Option A) übernommen; die Entscheidungen stehen verbindlich in Abschnitt 2. Die folgenden Unterabschnitte bleiben als Begründung und Alternativen erhalten. Zurzeit ist **keine Frage offen**.

Sieben Fragen. Reihenfolge nach Dringlichkeit für Milestone 2. Jede Frage nennt die Empfehlung des zuständigen Agenten. Die Empfehlungen sind mit dem Kanon (`GAME_DESIGN.md` 8) und untereinander abgestimmt. Kurzantwort genügt, z. B. „Q16: A“.

### Q16 – Audio-Herstellung nach Q1 (ersetzt Q15)

- **Frage:** Werden Musik **und** Klänge vollständig per Code **zur Laufzeit** im Browser erzeugt (Web Audio API) – ohne Audiodateien, ohne Audio-Sprites, ohne neue Entwicklungsabhängigkeit? Gilt „prozedural erzeugt“ (Q1) also auch für die Musik?
- **Warum wichtig:** `AUDIO_DESIGN.md` plant bisher eine Datei-Pipeline (OGG/M4A, Audio-Sprites, Speicherbudget 120 MB, Herkunftsnachweise). Durch Q1 wird sie größtenteils überflüssig. Q15 (Werkzeug für Audio-Sprites) erledigt sich nur, wenn keine Dateien entstehen. Neue Abhängigkeiten brauchen laut `CLAUDE.md` die Zustimmung des Projektinhabers. Milestone 2 braucht die Grundlage.
- **Empfehlung: A** – audio-designer (AUDIO AF1, AF4 und 10.1 Punkt 6: synthetisierte Klänge über Web Audio, kein Werkzeug ohne Bedarf), an Q1 angepasst vom game-designer:
  - Klänge als **Klangrezepte in Daten** (Oszillatoren, Rauschen, Hüllkurven, Filter), zur Laufzeit synthetisiert.
  - Musik als **eigene, in Daten notierte Stücke**, abgespielt von einer eigenen Sequencer-/Synth-Schicht. Vokalisen ohne Worte (Z2) werden ebenfalls synthetisiert.
  - Teure oder lange Klänge dürfen beim Laden einmalig im Browser vorgerendert werden. Ob und wann, entscheidet der performance-engineer.
  - Keine Audiodateien, kein Sprite-Werkzeug, keine neue Abhängigkeit. **Q15 ist damit mit „kein Werkzeug“ beantwortet.**
- **Alternativen:**
  - **B:** Per Code **offline rendern** (eigenes Skript erzeugt WAV) und als komprimierte Dateien ausliefern. Braucht einen Encoder (neue Abhängigkeit, Zustimmung nötig). Speicherbudget, Formate und Safari-Fallback (AF3, AF5, AF6) bleiben relevant.
  - **C:** Klänge per Code, **Musik als Ausnahme** anders hergestellt (z. B. Auftragskomposition). Weicht von Q1 ab und braucht Lizenz- und Herkunftsnachweise.
- **Auswirkungen:**
  - *Gameplay:* keine.
  - *Technik:* eigene Abspielschicht statt Phaser-Sound für Musik (betrifft AF7); CPU-Budget für Synthese im Kampf und Stimmenbegrenzung (performance-engineer); AF3, AF5, AF6 entfallen weitgehend; Bundle bleibt klein.
  - *Produktion:* Klangqualität hängt an der Synthese. Takt-Kopplung von Musik und Spiellogik (DR C12) und die Refugiumsmusik mit sieben Flammenschichten (AF8) werden einfacher, weil die Musik schon als Daten vorliegt.
- **Quellen:** DR Q15; AUDIO AF4 (Rest von AF1).

### Q17 – Namen und Markenidentität

- **Frage:**
  - (a) Gelten die Namen der sieben Königreiche **Nhal, Veyrwald, Ysmar, Karvath, Ostrel, Pyrrhen, Auralis**?
  - (b) Werden die **Wappen von Karvath und Ostrel** (Turm- und Radsiegel) übernommen?
  - (c) Tragen Verderbnis-Verbesserungen **englische Hauptnamen** (Bloodlust, Shadowheart, Madness, Soul Hunger) mit deutschem Untertitel?
  - (d) Welche Richtung für **Logo und Wortmarke**?
- **Warum wichtig:** Bei kommerzieller Veröffentlichung (Q2) sind Namen und Logo die Markenidentität. Namen stecken in IDs (Kronen `crown_veyrwald` …, Relikt `veyrwald_whetstone`), Lore-Texten und Wappen. (c) berührt Q11 (Deutsch zuerst).
- **Empfehlung: A**
  - (a) behalten – game-designer (GDD F2); IDs folgen den Namen – roguelite-progression-specialist (PROGRESSION P8).
  - (b) übernehmen – art-director (ART A11).
  - (c) ja, einheitlich mit Spieltitel und Klassennamen; mit der englischen Fassung entfällt der Untertitel – game-designer (CORRUPTION V6).
  - (d) ART A10 gibt keine Empfehlung. Vorschlag game-designer: eigene Wortmarke, gestaltet vom art-director per Code, auf Basis der UI-Schrift Cinzel; Fraktur-Anmutung nur als Akzent (Lesbarkeit). Eine Fraktur-Grundschrift (UnifrakturMaguntia, OFL) wäre rechtlich zulässig.
- **Alternativen:**
  - **B:** Namen und Wappen wie (a)/(b), aber **deutsche Hauptnamen** der Verderbnis (z. B. „Blutgier“) mit englischem Untertitel.
  - **C:** Der Projektinhaber gibt eigene Namen oder eine eigene Logo-Richtung vor. Namen werden dann nur als Anzeigename bzw. Alias geändert (PROGRESSION P8).
  - Logo: volle Fraktur-Wortmarke **oder** ganz ohne Fraktur.
- **Auswirkungen:** *Gameplay:* keine. *Technik:* nur IDs bzw. Aliase. *Produktion:* Lore-Texte, Wappen-Grafiken, Titelbildschirm, Store-Auftritt. Dringlichkeit niedrig bis mittel: vor den Inhaltsdaten ab Region 2 und vor dem Titelbildschirm.
- **Quellen:** GDD F2; PROGRESSION P8; CORRUPTION V6; ART A10, A11.

### Q18 – Run-Länge und Grundregeln der Verderbnis

- **Frage:**
  - (a) Dauern alle Regionen **ca. 10 Minuten** (Abgrund ca. 12) statt längerer Runs in späten Regionen?
  - (b) Ist Verderbnis innerhalb eines Runs **endgültig** (keine Läuterung)?
  - (c) Wird Verderbnis erst **nach dem ersten Run ≥ 5:00** freigeschaltet statt ab dem ersten Run?
- **Warum wichtig:** Kern-Spielschleife. (a) bestimmt Zeitleisten, Wellenpläne, Musiklängen und Essenzbudgets aller Regionen. (b) bestimmt das Gewicht jeder Altarentscheidung, also die Identität des Verderbnissystems. (c) bestimmt das Einstiegserlebnis.
- **Empfehlung: A** – alle drei wie Arbeitsstand – game-designer (GDD F8, F9; CORRUPTION V1, V4); Zeitleisten in ENEMY 8.5–8.7 und AUDIO sind bereits darauf abgestimmt; PROGRESSION 5.8 führt die Freischaltung (`runs_completed` 1, `min_seconds` 300).
- **Alternativen:**
  - **B:** späte Regionen **12–15 Minuten**.
  - **C:** seltener **Läuterungsschrein**, der gegen hohe Kosten eine Verderbnis-Verbesserung entfernt.
  - **D:** Verderbnis **ab dem ersten Run**.
- **Auswirkungen:** *Gameplay:* C schwächt die Tragweite der Pakte; D überlädt den ersten Run. *Technik:* keine Architekturänderung (Zeitleisten stehen in Daten). *Produktion:* B bedeutet mehr Wellen- und Musikinhalt und ein neues Balancing der Machtkurve.
- **Quellen:** GDD F8, F9; CORRUPTION V1, V4.

### Q19 – Meta-Progression und Endgame

- **Frage:**
  - (a) Endgame mit **Nachtgraden** und **Endloser Nacht** (nach der ersten spielbaren Version)?
  - (b) Kosten **Nachtsiegel Funkenkerne** (statt reiner Freischaltung über Siege)?
  - (c) Ist der Lichtscherben-Bestand für Inhalte nach **ca. 15–18 Stunden** ausgeschöpft, danach Wiederaufbau und Endgame?
  - (d) Kann der **Funkenbaum jederzeit kostenlos zurückgesetzt und abgeschaltet** werden?
- **Warum wichtig:** Langzeitmotivation und Spielzeit des kommerziellen Produkts. (d) steht in `UI_UX_GUIDELINES.md` O7 noch als „nicht vorgesehen“ (siehe DR C22).
- **Empfehlung: A** – alle vier ja – game-designer (GDD F15); roguelite-progression-specialist (PROGRESSION P9, P10, P2); DR C22.
- **Alternativen:**
  - **B:** anderes Endgame nach Ideen des Projektinhabers, oder nur Nachtgrade ohne Endlose Nacht.
  - **C:** Nachtsiegel allein über Siege.
  - **D:** längere Meta-Progression (z. B. 25–30 h) über höhere Kosten.
  - **E:** Zurücksetzen kostet Lichtscherben, kein Abschalten.
- **Auswirkungen:** *Gameplay:* (d) fördert Experimentieren; D streckt die Machtkurve. *Technik:* Speicherstand-Felder; kein Server. *Produktion:* Endgame-Inhalte erst nach der ersten spielbaren Version; (c) bestimmt die Kostentabellen der Meta-Progression.
- **Quellen:** GDD F15; PROGRESSION P2, P9, P10; UI O7.

### Q20 – Kampf-Grundregeln (in DR 4 ausgelassen)

- **Frage:**
  - (a) Fliegen **Spielerprojektile durch Hindernisse**, während **Gegnerprojektile** von Hindernissen blockiert werden (Deckung für den Spieler)?
  - (b) Wirkt **Gegnerrüstung gegen alle Schadensarten** (wie beim Spieler), nicht nur gegen `physical`?
- **Warum wichtig:** Grundregeln der Schadensformel und der Kartengestaltung. (b) verschiebt die Balance zwischen Steel und Arcane und bestimmt den Wert von `armor_break` und die Rüstungswerte aller Gegner.
- **Empfehlung: A** – (a) ja, (b) ja – combat-weapon-specialist (COMBAT C1, C2; COMBAT 4.6 ist bereits so geschrieben: Rüstung reduziert Treffer aller Schadensarten, nicht DoT-Ticks). Passt zum Kanon (GDD 4.4: „Hindernisse blockieren Bewegung, nicht Sicht“).
- **Alternativen:**
  - (a) **B:** alle Projektile werden blockiert (taktischer, aber Auto-Angriffe verpuffen häufiger). **C:** keine Projektile werden blockiert (keine Deckung).
  - (b) **B:** Rüstung nur gegen `physical` (Magie stark gegen Panzergegner, Steel profiliert sich über `armor_break`). **C:** Magie trifft auf halbe Rüstung.
- **Auswirkungen:** *Gameplay:* Hindernisse als Deckung; Pfadbalance. *Technik:* (a)-A spart Kollisionsprüfungen Spielerprojektil–Hindernis (positiv für Performance), Gegnerprojektile brauchen die Prüfung. *Produktion:* Gegnerwerte (ENEMY) hängen an (b).
- **Quellen:** COMBAT C1, C2.

### Q21 – Umfang der ersten spielbaren Version und Waffen-Gesamtumfang

- **Frage:**
  - (a) Ist der **MVP aus `GAME_DESIGN.md` 11** die „erste spielbare Version“, auf die sich Q9 und Z3 beziehen – erreicht in zwei Schritten: Milestone 2 = spielbarer Kern laut Roadmap, danach ein Milestone mit Verderbnis und Meta-Progression?
  - (b) Gegner: nur **Region 1** (7 Gegner, 2 Elites, Regionswächter `barrow_warden`, Boss `bone_king`) plus Abgrundbote und Wiedergänger?
  - (c) Magie für Elementalist und Magic Swordsman: **alle 6 Elementarzauber, `chaos_bolt`, `umbral_bolt`**; Passive **`prism_heart`, `spell_weave`, `mana_overflow`, `resonant_edge`**?
  - (d) Vollversion: **drei Waffen pro Familie** (57 Waffen; der MVP nutzt 11)?
- **Warum wichtig:** `GAME_DESIGN.md` 11 zählt Verderbnis und Meta-Progression zum MVP, `DEVELOPMENT_ROADMAP.md` führt beides erst unter „Weitere Milestones“. Der Begriff „erste spielbare Version“ in Q9 und Z3 muss eindeutig sein. Der Umfang bestimmt Zeitplan und Reihenfolge der Schemas (TA T7).
- **Empfehlung: A** – (a) game-designer (GDD 11) zusammen mit dem Roadmap-Vorschlag des project-director; Verderbnis ist Kernidentität und soll früh testbar sein, gehört aber nicht in den ersten Kern-Milestone. (b) enemy-boss-designer (ENEMY E10). (c) magic-ability-specialist (MAGIC M8). (d) combat-weapon-specialist (WEAPON WQ1).
- **Alternativen:**
  - **B:** Milestone 2 umfasst den **ganzen MVP** inklusive Verderbnis und Meta (längerer Milestone, später spielbar).
  - **C:** noch kleinerer **vertikaler Schnitt** (eine Klasse, ein Boss ohne alle Phasen) für den frühesten Spieltest.
  - (d) **B:** zwei Waffen pro Familie (38) für die Vollversion.
- **Auswirkungen:** *Gameplay:* Wann Verderbnis zum ersten Mal spielbar ist. *Technik:* Reihenfolge der Schemas und der Datenübergabe (TA T2, T7). *Produktion:* Zeitplan und Inhaltsmenge.
- **Quellen:** GDD 11; DEVELOPMENT_ROADMAP (Milestone 2, Weitere Milestones); ENEMY E10; MAGIC M8; WEAPON WQ1.

### Q22 – Barrierefreiheitsoption „Spieltempo“

- **Frage:** Soll es eine Option **„Spieltempo“** (z. B. 80 %) geben?
- **Warum wichtig:** Barrierefreiheit gegen Balancing, lokale Bestenliste und Achievements. `UI_UX_GUIDELINES.md` O9 verlangt ausdrücklich die Entscheidung von Game Designer und Projektinhaber. Ein globaler Zeitfaktor muss früh in der Architektur stehen, weil Timer, Wellen, Abklingzeiten und der Takt (DR C12) daran hängen.
- **Empfehlung: A** – nicht in der ersten spielbaren Version; nach Playtests prüfen – ui-ux-designer (UI O9), DR 4.2. Viele Hürden decken bereits andere Optionen ab: Madness ohne Spiegelung (Q12), alternative Gefahrenfarbe (ART A8), Bildschirmwackeln, reduzierte Verderbnis-Effekte. Unabhängig von der Antwort: Die Spielzeit läuft zentral über eine Zeitquelle (Empfehlung an software-architect, ohne Mehraufwand).
- **Alternativen:**
  - **B:** Option 80 % ab Start; solche Runs werden gekennzeichnet und zählen nicht für Bestenliste und Achievements.
  - **C:** Option 70–100 % ohne Einschränkung.
- **Auswirkungen:** *Gameplay:* zugänglicher, aber Balancing-Zielwerte gelten nur für 100 %. *Technik:* globaler Zeitfaktor in allen zeitabhängigen Systemen. *Produktion:* gering.
- **Quellen:** UI O9.

---
## 4. Vorläufig empfohlen (Standardentscheidungen)

Detailfragen ohne große Gameplay- oder Architekturwirkung. Es gilt die Empfehlung des zuständigen Agenten, **solange der Projektinhaber nichts anderes sagt**. Werte mit „Playtest“ werden nach Spieltests vom Besitzer angepasst, ohne erneute Frage.

| ID | Thema | Vorläufige Entscheidung | Agent / Quelle |
|---|---|---|---|
| CORRUPTION V3 / PROGRESSION P6 | Verderbte Relikte | mit Vor- und Nachteil, ohne Verderbniswert, für alle Pfade | game-designer, roguelite-progression-specialist; PROGRESSION 4.4; Kanon 8.2.2 |
| CORRUPTION V5 | Altäre pro Run | 4 feste Altäre; Playtest | game-designer |
| CORRUPTION V7 / PROGRESSION P7 | Lore beim Abgrundboten | 15 % Chance auf ein Lore-Fragment | roguelite-progression-specialist |
| CLASS O2 | Paladin-Reaktion auf Broken Oath | „Gebrochenes Licht“ freigegeben | game-designer; DR C13 |
| CLASS O3 | Stufe-5-Neuerungen exklusiver Upgrades | class-system-specialist und magic-ability-specialist gemeinsam beim Anlegen der Daten | class-system-specialist |
| CLASS O4 | Klassen mit 80–85 Leben | fair durch Mobilität und Abstand; nach Simulationen prüfen | class-system-specialist |
| CLASS O7 | Weaponmaster: freie Startwaffe | ab Mastery Rang 4 | class-system-specialist |
| CLASS O8 | Farbvarianten der Klassen ab Mastery Rang 2 | ja, Gestaltung beim art-director | class-system-specialist |
| CLASS O9 | Lebensleisten für Verbündete im HUD | kleine Leiste nur für den Hund und die Gebundenen; Trugbilder keine | class-system-specialist |
| COMBAT C3 | Kritische DoTs | nein; Krit-Synergien laufen über Waffeneffekte („Krits verursachen Blutung“) | combat-weapon-specialist |
| COMBAT C4 | Wiedereinstiegsschutz nach pausierenden Dialogen | ja, 0,5 s | combat-weapon-specialist |
| COMBAT C5 | Hit-Stop bei Elite- und Bosstod | ja, 40 ms, abschaltbar | combat-weapon-specialist |
| COMBAT C6 | Gegner greifen Waffen-Beschwörungen an | nein (`targetable: false`); Zauber-Beschwörungen nach dem Zielmodell aus DR C10 | combat-weapon-specialist, enemy-boss-designer |
| COMBAT C7 | Standardstärke Bildschirmwackeln | 70 %; Playtest | combat-weapon-specialist |
| COMBAT C8 | Lebensraub-Deckel je Sekunde | skaliert mit `max_health` (0,04 × `max_health`) | combat-weapon-specialist; Kanon 8.3 |
| WEAPON WQ3 | Speere: Ausrichtung | `cursor` | combat-weapon-specialist |
| WEAPON WQ4 | Schild als Waffe gibt Rüstung | ja, +8 bis +12 (`equip_modifiers`) | combat-weapon-specialist |
| WEAPON WQ5 | Elementwechsel der Elementarklinge | pro Hieb | combat-weapon-specialist |
| WEAPON WQ6 | Evolution: Stufe des Partner-Passivs | beliebige Stufe | combat-weapon-specialist |
| WEAPON WQ7 | Nahkampfwaffen ohne Gegner in Reichweite | schwingen weiter (Rückmeldung) | combat-weapon-specialist |
| WEAPON W5 (DR 3) | Thema-Tag `evolution_catalyst` für Relikte | reserviert, Einführung bei Bedarf | game-designer; Kanon 8.7 |
| MAGIC M1 | Technik-Pool für Steel und Union | magic-ability-specialist und class-system-specialist gemeinsam; Rahmen MAGIC 2.3 | magic-ability-specialist |
| MAGIC M2 | Union-Zauber ohne Mana | Union-Faktor ×1,2 auf Abklingzeiten, Schulpreis gilt; Playtest | magic-ability-specialist; Kanon 8.4, DR C03 |
| MAGIC M3 | Manareserve für die Klassenfähigkeit | keine (Startwert 0); Playtest | magic-ability-specialist |
| MAGIC M4 | Blutschwelle automatischer Blutzauber | 35 % (Kanon 8.4 bereits angepasst) | magic-ability-specialist; DR 3 (K6) |
| MAGIC M5 | Ventil `void_eruption` | freigegeben: Zauber dürfen temporäre Verderbnis verbrauchen, nie dauerhafte | game-designer; DR C08 |
| MAGIC M6 | Reservierte Warnfarbe | `color.danger` = `signal_red` `#FF2B2B`; Feuer und Blut halten Abstand dazu | art-director; ART 3.3.1 (Tokens) |
| MAGIC M9 | Verfall von Seelen | nein; Playtest | magic-ability-specialist |
| MAGIC M10 | Furcht auf Elites | halbe Dauer (×0,5), wie `stun`/`freeze` | enemy-boss-designer, combat-weapon-specialist; DR C16 |
| ENEMY E3 | Arena für Regionswächter | nein; Kampf im offenen Feld mit 30 % Spawns | enemy-boss-designer; Kanon |
| ENEMY E4 | The Silent Choir: Lebenspool | geteilter Lebenspool; Nicht-Solo-Stimmen nehmen 20 % Schaden | enemy-boss-designer (Empfehlung war Teil von DR Q3) |
| ENEMY E5 | Erbfeinde-Regel der R3-Champions | ja (gegenseitiger Schaden, Rache-Buff) | enemy-boss-designer; DR 4.2 |
| ENEMY E7 | Verzerrte Gegner im Abgrund | nach der ersten spielbaren Version prüfen | enemy-boss-designer |
| ENEMY E8 | Funke für den Abgrundboten | +10 (wie Elite) | enemy-boss-designer |
| ENEMY E9 | Essenz von Boss-Adds | kleine Essenz; Mitternacht bestraft das Hinhalten | enemy-boss-designer |
| PROGRESSION P1 | Heilung beim Level-up | nein | roguelite-progression-specialist |
| PROGRESSION P3 | Pool-Verwaltung (Inhalte deaktivieren) | ja; Station erscheint erst nach Run 2 | roguelite-progression-specialist |
| PROGRESSION P4 | Tagesglut | nur lokal, kein Server (externe Dienste nur mit Zustimmung) | roguelite-progression-specialist |
| PROGRESSION P5 | Seed-Runs | ohne Funkenkerne und Kronen | roguelite-progression-specialist |
| UI O1 | Build-Übersicht (Tab) | pausiert nicht; pausierte Vollansicht im Pausenmenü | ui-ux-designer |
| UI O2 | Regionsauswahl bei nur einer Region | entfällt (2-Klick-Ziel, Kanon 3.5) | ui-ux-designer |
| UI O4 | Evolutionsrezepte vor Entdeckung | nur nach Entdeckung; Hinweis „Evolutionspartner“ für bekannte Rezepte | ui-ux-designer |
| UI O5 | Achievements im Run | nicht eingeblendet, gesammelt auf dem Ergebnisbildschirm; Option zum Einschalten | ui-ux-designer |
| UI O6 | Bossnamen vor der ersten Begegnung | Silhouette und „???“ | ui-ux-designer |
| UI O8 | Spielstände | ein Spielstand; Export/Import nach der ersten spielbaren Version | ui-ux-designer |
| UI O14 | Lore-Tafel beim ersten Betreten | blockiert bis „Weiter“, abschaltbar | ui-ux-designer |
| UI O15 | Altardialog verlassen | nicht möglich: Pakt oder Widerstehen; Esc öffnet nur die Pause | ui-ux-designer |
| UI O16 | Frei verschiebbares HUD | feste Anordnung mit Dichte-, Skalierungs- und Deckkraftoptionen; Verschieben nach der ersten spielbaren Version prüfen | ui-ux-designer |
| ART A3 | Skalierung | ganzzahlig mit dunklem Rand (scharf) als Standard; „Bildschirm füllen“ als Option | art-director |
| ART A4 | Blickrichtungen | 2 (gespiegelt) für alle Figuren; 4 nur für Bosse bei Bedarf | art-director |
| ART A8 | Alternative Gefahrenfarbe | ja, Magenta-Weiß als Barrierefreiheitsoption | art-director |
| AUDIO AF8 | Refugiumsmusik mit sieben Flammenschichten | ja (wächst mit den Kronen) | audio-designer |
| AUDIO AF11 | Takt von Verdammnis und Silent Choir | Spiellogik-Takt führt; Region 72 BPM, Boss je Phase 72 / 84 / 96 BPM, wenn ENEMY die Mindestankündigungen nachweist | audio-designer, enemy-boss-designer; DR C12 |
| WEAPON (Angebotsgewicht) | `luck` und Waffenangebote | `luck` verändert `base_weight` nicht; Waffenangebote sind unabhängig vom Glückswert | combat-weapon-specialist; WEAPON (Angebotsgewicht) |

---

## 5. Durch Bestätigungen erledigt oder verändert

### 5.1 Quellfragen, die sich durch eine Bestätigung erledigt haben

| Quelle | Erledigt durch | Folge |
|---|---|---|
| CLASS O6, UI O3 | Q8 + DR C22 | Spezialisierungsdialog erscheint immer bei Level 15, **vor** der Level-up-Auswahl; A wählbar, gesperrte B als Umriss mit Freischaltbedingung; Wahl ist Pflicht. UI 8 und 19 angleichen. |
| ENEMY E2 | Q4 + DR C05 | Fester Ausschnitt **1920 × 1080 u** für alle Auflösungen, 1 Art-Pixel = 3 u (ART 2.3). ENEMY rechnet Spawnabstände, Sichtrand und Leinenregel von 1600 × 900 auf 1920 × 1080 um. |
| ENEMY E6 | Q10 | Blut und Leichen stilisiert; „Blut aus“ ersetzt Blut durch schwarzes Ichor. `war_drummer`: Trommel als „Tierhaut“. |
| ART A6 | Q1 + Q2 | Cinzel, Alegreya Sans und Alegreya stehen unter der SIL Open Font License; kommerziell erlaubt, selbst gehostet, Lizenzdatei beilegen. Q1 betrifft Grafiken und Sounds; Schriften gelten als zulässige freie Fremdinhalte. Widerspricht der Projektinhaber, wird eine eigene Pixelschrift nötig. |
| ART A7 | Q1 | Druiden-Verwandlungen mit eigenen Sprite-Sätzen bleiben nach der ersten spielbaren Version. Kosten sind Agentenzeit, keine Zukäufe. |
| ART A12 | Q1 | Quellen der Grafiken sind Code und Daten im Repository. Getrennte Quelldateien (`art/`) entfallen. |

### 5.2 Folgen der Bestätigungen ohne eigene Quellfrage

| Bestätigung | Folge | Wer zieht nach |
|---|---|---|
| Q1 | Keine fremden Asset-Pakete, keine externen KI-Bild- oder Audiogeneratoren (ohne gesonderte Freigabe). Herkunftsnachweise (ART, AUDIO) vereinfachen sich: Quelle ist der Code. Platzhalter-Regeln werden zur Produktionsregel. | art-director, audio-designer |
| Q1 + Q4 | Pixel-Art entsteht als Daten bzw. Code (Paletten-Raster) und wird zu Texturen; Pipeline und Zeitpunkt (Build oder Laufzeit) legen art-director und software-architect fest. | art-director, software-architect |
| Q1 (Audio) | Q15 und AUDIO AF4 gehen in **Q16** auf. AF3, AF5, AF6 hängen an Q16. | audio-designer |
| Q2 | NC-Lizenzen ausgeschlossen (betrifft nur noch Schriften und etwaige Ausnahmen). Altersfreigabe: keine eigene Zielgrenze nötig; Inhalte bleiben stilisierte Fantasy-Gewalt (Q10), Einstufung bei der Veröffentlichung. | project-director |
| Q3 | ENEMY 6.6 ohne Vorbehalt; `soul_warrior`-Freischaltung und Relikt `choir_silence` freigegeben; DR C12 kann endgültig werden; `BOSS_IDS`/`REGION_BOSS` (TA T6). | enemy-boss-designer, audio-designer, roguelite-progression-specialist, software-architect |
| Q5 | Gilt für Arcane-Zauber und die Arcane-Klassenfähigkeit (Kanon 8.4, DR C03). Union-Zauber kosten kein Mana (MAGIC M2), Ultimates und Klassenmerkmale ebenfalls nicht. | magic-ability-specialist |
| Q7 | PROGRESSION 5.4 nutzt `run_survived: 360` für den Hunter; das ist erfüllt, sobald ein Run 6:00 erreicht. So wird „nach erstem Run ≥ 6:00“ gelesen. | roguelite-progression-specialist |
| Q9 | MAGIC 15.2: Fusion (`fusion`) als spätere Erweiterung kennzeichnen; MVP nur Evolutionen. | magic-ability-specialist |
| Q11 | Alle Texte als Schlüssel; Schriften müssen zuerst Deutsch abdecken. Untertitel-Regel der Verderbnisnamen hängt an Q17. | ui-ux-designer |
| Q12 | `CORRUPTION_SYSTEM.md` 6 beschreibt die **alternative negative Konsequenz** für `madness_no_mirror` (Ausarbeitung nach den Antworten). | game-designer |
| Q13 | DR C13 (Paladin „Gebrochenes Licht“, `corruption`-Schaden für Steel nur über Pakte) bleibt gültig. | class-system-specialist |
| Q14 | WEAPON überführt die Seltenheitsspalte in `base_weight` (100 / 70 / 45), optional `complexity` (DR C15). | combat-weapon-specialist |
| Z1 | Geheimes Ende in PROGRESSION 7 (Geheimnisse) und GDD einplanen. | game-designer, roguelite-progression-specialist |
| Z2 | Vokalisen ohne Worte erlaubt; bei Q16-A synthetisiert. | audio-designer |
| Z3 | Navigation bleibt gamepad-tauglich vorbereitet (UI O13); Glyphen später. | ui-ux-designer |

---

## 6. Technische Punkte ohne Entscheidung des Projektinhabers

Nur Auflistung. Zuständig sind die genannten Agenten; Koordination über den project-director.

| ID | Punkt | Zuständig |
|---|---|---|
| CLASS O5 / DR C14 | Verbündeten-Grenze: dauerhaft 20, kurzzeitig 24 (bis zur Bestätigung 12) | performance-engineer |
| AUDIO AF3 | Speicherbudget Ton (120 MB, Ziel 100 MB) – bei Q16-A weitgehend hinfällig, dafür CPU-Budget der Synthese | performance-engineer, audio-designer |
| AUDIO AF5 | Opus oder Vorbis – nur bei Q16-B relevant | web-platform-engineer, audio-designer |
| AUDIO AF6 | Safari-Unterstützung (M4A-Fallback bzw. Web-Audio-Stichprobe) | web-platform-engineer |
| AUDIO AF7 | Phaser-Sound an eigene Bus-Knoten oder eigene Abspielschicht (bei Q16-A eigene Schicht für Musik) | software-architect, audio-designer |
| UI O10 | Klassenvorschau als Phaser-Miniszene oder vorgerendert | software-architect, art-director, ui-ux-designer |
| Q4 (Rendering) | Umsetzung des Art-Rasters 640 × 360 bei logischer Sichtfläche 1920 × 1080 u: interne Zeichenfläche 640 × 360 mit ganzzahliger Skalierung oder große Zeichenfläche mit 3×-Sprites. ART 2.3 verlangt Rundung auf Bildschirmpixel (nicht Art-Pixel) für flüssige Bewegung. | software-architect, art-director, gameplay-developer |
| Grafik-Pipeline | Pixel-Art aus Code/Daten zu Texturen (Build-Schritt ohne neue Abhängigkeit oder Laufzeit-Erzeugung, Atlas) | art-director, software-architect, performance-engineer |
| TA T1 | Design-Tokens: Besitz ab M2 an art-director | project-director |
| TA T2 | `src/data/*` dateiweise an die Spezialisten übergeben | project-director, software-architect |
| TA T3 | Besitz der Tests in `tests/ui/**`, `tests/game/**` | project-director |
| TA T4 | Wechsel auf TypeScript 7 | web-platform-engineer |
| TA T5 | Node 24 LTS | web-platform-engineer |
| TA T6 | `silent_choir` in `BOSS_IDS`/`REGION_BOSS` (durch Q3 bestätigt) | software-architect |
| TA T7 | Schemas für Effekt-Bausteine, Relikte, Passive, Verderbnis, Statuseffekte | software-architect mit den Spezialisten |
| TA T8 | Import `./vite.config.ts` und `allowImportingTsExtensions` | web-platform-engineer, qa-test-engineer |
| TA T9 | Strukturprüfung für Rohdaten (JSON, Speicherstand) | software-architect |
| PERF O1 / P-L1 | Budgets in TA 13.2 übernehmen, widersprüchliche Werte bereinigen (Partikel 1500/1200, Schadenszahlen 60/50, Projektile) | software-architect |
| PERF O2 / P-M2 | `maxFrameTimeMs` aus `game.loop.rawDelta` im Perf-Panel | software-architect, gameplay-developer, ui-ux-designer |
| PERF O3 / P-M1 | realistischer Stressmodus (Arcade-Bodies, Overlaps, Projektile) als M2-Abnahme; danach `useTree` oder Spatial Grid | gameplay-developer, performance-engineer |
| PERF O4 / P-L3, P-L4 | Profiling-Build ohne Debug im Release; Favicon | web-platform-engineer |
| PERF O5 / P-L2 | Loop in der Pause schlafen lassen | gameplay-developer |
| PERF O6 / P-L6 | Messung auf dem Referenz-Laptop des Projektinhabers (Mitwirkung des Projektinhabers, keine Entscheidung); Heap-Verlauf über 20 Runs | performance-engineer, Projektinhaber |
| PERF O7 | Stufen von `render_quality` | performance-engineer, art-director |
| PERF P-L5, P-I6 | Arcade-only-Build von Phaser prüfen; AudioContext beim ersten echten Klick entsperren | web-platform-engineer, audio-designer |
| Roadmap | Korrekturrunde nach DR 5 (in einem Durchgang nach den Antworten), Kanon-Nachzug in `src/shared/canon` (DR 6), danach Freigabe der Dokumente durch den Projektinhaber | project-director |

---
## 7. Widersprüche zwischen Dokumenten (für die Korrekturrunde)

Keine dieser Stellen braucht den Projektinhaber, außer Nr. 1 (Teil von Q21).

| Nr. | Widerspruch | Auflösung |
|---|---|---|
| 1 | GDD 11 zählt Verderbnis und Meta-Progression zum MVP; DEVELOPMENT_ROADMAP führt beides erst unter „Weitere Milestones“. | Q21 |
| 2 | UI O7 „Respec nicht vorgesehen“ gegen PROGRESSION P2 „kostenlos zurücksetzen“. | DR C22; endgültig mit Q19 (d) |
| 3 | UI O3 „bei 0 Spezialisierungen kein Dialog“ gegen PROGRESSION 2.7 und CLASS O6 (Dialog immer). | DR C22 + Q8 (Abschnitt 5.1) |
| 4 | ENEMY E2 rechnet mit 1600 × 900, ART/TA/Kanon mit 1920 × 1080 u. | DR C05 + Q4 (Abschnitt 5.1) |
| 5 | MAGIC M10 „Furcht auf Elites offen“, COMBAT/ENEMY regeln ×0,5. | DR C16 |
| 6 | MAGIC M4 Blutschwelle 35 % gegen alten Kanon „bis auf 1 Leben“. | Kanon 8.4 bereits angepasst (DR 3, K6) |
| 7 | WEAPON WQ2 und Spalte „Seltenheit“ gegen Q14. | `base_weight` (DR C15) |
| 8 | AUDIO AF11 (72/84/96 BPM, Region 84 BPM) gegen ENEMY (75 BPM). | DR C12; Q3 bestätigt |
| 9 | ART A6/A10 sehen fremde Schriften vor; Q1 spricht von eigenen Inhalten. | Abschnitt 5.1 (OFL-Schriften zulässig) |
| 10 | AUDIO 10 plant Dateien, Sprites und Lizenzquellen; Q1 verlangt prozedurale Sounds. | Q16 |
| 11 | Freischaltschwellen: Verderbnis nach Run ≥ 5:00 (V4), Hunter nach Run ≥ 6:00 (Q7). Kein Widerspruch, aber zwei ähnliche Schwellen; Reihenfolge ist gewollt (Verderbnis zuerst). | Hinweis, keine Änderung |
| 12 | Q5 lautet „automatische Zauber verbrauchen Mana“; Union-Zauber kosten laut Kanon kein Mana. | Q5 gilt für Arcane (Abschnitt 5.2) |

**Abschlussrunde (2026-12-04, project-director):** aufgelöste Widersprüche.

| Nr. | Widerspruch | Auflösung | Dokument |
|---|---|---|---|
| 13 | Dauer der Ausweichsperre: CORRUPTION 4 s (Madness-Alternative, Black Covenant) gegen den Deckel in COMBAT. | `dash_lock` ≤ 3 s je Sperre, Ankündigung ≥ 0,5 s, mind. 6 s Abstand; Madness-Alternative: 4-s-Wahnphase mit −35 % Tempo, davon 3 s Sperre; Black Covenant 3 s | COMBAT 12.4; CORRUPTION 6.3.1, 6.9; Kanon 8.6 |
| 14 | `imbue`-Ladungen: unterschiedliche Zählweise in COMBAT und MAGIC. | Eine Ladung = eine **treffende Angriffsinstanz** | COMBAT 12; MAGIC 12.2 |
| 15 | Gegner-Effekte (Erbfeinde, `split_sentence`, Umgebungsschaden) trafen teils auch Gegner, ohne Regel. | Gegner-Effekte treffen Gegner nur mit Flag `hits_enemies` | COMBAT Pipeline-Schritt 2; Kanon 8.6 |
| 16 | ENEMY nutzte `stagger_immune`, COMBAT `staggerable`. | Flag `staggerable` (Standard `true`) plus `stagger_escalation`; `stagger_immune` entfällt | COMBAT 7.6; ENEMY |
| 17 | Evolutionen `chaos_shard_focus` (`amount`) und `soulcatcher` (`resource_gain`) haben im MVP kein Partner-Passiv. | Evolution wird im MVP ohne Fehler **nicht angeboten**; Datentest prüft Partner im Pool | WEAPON 4.2, Tests |
| 18 | Bogen ohne festen Evolutionspartner. | Partner-Attribut `projectile_speed` (z. B. Passiv `driving_wind`) | WEAPON 4.2 |
| 19 | Unklar, ob `luck` das Waffen-Angebotsgewicht verändert. | `luck` wirkt **nicht** auf `base_weight` (Abschnitt 4) | WEAPON (Angebot) |
| 20 | GDD 10.6 „Verderbnispegel 100“ gegen CORRUPTION 8.2 „dauerhafter Pegel 100“. | dauerhafter Pegel 100 im Moment des Siegs, temporäre zählt nicht (Abschnitt 4) | GDD 10.6; CORRUPTION 8.2 |
| 21 | Abyss Gaze: „Gegner und Projektile als Umriss“ gegen Fairnessregel (Gegnerprojektile immer voll sichtbar). | Umriss gilt nur für **Spieler-Projektile**; Gegnerprojektile unverändert lesbar | CORRUPTION 6.8 |
| 22 | Zugeffekte: nur Deckel je Quelle, keine Regel für Summen und verlangsamten Spieler. | ≤ 120 u/s je Quelle und in Summe; bei Verlangsamung ≤ 60 % des aktuellen Spielertempos | Kanon 8.6 (Bewegungskontrolle) |

---

## 8. Zuordnung aller Quellfragen

**B** = bestätigt (Abschnitt 2) · **E** = erledigt durch Bestätigung (5.1) · **S** = Standardentscheidung (4) · **T** = technisch (6) · **Q16–Q22** = offen (3)

| Dokument | Zuordnung |
|---|---|
| GDD | F1 B(Q3) · F2 Q17 · F3 B(Q6) · F4 B(Q7) · F5 B(Q8) · F6 B(Q13) · F7 B(Q13) · F8 Q18 · F9 Q18 · F10 B(Q12) · F11 B(Z1) · F12 B(Q10) · F13 B(Q11) · F14 B(Q5) · F15 Q19 |
| CORRUPTION | V1 Q18 · V2 B(Q12) · V3 S · V4 Q18 · V5 S · V6 Q17 · V7 S |
| CLASS | O1 B(Q7) · O2 S · O3 S · O4 S · O5 T · O6 E · O7 S · O8 S · O9 S |
| COMBAT | C1 Q20 · C2 Q20 · C3 S · C4 S · C5 S · C6 S · C7 S · C8 S |
| WEAPON | WQ1 Q21 · WQ2 B(Q14) · WQ3 S · WQ4 S · WQ5 S · WQ6 S · WQ7 S · (W5 S) |
| MAGIC | M1 S · M2 S · M3 S · M4 S · M5 S · M6 S · M7 B(Q9) · M8 Q21 · M9 S · M10 S |
| ENEMY | E1 B(Q3) · E2 E · E3 S · E4 S · E5 S · E6 E · E7 S · E8 S · E9 S · E10 Q21 |
| PROGRESSION | P1 S · P2 Q19 · P3 S · P4 S · P5 S · P6 S · P7 S · P8 Q17 · P9 Q19 · P10 Q19 |
| UI | O1 S · O2 S · O3 E · O4 S · O5 S · O6 S · O7 Q19 · O8 S · O9 Q22 · O10 T · O11 B(Z4) · O12 B(Q11) · O13 B(Z3) · O14 S · O15 S · O16 S |
| ART | A1 B(Q4) · A2 B(Q1) · A3 S · A4 S · A5 B(Q10) · A6 E · A7 E · A8 S · A9 B(Z4) · A10 Q17 · A11 Q17 · A12 E |
| AUDIO | AF1 B(Q1) · AF2 B(Q2) · AF3 T · AF4 Q16 · AF5 T · AF6 T · AF7 T · AF8 S · AF9 B(Z2) · AF10 B(Z5) · AF11 S |
| DR 4.1 | Q1–Q14 B · Q15 → Q16 |
| TA, PERF, Roadmap | T1–T9 T · PERF O1–O7 T · Roadmap-Prozess T; Roadmap-Umfang → Q21 |

---

## Änderungsprotokoll

| Datum | Änderung | Begründung |
|---|---|---|
| 2026-12-02 | Datei angelegt: Bestätigungen Q1–Q14 und Z1–Z5, offene Fragen Q16–Q22, Standardentscheidungen, technische Punkte | Antworten des Projektinhabers vom 2026-12-02; Bereinigung der Fragenliste (Auftrag des project-director) |
| 2026-12-02 | Q15–Q22 als verbindlich bestätigt in Abschnitt 2 übernommen (jeweils Empfehlung A); Abschnitt 3 als beantwortet markiert | Antwort des Projektinhabers: „die Empfehlungen sind super, benutze die“ (project-director) |
| 2026-12-04 | Kopf-Stand 2026-12-04; Abschnitt 4: Bedingung „Der Schwarze Funke“, `luck` ohne Wirkung auf `base_weight`; Abschnitt 7: Widersprüche 13–22 der Abschlussrunde mit Auflösung und Dokument | Abschlussrunde (project-director) |
| 2026-12-04 | Z6 (Schwarzer Funke, vorher Abschnitt 4) und M2-F1–F4 (Rendering, Grafik-Pipeline, Dateibesitz, Ablauf M2) als bestätigt in Abschnitt 2 | Freigabe des Projektinhabers „alles freigeben“ (project-director) |
