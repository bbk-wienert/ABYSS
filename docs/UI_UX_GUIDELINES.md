# UI/UX-Richtlinien

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02)

Menüs, HUD, Dialoge und Benutzerführung von **ABYSS – THE LAST SPARK**. Besitzer: **ui-ux-designer**.

Dieses Dokument baut auf dem Kanon in `GAME_DESIGN.md` (Abschnitt 8) und auf `CORRUPTION_SYSTEM.md` auf. Begriffe, IDs, Ressourcen, Slots, Seltenheiten und Währungen stammen von dort. Bei einem Widerspruch gilt der Kanon. Entscheidungen des Projektinhabers und Standardentscheidungen stehen in `DECISIONS.md` (Verweise als „DECISIONS Qxx“), Konfliktklärungen in `DESIGN_REVIEW.md` (Verweise als „DR Cxx“).

Kennzeichnungen:
- **Token-Platzhalter** wie `color.danger` oder `font.numeric`: Die echten Werte legt der Art Director in `ART_DIRECTION.md` fest. Die verwendeten Namen sind in Abschnitt 5.1 gesammelt und unter „Annahmen“ (Abschnitt 17) gelistet.
- **UI-IDs** wie `screen.main_menu` oder `hud.health` sind interne Bezeichner der React-Schicht. Sie sind **keine** Kanon-Begriffe und erscheinen nie in Spieldaten.
- **Startwert**: Zahl als Ausgangspunkt (Dauer, Größe, Schwelle). Sie wird in der UI-Konfiguration gepflegt und nach Playtests angepasst.
- **Soll (nach MVP)** bzw. **[nach v1]**: gewünschtes Verhalten, das nicht in der ersten spielbaren Version enthalten sein muss.
- **Umfangsmarken [M2] / [M3] / [nach v1]**: Die erste spielbare Version (v1) ist der MVP aus `GAME_DESIGN.md` 11, erreicht über **Milestone 2** (spielbarer Kern) und **Milestone 3** (Verderbnis und Meta) (DECISIONS Q21). Die Marken zeigen, in welchem Milestone ein Bildschirm oder Element gebraucht wird. Übersicht in Abschnitt 1.1.

---

## Inhalt

1. Geltungsbereich und Grundsätze
2. Designprinzipien
3. Informationshierarchie
4. Ton und Texte
5. Visuelle Bausteine
6. Eingabe, Fokus und Navigation
7. Bildschirmfluss
8. Bildschirme im Einzelnen
9. HUD im Detail
10. Upgrade-Auswahl (Level-up und Truhen) im Detail
11. Verderbnis-Altar im Detail
12. Einstellungen, Barrierefreiheit und Tastenbelegung
13. Responsive-Regeln
14. Feedback und Animation
15. Texte und Lokalisierung
16. Abnahmekriterien
17. Annahmen über andere Systeme
18. Kanon-Änderungsvorschläge
19. Offene Fragen

---

## 1. Geltungsbereich und Grundsätze

- **React** rendert alle Menüs, das HUD und alle Dialoge als Ebene über dem Phaser-Canvas. **Phaser** rendert die Spielwelt einschließlich aller weltbezogenen Anzeigen: gegnerische Angriffsankündigungen, Lebensbalken von Elites in der Welt, Schadenszahlen, Interaktionsmarker an Objekten.
- React liest Spieldaten **nur** über den Event-Bus und sendet Entscheidungen (Upgrade gewählt, Pakt geschlossen, Pause) nur über den Event-Bus zurück (`TECHNICAL_ARCHITECTURE.md`).
- Die UI **berechnet keine Spielwerte**. Vorher-Nachher-Werte, Slot-Belegung, Synergie-Treffer und Belohnungen liefert die Spiellogik fertig an. Die UI formatiert und zeigt sie an.
- Alle Texte liegen als Lokalisierungsschlüssel vor (Abschnitt 15).
- Plattform laut Kanon 2.2: Desktop-Browser, Mindestauflösung 1280 × 720, Maus und Tastatur ab v1. **Gamepad nach der ersten spielbaren Version** (DECISIONS Z3); die Navigation bleibt gamepad-tauglich vorbereitet, Glyphen kommen später.
- Sprache: **Deutsch zuerst, Englisch später**; alle Texte als Schlüssel (DECISIONS Q11, Abschnitt 15).

### 1.1 Umfang je Milestone (MVP-Markierung)

Grundlage: DECISIONS Q21 (MVP = `GAME_DESIGN.md` 11; M2 = spielbarer Kern, M3 = Verderbnis und Meta). Die M1-Implementierung in `src/ui` (Hauptmenü, Einstellungen-Teilmenge, Pause, Platzhalter-HUD, Fehlerbildschirm) bleibt unverändert und wird in M2 erweitert.

| Bildschirm / Element | Abschnitt | Milestone | Umfang in diesem Milestone |
|---|---|---|---|
| Titel mit Wortmarke | 8.1 | M2 (einfach) | Wortmarke als Platzhalter-Schriftsatz in `font.display`; endgültige Wortmarke vom art-director (DECISIONS Q17d) |
| Hauptmenü | 8.2 | M2 | Aufbrechen, Erneut aufbrechen, Einstellungen, Mitwirkende; Refugium, Kodex, Achievements ausgeblendet bis M3 bzw. nach v1 |
| Charakterauswahl | 8.6 | **M2** | 3 Startklassen (Warrior, Elementalist, Magic Swordsman), je eine Spezialisierung; keine Start-Relikte, keine Meisterschaft; gesperrte Klassen nicht im Raster (erst ab M3 mit Meta) |
| Regionsauswahl | 8.7 | **M2** (entfällt) | nur Region 1 → Bildschirm entfällt (DECISIONS UI O2); Komponente erst nötig, wenn Region 2 kommt |
| Lore-Tafel | 8.8 | M2 | eine Tafel für Region 1 |
| Run-HUD | 9 | **M2** | Leben, Status, Timer, XP/Level, Pfadressource, Aktionsgruppe (Klassenfähigkeit, Ultimate, **Ausweichen mit Ladung und Abklingzeit**), Loadout, Bossleiste, Banner, Richtungspfeile, Spielerzustände (9.5.5) |
| Upgrade-Auswahl (Level-up) | 10 | **M2** | 3 Karten, Vergleich, Eingabesperre; Auswahlhilfen erst mit Funkenbaum (M3); Elite-Truhe wie Level-up |
| Spezialisierungswahl | 8.11 | **M2** | immer bei Level 15 (DECISIONS Q8, DR C22) |
| Pausenmenü | 8.14 | **M2** | Reiter Run, Build, Einstellungen; Aufgeben mit Bestätigung |
| Build-Übersicht (Tab) | 8.13 | M2 | Grundfassung (Slots, Attribute); Verderbnisteil in M3 |
| Ergebnisbildschirm | 8.17 | **M2** | Kopf, Run-Werte, Schaden nach Quelle, gesammelte Lichtscherben; Belohnungsrechnung mit Verderbnis-Multiplikator, Freischaltungen in M3 |
| Einstellungen | 12 | M2 | Spiel, Steuerung (Neubelegung), Grafik, Audio, Barrierefreiheit – mindestens die Einträge mit Marke [M2] in Abschnitt 12 |
| Verderbnis-Altar, Verderbnisbalken, Pakt-Widgets, verderbte Truhe | 11, 9.5.3 | **M3** | 4 Verbesserungen (Bloodlust, Shadowheart, Madness, Soul Hunger), alle Schwellen; Freischaltung nach erstem Run ≥ 5:00 (DECISIONS Q18c) |
| Refugium mit Funkenbaum (inkl. Zurücksetzen und Abschalten), Klassen-Reiter | 8.3–8.5 | **M3** | 10 permanente Verbesserungen; Arsenal und Flammen in einfacher Form |
| Kronen-Sequenz | 8.16 | M3 | erste Krone (Veyrwald) |
| Kodex, Achievements | 8.19, 8.20 | nach v1 (Kodex als Grundgerüst in M3 möglich) | – |
| Nachtgrad-Wähler, Endlose Nacht | 8.7 | nach v1 (DECISIONS Q19a) | – |
| Gamepad-Glyphen und -Belegung | 6.1, 12.5 | nach v1 (DECISIONS Z3) | – |
| Spielstand-Export/-Import, frei verschiebbares HUD | 8.21, 9.9 | nach v1 (DECISIONS UI O8, O16) | – |

**Was in M2 gegenüber M1 umgesetzt werden muss (UI-Seite):**
1. Charakterauswahl (`screen.character_select`) mit 3 Klassen und Klassenvorschau (Vorschau-Technik offen, DECISIONS UI O10 – bis dahin statisches Porträt).
2. Run-HUD vollständig nach 9.3/9.4 statt Platzhalter-HUD, inklusive Ausweichsymbol (1 Ladung, 3 s, DECISIONS Q6), Spielerzustände (9.5.5) und Bossleiste mit Stagger.
3. Upgrade-Auswahl (`dialog.upgrade_choice`) mit `ChoiceCard`, Vergleich, Eingabesperre 6.3; Karten ohne Waffenseltenheit (DECISIONS Q14).
4. Spezialisierungswahl (`dialog.specialization`) nach 8.11.
5. Pausenmenü um die Reiter Run und Build erweitern; Aufgeben mit `dialog.confirm`.
6. Ergebnisbildschirm (`screen.result`) in M2-Fassung.
7. Lore-Tafel Region 1; Titelbildschirm mit Audio-Freischaltung beim ersten Klick.
8. Einstellungen: Schlüssel auf die Kanon-IDs umstellen (`auto_pause_on_blur`, `blood_display`, `madness_no_mirror` u. a., Kanon 2.3) und die [M2]-Optionen aus Abschnitt 12 ergänzen; Reiter „Steuerung“ mit Neubelegung; Stummschaltung mit **M** (DECISIONS Z5).
9. Lokalisierung: alle neuen Texte als Schlüssel in der deutschen Textdatei (DECISIONS Q11).
10. Gemeinsame Komponenten aus 5.3: `ChoiceCard`, `StatDelta`, `Bar`/`SegmentedBar`, `CooldownIcon`, `SlotIcon`, `TagChip`, `Tooltip`, `Banner`, `ConfirmDialog`, `Tabs`, `PlayerStateChip` (9.5.5).

---

## 2. Designprinzipien

| # | Prinzip | Bedeutung für die UI | Prüffrage |
|---|---|---|---|
| P1 | **Das Spielfeld gehört dem Kampf** | Das HUD bleibt an den Rändern. Die Mitte (Kampfzone, Abschnitt 9.1) ist frei. Nichts aus der UI verdeckt, verdunkelt oder verzerrt gegnerische Angriffsankündigungen (Kanon-Säule 4, Verderbnis-Fairnessregel 6). | Ist in einem Screenshot mit 200 Gegnern jede Ankündigung voll sichtbar? |
| P2 | **In unter einer Sekunde erfassbar** | Überlebenswichtiges (Leben, Warnungen) ist groß, kontrastreich und immer an derselben Stelle. Zahlen stehen neben Balken, wo sie Entscheidungen beeinflussen. | Erkennt ein Spieler in einem kurzen Blick, ob er in Gefahr ist? |
| P3 | **Macht hat ihren Preis – sichtbar** | Jede riskante Option zeigt Vorteil **und** Nachteil mit allen Zahlen, bevor gewählt wird. Jeder aktive Nachteil hat ein HUD-Element (`CORRUPTION_SYSTEM.md` 12.3). | Kann der Spieler die Folge seiner Wahl vorher vollständig ablesen? |
| P4 | **Konkrete Zahlen statt vager Worte** | „Schaden 24 → 31“ statt „mehr Schaden“. Obergrenzen werden genannt, wenn sie greifen. | Steht in jeder Option eine prüfbare Zahl? |
| P5 | **Schnell zurück in den Kampf** | Ein Run beginnt in höchstens drei Klicks vom Hauptmenü, als Wiederholung in einem Klick. Dialoge im Run sind mit einer Taste bedienbar. | Wie viele Eingaben trennen den Spieler vom nächsten Run? |
| P6 | **Jede Eingabe hat eine Antwort** | Fokus, Hover, Auswahl, Bestätigung und Fehler sind sichtbar und hörbar. | Weiß der Spieler nach jeder Eingabe, was passiert ist? |
| P7 | **Kein versehentlicher Verlust** | Unumkehrbare Entscheidungen (Pakt, Spezialisierung, Aufgeben, Kauf mit Funkenkernen, Fortschritt löschen) brauchen eine Bestätigung. Dialoge, die mitten im Kampf aufgehen, ignorieren für einen kurzen Moment alle Eingaben. | Kann eine Taste, die gerade zum Ausweichen gedrückt war, eine Wahl auslösen? |
| P8 | **Farbe nie allein** | Seltenheit, Verderbnisstufe, Pfad, Gefahr und Statuseffekte haben zusätzlich Form, Symbol, Muster oder Text. | Ist der Bildschirm in Graustufen vollständig lesbar? |
| P9 | **Dunkel, aber klar** | Die Atmosphäre entsteht durch Rahmen, Texturen, Licht und Ton, nicht durch schwer lesbare Schrift oder Kontrastverlust. Interaktives ist hell, Hintergrund dunkel. | Erfüllt jeder Text WCAG AA (4,5 : 1)? |
| P10 | **Eigenständig** | Keine Layouts, Anordnungen oder Interaktionsmuster werden 1:1 aus anderen Spielen übernommen. Genre-Konventionen (Auswahl aus drei Karten, XP-Balken) sind erlaubt, ihre Gestaltung ist eigen. | Erinnert ein Bildschirm an ein bestimmtes anderes Spiel? |

**Leitmotiv:** Das warme Licht des Funkens ist die Farbe des Spielers, seiner Ressourcen und seiner sicheren Entscheidungen (`color.accent.spark`). Kaltes Violett bis Blutrot steht für Verderbnis. Die Warnfarbe `color.danger` gehört ausschließlich gegnerischen Bedrohungen.

---

## 3. Informationshierarchie

Jede Information im Run gehört zu genau einer Ebene. Höhere Ebenen bekommen mehr Größe, mehr Kontrast und Vorrang bei Platzkonflikten.

| Ebene | Inhalt | Darstellung | Wo |
|---|---|---|---|
| **E0 – Gefahr in der Welt** | gegnerische Angriffsankündigungen, Projektile, Arena-Grenze | Phaser, Warnfarbe `color.danger` und Form | Spielwelt; die UI hält sich hier vollständig heraus |
| **E1 – Überleben** | Leben, Wenig-Leben-Warnung, angekündigter Kontrollverlust (Madness), Stillstand bei Cinder Veins, Abgrundbote naht, Bossangriff | groß, Zahl plus Balken, Ton plus visueller Hinweis | Ecke oben links, Banner oben Mitte, schmaler Bildrand |
| **E2 – Handlungsbereitschaft** | Ausweichen, Klassenfähigkeit, Ultimate, Pfadressource, Verderbnis-Widgets mit Timer | Symbole mit Abklingzeit, Ladering | unten Mitte |
| **E3 – Fortschritt und Ziel** | Run-Timer, Phase, XP und Level, Bossleiste, Richtungspfeile (Altar, Elite) | mittelgroß, ruhig | oben Mitte, Unterkante, Bildrand |
| **E4 – Build und Kontext** | Slots, Relikte, Lichtscherben, Wiederbelebungen, Pakt-Slots | klein, gedämpft | untere Ecken, oben rechts |
| **E5 – Details** | alle Werte, Tags, Stufeneffekte, Beschreibungen | nur in Build-Übersicht, Pausenmenü, Dialogen | Overlay |

**Regeln:**
- Im Run erscheinen nur E1–E4. E5 gehört in die Build-Übersicht (`build_overview`) und das Pausenmenü.
- Hat ein Element keinen Einfluss auf Entscheidungen in den nächsten Sekunden, gehört es nicht ins HUD.
- In Menüs gilt sinngemäß: Hauptaktion > Zustand des ausgewählten Objekts > Navigation > Hintergrundinformation.

---

## 4. Ton und Texte

### 4.1 Grundton

**Dark Fantasy, aber klar.** Die Welt spricht düster und knapp. Regeln sprechen nüchtern und eindeutig.

| Textart | Ton | Beispiel |
|---|---|---|
| **Regeltext** (Effekte, Kosten, Werte) | sachlich, aktiv, mit Zahlen, Kanon-Begriffe | „+15 % Angriffstempo. Gilt nur für Waffen.“ |
| **Flavor-Text** (Zitate, Inschriften) | düster, bildhaft, höchstens 2 Zeilen, kursiv, visuell vom Regeltext getrennt | „Jeder Tod nährt dich. Jede Pause frisst dich.“ |
| **Schaltflächen** | Verb im Infinitiv, 1–2 Wörter, thematisch, aber eindeutig | „Aufbrechen“, „Pakt schließen“, „Widerstehen“, „Fortsetzen“, „Aufgeben“ |
| **Warnungen im Run** | höchstens 5 Wörter, Ursache vor Wirkung | „Der Abgrundbote naht“, „Mitternacht – der Boss rast“ |
| **Systemmeldungen und Fehler** | klar, nicht im Rollenspielton, immer mit Ausweg | „Der Fortschritt konnte nicht gespeichert werden. Der Browser blockiert den lokalen Speicher. [Erneut versuchen]“ |
| **Lore-Tafeln** | atmosphärisch, höchstens 60 Wörter pro Tafel | — |

### 4.2 Regeln

1. **Kanon-Begriffe exakt verwenden**: Lichtscherben, Funkenkerne, Kronen, Essenz, Kampfgeist, Mana, Resonanz, Funke, Klassenfähigkeit, Ultimate, Passives Upgrade, Relikt, Verderbnis-Verbesserung (im Spieltext kurz: „Pakt“, siehe K6), Verderbnispegel, Spezialisierung, Evolution. Keine Synonyme („Gold“, „Skillpunkte“, „Mana-Kristalle“).
2. **Ein Begriff, eine Bedeutung.** „Fähigkeit“ meint nie eine Waffe. „Zauber“ steht nur bei `spell`.
3. **Zahlen** in deutscher Schreibweise: Dezimalkomma, geschütztes Leerzeichen vor `%` und `s` („15 %“, „0,5 s“), Tausenderpunkt ab 1.000. Formatierung über `Intl.NumberFormat` (Abschnitt 15).
4. **Vorzeichen** bei Änderungen immer: „+12 %“, „−30 %“ (echtes Minuszeichen U+2212).
5. **Keine Großschreibung ganzer Sätze.** Versalien nur für kurze Überschriften und Kennzeichnungen (z. B. „NEU“), mit Laufweite (Token `font.tracking.caps`).
6. **Niederlage-Text** laut Kanon 7.3: „Der Funke erlischt.“
7. **Englische Eigennamen** bleiben unübersetzt, wo der Kanon sie als Hauptnamen führt (Bosse, Klassen, Verderbnis-Verbesserungen mit deutschem Untertitel, `CORRUPTION_SYSTEM.md` V6) – entschieden, siehe DECISIONS Q17c. In der späteren englischen Fassung entfällt der Untertitel.
8. Tooltips erklären Fachbegriffe beim ersten Auftreten (z. B. „Resonanz: steigt, wenn sich physische und magische Treffer abwechseln.“).

---

## 5. Visuelle Bausteine

### 5.1 Token-Platzhalter (Annahme, Werte vom Art Director)

| Gruppe | Token | Verwendung |
|---|---|---|
| Fläche | `color.bg.base`, `color.bg.panel`, `color.bg.panel_raised`, `color.bg.scrim` | Bildschirmhintergrund, Panels, Karten, halbtransparente Unterlage hinter HUD-Text |
| Text | `color.text.primary`, `color.text.secondary`, `color.text.muted`, `color.text.inverse` | Hierarchie im Text; `muted` nur für Nebensächliches, trotzdem ≥ 4,5 : 1 |
| Akzent | `color.accent.spark` | Funke, Spielerressourcen, primäre Schaltflächen, sichere Wahl |
| Fokus | `color.focus` | Fokusrahmen (muss sich von allen Seltenheiten und `color.danger` unterscheiden) |
| Zustände | `color.state.positive`, `color.state.negative`, `color.state.locked`, `color.state.new` | Vorteil/Nachteil in Texten, gesperrt, neu |
| Gefahr | `color.danger` | **nur** gegnerische Bedrohungen (Banner „Abgrundbote“, Bossangriffe, Richtungspfeil für Bedrohungen) |
| Leben | `color.health`, `color.health.low`, `color.health.lost` | Lebensleiste, Wenig-Leben-Zustand, durch Verderbnis gesperrtes Maximum |
| Ressourcen | `color.resource.resolve`, `color.resource.mana`, `color.resource.resonance`, `color.resource.spark`, `color.resource.xp` | Pfadressourcen, Funke, XP |
| Seltenheit | `color.rarity.common`, `color.rarity.rare`, `color.rarity.epic`, `color.rarity.legendary`, `color.rarity.corrupted` | Kanon 8.9 (Richtwerte dort) |
| Verderbnis | `color.corruption.tier1` … `color.corruption.tier4` | Verlauf dunkles Violett → Blutrot (`CORRUPTION_SYSTEM.md` 10.1) |
| Pfade | `color.path.steel`, `color.path.arcane`, `color.path.union` | Pfad-Reiter, Klassenkarten |
| Evolution | `color.accent.evolution` | Evolutionskarten (keine Seltenheit, Kanon 8.9) |
| Schrift | `font.display`, `font.body`, `font.numeric`, `font.size.*`, `font.weight.*`, `font.tracking.caps` | Überschriften, Fließtext, Zahlen mit Tabellenziffern |
| Abstand | `space.1` … `space.8` | 4er-Raster in Design-Pixeln (Annahme) |
| Form | `radius.*`, `border.*`, `frame.ornate`, `frame.jagged` | Rahmenarten (eigene Grafik-Assets des Art Directors) |
| Bewegung | `motion.fast` (120 ms), `motion.base` (200 ms), `motion.slow` (400 ms), `motion.ease.*` | Startwerte, siehe Abschnitt 14; Bewegungs-Tokens pflegt die UI, falls der Art Director sie nicht übernimmt |
| Ebene | `z.hud`, `z.indicator`, `z.banner`, `z.dialog`, `z.pause`, `z.system` | Stapelreihenfolge (Abschnitt 9.2) |

**Regel:** Kein Hex-Wert und keine feste Schriftgröße im Komponentencode. Alles läuft über diese Tokens als CSS-Variablen.

### 5.2 Kodierung ohne Farbe

| Information | Farbe (Token) | Zusätzliches Merkmal |
|---|---|---|
| Seltenheit `common` (nur Passive und Relikte) | `color.rarity.common` | schlichter Rahmen, **1 Kerbe** am Kartenkopf, Text „Gewöhnlich“ |
| Seltenheit `rare` | `color.rarity.rare` | **2 Kerben**, Text „Selten“ |
| Seltenheit `epic` | `color.rarity.epic` | **3 Kerben**, doppelte Rahmenlinie, Text „Episch“ |
| Seltenheit `legendary` | `color.rarity.legendary` | **4 Kerben**, verzierte Ecken (`frame.ornate`), Text „Legendär“ |
| Seltenheit `corrupted` | `color.rarity.corrupted` | **gezackter Rahmen** (`frame.jagged`), Riss-Muster, Augensymbol, Text „Verderbt“ |
| Waffen-/Fähigkeitsstufe (keine Seltenheit; Waffen und Fähigkeiten haben **keine sichtbare Seltenheit** und keinen Seltenheitsrahmen, DECISIONS Q14, DR C15) | neutral | neutraler Typrahmen (`ART_DIRECTION.md` 8.2) mit Typ-Glyphe, 5 Stufenpunkte (●●●○○) |
| Evolution | `color.accent.evolution` | Flammenkrone über dem Symbol, Text „Evolution“ |
| Verderbnisstufe 0 `pure` | – | leerer Kreis |
| Stufe 1 `tainted` | `color.corruption.tier1` | Kreis mit 1 Riss, Muster: feine Adern |
| Stufe 2 `defiled` | `color.corruption.tier2` | Kreis mit 2 Rissen, Muster: Punktraster |
| Stufe 3 `lost` | `color.corruption.tier3` | gebrochener Kreis mit Auge, Muster: Kreuzschraffur |
| Stufe 4 `abyss_touched` | `color.corruption.tier4` | schwarzer Funke, Muster: vollflächig mit Ascheschweif |
| Pfad `steel` / `arcane` / `union` | `color.path.*` | eigenes Pfadsymbol (Klinge / Rune / Klinge mit Rune) plus Name |
| Buff / Debuff am Spieler | – / – | Buff: runder Rahmen; Debuff: gezackter Rahmen |
| Spielerzustand `player_state` (Kanon 8.7) | – | `buff`: runder Rahmen mit Restzeit-Wischer; `counter`: rautenförmiger Rahmen mit Zahl (9.5.5) |
| Vorteil / Nachteil (Text) | `color.state.positive` / `color.state.negative` | Präfix „+ Vorteil“ / „− Nachteil“, eigene Symbole |
| Gesperrt | `color.state.locked` | Schloss-Symbol, Silhouette statt Bild |
| Neu | `color.state.new` | Abzeichen „NEU“ mit Rautenform |
| Gefahr | `color.danger` | Warndreieck mit Zacken, eigener Ton |

**Symbolsatz (Bedarf an Art Director):** Objektarten (`weapon`, `spell`, `technique`, `passive`, `relic`, `corruption_boon`, `class_ability`, `ultimate`, Evolution), 3 Pfade, 7 Magieschulen, 11 Schadensarten, 15 Statuseffekte, 4 Pickups (`essence_orb`, `lightshard`, `heal_vial`, `spark_lure`), 3 Währungen plus Krone, 5 Verderbnisstufen, Eingabegeräte-Glyphen. Alle als Vektorgrafik.

### 5.3 Wiederverwendbare Komponenten (fachliche Liste)

| Komponente | Zweck |
|---|---|
| `Panel` | Fläche mit Rahmenart (schlicht, verziert, gezackt) |
| `Button` (primär, sekundär, gefährlich, Halten) | Aktionen; `Halten` zeigt einen Füllring (Abschnitt 6.4) |
| `Tabs` | Reiter mit Q/E-Umschaltung und Zähler „Neu“ |
| `ChoiceCard` | Karte für Level-up, Truhe, Altar, Spezialisierung |
| `StatDelta` | „Wert alt → Wert neu (Differenz)“, mit Obergrenzen-Hinweis |
| `Bar` / `SegmentedBar` | Leben, Ressourcen, XP, Bossleben (mit Phasenmarken), Verderbnis (mit Schraffur und Marken) |
| `CooldownIcon` | Symbol mit Abklingzeit-Wischer, Kosten, Tastenhinweis |
| `SlotIcon` | Slot mit Stufenpunkten, leer, gesperrt, Evolutionsbereit |
| `TagChip` | Tag mit Symbol und Text |
| `KeyHint` | zeigt die **aktuelle** Belegung einer Aktion als Taste oder Gamepad-Glyphe |
| `Tooltip` | Detailinfo bei Fokus oder Hover, nie nur bei Hover |
| `Toast` / `Banner` | kurze Hinweise mit Priorität (Abschnitt 9.6) |
| `ConfirmDialog` | Bestätigung mit Folgen in Klartext |
| `Badge` | „NEU“, Zähler, Seltenheit |
| `PlayerStateChip` | Spielerzustand (`player_state`) als `buff` oder `counter` (9.5.5) |

---

## 6. Eingabe, Fokus und Navigation

### 6.1 Globale Belegung in Menüs

| Funktion | Maus | Tastatur | Gamepad (nach v1, DECISIONS Z3) |
|---|---|---|---|
| Fokus bewegen | Zeigen (Hover setzt den Fokus) | Pfeiltasten, alternativ W A S D | Steuerkreuz, linker Stick |
| Bestätigen | Linksklick | Enter, Leertaste | A / Kreuz |
| Zurück / Schließen | Schaltfläche „Zurück“ | Esc, Rücktaste | B / Kreis |
| Reiter wechseln | Klick auf Reiter | Q / E | LB / RB |
| Kontextaktion 1 / 2 | Schaltfläche | je Bildschirm angegeben | X / Y |
| Scrollen | Mausrad | Bild auf/ab, Pfeiltasten | rechter Stick |
| Details / Vergleich | Hover über „i“ | Umschalt halten (`ui_compare`, K1) | LT halten |
| Direktwahl Karte | Klick | 1 – 4 | – |

- Die rechte Maustaste hat in Menüs **keine** Funktion, weil sie im Kampf die Klassenfähigkeit auslöst. So entsteht beim Übergang Kampf → Dialog keine versehentliche Eingabe.
- Tastenhinweise (`KeyHint`) zeigen immer die aktuelle Belegung und das zuletzt benutzte Gerät. Wird das Gamepad bewegt, wechseln alle Hinweise auf Gamepad-Glyphen.
- Tasten werden über die **physische Position** erfasst (`KeyboardEvent.code`), angezeigt wird die Beschriftung des aktuellen Tastaturlayouts (QWERTZ, AZERTY). W A S D bleibt damit auf jedem Layout die Bewegungsgruppe.

### 6.2 Fokus

- Es gibt **genau eine** aktive Auswahl. Hover verschiebt sie, Tastatur und Gamepad auch. Nie zwei Hervorhebungen gleichzeitig.
- Der Fokusrahmen (`color.focus`, mindestens 3 Design-Pixel, plus leichte Vergrößerung um 2 %) ist immer sichtbar, auch bei Mausbedienung.
- Beim Öffnen eines Bildschirms liegt der Fokus auf der Hauptaktion oder auf der zuletzt gewählten Option (z. B. zuletzt gespielte Klasse).
- Beim Schließen eines Dialogs kehrt der Fokus an das auslösende Element zurück.
- Fokusfallen: Ein offener Dialog hält den Fokus in sich, bis er geschlossen wird.
- Gesperrte Elemente sind fokussierbar (damit die Freischaltbedingung lesbar ist), aber nicht bestätigbar. Bestätigen erzeugt den Fehlerton und ein kurzes Schütteln (bei reduzierter Bewegung: Rahmenblinken einmal).

### 6.3 Eingabesperre bei Dialogen im Run

Dialoge, die mitten im Kampf aufgehen (Level-up, Truhe, Spezialisierung), dürfen keine Kampfeingabe als Wahl werten:
- **Sperrzeit** Startwert **0,4 s** nach dem Öffnen (einstellbar 0–1 s, Abschnitt 12). Die Karten blenden in dieser Zeit ein, Fokus ist sichtbar, Bestätigen ist wirkungslos.
- **Loslassen-Regel:** Tasten und Maustasten, die beim Öffnen gedrückt waren, wirken erst nach einem Loslassen.
- Der Altardialog öffnet nur durch `interact` und braucht keine Sperrzeit, nur die Loslassen-Regel.

### 6.4 Halten zum Bestätigen

Unumkehrbare Entscheidungen werden durch **Halten** bestätigt:
- Pakt schließen, Spezialisierung wählen, Überspringen, Aufgeben, jeder Kauf mit Funkenkernen, Fortschritt löschen (zusätzlich Texteingabe, Abschnitt 8.15).
- **Funkenbaum-Käufe mit Lichtscherben** brauchen **kein** Halten: Der Funkenbaum ist jederzeit kostenlos zurücksetzbar (100 % Erstattung) und abschaltbar (DECISIONS Q19d, `PROGRESSION_SYSTEM.md` 5.2). Der frühere Startwert „Halten ab 500 Lichtscherben“ entfällt.
- Haltedauer Startwert **0,6 s**, einstellbar 0,3–1,5 s. Ein Füllring auf der Schaltfläche zeigt den Fortschritt. Loslassen bricht ab, der Ring läuft in `motion.fast` zurück.
- Alternative für Barrierefreiheit: Einstellung „Bestätigung durch zweimal Drücken“ statt Halten (erste Eingabe zeigt „Erneut drücken zum Bestätigen“, verfällt nach 3 s).

### 6.5 Pausieren

- `pause` (Esc) öffnet das Pausenmenü jederzeit im Run, auch über einem offenen Auswahl- oder Altardialog. Nach „Fortsetzen“ ist der vorherige Dialog wieder da.
- Verliert das Browserfenster den Fokus oder wird der Tab unsichtbar, pausiert das Spiel automatisch (Einstellung `auto_pause_on_blur`, Standard an; Kanon 2.4, K5 angenommen).
- Nach dem Schließen eines pausierenden Dialogs gilt ein **Wiedereinstiegsschutz von 0,5 s** (DECISIONS COMBAT C4). Die Darstellung am Spieler übernimmt Phaser; die UI zeigt nichts zusätzlich.
- Esc schließt nie einen Pflichtdialog (Level-up, Spezialisierung). Im Altardialog bedeutet Esc ebenfalls „Pause“, **nicht** „Widerstehen“ und nicht „Verlassen“ (siehe 11.4).

---

## 7. Bildschirmfluss

### 7.1 Übersicht

```mermaid
flowchart TD
    title["Titel"] --> main["Hauptmenü"]
    main -->|Aufbrechen| char["Charakterauswahl"]
    main -->|Erneut aufbrechen| run
    main --> sanctum["Refugium (Meta)"]
    main --> codex["Kodex"]
    main --> ach["Achievements"]
    main --> settings["Einstellungen"]
    main --> credits["Mitwirkende"]
    sanctum -->|Aufbrechen| char
    sanctum --> codex
    char -->|Weiter| region["Regionsauswahl"]
    char -.->|nur eine Region frei und keine Nachtgrade (M2: immer)| lore
    region -->|Run starten| lore["Lore-Tafel (erstes Betreten)"]
    lore --> run["Run mit HUD"]
    run <-->|Level-up / Truhe| choice["Upgrade-Auswahl"]
    run <-->|Level 15, immer, vor Level-up| spec["Spezialisierungswahl"]
    run <-->|interact am Altar| altar["Verderbnis-Altar"]
    run <-->|Tab halten| build["Build-Übersicht"]
    run <-->|Esc| pause["Pausenmenü"]
    pause --> settings
    pause --> codex
    pause -->|Aufgeben| confirm["Bestätigung"]
    confirm --> result
    run -->|8:30 Boss erscheint| boss["Bosskampf (HUD-Zustand)"]
    boss -->|Sieg| harvest["Ernte 10 s"]
    harvest -->|erster Sieg über diesen Boss| crown["Kronen-Sequenz"]
    harvest --> result["Ergebnis"]
    crown --> result
    run -->|Niederlage| result
    boss -->|Niederlage| result
    result -->|Erneut aufbrechen| run
    result --> sanctum
    result --> main
```

### 7.2 Bildschirme und UI-IDs

| UI-ID | Bildschirm | Art | Pausiert das Spiel |
|---|---|---|---|
| `screen.title` | Titel | Vollbild | – |
| `screen.main_menu` | Hauptmenü | Vollbild | – |
| `screen.sanctum` | Refugium (Kanon-Vorschlag-ID `sanctum`) mit Reitern | Vollbild | – |
| `screen.character_select` | Charakterauswahl | Vollbild | – |
| `screen.region_select` | Regionsauswahl | Vollbild | – |
| `overlay.lore_card` | Lore-Tafel | Overlay über der Startszene | ja (Run startet nach Schließen) |
| `hud.run` | Run-HUD | Overlay über Canvas | nein |
| `dialog.upgrade_choice` | Level-up und Truhen | Dialog | **ja** (Kanon 2.4) |
| `dialog.specialization` | Spezialisierungswahl | Dialog | **ja** |
| `dialog.altar` | Verderbnis-Altar | Dialog | **ja** |
| `overlay.build_overview` | Build-Übersicht (Tab) | Overlay | nein (Kanon 2.4; entschieden – siehe DECISIONS UI O1) |
| `screen.pause` | Pausenmenü mit Reiter „Build“ | Overlay | **ja** |
| `dialog.confirm` | Bestätigungen | Dialog | erbt |
| `overlay.crown_sequence` | Kronen-Sequenz | Vollbild | – (Run beendet) |
| `screen.result` | Ergebnis | Vollbild | – |
| `screen.settings` | Einstellungen | Vollbild / Overlay im Run | ja im Run |
| `screen.achievements` | Achievements | Vollbild | – |
| `screen.codex` | Kodex | Vollbild / Overlay im Run | ja im Run |
| `screen.credits` | Mitwirkende und Lizenzen | Vollbild | – |
| `screen.system_error` | Systemfehler | Vollbild | – |

### 7.3 Klickpfade (Prinzip P5)

| Situation | Weg | Eingaben |
|---|---|---|
| Erster Start | Titel (beliebige Taste) → Hauptmenü „Aufbrechen“ → Charakterauswahl „Aufbrechen“ (nur Region 1 frei, Regionsauswahl entfällt) | **2 Klicks** nach dem Titel (Kanon 3.5) |
| Normaler Start | „Aufbrechen“ → Klasse wählen/bestätigen → Region „Run starten“ | **3 Klicks** |
| Wiederholung | Hauptmenü oder Ergebnis „Erneut aufbrechen“ (letzte Klasse, Region, Start-Relikt, Nachtgrad) | **1 Klick** |
| Vom Refugium | Reiter „Aufbrechen“ (unten rechts, immer sichtbar) → wie normaler Start | 3 Klicks |

---

## 8. Bildschirme im Einzelnen

Jeder Bildschirm ist beschrieben mit Zweck, Hauptaktion, Informationen, Zuständen, Navigation und Wireframe. Wireframes zeigen Anordnung und Gewichtung im 16:9-Raster, nicht die endgültige Grafik. Werte in Wireframes sind **Beispielwerte**. Platzhalter in spitzen Klammern (‹Name›) stehen für Inhalte aus den Fachdokumenten.

Gemeinsame Zustände, die auf allen Bildschirmen gelten:
- **Neu:** Neu freigeschaltete Inhalte tragen „NEU“, bis sie einmal fokussiert wurden. Reiter und Menüpunkte zeigen die Anzahl ungesehener Inhalte.
- **Gesperrt:** sichtbar, fokussierbar, mit Freischaltbedingung oder „???“ bei Geheimnissen.
- **Fehler:** Speicher- oder Ladefehler erscheinen als Banner oben mit Aktion („Erneut versuchen“), nie als stummes Scheitern.
- **Laden:** über 300 ms Ladezeit erscheint ein Funkensymbol mit Text „Lädt …“; unter 300 ms nichts (kein Flackern).

### 8.1 Titel (`screen.title`)

| Aspekt | Inhalt |
|---|---|
| Zweck | Einstimmung; erste Nutzereingabe, die Audio im Browser freischaltet; Assets vorladen |
| Hauptaktion | beliebige Taste, Klick oder Gamepad-Taste → Hauptmenü |
| Informationen | Logo, pulsierender Funke, Hinweis „Beliebige Taste drücken“, Version, Empfehlung Vollbild |
| Logo | **Eigene Wortmarke auf Basis von Cinzel**, gestaltet vom art-director per Code; Fraktur-Anmutung **nur als Akzent** (z. B. Initiale oder Zierstrich), nie für den ganzen Schriftzug (Lesbarkeit) – entschieden, siehe DECISIONS Q17d. Die Wortmarke ist eine Grafik bzw. ein Vektor-Asset des art-directors; „THE LAST SPARK“ darunter in `font.display`. Bis die Wortmarke vorliegt [M2]: Schriftsatz in `font.display` als Platzhalter. |
| Zustände | **Laden:** Fortschrittsanzeige als sich füllender Funke, Hinweis erscheint erst nach dem Laden. **Fehler:** Wenn WebGL/Canvas oder lokaler Speicher fehlt → `screen.system_error` (8.21). **Neu:** – **Leer/Gesperrt:** – |
| Navigation | jede Eingabe weiter; Esc hat keine Funktion |

```
+------------------------------------------------------------------------------+
|                                                                              |
|                                                                              |
|                              A  B  Y  S  S        (Wortmarke, Cinzel-Basis,  |
|                             THE LAST SPARK         Fraktur nur als Akzent)   |
|                                                                              |
|                                   *                                          |
|                            (Funke, ruhig pulsierend)                         |
|                                                                              |
|                      Beliebige Taste drücken, um fortzufahren                |
|                                                                              |
|  v0.1.0                                       Tipp: Vollbild mit [F11]       |
+------------------------------------------------------------------------------+
```

### 8.2 Hauptmenü (`screen.main_menu`)

| Aspekt | Inhalt |
|---|---|
| Zweck | Startpunkt für alle Wege; zeigt den Story-Fortschritt auf einen Blick |
| Hauptaktion | **Aufbrechen** (vorausgewählt) |
| Informationen | Menüliste; bei „Erneut aufbrechen“ die letzte Kombination (Klasse · Region · Nachtgrad); Flammen-Leiste 7 Kronen (x/7); Lichtscherben, Funkenkerne; Speicherstatus |
| Umfang | [M2] Aufbrechen, Erneut aufbrechen, Einstellungen, Mitwirkende; Refugium ab [M3]; Kodex und Achievements [nach v1] – nicht vorhandene Punkte werden ausgeblendet, nicht gesperrt gezeigt (1.1) |
| Zustände | **Erster Start:** „Erneut aufbrechen“ ausgeblendet, „Refugium“ zeigt „NEU“ erst ab dem ersten Run. **Neu:** Zähler hinter Refugium, Kodex, Achievements. **Gesperrt:** – **Fehler:** Speicherfehler-Banner oben mit „Erneut versuchen“ und „Details“. |
| Navigation | Pfeile/W S durch die Liste, Enter bestätigen; Esc hat keine Funktion (im Browser gibt es kein „Beenden“) |

```
+------------------------------------------------------------------------------+
|  ABYSS                                               (Bildbereich: Ruinen-   |
|  THE LAST SPARK                                       kapelle, der Funke     |
|                                                       über dem Altar)        |
|  > AUFBRECHEN                                                                |
|    Erneut aufbrechen    Warrior · Verlorener Wald                            |
|    Refugium             [3 neu]                                              |
|    Kodex                [1 neu]                                              |
|    Achievements         12 / 48                                              |
|    Einstellungen                                                             |
|    Mitwirkende                                                               |
|                                                                              |
|  Flammen  (*)(*)( )( )( )( )( )   2 / 7                                      |
|  Lichtscherben 1.240    Funkenkerne 5             Fortschritt gespeichert    |
+------------------------------------------------------------------------------+
```

### 8.3 Refugium (`screen.sanctum`)

| Aspekt | Inhalt |
|---|---|
| Zweck | Meta-Fortschritt ausgeben und ansehen; Heimat des Funkens zwischen den Runs **[M3]** |
| Hauptaktion | je Reiter (kaufen, freischalten); global **Aufbrechen** unten rechts |
| Reiter | **Funkenbaum** (permanente Verbesserungen, 8.4) · **Klassen** (Freischaltung, Spezialisierungen, Meisterschaft, 8.5) · **Arsenal** (Waffen, Fähigkeiten, Relikte im Pool) · **Flammen** (7 Kronen, Lore-Einträge, Regionen) |
| Informationen | Kopfzeile: Lichtscherben, Funkenkerne, Kronen x/7; Reiter mit „Neu“-Zählern |
| Zustände | **Leer:** Vor dem ersten Run zeigt der Funkenbaum nur die Wurzel und den Hinweis „Kehre aus deinem ersten Run zurück, um Lichtscherben auszugeben“. **Gesperrt:** Reiter sind nie gesperrt, Inhalte schon. **Neu:** Zähler pro Reiter. **Fehler:** Kauf fehlgeschlagen (Speichern scheitert) → Kauf wird zurückgenommen, Banner mit Grund. |
| Navigation | Q/E Reiter, Pfeile im Inhalt, Enter kaufen/öffnen, Esc zurück zum Hauptmenü; Gamepad LB/RB, A, B; „Aufbrechen“ zusätzlich über Taste F (Startwert) |

**Arsenal** ist eine filterbare Rasteransicht: Filter nach Objektart (Waffe, Zauber, Technik, Passiv, Relikt, verderbtes Relikt), Pfad und Freischaltstatus. Jedes Element zeigt Symbol, Name, Pfadsymbole, Seltenheit (nur bei Passiven und Relikten; Waffen ohne sichtbare Seltenheit, DECISIONS Q14), Kosten oder Bedingung. Rechts ein Detailbereich mit Beschreibung, Stufenwerten und bekannten Evolutionen (nur nach Entdeckung – entschieden, siehe DECISIONS UI O4). **Pool-Verwaltung** (Inhalte für kommende Runs deaktivieren) erscheint im Arsenal erst nach Run 2 (DECISIONS PROGRESSION P3): Umschalter „Im Pool“ je Element, Zähler „deaktiviert x“ im Kopf.

**Flammen** zeigt die sieben Flammen als Reihe über dem Altar der Kapelle. Jede entzündete Flamme öffnet Krone, Region, Boss und Lore-Eintrag. Erloschene Flammen zeigen nur die Region und die Bedingung.

```
+------------------------------------------------------------------------------+
| < Hauptmenü   REFUGIUM           Lichtscherben 1.240  Funkenkerne 5  Kronen 2/7|
| [ Funkenbaum (2) ]  [ Klassen (1) ]  [ Arsenal ]  [ Flammen ]        Q / E   |
+------------------------------------------------------------------------------+
|                                                                              |
|                     (Inhalt des aktiven Reiters, siehe 8.4 / 8.5)            |
|                                                                              |
|                                                                              |
|                                                                              |
|                                                                              |
+------------------------------------------------------------------------------+
|  Hinweis zur Auswahl / Tastenhilfe                        [ AUFBRECHEN  F ] |
+------------------------------------------------------------------------------+
```

### 8.4 Funkenbaum – permanente Verbesserungen (Reiter im Refugium)

**[M3]** Der Funkenbaum (`spark_tree`, Kanon 10.2, K4 angenommen; Inhalte und Kosten: `PROGRESSION_SYSTEM.md`) wird als **aufsteigendes Geflecht aus Lichtadern** dargestellt: Die Wurzel ist der Funke unten in der Mitte, Äste wachsen nach oben und verzweigen. Freigeschaltete Knoten leuchten warm, die Adern dazwischen füllen sich mit Licht.

| Aspekt | Inhalt |
|---|---|
| Zweck | Lichtscherben in dauerhafte Verbesserungen umsetzen (Attributboni, Ladungen für `reroll`, `banish`, `skip`, Start-Relikt-Platz, Wiederbelebung) |
| Hauptaktion | Knoten kaufen bzw. eine Stufe erhöhen |
| Nebenaktionen | **Aktive Stufe einstellen** (Abschalten) und **Funkenbaum zurücksetzen** – beide kostenlos (entschieden, siehe DECISIONS Q19d, DR C22; `PROGRESSION_SYSTEM.md` 5.2) |
| Informationen pro Knoten | Name, Stufe x/y, **aktive Stufe** (falls niedriger als gekauft), Wirkung aktuell → nächste Stufe (konkrete Zahlen), Kosten, Voraussetzung (Vorgängerknoten), Gesamtwirkung aller Knoten auf ein Attribut im Verhältnis zum Deckel (Kanon 9.6: Grundwerte insgesamt höchstens etwa +35 %) |
| Zustände | **Gesperrt** (Vorgänger fehlt): grau, Ader dunkel, Bedingung im Detail. **Verfügbar, bezahlbar:** Rahmen leuchtet, kleines Funkensymbol. **Verfügbar, zu teuer:** normaler Rahmen, Kosten in `color.state.negative` plus Text „Es fehlen 140 Lichtscherben“. **Teilweise gekauft:** Stufenpunkte. **Maximal:** volle Flamme, „MAX“. **Abgeschaltet / gedrosselt:** gekaufte, aber inaktive Stufen als hohle Stufenpunkte, Ader gedimmt, Text „aktiv 1 / gekauft 3“; vollständig abgeschaltet zusätzlich Symbol „erloschen“ (Form, nicht nur Farbe). **Neu:** Knoten, die seit dem letzten Besuch bezahlbar wurden, tragen „NEU“. **Fehler:** siehe Refugium. |
| Navigation | Pfeiltasten folgen den Adern zum nächsten Knoten in der Richtung; Enter kaufen (einfacher Druck, kein Halten – Käufe sind über das Zurücksetzen umkehrbar, 6.4); **A/D bzw. ←/→ im Detailbereich** stellen die aktive Stufe des fokussierten Knotens (0 bis gekaufte Stufe); Taste **Z** (Startwert) „Funkenbaum zurücksetzen“ (Bestätigung 8.15); Taste L (Startwert) wechselt in die **Listenansicht** (alle Knoten als sortierbare Tabelle mit Spalten gekauft/aktiv, barrierearm und für Screenreader); Mausrad zoomt, Ziehen verschiebt |
| Wirkung im Run | Abgeschaltete Stufen wirken in kommenden Runs nicht; ein laufender Run ist nie betroffen (Funkenbaum nur im Refugium erreichbar). Die Kopfzeile zeigt „Funkenbaum: x Stufen abgeschaltet“, solange etwas gedrosselt ist, damit der Zustand nicht vergessen wird. |

```
+------------------------------------------------------------------------------+
|                         FUNKENBAUM            Lichtscherben 1.240            |
|                                                                              |
|          [Glück I]      [Weisheit II]             +--------------------------+
|              \              /                    | WEISHEIT  Stufe 1 / 3     |
|        [Sammelradius]--[Funkenfluss]             | +4 % XP  ->  +8 % XP      |
|                  \        /                      | Kosten: 180 Lichtscherben |
|     [Reroll I]--[  Licht  ]--[Leben I]           | Benötigt: Funkenfluss     |
|                      |                           |                           |
|                [Start-Relikt]                    | Gesamt XP-Bonus aus Meta: |
|                      |                           | +4 % (Deckel laut Daten)  |
|                    ( * )  Wurzel                 | Aktiv:  < 1 >  von 1     |
|                                                  | [ KAUFEN  Enter ]         |
|  [L] Listenansicht  [Z] Zurücksetzen  Mausrad: Zoom +-----------------------+
+------------------------------------------------------------------------------+
```

Hinweis: Das Geflecht ist bewusst kein Raster aus gleichförmigen Kacheln und kein Sternenhimmel. Die Form folgt dem Leitmotiv „Licht wächst aus dem Funken“.

### 8.5 Klassen und Spezialisierungen (Reiter im Refugium)

| Aspekt | Inhalt |
|---|---|
| Zweck | Klassen freischalten (Funkenkerne und/oder Bedingungen), Spezialisierungen freischalten, Meisterschaft verfolgen |
| Hauptaktion | „Freischalten“ (Halten bei Funkenkernen) |
| Informationen | Pfad-Reiter mit Zählern (z. B. Steel 3/10); Klassenraster; Detail wie Charakterauswahl (8.6) plus Freischaltkosten/-bedingung; Spezialisierungen mit Kosten und Wirkung (die erste Spezialisierung ist mit der Klasse frei, Kanon 8.7); Klassen-Meisterschaft (**Vorschlag**) als Fortschrittsbalken. **Hunter** zeigt die Bedingung „Überlebe in einem Run 6:00“ mit Fortschritt (DECISIONS Q7). [M3] |
| Zustände | **Gesperrt, Bedingung erfüllbar:** Kosten sichtbar. **Gesperrt, Bedingung offen:** Bedingung mit Fortschritt („Besiege den Bone King mit einer Steel-Klasse 0/1“). **Geheim:** Silhouette, „???“, Hinweis nur, wenn `PROGRESSION_SYSTEM.md` einen vorsieht. **Neu:** frisch freigeschaltet. **Fehler:** wie Refugium. |
| Navigation | Q/E Pfade, Pfeile im Raster, Enter Detail/Kaufen, Esc zurück |

Layout wie 8.6, mit „Freischalten“ statt „Weiter“.

### 8.6 Charakterauswahl (`screen.character_select`)

| Aspekt | Inhalt |
|---|---|
| Zweck | Klasse für den Run wählen und verstehen, wie sie sich spielt |
| Hauptaktion | **Weiter** (bzw. **Aufbrechen**, wenn die Regionsauswahl entfällt, 7.3) |
| Informationen | Pfad-Reiter (Way of Steel / Arcane Power / Union mit Zähler frei/gesamt); Klassenraster (10 / 9 / 9); **Klassenvorschau**: Name, Pfadsymbol, Rollensatz (Kanon 8.13), animierte Figur, Pfadressource mit Kurzregel, Startwaffe, Klassenfähigkeit (Taste, Kosten, Abklingzeit), Ultimate (Taste, Funke 100), Klassenmerkmal, Schulen primär/sekundär (nur Arcane/Union), Attributabweichungen gegenüber dem Grundwert als Balken mit Zahl, Spezialisierungen (frei/gesperrt), Meisterschaft; unten optionales **Start-Relikt** (wenn freigeschaltet) |
| Zustände | **Gesperrt:** Silhouette im Raster, Detail zeigt Rolle und Freischaltbedingung, Hauptaktion deaktiviert mit Text „Klasse gesperrt – im Refugium freischalten“ und Schaltfläche „Zum Refugium“. **Neu:** frisch freigeschaltete Klasse mit „NEU“ und kurzer Lichtwelle beim ersten Fokus. **Leer:** – (drei Startklassen Warrior, Elementalist, Magic Swordsman sind immer frei, DECISIONS Q7). **Fehler:** Vorschau-Animation lädt nicht → statisches Porträt, kein Abbruch. |
| Umfang [M2] | Nur die 3 Startklassen, Pfad-Reiter zeigen nur Pfade mit mindestens einer Klasse (Steel 1, Arcane 1, Union 1); keine gesperrten Klassen im Raster, kein Start-Relikt, keine Meisterschaft; Spezialisierungen zeigen die eine Spezialisierung je Klasse (`GAME_DESIGN.md` 11) mit Hinweis „Wahl im Run auf Level 15“. Ab [M3]: gesperrte Klassen, Hunter-Bedingung, weitere Spezialisierungen. |
| Vorbelegung | zuletzt gespielte Klasse; beim ersten Start Warrior |
| Navigation | Q/E Pfad, Pfeile im Raster, Enter = Weiter, Esc = zurück (Hauptmenü bzw. Refugium); Tab wechselt in den Detailbereich (Tooltips zu Fähigkeiten); Gamepad LB/RB, A, B |

**Vorschau-Regeln:**
- Die Figur läuft im Leerlauf und führt im Wechsel Startwaffe, Klassenfähigkeit und Ultimate vor (je 2–3 s, Schleife). Quelle (Phaser-Miniszene oder vorgerenderte Animation) ist eine technische Frage ohne Projektinhaber (DECISIONS UI O10, Abschnitt 6: software-architect, art-director, ui-ux-designer). Bis zur Klärung [M2]: statisches Porträt.
- Startwaffen sind reguläre Waffen aus `WEAPON_SYSTEM.md` (Kanon 8.18-1, DR C01); die Vorschau zeigt Name und Familie aus den Waffendaten (M2-Daten: `veteran_longsword`, `triad_staff`, `spellsteel_edge`).
- Attributbalken zeigen nur Abweichungen vom Grundwert (Kanon 8.3), z. B. „Max. Leben 120 (+20)“. Werte ohne Abweichung erscheinen nicht.
- Rollen-Kurzinfo: Komplexität 1–3 Punkte aus dem Datenfeld `complexity`, damit Einsteiger einfache Klassen erkennen (K8 angenommen, DR 3.7; Feld liegt bei `CLASS_SYSTEM.md`).
- Pfadregel als Einzeiler unter dem Pfad-Reiter, z. B. Steel: „Rein physisch, keine aktive Magie.“

```
+------------------------------------------------------------------------------+
| < Zurück          CHARAKTERAUSWAHL                    Lichtscherben 1.240    |
| [ WAY OF STEEL 3/10 ]  [ ARCANE POWER 1/9 ]  [ UNION 1/9 ]           Q / E   |
| Rein physisch, keine aktive Magie.                                           |
+-----------------------------+------------------------------------------------+
|  [WAR] [KNI] [PAL] [BER]    |  WARRIOR                     (Klinge) Steel   |
|  [ASS] [WPM] [ ?? ] [ ?? ]  |  Robuster Allrounder, der mit weiten          |
|  [ ?? ] [ ?? ]              |  Schwerthieben Raum schafft.   Komplexität *  |
|                             |  +----------------+  Kampfgeist: steigt mit    |
|  ?? = gesperrt              |  |   Vorschau     |  Treffern, sinkt ohne Kampf|
|  (Silhouette, Schloss)      |  |  (animiert)    |                            |
|                             |  +----------------+                            |
|                             |  Startwaffe     ‹Name› (Schwert)              |
|                             |  Klassenfähig.  ‹Name›  [RMB]  40 Kampfgeist  |
|                             |  Ultimate       ‹Name›  [Q]    Funke 100      |
|                             |  Merkmal        ‹Kurztext›                    |
|                             |  Max. Leben 120 (+20)   Rüstung 5 (+5)        |
|                             |  Spezialisierungen  [‹A›]  [‹B› gesperrt]     |
|                             |  Meisterschaft  [#####.....] 3 / 10           |
+-----------------------------+------------------------------------------------+
| Start-Relikt: [ keines         v ]                         [ WEITER  Enter ] |
+------------------------------------------------------------------------------+
```

### 8.7 Regionsauswahl (`screen.region_select`)

| Aspekt | Inhalt |
|---|---|
| Zweck | Region und (im Endgame) Nachtgrad wählen |
| Hauptaktion | **Run starten** |
| Informationen | Karte des Kontinents mit 6 Regionen; der Abgrund liegt in der Mitte. Pro Region: Name, Schwierigkeitsstufe 1–6, Krone (zurückgeholt ja/nein), Boss (Name nach erster Begegnung, sonst Silhouette und „???“ – entschieden, siehe DECISIONS UI O6), Umgebungsmechanik und Regionsereignis (nach dem ersten Betreten), Bestzeit, Dauer (ca. 10 min, Abgrund ca. 12 min, DECISIONS Q18a), höchster geschlagener Nachtgrad; Nachtgrad-Wähler mit Modifikator und Belohnungsbonus (+15 % Lichtscherben pro Grad, Kanon 10.5) – **Nachtgrade [nach v1]** (DECISIONS Q19a) |
| Umfang | [M2]/[M3] entfällt (nur Region 1). Der Bildschirm wird erst mit Region 2 gebaut. |
| Zustände | **Gesperrt:** Region dunkel unter Nebel, Bedingung „Besiege ‹Boss der vorigen Region›“; Abgrund: „Hole alle Kronen der Regionen 1–5 zurück (x/6)“. **Neu:** frisch freigeschaltete Region mit „NEU“ und aufklarendem Nebel beim ersten Besuch. **Leer:** Nachtgrad-Wähler ausgeblendet, solange Nachtgrade nicht freigeschaltet sind. **Fehler:** – |
| Vorbelegung | zuletzt gespielte Region, Nachtgrad wie zuletzt |
| Entfällt | wenn nur eine Region frei ist und keine Nachtgrade existieren (7.3; entschieden – siehe DECISIONS UI O2) |
| Navigation | Pfeile springen zwischen Regionen in Kartenrichtung, Q/E durch Regionen in Reihenfolge 1–6, A/D bzw. ←/→ im Nachtgrad-Wähler (wenn fokussiert), Enter starten, Esc zurück zur Charakterauswahl |

```
+------------------------------------------------------------------------------+
| < Charakterauswahl     REGIONSAUSWAHL              Warrior · ‹Start-Relikt›  |
+-------------------------------------------+----------------------------------+
|        (Karte des Kontinents)             |  VERLORENER WALD     Stufe 1     |
|                                           |  Krone: zurückgeholt (Krone)     |
|   [1 Verlorener Wald]*    [2 Versunkenes  |  Boss: Bone King                 |
|                            Königreich]    |  Verfluchte Bäume, Nebel,        |
|            ( 6 Abgrund )                  |  Irrlichter.                     |
|              ~~Nebel~~                    |  Umgebung: Nebelbänke verringern |
|   [3 Blutlande]  ~~[4 Ewige Asche]~~      |  die Sicht.                      |
|                  ~~[5 Verdammnis]~~       |  Ereignis: Nebelwand (6:00)      |
|                                           |  Bestzeit: 9:48                  |
|   * = ausgewählt    ~~ = gesperrt         |                                  |
|                                           |  Nachtgrad  < 0 >  (gesperrt)    |
+-------------------------------------------+----------------------------------+
|                                                       [ RUN STARTEN  Enter ] |
+------------------------------------------------------------------------------+
```

### 8.8 Lore-Tafel (`overlay.lore_card`)

| Aspekt | Inhalt |
|---|---|
| Zweck | knappe Erzählung beim ersten Betreten einer Region (Kanon 3.5) |
| Hauptaktion | **Weiter** (startet den Run) |
| Informationen | Regionsname, Illustration oder Textur, Text ≤ 60 Wörter |
| Zustände | Wird nur beim ersten Betreten gezeigt; blockiert den Run-Start bis „Weiter“ (entschieden – siehe DECISIONS UI O14); Einstellung „Lore-Tafeln zeigen“ (Standard an). Später im Kodex lesbar. [M2] |
| Navigation | Enter/Leertaste/Klick weiter; Esc überspringt ebenfalls |

```
+------------------------------------------------------------------------------+
|                                                                              |
|                         V E R L O R E N E R   W A L D                        |
|                         ----------------------------                         |
|          ‹Lore-Text, höchstens 60 Wörter, zentriert, kursiv›                 |
|                                                                              |
|                                              [ WEITER  Enter ]               |
+------------------------------------------------------------------------------+
```

### 8.9 Run-HUD (`hud.run`)

Siehe Abschnitt 9.

### 8.10 Upgrade-Auswahl (`dialog.upgrade_choice`)

Siehe Abschnitt 10.

### 8.11 Spezialisierungswahl (`dialog.specialization`)

| Aspekt | Inhalt |
|---|---|
**Entschieden – siehe DECISIONS Q8, DECISIONS 5.1 (CLASS O6, UI O3) und DR C22:** Die Spezialisierungswahl findet **im Run auf Level 15** statt. Der Dialog erscheint **immer**, weil die erste Spezialisierung (A) mit der Klasse kommt (Kanon 8.7) – es gibt also nie „0 freigeschaltete“. Die Wahl ist **Pflicht**. [M2]

| Aspekt | Inhalt |
|---|---|
| Zweck | Bei Level 15 eine Spezialisierung für diesen Run wählen (Kanon 8.7) |
| Hauptaktion | Spezialisierung **halten zum Bestätigen** (endgültig für den Run) |
| Informationen | Überschrift „Wähle deinen Weg“; pro Spezialisierung der Klasse eine große Karte mit Name, Bild, Kurzidentität und drei Abschnitten **„Verändert“**: Klassenfähigkeit (alt → neu), Klassenmerkmal (alt → neu), Upgrade-Pool (neue klassenspezifische Upgrades, Beispiele); Hinweis „Gilt bis zum Ende des Runs“ |
| Zustände | **A (immer frei):** wählbar, Anfangsfokus. **B gesperrt:** als **Umriss** (Silhouette, gestrichelter Rahmen, Schloss-Symbol) mit Freischaltbedingung bzw. Kosten im Refugium; fokussierbar, damit die Bedingung lesbar ist, aber nicht bestätigbar (6.2). **B frei:** zweite wählbare Karte. **Nur eine Spezialisierung in den Daten** ([M2]: je Klasse eine, `GAME_DESIGN.md` 11): eine Karte, mittig; die Wahl ist trotzdem Pflicht und wird gehalten bestätigt (der Dialog erklärt die neue Klassenfähigkeit und bleibt deshalb). **Fehler:** Daten unvollständig → Karte zeigt Name und „Werte nicht verfügbar“, bleibt wählbar; Fehler wird protokolliert. |
| Pflicht | Kein Überspringen, kein Schließen. Esc öffnet nur die Pause; nach „Fortsetzen“ ist der Dialog wieder da (6.5). |
| Reihenfolge | erscheint **vor** der Level-up-Auswahl desselben Levels; danach folgt sofort die Level-up-Auswahl von Level 15 (10.1) |
| Navigation | ←/→ oder 1/2, Enter halten; Esc öffnet Pause; Eingabesperre 6.3; Umschalt halten zeigt alle Werte im Detail |
| HUD danach | Symbol der Klassenfähigkeit wechselt (9.5.4); Build-Übersicht zeigt die Spezialisierung statt „bei Level 15“ |

```
+------------------------------------------------------------------------------+
|                    LEVEL 15  –  WÄHLE DEINEN WEG                             |
|              Die Wahl gilt bis zum Ende dieses Runs.                         |
|  +---------------------------------+   +---------------------------------+   |
|  | [1]  ‹Spezialisierung A›        |   : [2]  ‹Spezialisierung B›        :   |
|  |      (Bild)                     |   :   (Umriss, Schloss) GESPERRT    :   |
|  |  ‹Identität in einem Satz›      |   :  Freischalten im Refugium:      :   |
|  |  VERÄNDERT                      |   :  ‹Bedingung / Kosten›           :   |
|  |  Klassenfähigkeit: alt -> neu   |   :                                 :   |
|  |  Klassenmerkmal:   alt -> neu   |   :                                 :   |
|  |  Upgrade-Pool: +‹n› neue        |   :                                 :   |
|  +---------------------------------+   +- - - - - - - - - - - - - - - - -+   |
|                [ Halten: WEG WÄHLEN  Enter ]       [Umschalt] Details        |
+------------------------------------------------------------------------------+
```

### 8.12 Verderbnis-Altar (`dialog.altar`)

Siehe Abschnitt 11.

### 8.13 Build-Übersicht und Inventar (`overlay.build_overview`, Reiter „Build“ im Pausenmenü)

ABYSS hat kein Loot-Inventar (Kanon 1.4). „Inventar“ bedeutet die **Build-Übersicht**: alles, was der Funkenträger in diesem Run trägt.

| Aspekt | Inhalt |
|---|---|
| Zweck | Build und Werte im Detail verstehen, ohne den Run zu verlassen |
| Hauptaktion | lesen; Detail eines Slots fokussieren |
| Informationen | **Klasse** (Pfad, Spezialisierung oder „bei Level 15“), **Klassenfähigkeit** und **Ultimate** (Stufe x/3), **Waffen** (3 Slots; Weaponmaster 4; +1 durch Broken Oath) mit Stufe x/5 und Evolutionsstatus, **Fähigkeiten** (3, Stufe x/5), **Passive Upgrades** (4, bei Broken Oath 3; der verlorene Slot ist sichtbar durchgestrichen) mit Seltenheit der Stufen, **Relikte** (6), **Verderbnis-Verbesserungen** (5) mit Vor- und Nachteil, **Verderbnispegel** (dauerhaft/temporär, Stufe mit allen Stufeneffekten, `CORRUPTION_SYSTEM.md` 10.1), **Attribute** (alle aus Kanon 8.3 mit aktuellem Wert und Obergrenze), **Spielerzustände** (`player_state`, alle aktiven `buff` und `counter` mit Quelle und Regeltext, 9.5.5), **Auswahlhilfen** (`reroll`, `banish`, `skip` Ladungen), **Run-Statistik** (Zeit, Kills, Lichtscherben, Essenz) |
| Zustände | **Leerer Slot:** gestrichelter Rahmen „frei“. **Gesperrter Slot:** Schloss mit Grund (z. B. „Broken Oath“). **Evolution bereit:** Flammenkrone am Slot + Text „Evolution in der nächsten Auswahl“. **Obergrenze erreicht:** Attributzeile mit „MAX“ und Hinweis, wie viel ohne Wirkung bleibt. **Neu:** in diesem Run neu erhaltene Objekte seit dem letzten Öffnen. |
| Bedienung | **Tab halten** (`build_overview`) im Run: halbtransparentes Overlay, Spiel läuft weiter (Kanon 2.4; entschieden – siehe DECISIONS UI O1, K3 angenommen). [M2] Grundfassung ohne Verderbnisteil; Verderbnis [M3]. Einstellung „Build-Übersicht umschalten statt halten“ (Barrierefreiheit). Mit Fokus (Pfeile, Maus) auf einen Slot erscheint rechts das Detail. Vollständig und pausiert: Reiter „Build“ im Pausenmenü. |

**Darstellung im Run (Tab):** Das Overlay belegt die **linke und rechte Bildschirmspalte** (je höchstens 30 % der Breite), die Mitte bleibt frei, damit der Spieler beim Halten weiter ausweichen kann. Hintergrund `color.bg.scrim` mit 85 % Deckkraft.

```
+------------------------------------------------------------------------------+
| BUILD  Warrior · ‹Spezialisierung›   |                |  VERDERBNIS  55  Stufe 2 Verdorben
| Klassenfähigkeit ‹Name›  St. 2/3     |                |  [####////|######|   |    ]
| Ultimate         ‹Name›  St. 1/3     |   (Kampfzone   |  Stufe: +12 % Schaden, +15 Glück
|                                      |    bleibt      |         Gegner +15 % Leben,
| WAFFEN                               |    frei)       |         Heilung -15 %
|  [sw] ‹Name›  *****  EVOLUTION BEREIT|                |  PAKTE 3/5
|  [st] ‹Name›  ***..                  |                |  [Bloodlust] + Raserei ...
|  [--] frei                           |                |              - keine Regeneration
| FÄHIGKEITEN                          |                |  [Madness]   + 25 % Schaden ...
|  [fb] ‹Name›  **...                  |                |  ...
| PASSIVE  [a] ** [b] * [--] [XX Eid]  |                |  ATTRIBUTE
| RELIKTE  [r][r][r][--][--][--]       |                |  Angriffstempo +80 % / max +150 %
|                                      |                |  Krit. Chance 32 % / max 100 %
| Neu würfeln 2 · Verbannen 1 · Überspringen 0          |  ...
+------------------------------------------------------------------------------+
```

### 8.14 Pausenmenü (`screen.pause`)

| Aspekt | Inhalt |
|---|---|
| Zweck | Spiel anhalten, Build ansehen, Einstellungen ändern, Run aufgeben |
| Hauptaktion | **Fortsetzen** (vorausgewählt) |
| Informationen | Reiter **Run** (Region, Nachtgrad, Zeit, Phase, Level, Kills, gesammelte Lichtscherben, Verderbnisstufe), **Build** (8.13, vollständig), **Kodex** (lesend), **Einstellungen** (12); Aktionen Fortsetzen, Aufgeben |
| Zustände | **Über Dialog geöffnet:** Hinweis „Eine Auswahl wartet“ neben Fortsetzen. **Bosskampf:** Hinweis „Aufgeben beendet den Bosskampf als Niederlage“. **Speichern läuft** (nur am Run-Ende relevant): Aufgeben ist bis zum Abschluss deaktiviert. **Fehler:** – |
| Navigation | Esc = Fortsetzen; Q/E Reiter; Enter; Aufgeben → `dialog.confirm` |
| Darstellung | Spielbild bleibt sichtbar, abgedunkelt (`color.bg.scrim`) und leicht entsättigt; Menü links, Inhalt rechts |

```
+------------------------------------------------------------------------------+
|  PAUSE                     [ Run ] [ Build ] [ Kodex ] [ Einstellungen ]     |
|                           +------------------------------------------------+ |
|  > FORTSETZEN    Esc      | Verlorener Wald · Nachtgrad 0                  | |
|    Aufgeben               | 06:42  Phase IV Belagerung                     | |
|                           | Level 19   Kills 1.482   Lichtscherben 412     | |
|                           | Verderbnis 35 – Befleckt                       | |
|                           +------------------------------------------------+ |
|  (Spiel abgedunkelt im Hintergrund)                                          |
+------------------------------------------------------------------------------+
```

### 8.15 Bestätigungsdialoge (`dialog.confirm`)

| Fall | Text (Beispiel) | Bestätigung |
|---|---|---|
| Aufgeben | „Run aufgeben? Der Funke erlischt. Gesammelte Lichtscherben bleiben erhalten, der Siegbonus entfällt.“ | Halten, Fokus startet auf „Abbrechen“ |
| Kauf mit Funkenkernen | „‹Klasse› für 5 Funkenkerne freischalten? Verbleibend: 2.“ | Halten |
| Funkenbaum zurücksetzen | „Funkenbaum zurücksetzen? Alle 1.240 ausgegebenen Lichtscherben werden vollständig erstattet.“ | einfacher Klick (kostenlos und umkehrbar, DECISIONS Q19d) |
| Fortschritt löschen | „Gesamten Fortschritt löschen? Das kann nicht rückgängig gemacht werden.“ | Texteingabe „LÖSCHEN“ plus Halten |
| Tastenkonflikt | „F ist bereits ‹Aktion› zugewiesen. Tauschen?“ | einfacher Klick |
| Einstellungen verwerfen | „Auf Standard zurücksetzen?“ | einfacher Klick |

Regeln: Die sichere Option steht links und hat den Anfangsfokus. Die gefährliche Option nutzt den Stil „gefährlich“ (Rahmen und Symbol, nicht nur Farbe). Esc = Abbrechen.

### 8.16 Ernte, Sieg und Kronen-Sequenz (`overlay.crown_sequence`)

- **Ernte (10 s, Kanon 7.2):** Das HUD zeigt Banner „Sieg“ und einen Countdown „Ernte 10“. Alle Pickups fliegen zum Spieler. Die Bossleiste verschwindet mit Zerfallsanimation. Eingaben bewegen den Spieler weiter. Danach blendet das Bild in Licht über.
- **Kronen-Sequenz** (nur beim ersten Sieg über einen Boss): Die Krone schwebt, im Refugium entzündet sich die Flamme (Bild), Lore-Text ≤ 60 Wörter, Hinweis „Neue Region: ‹Name›“. Überspringbar mit Enter/Esc nach 1 s.

```
+------------------------------------------------------------------------------+
|                         DIE KRONE VON VEYRWALD                               |
|                               (Krone)                                        |
|                 ‹Lore-Text, höchstens 60 Wörter›                             |
|        Flammen (*)(*)( )( )( )( )( )  ->  (*)(*)(*)( )( )( )( )              |
|                 Neue Region freigeschaltet: Versunkenes Königreich           |
|                                                       [ WEITER  Enter ]      |
+------------------------------------------------------------------------------+
```

### 8.17 Ergebnisbildschirm (`screen.result`)

| Aspekt | Inhalt |
|---|---|
| Zweck | Run abschließen, Belohnungen verständlich machen, zum nächsten Run motivieren |
| Hauptaktion | **Erneut aufbrechen** (Fokus); daneben **Refugium** und **Hauptmenü** |
| Informationen | **Kopf:** Sieg („Die Flamme kehrt zurück“), Niederlage oder Aufgabe („Der Funke erlischt.“). **Run:** Klasse, Spezialisierung, Region, Nachtgrad, Zeit, Level, Kills (normal/Elite), erlittener Schaden, bei Niederlage „Gefallen durch ‹Gegner›“. **Schaden nach Quelle:** die 6 stärksten Waffen/Fähigkeiten als Balken mit Prozentanteil. **Verderbnis:** dauerhafter Pegel am Ende, höchste erreichte Stufe, gewählte Pakte. **Belohnungsrechnung** (siehe unten). **Neu freigeschaltet:** Liste aller Freischaltungen dieses Runs. **Fortschritt:** Achievement-Fortschritt, Meisterschaft. **Speicherstatus.** |
| Umfang | [M2] Kopf, Run-Werte, Schaden nach Quelle, gesammelte Lichtscherben, Aktionen; [M3] Verderbnis, vollständige Belohnungsrechnung, Funkenkerne, Krone, Freischaltungen; Achievement-Fortschritt [nach v1]. Achievements werden im Run nicht eingeblendet, sondern hier gesammelt (entschieden – siehe DECISIONS UI O5). |
| Zustände | **Neu:** Freischaltungen mit „NEU“, Klick führt direkt zum passenden Refugium-Reiter. **Leer:** keine Freischaltung → Bereich zeigt den nächsten nahen Meilenstein („Noch 140 Lichtscherben bis ‹Knoten›“, Prinzip „Jeder Run zählt“). **Fehler:** Speichern fehlgeschlagen → Banner mit „Erneut versuchen“; die Aktionen „Erneut aufbrechen“ und „Hauptmenü“ warnen vorher, dass der Fortschritt verloren gehen kann. |
| Navigation | Enter = Erneut aufbrechen; Pfeile zwischen Aktionen; Tab/Reiter „Details“ für den vollständigen Build; Leertaste überspringt die Zählanimation |

**Belohnungsrechnung** (Werte und Formel aus Kanon 7.4 und `CORRUPTION_SYSTEM.md` 8.2; die UI zeigt die gelieferten Teilwerte):

```
Gesammelte Lichtscherben         412
+ Siegbonus (Region 1)           150
= Zwischensumme                  562
x Verderbnis (dauerhaft 55)     1,55
= LICHTSCHERBEN                  871
Funkenkerne: erster Sieg 3 + Verderbnis-Bonus 0 = 3
Krone: Veyrwald zurückgeholt
```

Die Zeilen erscheinen nacheinander (je `motion.base`), die Summe zählt hoch (höchstens 1,5 s). Bei Einstellung „Reduzierte Bewegung“ erscheinen alle Werte sofort.

```
+------------------------------------------------------------------------------+
|                       DER FUNKE ERLISCHT.                                    |
|        Warrior · Verlorener Wald · 06:42 · Level 19 · Gefallen durch ‹Elite› |
+--------------------------------------+---------------------------------------+
| SCHADEN NACH QUELLE                  | BELOHNUNG                             |
|  ‹Waffe 1›   ##############  48 %    |  Gesammelt              412           |
|  ‹Waffe 2›   ########        27 %    |  Siegbonus                -           |
|  ‹Fähigk.›   #####           15 %    |  x Verderbnis (35)     1,35           |
|  ...                                 |  = LICHTSCHERBEN        556           |
| VERDERBNIS  35 · Befleckt · 2 Pakte  |  Funkenkerne              0           |
| Kills 1.482 (Elites 2)               | NEU FREIGESCHALTET                    |
|                                      |  Verderbnis-Altäre (NEU)              |
|                                      |  Nächstes Ziel: ‹Knoten› (noch 84)    |
+--------------------------------------+---------------------------------------+
| [ ERNEUT AUFBRECHEN  Enter ]   [ Refugium ]   [ Hauptmenü ]   Gespeichert    |
+------------------------------------------------------------------------------+
```

### 8.18 Einstellungen (`screen.settings`)

Siehe Abschnitt 12. Layout: Reiter oben (Spiel · Steuerung · Grafik · Audio · Barrierefreiheit), links Liste der Optionen, rechts Erklärung und Vorschau der fokussierten Option. Änderungen wirken **sofort** und werden sofort gespeichert. Kein „Übernehmen“-Knopf, aber „Reiter auf Standard zurücksetzen“.

```
+------------------------------------------------------------------------------+
| < Zurück   EINSTELLUNGEN                                                     |
| [ Spiel ] [ Steuerung ] [ Grafik ] [ Audio ] [ Barrierefreiheit ]   Q / E    |
+-------------------------------------------+----------------------------------+
|  Bildschirmwackeln        [====|-----] 40 % |  BILDSCHIRMWACKELN               |
|> Blitzeffekte reduzieren  [ An  ]           |  Schwächt Kamerastöße bei       |
|  Partikeldichte           < Mittel >        |  Treffern und Explosionen ab.   |
|  HUD-Skalierung           [===|------] 100 %|  0 % schaltet sie ab.           |
|  Schadenszahlen           < Reduziert >     |  (kleine Vorschau-Animation)    |
|  ...                                        |                                  |
+-------------------------------------------+----------------------------------+
| [ Reiter zurücksetzen ]                                  Änderungen gespeichert |
+------------------------------------------------------------------------------+
```

Steuerelemente: Schieberegler (←/→ ändert in 5er- oder 10er-Schritten, Umschalt+←/→ in 1er-Schritten), Umschalter (Enter), Auswahllisten (←/→ durchschalten, kein Aufklappmenü nötig).

### 8.19 Achievements (`screen.achievements`)

| Aspekt | Inhalt |
|---|---|
| Zweck | Ziele zeigen, die Inhalte freischalten (Kanon 10.2) |
| Hauptaktion | lesen; ein erreichtes Achievement mit Freischaltung führt per Enter zum Inhalt |
| Informationen | Kategorien (Inhalte und Bedingungen aus `PROGRESSION_SYSTEM.md`), Gesamtzähler x/y, Filter Alle/Offen/Erreicht; pro Eintrag Symbol, Name, Bedingung, Fortschrittsbalken mit Zahl, Belohnung, Datum |
| Zustände | **Erreicht:** helles Symbol, Datum. **In Arbeit:** Fortschritt. **Gesperrt:** Symbol grau. **Verborgen:** „Verborgenes Achievement“ ohne Bedingung, ggf. vager Hinweis. **Neu:** seit dem letzten Besuch erreicht. **Leer** (Filter ohne Treffer): „Noch nichts erreicht. Jeder Run bringt dich näher.“ |
| Navigation | Q/E Kategorien, Pfeile in der Liste, F (Startwert) wechselt den Filter, Esc zurück |

```
+------------------------------------------------------------------------------+
| < Zurück   ACHIEVEMENTS   12 / 48                   Filter: < Alle >   [F]   |
| [ Fortschritt ] [ Klassen ] [ Verderbnis ] [ Bosse ] [ Geheimnisse ]          |
+------------------------------------------------------------------------------+
| (*) ‹Name›                    ‹Bedingung›              Erreicht 12.11.  NEU  |
|     Belohnung: ‹Freischaltung›                                               |
| ( ) ‹Name›                    ‹Bedingung›   [######....] 6 / 10              |
| (?) Verborgenes Achievement   Manches findet nur, wer den Abgrund sucht.     |
+------------------------------------------------------------------------------+
```

### 8.20 Kodex (`screen.codex`)

Der Kodex sammelt alles, was der Funke gelernt hat (Begriff siehe K4).

| Aspekt | Inhalt |
|---|---|
| Zweck | Lore nachlesen, entdeckte Inhalte und Regeln nachschlagen |
| Hauptaktion | Eintrag lesen |
| Kategorien | **Chronik** (Lore-Einträge der Kronen, Lore-Tafeln), **Klassen**, **Gegner und Bosse** (nach Begegnung), **Arsenal** (Waffen, Fähigkeiten, Relikte nach Fund), **Verderbnis** (Pakte, Stufen, der Erklärungstext des ersten Altars, `CORRUPTION_SYSTEM.md` 5.1), **Regeln** (Ressourcen, Schadensarten, Statuseffekte, Attribute mit Obergrenzen) |
| Zustände | **Unentdeckt:** „???“ und Silhouette, Kategorie zeigt x/y. **Neu:** seit dem letzten Besuch entdeckt. **Leer:** Kategorie ohne Entdeckungen zeigt „Noch nichts entdeckt“. |
| Im Run | aus dem Pausenmenü lesbar, ohne Spoiler über nicht Entdecktes |
| Navigation | Q/E Kategorien, Pfeile in der Liste, Enter öffnet, Esc zurück; Suche (Taste `/`, Startwert) über Namen |

```
+------------------------------------------------------------------------------+
| < Zurück   KODEX       [ Chronik ] [ Klassen ] [ Gegner ] [ Arsenal ]        |
|                        [ Verderbnis ] [ Regeln ]              Suche [/]      |
+-----------------------------+------------------------------------------------+
|  Die Sieben Flammen    3/7  |  DER FALL                                      |
|  > Der Fall           NEU   |  ‹Text›                                        |
|    Der Letzte Funke         |                                                |
|    ???                      |                                                |
+-----------------------------+------------------------------------------------+
```

### 8.21 Mitwirkende und Systemfehler

**Mitwirkende (`screen.credits`):** Team, eingesetzte Bibliotheken mit Lizenz, Schriften mit Lizenz (Cinzel, Alegreya Sans, Alegreya unter SIL Open Font License, DECISIONS 5.1 ART A6). Grafiken und Klänge sind eigene bzw. per Code erzeugte Inhalte (DECISIONS Q1, Q16); Fremd-Assets gibt es nicht, ein Hinweis „Grafik und Ton: prozedural erzeugt“ genügt. Scrollbare Liste, Esc zurück. [M2] einfache Liste.

**Systemfehler (`screen.system_error`):**

| Fehler | Text (Kern) | Aktionen |
|---|---|---|
| Canvas/WebGL nicht verfügbar | „ABYSS kann in diesem Browser nicht dargestellt werden.“ + unterstützte Browser | „Erneut versuchen“ |
| Lokaler Speicher blockiert | „Dein Fortschritt kann nicht gespeichert werden (z. B. privater Modus).“ | „Ohne Speichern spielen“ (dauerhaftes Banner im Hauptmenü), „Erneut versuchen“ |
| Spielstand beschädigt | „Der Spielstand konnte nicht gelesen werden.“ | „Sicherung laden“ (falls vorhanden, siehe A-Prog-3), „Neu beginnen“ (Halten + Bestätigung). Es gibt **einen** Spielstand; Export/Import [nach v1] (DECISIONS UI O8). |
| Daten fehlen/Version passt nicht | „Spieldaten konnten nicht geladen werden.“ | „Neu laden“ |
| Fenster zu klein (unter 960 × 540) | „Bitte vergrößere das Fenster oder nutze Vollbild.“ | „Vollbild“ (Overlay, kein Abbruch) |

---

## 9. HUD im Detail

### 9.1 Raster und Zonen

Referenzraster 1920 × 1080 Design-Pixel (dp). Alle Maße skalieren (Abschnitt 13). Design-Pixel sind Bildschirmmaße der UI und **keine** Welteinheiten (`u`); die sichtbare Spielwelt ist fest 1920 × 1080 u (Kanon 8.1, DR C05), unabhängig von der Auflösung.

| Zone | Bereich | Inhalt |
|---|---|---|
| **Sicherheitsrand** | 2,5 % der Höhe an allen Seiten (mind. 16 px, max. 48 px) | nichts |
| **Oberes Band** | oberste 14 % | Leben, Verderbnis, Status, Timer, Bossleiste, Zähler |
| **Unteres Band** | unterste 16 % | Slots, Aktionsgruppe, Pfadressource, Relikte, XP |
| **Bildrand** | äußere 1,5 % der Höhe | Richtungspfeile, schmaler Warnrahmen |
| **Kampfzone** | mittlere 50 % der Breite × 60 % der Höhe | **keine** HUD-Elemente; einzige Ausnahme: Interaktionshinweis am unteren Rand der Kampfzone |

**Flächenbudget:** HUD-Panels decken bei HUD-Dichte „Voll“ höchstens **12 %** der Bildfläche ab, bei „Kompakt“ 9 %, bei „Minimal“ 6 %. Richtungspfeile und Rahmen zählen nicht mit.

### 9.2 Ebenen (von unten nach oben)

1. Phaser-Welt einschließlich Angriffsankündigungen (E0) und flächiger Vignetten (Wenig Leben, Verderbnis, Abyss Gaze) – flächige Abdunklung liegt **in Phaser unterhalb der Ankündigungsebene** (Annahme A-Gameplay).
2. `z.hud` – HUD-Panels.
3. `z.indicator` – Richtungspfeile, schmaler Warnrahmen (React zeichnet nur einen Rahmen von höchstens 1,5 % der Höhe, nie eine Fläche, die Ankündigungen abdunkeln könnte).
4. `z.banner` – Banner.
5. `z.dialog` – Auswahl, Altar, Spezialisierung.
6. `z.pause` – Pausenmenü, Einstellungen, Kodex im Run.
7. `z.system` – Systemfehler.

### 9.3 HUD-Layout

```
+--------------------------------------------------------------------------------------+
| [A] LEBEN  142 / 180 [##########----]  [B] VERDERBNIS 35 [####///|....|....|....] (o)|
|     [C] (Blutung 3)(Kälte 2) Heilung -15 %   [D] Pakte [Bl][Ma][  ][  ][  ]          |
|                                          [Bl] Raserei 14  (2,1 s)  [Ma] Wahn in 12 s |
|                         [E] 06:42  IV Belagerung              [F] Lichtsch. 412  (W)1|
|                  [G] ===== BONE KING  ######:##########:#####.......  =====          |
|                        Stagger [______]          Phase II                             |
|                  [H] >>> Banner: "Der Abgrundbote naht" <<<                           |
|<[I] Altar 32 s                                                                        |
|                                                                                       |
|                           ( K A M P F Z O N E  –  frei )                              |
|                                                                                       |
|                                                                            [I] Elite>|
|                                  [J] [E] Altar berühren                               |
| [K] W [sw*****][st***..][  ]     [L] KAMPFGEIST [=======|....]   [N] Relikte         |
|     F [fb**...][  ][  ]          [M] [RMB 40]  ( Q  ULT )  [DASH]  [r][r][r][ ][ ][ ] |
|     P [a**][b*][  ][  ]              Seelen ooooo......                               |
| [O] Lvl 19 [===========================================...............] 72 %          |
+--------------------------------------------------------------------------------------+
```

### 9.4 Elemente

Priorität: P1 = immer sichtbar, nie verkleinert; P2 = sichtbar in allen HUD-Dichten; P3 = ab „Kompakt“; P4 = nur „Voll“.

| # | UI-ID | Inhalt | Anker / Position | Größe (dp, Startwert) | Prio | Sichtbar |
|---|---|---|---|---|---|---|
| A | `hud.health` | Lebensbalken mit Zahl `aktuell / max`; Wiederbelebungen als kleine Flammen rechts daneben; durch Verderbnis gesperrtes Maximum als schraffiertes Endstück (`color.health.lost`); Schadensblitz und „Nachlauf“-Segment bei Treffern; Heilungs-Pfeil bei Heilung | oben links | 360 × 28, Zahl 20 dp | P1 | immer |
| B | `hud.corruption_gauge` | Verderbnisbalken **direkt neben** der Lebensleiste: dauerhaft gefüllt, temporär schraffiert, Marken bei 25/50/75/100, Zahl immer sichtbar, Stufensymbol (5.2) | oben links, rechts an A | 240 × 20 | P2 | ab Freischaltung der Verderbnis (auch bei 0) |
| C | `hud.status_effects` | Status am Spieler (Kanon 8.6 Spalte „Gegen Spieler“: `bleed`, `burn`, `chill`, `slow`, `rot`, `curse`) und Spielerzustände der Unterart `buff` ohne eigenen Anker (z. B. `concealed`, `exposed`; 9.5.5); Symbol, Stapelzahl, Restdauer als Wischer; Heilungsmodifikator als Text („Heilung −30 %“), wenn ≠ 0. Reihenfolge: Debuffs (gezackt) links, Buffs (rund) rechts | unter A | Symbole 32 dp, max. 8, dann „+n“ | P2 | wenn vorhanden |
| D | `hud.corruption_boons` | 5 Pakt-Sockel; darunter **Widgets je Pakt** (9.5.3) | unter B | Sockel 28 dp | P2 (Widgets P1, wenn sie warnen) | ab erstem Pakt |
| E | `hud.timer` | Run-Timer `m:ss` (aktive Spielzeit) und Phasenname (Kanon 7.2); im Bosskampf zusätzlich Countdown bis Mitternacht ab 60 s vorher | oben Mitte | Ziffern 28 dp, `font.numeric` | P2 | immer |
| F | `hud.meta_counters` | im Run gesammelte Lichtscherben; optional FPS-Anzeige (Einstellung) | oben rechts | 18 dp | P4 | immer (Voll) |
| G | `hud.boss_bar` | Name, Untertitel, Lebensbalken mit Phasenmarken, aktuelle Phase, Stagger-Leiste, Abgrundecho-Symbol, Mitternacht-Zustand (9.7) | oben Mitte unter E | 960 × 24 | P1 | Boss und Regionswächter |
| H | `hud.banner` | Ereignis- und Warnbanner (9.6) | oben Mitte, 18–22 % Höhe | max. 720 breit | P1–P3 | bei Ereignis |
| I | `hud.edge_indicators` | Richtungspfeile am Bildrand: Altar (mit 45-s-Ring), Abgrundbote, Elites, Regionswächter, Boss außerhalb des Bildes | Bildrand, Winkel zum Ziel | 40 dp | P1 (Bedrohung) / P3 (Altar) | wenn Ziel außerhalb des Bildes |
| J | `hud.interact_prompt` | `[Taste] Altar berühren` bzw. Schrein | unterer Rand der Kampfzone, mittig | 18 dp | P1 | im Interaktionsradius |
| K | `hud.loadout` | Waffen, Fähigkeiten, Passive als kleine Slots mit Stufenpunkten; Evolutionsbereit-Marke; „wartet“-Marke bei Zaubern ohne Mana | unten links | Slot 36 dp | P4 (Kompakt: nur Waffen) | immer |
| L | `hud.path_resource` | **eine** Pfadressource der Klasse (9.5.1) mit Kostenmarke der Klassenfähigkeit | unten Mitte, über M | 320 × 14 | P2 | immer |
| M | `hud.action_cluster` | Klassenfähigkeit (Taste, Kosten, Abklingzeit), Ultimate mittig mit Funkenring, Ausweichen mit Ladung und Abklingzeit (Grundwert 1 Ladung, 3 s, DECISIONS Q6; 9.5.4) | unten Mitte | Ultimate 72 dp, andere 56 dp | P1 | immer |
| – | `hud.school_resources` | Schulressourcen (9.5.2) als kleine Zählleiste unter M | unten Mitte | 14 dp | P2 | nur wenn der Build sie nutzt |
| N | `hud.relics` | 6 Relikt-Sockel | unten rechts | 32 dp | P4 | immer (Voll) |
| O | `hud.xp_bar` | XP-Balken über die volle Breite des unteren Sicherheitsrands, Levelabzeichen links, Prozent rechts | Unterkante | Höhe 8 dp | P2 | immer |
| – | `hud.health_frame` | schmaler Warnrahmen bei wenig Leben (unter 30 %, Startwert) | Bildrand | ≤ 1,5 % Höhe | P1 | bei wenig Leben |
| – | `hud.player_states` | Spielerzustände (`player_state`) – Darstellung am jeweiligen Anker, siehe 9.5.5; kein eigener Block | je Anker | Chip 28 dp | P2 | wenn aktiv |
| – | `hud.beat_indicator` | Taktanzeige für Regions- und Bosstakt (9.5.6) | oben Mitte, unter E | 4 Punkte à 10 dp | P2 | nur R5 Verdammnis und `silent_choir` [nach v1] |
| – | `hud.ally_bars` | kleine Lebensleisten für Verbündete: nur der Hund (Hunter) und die Gebundenen; Trugbilder und Beschwörungen keine (DECISIONS CLASS O9) | unten links über K | 120 × 6 je Leiste, max. 4 | P3 | wenn vorhanden [nach v1] |

### 9.5 Ressourcen und Sonderanzeigen

#### 9.5.1 Pfadressource (`hud.path_resource`)

Es wird immer nur die Ressource des Klassenpfads gezeigt (Kanon 8.4). Die Kostenmarke der Klassenfähigkeit ist eine senkrechte Linie im Balken; ist sie erreicht, leuchtet das Symbol der Klassenfähigkeit auf.

| Ressource | ID | Darstellung | Besondere Zustände |
|---|---|---|---|
| Kampfgeist | `resolve` | Balken 0–100 in 4 Segmenten, `color.resource.resolve` | **Verfall** (3 s ohne Treffer, −10/s): Balkenende flackert langsam (≤ 2 Hz), Pfeil „sinkt“ neben der Zahl |
| Mana | `mana` | Balken 0–100, `color.resource.mana`, Regeneration als sanfter Glanz. Gilt nur für Arcane: auch **automatische** Arcane-Zauber verbrauchen Mana (DECISIONS Q5, Kanon 8.4, DR C03); Union zeigt nie Mana | **Zauber wartet** (Mana reicht nicht, Kanon 8.4): betroffener Fähigkeits-Slot in K zeigt eine Sanduhr; Kostenmarken der wartenden Zauber im Balken |
| Resonanz | `resonance` | Balken 0–100; links davon zwei Siegel (Klinge = physisch, Rune = magisch). Das zuletzt treffende Siegel ist hell, das andere pulsiert leicht als Hinweis „jetzt wechseln“ (Fenster 1,5 s, als schrumpfender Ring) | **Verfall** wie Kampfgeist; **Einklang** (`attunement`, Spielerzustand `buff`, bei 100): Balken wird zu einem 6-s-Countdown mit Text „Einklang“; Anker ist die Pfadressource, kein zweites Symbol in C (9.5.5) |
| Funke | `spark` | **Ring** um das Ultimate-Symbol in M, `color.resource.spark` | **Bereit (100):** Ring geschlossen, sanftes Leuchten, einmaliger Puls + Ton, Tastenhinweis hell; danach ruhig (kein Dauerpulsieren) |
| Leben | `health` | siehe A | Blutzauber zeigen Lebenskosten im Fähigkeitssymbol („12 Leben“) |

#### 9.5.2 Schulressourcen (`hud.school_resources`)

Nur sichtbar, wenn Klasse oder gewählte Zauber die Ressource nutzen (Datenfeld, Annahme A-Magie).

| Ressource | ID | Darstellung |
|---|---|---|
| Seelen | `souls` | 20 Punkte in einer Reihe (je 1 Seele), Zahl daneben |
| Leichen | `corpses` | Zahl der verfügbaren Leichen „Leichen 12 / 30“ |
| Temporäre Verderbnis | `corruption_temporary` | schraffierter Anteil in B; kein eigenes Element |

#### 9.5.3 Pakt-Widgets (`hud.corruption_boons`)

Jede Verderbnis-Verbesserung mit aktivem Nachteil hat ein Element (`CORRUPTION_SYSTEM.md` 10.1 und 12.3). Welche Widgets gebraucht werden, steht im Datenfeld `hud_elements`.

| Pakt | Widget | Warnzustand |
|---|---|---|
| `bloodlust` | Raserei-Stapel (`frenzy`) als Zahl 0–25 und Ring für den 3-s-Timer ohne Kill | Timer abgelaufen: Ring wird gezackt, Text „−3 %/s“, Lebensbalken zeigt Abfluss-Muster |
| `shadowheart` | Schattenschleier (`shadow_veil`): Ladesymbol mit 8-s-Füllung, „bereit“-Zustand | – (Verbrauch: kurzer Splitter-Effekt) |
| `madness` | Countdown bis zur Wahnphase (30 s) | **2 s Ankündigung:** große Zahl im Widget, schmaler violetter Rahmen pulsiert (≤ 2 Hz), Flüstern (mit visuellem Gegenstück, Kanon 8.6/C24); **Wahnphase 4 s:** Symbol ⇄ mit Text „Gespiegelt“ und Restzeit. Bei aktiver Option `madness_no_mirror` gilt die alternative Konsequenz **„Bleierne Glieder“** (`CORRUPTION_SYSTEM.md` 6.3.1: −35 % Bewegungstempo für 4 s **und** Ausweichen in den ersten 3 s gesperrt) – entschieden, siehe DECISIONS Q12: Ankündigung identisch (2 s); in der Phase zeigt das Widget statt ⇄ das Symbol „Bleierne Glieder“ (Kette/Gewicht), den Text **„Bleierne Glieder – verlangsamt, kein Ausweichen“** und die Restzeit; das **Ausweichsymbol in M ist während der 3-s-Sperre sichtbar gesperrt** (Schloss + Restzeit, 9.5.4), in der letzten Sekunde wieder frei. Datenquelle ist der Spielerzustand `madness_episode` mit `variant` (9.5.5); Text und Symbol kommen aus den Paktdaten (`accessibility_variant`), die UI legt keine eigene Regel fest. |
| `soul_hunger` | Hungerleiste (`hunger`) 0–100 mit Marken 50/70/100; Schadensbonus aus Fragmenten (`soul_fragment`) als „+12,5 %“ | ab 70: Leiste pulsiert, schmaler Rahmen; bei 100: Text „−20 % Schaden, −4 %/s“ bis unter 50 |
| `cinder_veins` | Bewegungssymbol | Stillstand: Füllring 0–1 s, danach Symbol gezackt, Text „Bewegen!“, Lebensbalken zeigt Brand-Muster |
| `black_covenant` | Symbol | nach Ultimate: Ausweichsymbol in M 3 s gesperrt (Schloss + Restzeit), Lebensbalken zeigt 4 s „keine Heilung“-Muster |
| `hollow_crown`, `restless_dead`, `abyss_gaze`, `broken_oath` | nur Sockelsymbol (Nachteil ist dauerhaft sichtbar: längere Abklingzeit am Ausweichsymbol, mehr Gegner, Vignette, durchgestrichener Passiv-Slot) | – |

**Stufenwechsel:** Balken B leuchtet kurz auf, neben B erscheint 2 s der Stufenname („Verdorben“) mit Symbol. Höchstens einmal pro 2 s (`CORRUPTION_SYSTEM.md` 4.2).

#### 9.5.4 Aktionsgruppe (`hud.action_cluster`)

| Element | Inhalt | Zustände |
|---|---|---|
| Klassenfähigkeit | Symbol (ändert sich mit Spezialisierung), Taste, Kosten in Pfadressource, Stufe x/3 als Punkte | bereit · Abklingzeit (Wischer + Sekunden ab < 10 s) · zu wenig Ressource (entsättigt + Kostenzahl mit Muster, nicht nur Farbe) |
| Ultimate | Symbol im Funkenring, Taste, Stufe x/3 | lädt · bereit · aktiv (Ring leert sich über die Dauer) |
| Ausweichen (`dash`) | Symbol, Tastenhinweis (Standard **Leertaste**, aktuelle Belegung über `KeyHint`), **Ladungspunkte** (Grundwert **1 Ladung**), **Abklingzeit 3 s** als Wischer mit Sekunden (DECISIONS Q6). Weitere Ladungen oder kürzere Abklingzeit kommen nur aus den Daten (Upgrades, Pakte wie Hollow Crown); die UI zeigt immer die gemeldeten Werte | bereit (Symbol hell, Ladungspunkt gefüllt) · lädt (Wischer, Sekunden mit einer Nachkommastelle unter 1 s, Ladungspunkt hohl) · gesperrt (Black Covenant nach der Ultimate, „Bleierne Glieder“ in der Wahnphase bei `madness_no_mirror`: Schloss + Restzeit, Ladungspunkt durchgestrichen; Drücken der Taste erzeugt `ui.denied` und ein kurzes Rahmenblinken) · Ladung zurück: einmaliger kurzer Lichtrand (kein Dauerpuls) und optional Ton (`audio_dash_ready_cue`, `AUDIO_DESIGN.md`) |

**Abklingzeiten** werden nicht pro Frame aktualisiert: Die Spiellogik meldet Start und Dauer, die UI animiert den Wischer per CSS. Bei Pause wird die Animation angehalten (`animation-play-state`). Bei Änderung der Dauer (z. B. Abklingzeitreduktion) meldet die Logik neu. Für `dash` meldet die Logik zusätzlich die Ladungszahl (aktuell / max) als Einzelereignis.

#### 9.5.5 Spielerzustände (`player_state`, `hud.player_states`)

Kanon 8.7 fasst sichtbare Zustände des Spielers, die keine Statuseffekte sind, als **Spielerzustand** (`player_state`) zusammen – mit den Unterarten `buff` (zeitlich) und `counter` (Stapelzähler). HUD, Events und Tests behandeln **alle gleich** (Auftrag DR 5, HUD). Eine Komponente `PlayerStateChip` mit zwei Varianten deckt alle ab; neue Zustände aus Klassen, Zaubern oder Pakten brauchen nur Daten, keinen neuen UI-Code.

| Variante | Form (ohne Farbe lesbar, 5.2) | Inhalt | Beispiele (Kanon 8.7, `src/shared/canon/combat.ts`) |
|---|---|---|---|
| `buff` | runder Rahmen, Restzeit als Wischer | Symbol, Restdauer; optional Ladungs- bzw. Bereitzustand | `attunement` (Einklang), `shadow_veil` (Schattenschleier), `concealed` (verborgen), `exposed` (entblößt) |
| `counter` | rautenförmiger Rahmen, Zahl im Symbol | Wert, optional Maximum („14 / 25“), optional Zeitring bis zum Verfall, optional Schwellenmarken | `frenzy` (Raserei), `hunger` (Seelenhunger), `glory` (Klassenzähler) |

**Anker (wo der Chip erscheint):** Der Chip erscheint **bei seiner Quelle**, damit der Spieler nicht suchen muss. Die Quelle steht im Datenfeld des Zustands (Annahme A-Arch-4).

| Quelle | Anker | Beispiel |
|---|---|---|
| Pfadressource | im bzw. neben dem Balken `hud.path_resource` (9.5.1) | `attunement` |
| Verderbnis-Verbesserung (Pakt) | im Pakt-Widget `hud.corruption_boons` (9.5.3) | `frenzy` (Bloodlust), `hunger` (Soul Hunger), `shadow_veil` (Shadowheart) |
| Klasse oder Klassenmerkmal (Klassenzähler) | links neben der Klassenfähigkeit in `hud.action_cluster` | `glory` |
| Zauber, Fähigkeit, sonstige | Buff-Bereich von `hud.status_effects` (C) | `concealed`, `exposed` |
| Pakt-Phase | im Pakt-Widget; Folgen an der betroffenen Anzeige (z. B. Ausweichsymbol gesperrt) | `madness_episode` (mit `variant` gespiegelt / Bleierne Glieder) |

**Regeln:**
- **Warnzustand** (Zustand schadet gerade, z. B. Raserei-Timer abgelaufen, Hunger ≥ 70): Rahmen wird gezackt, Kurztext der Folge („−3 %/s“), Priorität steigt auf P1. Sonst P2.
- Zustände mit negativer Wirkung für den Spieler (z. B. `exposed`) nutzen den **gezackten** Rahmen auch als `buff`-Variante; die Unterart bestimmt nur Zeit- oder Zahlanzeige, der Rahmen zeigt die Wirkung.
- `color.danger` nie für Spielerzustände (reserviert, 9.9).
- Tooltip bzw. Build-Übersicht (8.13) zeigt Name, Quelle, Regeltext und aktuelle Wirkung in Zahlen.
- Aktualisierung: Hinzufügen, Entfernen und Wertänderung als Einzelereignis; Zeitringe per CSS aus Start und Dauer (9.8). Zähler, die sich sehr oft ändern (z. B. `frenzy` bei vielen Kills), werden höchstens mit 10 Hz übertragen.
- Umfang: [M2] Komponente und alle Zustände der 3 Startklassen (z. B. `attunement` beim Magic Swordsman); [M3] Pakt-Zustände (`frenzy`, `hunger`, `shadow_veil`).

#### 9.5.6 Taktanzeige (`hud.beat_indicator`) [nach v1]

In der Verdammnis (R5) und im Kampf gegen `silent_choir` gibt die **Spiellogik den Takt vor** (DR C12, DECISIONS AUDIO AF11: Region 72 BPM, Boss je Phase 72 / 84 / 96 BPM). Da keine spielrelevante Information nur über Ton laufen darf (Kanon 8.6, DR C24), zeigt das HUD den Takt sichtbar:
- **Vier Punkte** unter dem Timer (E); der Punkt des aktuellen Schlags füllt sich, der erste Schlag des Takts ist größer. Bei 96 BPM wechselt die Füllung 1,6-mal pro Sekunde (≤ 2 Hz, 14.2).
- Kein Pulsieren, nur Füllwechsel; bei `reduced_motion` unverändert (kein Bewegungsanteil).
- Im Bosskampf sitzt die Taktanzeige zusätzlich am rechten Ende der Bossleiste; Phasenwechsel mit neuem Tempo zeigen kurz „Tempo ↑“.
- Datenquelle: Ereignis je Schlag aus der Spiellogik (Arbeitsname `boss_beat` in AUDIO bzw. `region_beat` in ENEMY); die UI zählt nicht selbst. Wegen der Schlagrate läuft die Anzeige per CSS-Animation mit Tempo und Phasenstart, nicht per Einzelereignis je Schlag (9.8).

### 9.6 Warnungen und Banner

**Banner-Regeln:**
- Höchstens **ein** Banner gleichzeitig; Warteschlange höchstens 3, ältere niedriger Priorität verfallen.
- Höhere Priorität verdrängt niedrigere sofort; jedes Banner bleibt mindestens 1,5 s.
- Position oben Mitte unter der Bossleiste, nie in der Kampfzone.
- Jede Warnung hat **Text + Symbol + Ton**; bei aktivierten visuellen Tonhinweisen zusätzlich einen Richtungshinweis.

| Ereignis | Darstellung | Prio | Dauer | Quelle |
|---|---|---|---|---|
| Abgrundbote naht (3 s vorher) | Banner „Der Abgrundbote naht“ mit `color.danger`-Symbol, Richtungspfeil am Rand | P1 | 3 s | Verderbnis 9.1 |
| Boss erscheint | Boss-Namenskarte im oberen Drittel (nicht pausierend, 2,5 s), dann Bossleiste | P1 | 2,5 s | Kanon 7.2 |
| Arena schließt sich | Banner „Die Arena schließt sich“ | P1 | 2 s | Kanon 4.4 |
| Mitternacht (11:30; Abgrund 13:30) | ab 60 s vorher Countdown unter dem Timer; bei Eintritt Banner „Mitternacht – der Boss rast“, Bossleiste mit gezacktem Rahmen | P1 | 3 s | Kanon 7.2 |
| Wiederbelebung | Banner „Der Funke flammt erneut auf“, Wiederbelebungsflamme in A erlischt | P1 | 2 s | Kanon 7.3 |
| Wenig Leben (< 30 %) | Lebensbalken pulsiert (≤ 1 Hz), schmaler Warnrahmen, Herzschlag (Audio) | P1 | solange | – |
| Madness-Ankündigung | Widget + violetter Rahmen (9.5.3) | P1 | 2 s | Verderbnis 6.3 |
| Regionswächter erscheint | Banner mit Name, Richtungspfeil | P2 | 2,5 s | Kanon 7.2 |
| Elite erscheint | Richtungspfeil mit Elite-Symbol, kurzer Ton | P2 | solange außerhalb | Kanon 7.2 |
| Horde / Einkesselung | Banner „Einkesselung“ | P2 | 2 s | Kanon 7.2 |
| Regionsereignis | Banner mit Name und einer Zeile Wirkung, z. B. „Blutmond – mehr Gegner, mehr Essenz“ | P2 | 3 s | Kanon 4.3 |
| Vorbote (8:15) | Banner „Der Himmel verdunkelt sich …“ | P2 | 3 s | Kanon 7.2 |
| Verderbnis-Stufenwechsel | Stufenname neben B (kein Banner) | P2 | 2 s | Verderbnis 4.2 |
| Altar erschienen | Richtungspfeil mit 45-s-Ring; beim ersten Altar des Runs zusätzlich Banner „Ein Verderbnis-Altar ist erschienen“ | P3 | 2 s | Verderbnis 5.2 |
| Altar verblasst (letzte 10 s) | Pfeil blinkt langsam (1 Hz), Ring wird gezackt | P3 | 10 s | Verderbnis 5.2 |
| Ultimate bereit | einmaliger Puls am Funkenring + Ton | P3 | 0,6 s | Kanon 8.4 |
| Evolution verfügbar | Flammenkrone am Slot in K | P4 | bis zur Auswahl | Kanon 8.7 |

**Achievements im Run** erscheinen standardmäßig **nicht**, sondern gesammelt auf dem Ergebnisbildschirm (Einstellung `achievement_toasts_in_run`; entschieden – siehe DECISIONS UI O5).

**Ton-Ankündigungen:** Jede Warnung mit Ton hat ein visuelles Gegenstück in dieser Tabelle oder im Widget (Kanon 8.6, DR C24); Stummschalten (M) nimmt keine Information weg.

### 9.7 Bossleiste (`hud.boss_bar`)

| Teil | Darstellung |
|---|---|
| Name und Untertitel | „BONE KING“ + Region; Anzeigenamen aus `ENEMY_BOSS_DESIGN.md` |
| Lebensbalken | Phasenmarken bei 66 % und 33 % (3 Phasen) bzw. 50 % (2 Phasen), Kanon 5; erreichte Marken brechen sichtbar auf |
| Phase | „Phase II“ als römische Ziffer rechts unter dem Balken |
| Stagger | schmale Leiste unter dem Lebensbalken (Mechanik-ID `stagger`, Kanon 8.6, DR C06); bei voller Leiste kurzes Aufleuchten + Text „Taumelt“. Die Leiste zeigt den gemeldeten Anteil 0–1 an der aktuellen Schwelle; ob Schwellen eskalieren oder eine Sperre gilt, legt COMBAT fest – bei einer Sperre zeigt die Leiste ein Schloss mit Restzeit. Ohne Betäubungsquelle im Build bleibt die Leiste leer (gewollt) |
| Abgrundecho | Symbol mit gezacktem Rahmen links vom Namen, Tooltip in der Build-Übersicht (Verderbnis 9.3) |
| Mitternacht | gezackter Rahmen, Symbol Mondsichel, Text „Rast“ |
| Zahl | optional (Einstellung „Bosslebenszahl“): „18.420 / 24.000“ |
| Regionswächter | gleiche Komponente, schmaler (640 dp), ohne Stagger, wenn die Daten keinen vorsehen |

Elites erhalten **keine** HUD-Leiste; ihr Balken hängt in der Welt (Phaser).

### 9.8 Aktualisierung und Performance

Das HUD rendert **nie pro Frame**. Werte kommen gedrosselt oder als Einzelereignis.

| Daten | Takt (Startwert) | Hinweis |
|---|---|---|
| Leben, Pfadressource, Funke, Bossleben, Stagger | höchstens **10 Hz** (gebündelter Schnappschuss) | Balken animieren per CSS-`transform: scaleX` zwischen Werten (`motion.fast`) |
| XP | höchstens 10 Hz | Level-Wechsel als Einzelereignis |
| Timer | 1 Hz (ganze Sekunden) | – |
| Lichtscherben-Zähler | höchstens 4 Hz | – |
| Richtungspfeile (Winkel) | höchstens 10 Hz | Drehung per CSS-Transition |
| Abklingzeiten, Pakt-Timer, Statusdauer | Start + Dauer als Ereignis | Animation per CSS |
| Slots, Stufen, Relikte, Pakte, Spezialisierung | Ereignis bei Änderung | – |
| Spielerzustände (`player_state`) | Ereignis bei Hinzufügen/Entfernen/Änderung; schnelle Zähler höchstens 10 Hz | Zeitringe per CSS (9.5.5) |
| Ausweichladungen | Ereignis bei Änderung (aktuell / max) | Abklingzeit per CSS |
| Takt (R5, `silent_choir`) | Tempo und Phasenstart als Ereignis | Anzeige per CSS (9.5.6) |
| Verderbnispegel und Stufe | Ereignis bei Änderung (`CORRUPTION_SYSTEM.md` 3.2), temporärer Anteil höchstens 10 Hz | – |
| Treffer am Spieler | Ereignis (sofortiger Schadensblitz) | Blitz gedrosselt auf höchstens 3 pro Sekunde (Photosensitivität) |

**Regeln:**
- Jedes HUD-Element abonniert nur seine Daten; eine Lebensänderung rendert keine Slots neu.
- Werte werden vor dem Vergleich gerundet (ganze Zahlen); unveränderte Werte lösen kein Rendern aus.
- Nur `transform` und `opacity` animieren; keine Layout-Eigenschaften im 10-Hz-Takt.
- Budget (Startwert): HUD-Aktualisierung ≤ 1 ms Skriptzeit pro Takt auf dem Referenz-Laptop; Prüfung mit dem Performance Engineer.

### 9.9 Lesbarkeit bei hoher Gegnerdichte

1. **Kampfzone frei** (9.1). Keine Banner, Zahlen oder Symbole aus der UI in der Mitte.
2. **Unterlage:** Jede HUD-Gruppe liegt auf `color.bg.scrim` (Startwert 70 % Deckkraft), damit Text über chaotischem Hintergrund lesbar bleibt (≥ 4,5 : 1 gegen die Unterlage).
3. **Ruhe im HUD:** Dauerhaftes Pulsieren nur bei aktiven Warnungen; alle anderen Animationen sind einmalig.
4. **Reservierte Warnfarbe:** `color.danger` erscheint im HUD nur bei gegnerischen Bedrohungen, damit sie im Chaos sofort als Gefahr gelesen wird.
5. **Form vor Farbe:** Warnzustände ändern Form (gezackter Rahmen, Symbol) und nicht nur Farbe.
6. **Keine flächige Abdunklung aus React** über dem Canvas (9.2).
7. **HUD-Deckkraft und -Dichte** einstellbar (12.2). Die Anordnung ist fest; frei verschiebbare HUD-Elemente werden nach v1 geprüft (entschieden – siehe DECISIONS UI O16).
8. **Soll [nach v1]:** Liegt eine gegnerische Ankündigung unter einem HUD-Panel, blendet das Panel auf 35 % Deckkraft ab (Phaser meldet Überlappung je HUD-Zone, Annahme A-Gameplay).
9. Schadenszahlen, Treffereffekte und Partikel begrenzt Phaser (Einstellungen 12.2; Annahme A-Gameplay).

---

## 10. Upgrade-Auswahl (Level-up und Truhen) im Detail

### 10.1 Zweck und Ablauf

- Öffnet bei Level-up und beim Öffnen einer Truhe; **pausiert** das Spiel (Kanon 2.4).
- Zeigt **3 Optionen**, mit Hollow Crown **4** (`CORRUPTION_SYSTEM.md` 6.5). Das Layout unterstützt 2–4 Karten.
- Mehrere Level-ups hintereinander: Kopfzeile „Noch 2 Auswahlen“; nach jeder Wahl baut sich die nächste Auswahl ohne Schließen des Dialogs auf (Karten tauschen in `motion.base`), mit erneuter kurzer Eingabesperre (0,25 s).
- Reihenfolge bei gleichzeitigen Dialogen: Spezialisierung → Level-up → Truhe (entschieden – siehe DECISIONS 5.1, DR C22). Nie zwei Dialoge übereinander.
- Level-up **heilt nicht** (DECISIONS PROGRESSION P1); die UI zeigt keinen Heilhinweis.

### 10.2 Aufbau einer Karte (`ChoiceCard`)

```
+------------------------------+
| [1]  WAFFE           NEU     |   Kopf: Direktwahl-Taste, Objektart, NEU oder Stufe
|  (Symbol)  ‹Name›            |   Symbol mit Objektart-Rahmen
|  Selten  ::                  |   Seltenheit mit Kerben (nur Passiv/Relikt)
|  Stufe  *..... -> **....     |   Stufenpunkte alt -> neu (bei Waffe/Fähigkeit)
|------------------------------|
|  Schaden          24 -> 31   |   Effektzeilen mit konkreten Zahlen
|  Projektile        2 -> 3    |   (StatDelta, max. 4 Zeilen)
|  Angriffstempo  +40 % -> +53 %|
|  ! erreicht Obergrenze       |   Obergrenzen-Hinweis
|------------------------------|
|  [projectile] [fire] [aoe]   |   Tags (max. 4 Chips, sonst +n)
|  Passt zu: ‹Waffe› (Brand)   |   Synergie-Hinweis
|  Slot: Waffen 2/3 -> 3/3     |   Slot-Folge
+------------------------------+
```

| Feld | Regel |
|---|---|
| **Objektart** | Waffe, Zauber, Technik, Passiv, Relikt, Evolution, Klassenfähigkeit, Ultimate, Ersatzbelohnung – mit Symbol (5.2) |
| **Neu / Upgrade** | „NEU“ als Abzeichen, wenn das Objekt noch nicht im Build ist; sonst Stufe „alt → neu“ als Punkte (max. 5; Klassenfähigkeit/Ultimate max. 3) |
| **Seltenheit** | nur bei Passiven und Relikten (Kanon 8.9); Rahmen, Kerben und Text. Waffen und Fähigkeiten haben **keine sichtbare Seltenheit** und **keinen Seltenheitsrahmen**, sondern einen **neutralen Rahmen nach Typ** (Waffe / Zauber / Technik, `ART_DIRECTION.md` 8.2: Linie `gold_700`, ohne Kerben) (entschieden – siehe DECISIONS Q14, DR C15; das interne Angebotsgewicht `base_weight` wird nie angezeigt) |
| **Evolution** | eigener Rahmen (`color.accent.evolution`, Flammenkrone), Zeile „‹Original› + ‹Partner› → ‹Evolution›“, Abzeichen „Garantiert“ (Kanon 8.7) |
| **Effekt** | höchstens 4 Zeilen `StatDelta` mit konkreten Zahlen. Neue Objekte zeigen Kernwerte (Schaden, Takt, Fläche, Anzahl) statt Deltas. Ein Satz Regeltext für Sonderregeln. |
| **Obergrenze** | Wird eine Obergrenze aus Kanon 8.3 erreicht oder überschritten: „! erreicht Obergrenze (+150 %) – 12 % ohne Wirkung“ |
| **Tags** | aus Kanon 8.11, als Chips mit Symbol; Tags, die mit dem Build übereinstimmen, sind hervorgehoben (Rahmen) |
| **Synergie** | „Passt zu: ‹Objekt›“, wenn `synergy_tags` oder Evolutionspartner zum Build passen (Kanon 8.11: Bezüge auf andere Objekte stehen in `synergy_tags`, DR C09); „Evolutionspartner von ‹Waffe›“, wenn das Passiv eine bekannte Evolution ermöglicht – nur nach Entdeckung (entschieden – siehe DECISIONS UI O4). Partner kann eine ID oder ein Attribut sein (Kanon 8.7, DR C17) |
| **Slot-Folge** | „Waffen 2/3 → 3/3“; „letzter freier Slot“ als Hinweis; Upgrades vorhandener Objekte: „kein neuer Slot“ |
| **Verderbnis-Kennzeichnung** | Verderbte Relikte (aus der verderbten Truhe) nutzen Rahmen `frame.jagged`, Seltenheit `corrupted`, Augensymbol und einen Abschnitt „− Nachteil“, falls sie einen haben (`CORRUPTION_SYSTEM.md` V3). Verderbnis-Verbesserungen erscheinen **nie** in der Level-up-Auswahl, nur am Altar. |
| **Ersatzbelohnung** | wenn alles voll und maximiert ist (Kanon 8.8): schlichte Karten „25 % Leben heilen (+45 Leben)“ und „15 Lichtscherben“ |

**Kartengröße:** Breite 340 dp (bei 4 Karten 300 dp), Höhe höchstens 460 dp; Abstand `space.6`. Bei 1280 × 720 passen 4 Karten nebeneinander (Abschnitt 13.4).

### 10.3 Vergleich

- **Immer sichtbar:** die Build-Leiste am unteren Dialogrand (kompakte Slots aller Bereiche). Der Slot, den die fokussierte Karte betrifft, ist hervorgehoben; bei „NEU“ blinkt der Zielslot einmal.
- **Vergleich halten** (`ui_compare`, Umschalt; Gamepad LT): Alle Karten zeigen statt der Kurzfassung die vollständige Wertetabelle **aktuell / nach Wahl** für alle betroffenen Attribute und Objektwerte, inklusive Obergrenzen. Loslassen kehrt zurück.
- Bei Truhen mit Relikten zeigt der Vergleich, welche vorhandenen Relikte mit dem neuen interagieren (Text aus den Daten).

### 10.4 Auswahlhilfen

| Hilfe | ID | Taste (Startwert) | Ablauf | Zustand ohne Ladung |
|---|---|---|---|---|
| Neu würfeln | `reroll` | R | sofort, alle Karten werden neu gezogen | ausgegraut mit „0“, nicht fokussierbar per Direktwahl, Tooltip „Im Funkenbaum freischalten“ |
| Verbannen | `banish` | B | Modus „Welche Option verbannen?“ → Karte wählen (1–4/Enter) → Karte zerfällt, Ersatz wird gezogen; Esc bricht den Modus ab | wie oben |
| Überspringen | `skip` | X | **Halten** (6.4), schließt die Auswahl ohne Wahl | wie oben |

- Sind alle Ladungen 0 und nie freigeschaltet, wird die Leiste der Auswahlhilfen ausgeblendet (Einsteiger sehen sie nicht). [M2]: ausgeblendet (Ladungen kommen aus dem Funkenbaum, [M3]).
- Die Tasten liegen bewusst nicht auf W A S D, Leertaste oder E, damit Kampfeingaben nichts auslösen.

### 10.5 Wireframe Level-up

```
+--------------------------------------------------------------------------------------+
|                         LEVEL 20                     Noch 1 weitere Auswahl           |
|                       Der Funke bietet dir:                                           |
|  +------------------------+  +------------------------+  +------------------------+  |
|  | [1] WAFFE  Stufe 3 > 4 |  | [2] PASSIV        NEU  |  | [3] EVOLUTION Garantiert| |
|  | (Sym) ‹Name›           |  | (Sym) ‹Name›           |  | (Sym) ‹Name›           |  |
|  | ***.. -> ****.         |  | Selten  ::             |  | ‹Waffe› + ‹Passiv›     |  |
|  |------------------------|  |------------------------|  |------------------------|  |
|  | Schaden     24 -> 31   |  | Angriffstempo +13 %    |  | Schaden    48 -> 90    |  |
|  | Projektile   2 -> 3    |  | gesamt +40 % -> +53 %  |  | neu: durchbohrt 3 Ziele|  |
|  |------------------------|  |------------------------|  |------------------------|  |
|  | [projectile] [fire]    |  | [passive]              |  | [projectile] [fire]    |  |
|  | Slot: kein neuer Slot  |  | Slot: Passiv 2/4 -> 3/4|  | Slot: ersetzt ‹Waffe›  |  |
|  +------------------------+  +------------------------+  +------------------------+  |
|                                                                                      |
|  [R] Neu würfeln 2    [B] Verbannen 1    [X halten] Überspringen 0    [Umschalt] Vergleich |
|  Build  W [sw5][st3][--]  F [fb2][--][--]  P [a2][b1][--][--]  R [r][r][--][--][--][--] |
+--------------------------------------------------------------------------------------+
```

### 10.6 Truhen

| Truhe | Kopf | Inhalt |
|---|---|---|
| Elite-Truhe (`chest_elite`) | „Elite-Truhe“ | Upgrade-Auswahl 1 aus 3 (bzw. 4), wie Level-up; kann eine garantierte Evolution enthalten (Kanon 8.7) [M2] |
| Relikt-Truhe (`chest_relic`) | „Relikt-Truhe“ | Relikt-Karten 1 aus 3, feste Seltenheit; Slot „Relikte x/6“ |
| Verderbte Truhe (`chest_corrupted`) [M3] | „Verderbte Truhe“, gezackter Rahmen | verderbtes Relikt 1 aus 2 (Vor- und Nachteil, ohne Verderbniswert, für alle Pfade – DECISIONS CORRUPTION V3); danach Ergebniszeile „+1 Funkenkern“ oder nichts (25 %-Chance, `CORRUPTION_SYSTEM.md` 9.1) |

Öffnen: kurze Enthüllung (höchstens 0,8 s, mit Leertaste/Enter überspringbar; die Eingabesperre läuft parallel). Sind alle Relikt-Slots voll: Hinweis „Relikte 6/6 – keine weitere Aufnahme“ und Ersatzbelohnung (Annahme, Regel aus `PROGRESSION_SYSTEM.md`).

### 10.7 Zustände des Dialogs

| Zustand | Darstellung |
|---|---|
| Eingabesperre | Karten blenden ein, Fokus sichtbar, Bestätigen wirkungslos (6.3) |
| Normal | wie 10.5 |
| Verbannen-Modus | Karten mit Zerfallssymbol, Kopf „Welche Option verbannen?“, Esc bricht ab |
| Nur Ersatzbelohnungen | zwei schlichte Karten, Text „Dein Build ist vollendet.“ |
| Fehler (Daten unvollständig) | Karte zeigt Name und „Werte nicht verfügbar“, bleibt wählbar; Fehler wird protokolliert |

---

## 11. Verderbnis-Altar im Detail

### 11.1 Zugang im Run

- **[M3]** Verderbnis-Altäre gibt es erst nach dem ersten Run ≥ 5:00 (DECISIONS Q18c); 4 feste Altäre pro Run (DECISIONS CORRUPTION V5). Pakte sind im Run **endgültig**, es gibt keine Läuterung (DECISIONS Q18b) – Dialogtexte sagen das ausdrücklich.
- Altar erscheint → Richtungspfeil mit 45-s-Ring (9.6). Im Radius 80 u (Welteinheiten, Kanon 8.1) zeigt `hud.interact_prompt` „[E] Altar berühren“ (Taste nach Belegung).
- Der erste Altar eines Spielers öffnet vor dem Angebot die **Erklärung** (einmalig, `CORRUPTION_SYSTEM.md` 5.1): drei kurze Punkte („Jeder Pakt hat Vorteil und Nachteil“, „Pakte bleiben bis zum Run-Ende“, „Höherer Pegel verändert die Welt und erhöht die Belohnung“) und „Verstanden“. Später über „?“ im Dialog (Taste H, Startwert) und im Kodex abrufbar.
- Der Dialog **pausiert** das Spiel (Kanon 2.4).

### 11.2 Aufbau

**Kopfbereich:**
- Titel „Verderbnis-Altar“, Flavor-Zeile.
- „Pakte 2/5“ (Slot-Limit, Kanon 8.8).
- **Pegelvorschau:** großer Verderbnisbalken mit Marken 25/50/75/100 und Stufennamen. Er zeigt den aktuellen Pegel (dauerhaft gefüllt, temporär schraffiert) und als **Vorschau** den Zuwachs der fokussierten Karte (leuchtender Abschnitt mit Zahl „35 → 55“). Fokussiert der Spieler „Widerstehen“, verschwindet die Vorschau.
- **Stufenwechsel-Box** (nur wenn die fokussierte Karte eine Schwelle überschreitet): „Neue Stufe: Verdorben – ersetzt Befleckt“ mit allen Vor- und Nachteilen der neuen Stufe (`CORRUPTION_SYSTEM.md` 4.1). Bei Stufe 3/4 zusätzlich „Der Abgrundbote wird dich jagen“ bzw. „Bosse erhalten Abgrundecho“.
- **Meta-Vorschau:** „Lichtscherben-Multiplikator ×1,35 → ×1,55“ (dauerhafter Pegel, `CORRUPTION_SYSTEM.md` 8.2).

**Paktkarten** (2, Warlock 3; Rahmen `frame.jagged`, Seltenheit `corrupted`):

| Feld | Regel |
|---|---|
| Kopf | Direktwahl-Taste, „PAKT“, Verderbniswert groß „+20“ |
| Name | englischer Hauptname, deutscher Untertitel (`CORRUPTION_SYSTEM.md` 6) |
| Flavor | Zitat, kursiv, 1–2 Zeilen |
| **+ Vorteil** | alle Zahlen; konkret auf den aktuellen Build bezogen, wo möglich (z. B. „Max. Leben −30 %: 180 → 126“) |
| **− Nachteil** | alle Zahlen, gleich groß wie der Vorteil (nie kleiner gedruckt) |
| Barrierefreiheitsvariante | ist eine Variante aktiv (z. B. `madness_no_mirror` „Wahnsinn ohne Spiegelung“ mit alternativer negativer Konsequenz, DECISIONS Q12), steht der **tatsächlich geltende** Nachteil da, mit Hinweis „Variante aktiv (Einstellungen)“ |
| Passt zu | übereinstimmende `synergy_tags` als Chips |
| Konflikt | Anti-Synergie mit vorhandenen Pakten oder dem Build (z. B. „Konflikt: Bloodlust – Heilung“) aus dem Feld `anti_synergy_tags` (K7 angenommen, `CORRUPTION_SYSTEM.md` 13) |
| Slot-Folge | Sonderfälle sichtbar: Broken Oath „Waffen 3 → 4, Passive 4 → 3“ |

**Widerstehen-Karte** (`resist`): bewusst anders gestaltet – schlichter Rahmen in `color.accent.spark`, warmes Licht statt Riss-Muster. Inhalt: „Heilt 20 % max. Leben (+36 Leben)“, „+10 Lichtscherben“, „Kein Pakt“. Sie steht **immer rechts außen**.

### 11.3 Wireframe

```
+--------------------------------------------------------------------------------------+
|  VERDERBNIS-ALTAR        "Der Abgrund gibt. Er nimmt immer etwas zurück."  Pakte 2/5 |
|  Pegel [####///|######  |        |        ]  35 -> 55            [H] ? Erklärung     |
|        Rein   Befleckt  Verdorben  Verloren  Abgrundberührt                          |
|  +-- NEUE STUFE: VERDORBEN (ersetzt Befleckt) -------------------------------------+  |
|  | + 12 % Schaden, +15 Glück      - Gegner +15 % Leben, Heilung -15 %             |  |
|  +---------------------------------------------------------------------------------+  |
|  Lichtscherben-Multiplikator  x1,35 -> x1,55                                          |
|  /\/\/\/\/\/\/\/\/\/\/\/\/\  /\/\/\/\/\/\/\/\/\/\/\/\/\  +------------------------+   |
|  < [1] PAKT          +20  >  < [2] PAKT          +30  >  | [3] WIDERSTEHEN        |   |
|  < BLOODLUST              >  < MADNESS                >  |                        |   |
|  < Blutdurst              >  < Wahnsinn               >  |   (warmes Licht)       |   |
|  < "Jeder Tod nährt dich."> < "Die Stimmen geben..." >  | Heilt 20 % max. Leben  |   |
|  < + VORTEIL              >  < + VORTEIL              >  |   (+36 Leben)          |   |
|  <  Raserei: +1,5 % Scha- >  <  +25 % Schaden; Echo   >  | +10 Lichtscherben      |   |
|  <  den, +1 % Tempo je    >  <  15 %                  >  |                        |   |
|  <  Kill (max. 25) ...    >  < - NACHTEIL             >  | Kein Pakt.             |   |
|  < - NACHTEIL             >  <  Alle 30 s 4 s gespie- >  |                        |   |
|  <  Keine Regeneration;   >  <  gelte Steuerung ...   >  |                        |   |
|  <  -3 %/s nach 3 s ...   >  <                        >  |                        |   |
|  < Passt zu: on_kill, aoe >  < Konflikt: ‹...›        >  |                        |   |
|  \/\/\/\/\/\/\/\/\/\/\/\/\/  \/\/\/\/\/\/\/\/\/\/\/\/\/  +------------------------+   |
|                         [ Halten: PAKT SCHLIESSEN  Enter ]                           |
+--------------------------------------------------------------------------------------+
```

### 11.4 Bedienung und Zustände

| Aspekt | Regel |
|---|---|
| Auswahl | 1–3 (Warlock 1–4) oder Pfeile; Fokus startet auf **Widerstehen** (sichere Option, P7) |
| Bestätigen | Pakt: **Halten** (6.4). Widerstehen: einfacher Druck |
| Esc | öffnet das Pausenmenü; der Altar bleibt danach offen. Es gibt keinen „Später“-Knopf: Der Dialog endet nur durch Pakt oder Widerstehen (entschieden – siehe DECISIONS UI O15) |
| Vergleich halten | zeigt für jede Karte alle Attributänderungen in Zahlen und die Wechselwirkung mit vorhandenen Pakten |
| Nach der Wahl | Pakt: Karte zerbricht, tiefer Akkord (Audio), Pegel füllt sich sichtbar, Sockel in `hud.corruption_boons` füllt sich. Widerstehen: warmes Licht, Heilung sichtbar am Lebensbalken |
| Zustand „Slot-Limit“ | kann nicht auftreten (Kanon: keine Altäre bei 5 Pakten) |
| Zustand „Erster Altar“ | Erklärung vor dem Angebot |
| Fehler | Daten fehlen → Karte nicht wählbar, Hinweis; Widerstehen bleibt immer möglich |

---

## 12. Einstellungen, Barrierefreiheit und Tastenbelegung

Alle Einstellungen werden **sofort** wirksam und **sofort** gespeichert (Skill `game-accessibility`). Schlüssel sind englisch (`snake_case`), Speicherung getrennt vom Spielfortschritt (Annahme A-Prog-3). Einstellungen, die die Spiellogik betreffen, tragen die **Kanon-IDs aus `GAME_DESIGN.md` 2.3** (K2 angenommen, Kennzeichnung „Kanon“). Die Spalte „MS“ nennt den Milestone, ab dem die Option vorhanden sein muss.

**Hinweis M1 → M2:** Die M1-Einstellungen (`src/shared/state/settings.ts`) nutzen eine verschachtelte Teilmenge in camelCase (`audio.masterVolume`, `display.showFps`, `accessibility.reduceScreenShake`). In M2 werden sie auf die Schlüssel dieses Abschnitts abgebildet (Migration alter Werte, `reduceScreenShake` → `screen_shake` 0 %/Standard). Zuständig für Typ und Migration: software-architect; die UI zeigt nur die Schlüssel dieses Abschnitts.

### 12.1 Spiel

| Schlüssel | Option | Werte | Standard | MS |
|---|---|---|---|---|
| `language` | Sprache | Deutsch; Englisch später (DECISIONS Q11). Die Option ist sichtbar, sobald eine zweite Sprache existiert | Deutsch | nach v1 |
| `facing_mode` (Kanon) | Blickrichtung | Maus (`cursor`) · Bewegungsrichtung (`movement`) (Kanon 2.3) | Maus | M2 |
| `auto_aim` (Kanon) | Auto-Zielen für `cursor`-Waffen | an/aus (Kanon 2.3) | aus | M2 |
| `auto_pause_on_blur` (Kanon) | Pause bei Fokusverlust | an/aus (Kanon 2.4) | an | M2 |
| `show_lore_cards` | Lore-Tafeln zeigen | an/aus | an | M2 |
| `damage_numbers` | Schadenszahlen | an · reduziert (nur Krit und große Treffer) · aus – bleibt **dreistufig**; ein gespeicherter Wahrheitswert aus dem bisherigen Code wird migriert (an → an, aus → aus) | **an** (entschieden – siehe DECISIONS Z4) | M2 |
| `boss_health_numbers` | Bosslebenszahl | an/aus | aus | M2 |
| `achievement_toasts_in_run` | Achievements im Run anzeigen | an/aus | aus (DECISIONS UI O5) | nach v1 |
| `show_fps` | FPS anzeigen | an/aus | aus | M1 (vorhanden) |
| `quick_restart_confirm` | Nachfrage bei „Erneut aufbrechen“ | an/aus | aus | M2 |
| – | Fortschritt löschen | Aktion (8.15) | – | M3 |

Eine Option **„Spieltempo“** gibt es in v1 **nicht** (entschieden – siehe DECISIONS Q22); nach Playtests wird sie neu geprüft. Die Architektur sieht dafür einen globalen Zeitfaktor vor (Annahme A-Arch-5).

### 12.2 Grafik und HUD

| Schlüssel | Option | Werte | Standard | MS |
|---|---|---|---|---|
| `fullscreen` | Vollbild | an/aus | aus | M2 |
| `scale_mode` | Bildskalierung | scharf (ganzzahlig, dunkler Rand) · Bildschirm füllen (DECISIONS ART A3) | scharf | M2 |
| `render_quality` | Darstellungsqualität | **Automatisch · 1× · 2× · 3× · 4×** – Obergrenze für den Bildpuffer-Faktor `k` (`TECHNICAL_ARCHITECTURE.md` 17.1, DECISIONS PERF O7). Automatisch = k ≤ 4; eine Zahl deckelt k niedriger. Der Rest wird ganzzahlig vergrößert, die Sichtfläche 1920 × 1080 u ändert sich nie. Hinweistext: „Niedriger = schneller, Licht und Effekte gröber.“ | **Automatisch** | M2 |
| `particle_density` | Partikeldichte | niedrig · mittel · hoch | hoch | M2 |
| `screen_shake` | Bildschirmwackeln | 0–100 % | **70 %** (DECISIONS COMBAT C7, Playtest) | M2 |
| `hud_scale` | HUD-Skalierung | 80–150 % | 100 % | M2 |
| `ui_text_scale` | Textgröße in Menüs | 90–150 % | 100 % | M2 |
| `hud_opacity` | HUD-Deckkraft | 50–100 % | 100 % | M2 |
| `hud_density` | HUD-Dichte | voll · kompakt · minimal | voll | M2 |
| `hud_align_16_9` | HUD auf 16:9 ausrichten (Ultrawide) | an/aus | an | M2 |
| `blood_display` (Kanon) | Blutdarstellung | **stilisiert · aus** („Blut aus“ ersetzt Blut durch schwarzes Ichor; Mechaniken wie Blutlachen bleiben sichtbar) – entschieden, siehe DECISIONS Q10, ART K4 | stilisiert | M2 |

### 12.3 Audio

| Schlüssel | Option | Werte | Standard | MS |
|---|---|---|---|---|
| `volume_master`, `volume_music`, `volume_sfx`, `volume_ui`, `volume_ambience` | Lautstärken | 0–100 % | 80/70/80/70/70 % | M2 (Master/Musik/Effekte aus M1 vorhanden) |
| `mute` | Stumm | an/aus; Taste **M** schaltet im Run und in Menüs um (entschieden – siehe DECISIONS Z5); Zustand als kleines Symbol oben rechts im HUD (`hud.meta_counters`) | aus | M2 |
| `audio_in_background` | Ton im Hintergrund | an/aus (aus = Tab nicht sichtbar → alles stumm; ersetzt den früheren Schlüssel `mute_on_focus_loss`, Name aus `AUDIO_DESIGN.md`) | aus | M2 |

Weitere Audio-Optionen (`audio_mono`, `audio_highlight_alerts`, `audio_reduce_corruption_layers`, `audio_reduce_dynamics`, `audio_dash_ready_cue`, `sound_captions`) definiert `AUDIO_DESIGN.md`; die UI stellt sie im Reiter „Audio“ bzw. „Barrierefreiheit“ dar. (Kanäle und Klangschichten: `AUDIO_DESIGN.md`. Musik und Klänge werden per Code erzeugt, DECISIONS Q16 – für die UI ohne Unterschied.)

### 12.4 Barrierefreiheit

| Schlüssel | Option | Wirkung | Standard | MS |
|---|---|---|---|---|
| `flash_reduction` | Blitz- und Flackereffekte reduzieren | Blitze gedämpft, keine Vollbildblitze, alles ≤ 3 Hz (gilt immer als Obergrenze; Option dämpft zusätzlich) | aus | M2 |
| `hit_stop` | Treffer-Stopp bei Elite- und Bosstod | an/aus (40 ms Einfrieren; DECISIONS COMBAT C5 „abschaltbar“) | an | M2 |
| `reduced_motion` | Reduzierte Bewegung (UI) | keine Kartenflüge, Zählanimationen, Schüttler; nur Überblendungen; Systemeinstellung `prefers-reduced-motion` setzt den Standard | System | M2 |
| `colorblind_mode` | Farbsehschwäche | aus · Protanopie · Deuteranopie · Tritanopie (alternative Token-Sätze vom Art Director; Formen/Muster bleiben ohnehin) | aus | M3 |
| `danger_color_variant` | Warnfarbe für Gefahren | Standard (`signal_red`) · **Magenta-Weiß** (DECISIONS ART A8, MAGIC M6) | Standard | M2 |
| `high_contrast_outlines` (Kanon) | Umrisse mit hohem Kontrast | Gegnerumrisse unter Abyss Gaze und Nebel in hohem Kontrast (`CORRUPTION_SYSTEM.md` 12.9) | aus | M2 (Nebel R1) |
| `corruption_vfx_reduced` (Kanon) | Verderbnis-Bildeffekte reduzieren | Vignette, Verzerrung, Farbverschiebung −50 %, Mechanik bleibt | aus | M3 |
| `madness_no_mirror` (Kanon) | Wahnsinn ohne Spiegelung | statt gespiegelter Steuerung gilt die alternative Konsequenz **„Bleierne Glieder“**: −35 % Bewegungstempo **und** Ausweichen in den ersten 3 s der 4-s-Wahnphase gesperrt (entschieden – siehe DECISIONS Q12; `CORRUPTION_SYSTEM.md` 6.3.1). Die Erklärung im Einstellungsmenü liest den Text aus den Paktdaten | aus | M3 |
| `visual_sound_cues` | Visuelle Tonhinweise | wichtige Töne (Abgrundbote, Bossangriff außerhalb, Elite, Altar, Madness, Herzschlag) erscheinen als Symbol mit Richtung am Bildrand | aus | M3 |
| `build_overview_mode` | Build-Übersicht | halten · umschalten | halten | M2 |
| `confirm_mode` | Bestätigung unumkehrbarer Wahl | halten · zweimal drücken (6.4) | halten | M2 |
| `hold_confirm_duration` | Haltedauer | 0,3–1,5 s | 0,6 s | M2 |
| `dialog_input_lock` | Eingabesperre in Run-Dialogen | 0–1,0 s | 0,4 s | M2 |
| `cursor_style` | Mauszeiger | Standard · groß · hoher Kontrast | Standard | M3 |
| `font_readable` | Gut lesbare Schrift | ersetzt die Zierschrift `font.display` auch in Überschriften, Namen und Schaltflächen durch `font.body` | aus | M2 |

**Grundsätze:**
- Regeltexte stehen immer in `font.body`; Zierschrift (`font.display`) nur für Überschriften und Namen.
- Text mindestens 16 dp in Menüs und 14 dp im HUD bei 100 % (bei 1280 × 720 nie unter 12 echte Pixel).
- Kontrast ≥ 4,5 : 1 für Text, ≥ 3 : 1 für Symbole und Balkenränder.
- Alle interaktiven Elemente haben zugängliche Namen (semantisches HTML, `aria-label` für Symbolschaltflächen); Dialoge nutzen `role="dialog"` mit Fokusfalle; Live-Region für Banner-Text ist optional abschaltbar, damit Screenreader im Kampf nicht überlastet werden.
- Spieltempo-Option: **keine in v1** (entschieden – siehe DECISIONS Q22); nach Playtests neu prüfen. Viele Hürden decken `madness_no_mirror`, `danger_color_variant`, `screen_shake` und `corruption_vfx_reduced` ab.

### 12.5 Tastenbelegung (Reiter „Steuerung“)

| Aktion | ID | Primär (Standard) | Sekundär (Standard) |
|---|---|---|---|
| Bewegen | `move` | W A S D | Pfeiltasten |
| Ausweichen (1 Ladung, 3 s, DECISIONS Q6) | `dash` | Leertaste | – |
| Klassenfähigkeit | `class_ability` | rechte Maustaste | – |
| Ultimate | `ultimate` | Q | – |
| Build-Übersicht | `build_overview` | Tab | – |
| Pause / Menü | `pause` | Esc | P |
| Interagieren | `interact` | E | – |
| Stumm schalten | `mute` | **M** (DECISIONS Z5) | – |
| Bestätigen (Menü) | `ui_confirm` (Kanon 2.3) | Enter | Leertaste |
| Zurück (Menü) | `ui_back` (Kanon 2.3) | Esc | Rücktaste |
| Reiter zurück / vor (Menü) | `ui_tab_prev` / `ui_tab_next` (Kanon 2.3) | Q / E | – |
| Neu würfeln (Dialog) | `reroll` (Kanon 2.3) | R | – |
| Verbannen (Dialog) | `banish` (Kanon 2.3) | B | – |
| Überspringen (Dialog) | `skip` (Kanon 2.3) | X | – |
| Vergleichen (Dialog) | `ui_compare` (Kanon 2.3) | Umschalt | – |

Die Menü-Aktionen (`ui_*`) und Kampfaktionen liegen in getrennten Kontexten: Q/E sind im Run Ultimate und Interagieren, in Menüs Reiterwechsel. Konfliktprüfung beim Neubelegen gilt je Kontext; `mute` gilt in beiden Kontexten und wird gegen beide geprüft. `mute` ist eine Kanon-ergänzende Aktions-ID – Meldung an den Game Designer für Kanon 2.3 (Aktions-ID, keine Spiellogik).

**Ablauf beim Neubelegen:**
1. Aktion fokussieren, Enter → Feld zeigt „Taste drücken … (Esc bricht ab)“.
2. Tastatur-, Maus- (außer linker Maustaste für Menüs) oder Mausradeingabe wird übernommen.
3. **Konflikt:** „F ist bereits ‹Aktion› zugewiesen. [Tauschen] [Abbrechen]“.
4. **Nicht belegbar:** Browser-reservierte Kombinationen (z. B. Strg+W, F5, F11 in manchen Browsern) mit Hinweis „Vom Browser reserviert“.
5. Esc bleibt immer zusätzlich Pause, auch wenn `pause` umbelegt wurde (Notausgang).
6. „Aktion zurücksetzen“ und „Alle zurücksetzen“ (Bestätigung).
7. **Bewegungsgruppe:** W A S D kann nur als Gruppe oder einzeln je Richtung belegt werden; die Anzeige zeigt die Belegung als Kreuz.
8. Gamepad-Belegung [nach v1] (DECISIONS Z3) als eigener Unterreiter mit dem Schema aus Kanon 2.3. In v1 zeigt der Gerätewähler nur „Tastatur & Maus“.

```
+------------------------------------------------------------------------------+
| [ Spiel ] [ STEUERUNG ] [ Grafik ] [ Audio ] [ Barrierefreiheit ]            |
|  Gerät: < Tastatur & Maus >                                                  |
|  AKTION               PRIMÄR            SEKUNDÄR                             |
|  Bewegen              [ W A S D ]       [ Pfeile ]                            |
|> Ausweichen           [ Leertaste ]     [  --  ]          <- fokussiert       |
|  Klassenfähigkeit     [ Rechtsklick ]   [  --  ]                              |
|  Ultimate             [ Q ]             [  --  ]                              |
|  ...                                                                         |
|  [ Alle zurücksetzen ]                       Enter: neu belegen  Entf: leeren |
+------------------------------------------------------------------------------+
```

---

## 13. Responsive-Regeln

### 13.1 Zielauflösungen

| Auflösung | Rolle |
|---|---|
| 1920 × 1080 | **Referenz** (Design-Raster, 1 dp = 1 px) |
| 1280 × 720 | **Minimum** (Kanon 2.2); nichts abgeschnitten, nichts überlappt |
| 1366 × 768, 1536 × 864 | typische Laptops (inkl. 125 % Windows-Skalierung) |
| 2560 × 1440 | groß, hohe Pixeldichte |
| 3440 × 1440 (21:9) | Ultrawide |
| Browserfenster ohne Vollbild | nutzbare Höhe bei 1280 × 720-Bildschirmen etwa 600–650 px: Menüs bleiben bedienbar (Scrollen erlaubt), HUD skaliert auf min. 0,8 |

### 13.2 Skalierung

- Das HUD richtet sich an der **sichtbaren Canvas-Fläche** aus, nicht am Fenster (Skill `responsive-ui`). Eine Messung (`ResizeObserver`) setzt CSS-Variablen für Position und Größe der Canvas-Fläche.
- **Grundeinheit:** `--ui-unit = (Canvas-Höhe / 1080) × hud_scale` (bzw. `ui_text_scale` für Menüs), begrenzt auf 0,7–2,0. Alle Maße in dp werden mit `--ui-unit` multipliziert (`calc()`, `rem`-basiert). Keine festen Pixel für Layout.
- Schriftgrößen haben eine **Untergrenze** von 12 echten Pixeln; wird sie erreicht, schalten Menüs in eine einspaltige oder scrollbare Anordnung statt weiter zu verkleinern.
- Menüs: Inhalt höchstens 1600 dp breit, zentriert; Hintergrund füllt die ganze Fläche.
- Bei Fenster-Größenänderung oder Vollbildwechsel ändert sich nur das Layout, nie der Spielzustand; ein laufender Run wird **nicht** pausiert, außer der Fokus geht verloren.

### 13.3 Safe Areas und Seitenverhältnisse

- Sicherheitsrand: 2,5 % der Canvas-Höhe an allen Seiten (min. 16 px, max. 48 px).
- **Ultrawide:** Bei `hud_align_16_9` = an liegen alle HUD-Elemente in einem zentrierten 16:9-Bereich; Richtungspfeile nutzen trotzdem den echten Bildrand. Die sichtbare Spielwelt ist **fest 1920 × 1080 u** für alle Auflösungen und Formate (Kanon 8.1, DR C05); kein Format sieht mehr. Bei Formaten ≠ 16:9 und bei ganzzahliger Skalierung (`scale_mode` „scharf“, DECISIONS ART A3) entsteht ein dunkler Rand um die Canvas-Fläche. HUD-Elemente liegen immer **innerhalb** der Canvas-Fläche, Richtungspfeile am Rand der Canvas-Fläche (nicht im dunklen Rand).
- **Schmaler als 16:9** (z. B. 16:10): Das untere Band wächst, die Kampfzone bleibt bei 50 % × 60 %.
- Unter 960 × 540 nutzbarer Fläche: Hinweis-Overlay „Fenster vergrößern“ (8.21).

### 13.4 Prüfungen pro Auflösung

- Level-up mit 4 Karten passt bei 1280 × 720 ohne Scrollen (Kartenbreite skaliert auf min. 260 echte px, Text bricht um, Effektzeilen max. 4).
- Altar im Höchstfall (Warlock: 3 Paktkarten + Widerstehen = 4 Karten) passt bei 1280 × 720; der Flavor-Text darf auf 1 Zeile kürzen (Auslassungspunkte, voller Text im Tooltip).
- Kein Text ist bei 1280 × 720 und 100 % abgeschnitten; bei 150 % Textgröße dürfen Menüs scrollen, das HUD nicht.
- Pixeldichte: Symbole als Vektorgrafik; Rahmen-Grafiken in 1×/2× (Art Director); Text nie in den Canvas gerendert.
- Pixel-Art (DECISIONS Q4, Art-Raster 640 × 360): Die Spielwelt ist Pixel-Art, die React-UI bleibt **vektorbasiert** mit Text in HTML. Pixel-Art-Elemente in der UI (Porträts, Klassenvorschau, Symbole im Pixel-Stil) werden nur ganzzahlig skaliert (`image-rendering: pixelated`), damit sie zur Welt passen.

---

## 14. Feedback und Animation

### 14.1 Interaktionsfeedback

| Ereignis | Visuell | Ton (Schlüssel als Platzhalter, `AUDIO_DESIGN.md`) | Dauer |
|---|---|---|---|
| Fokus / Hover | Fokusrahmen, +2 % Größe, leichtes Aufhellen | `ui.focus` (leise, gedrosselt auf max. 10/s) | `motion.fast` |
| Bestätigen | kurzer Lichtimpuls von der Mitte des Elements | `ui.confirm` | `motion.base` |
| Zurück | Element gleitet zurück | `ui.back` | `motion.fast` |
| Nicht erlaubt | Schütteln 2 × 4 dp (reduziert: Rahmen blinkt einmal) | `ui.denied` | `motion.base` |
| Halten | Füllring | `ui.hold_loop`, bei Abschluss `ui.hold_complete` | Haltedauer |
| Reiterwechsel | Inhalt überblendet seitlich | `ui.tab` | `motion.base` |
| Kauf erfolgreich | Licht fließt in den Knoten bzw. die Ader | `ui.purchase` | `motion.slow` |
| Level-up öffnet | Bild hellt kurz auf (nicht blitzend), Karten steigen gestaffelt auf (80 ms Versatz) | `run.level_up` | 0,4 s (= Eingabesperre) |
| Upgrade gewählt | gewählte Karte fliegt zum Ziel-Slot im HUD, andere verblassen | `run.upgrade_pick` | `motion.slow` |
| Pakt geschlossen | Karte zerbricht, Pegel füllt sich | `corruption.pact` | 0,6 s |
| Widerstehen | warmes Leuchten, Heilung am Lebensbalken | `corruption.resist` | `motion.slow` |
| Treffer am Spieler | Lebensbalken: weißer Blitz + Nachlaufsegment | (Phaser-Ton) | `motion.fast` + 0,4 s Nachlauf |

### 14.2 Regeln

- UI-Animationen dauern höchstens 0,4 s (Ausnahmen: Zählanimation im Ergebnis ≤ 1,5 s, Kronen-Sequenz) und sind überspringbar.
- Dialoge im Run: Nach dem Bestätigen läuft das Spiel **sofort** weiter; Rückflug-Animationen laufen parallel zum Spiel und blockieren keine Eingabe.
- `reduced_motion` bzw. `prefers-reduced-motion`: Bewegung → Überblendung, keine Schüttler, keine Partikel in Menüs.
- Kein Element blinkt schneller als 3 Hz; Warnpulse ≤ 2 Hz.
- UI-Töne liegen unter Warntönen von Gegnern (`CORRUPTION_SYSTEM.md` 10.4, Prioritäten: `AUDIO_DESIGN.md`).

---

## 15. Texte und Lokalisierung

### 15.1 Schlüssel

- **Deutsch zuerst, Englisch später** (entschieden – siehe DECISIONS Q11). Ab M2 liegen **alle** Texte als Schlüssel vor, auch wenn es nur die deutsche Textdatei gibt; eine spätere englische Fassung braucht keine Code-Änderung.
- Alle UI-Texte liegen in Textdateien je Sprache, nie im JSX (Skill `react-development`).
- Schlüsselschema: `ui.<bereich>.<element>[.<variante>]`, z. B. `ui.main_menu.embark`, `ui.altar.resist.heal`, `ui.hud.banner.herald_incoming`.
- Spielinhalte nutzen die Schlüssel der Daten (`name_key`, `description_key`, `flavor_key`, `CORRUPTION_SYSTEM.md` 13). Die UI erfindet keine eigenen Namen für Spielinhalte.

### 15.2 Formatierung

- Platzhalter benannt: `"Heilt {percent} max. Leben (+{amount} Leben)"`. Keine Verkettung von Satzteilen im Code.
- Mehrzahl über Pluralregeln der Sprache (`Intl.PluralRules`), z. B. „1 Ladung“ / „2 Ladungen“.
- Zahlen, Prozent und Zeit über `Intl.NumberFormat` mit der gewählten Sprache; Zeiten als `m:ss`.
- Prozentwerte kommen als Dezimalzahl (Kanon 8.1: 0,15) und werden erst in der Anzeige umgerechnet.
- Tastennamen kommen aus der aktuellen Belegung (6.1), nie fest im Text („Drücke {key_interact}“).

### 15.3 Platz und Schrift

- **Textausdehnung:** Layouts vertragen +35 % Länge gegenüber der deutschen Fassung (Englisch ist meist kürzer, andere Sprachen länger). Schaltflächen wachsen mit, Karten brechen um.
- Kürzungen nur mit Auslassungspunkten und vollständigem Text im Tooltip.
- Kein Text in Grafiken.
- Schriften (Art Director) müssen Deutsch vollständig abdecken (ä, ö, ü, ß, „ “, –, −, ×, →) und erweiterbar sein. Cinzel, Alegreya Sans und Alegreya (SIL OFL, selbst gehostet, Lizenzdatei beigelegt) sind zulässig (DECISIONS 5.1 ART A6). Cinzel ist eine Versalschrift (Kleinbuchstaben als Kapitälchen) – Fließtext und Regeltexte daher nie in `font.display`.
- Verderbnis-Verbesserungen: englischer Hauptname mit deutschem Untertitel; in der englischen Fassung entfällt der Untertitel (DECISIONS Q17c). Vorschlag an den game-designer (Datenmodell `CORRUPTION_SYSTEM.md` 13): Der Untertitel ist ein eigener Schlüssel (`subtitle_key`), damit er sprachabhängig leer bleiben kann (K9).
- Richtung rechts-nach-links wird nicht geplant.

### 15.4 Glossar-Pflicht

Ein UI-Glossar (Deutsch ↔ ID) wird aus dem Kanon abgeleitet und in der Textdatei gepflegt. Neue Anzeigenamen für Kanon-Begriffe nur über den Game Designer.

---

## 16. Abnahmekriterien

Für QA und die eigene Umsetzung:
- Alle Menüs und Dialoge sind vollständig ohne Maus bedienbar; der Fokus ist immer sichtbar.
- Erster Run in höchstens 2 Klicks nach dem Titel; normaler Run in höchstens 3 Klicks vom Hauptmenü; Wiederholung in 1 Klick.
- Keine Eingabe, die beim Öffnen eines Run-Dialogs gedrückt war, löst eine Wahl aus (Test mit gehaltener Leertaste, W A S D, rechter Maustaste).
- HUD rendert höchstens 10-mal pro Sekunde (React Profiler), Abklingzeiten laufen per CSS.
- In der Kampfzone liegt kein HUD-Element (Screenshot-Prüfung bei 1280 × 720, 1920 × 1080, 3440 × 1440).
- Kein Text abgeschnitten bei 1280 × 720 (100 %).
- Textkontrast ≥ 4,5 : 1 (automatisierte Prüfung der Token-Paare).
- Seltenheit, Verderbnisstufe und Warnungen sind in Graustufen und unter simulierter Protanopie, Deuteranopie und Tritanopie unterscheidbar.
- Jeder aktive Verderbnis-Nachteil hat ein HUD-Element.
- Altar: alle Zahlen, neuer Pegel, neue Stufe und Meta-Multiplikator sind vor der Wahl sichtbar; Fokus startet auf „Widerstehen“.
- Einstellungen wirken sofort und überstehen ein Neuladen.
- Spezialisierungsdialog erscheint in **jedem** Run bei Level 15 vor der Level-up-Auswahl; gesperrte Spezialisierungen erscheinen als Umriss mit Bedingung und sind nicht bestätigbar (8.11).
- Ausweichsymbol zeigt Ladung und Abklingzeit (3 s) korrekt, auch über Pause hinweg (9.5.4).
- Alle Spielerzustände (`player_state`) erscheinen über dieselbe Komponente am richtigen Anker (9.5.5).
- Taste M schaltet den Ton stumm und wieder an, im Run und in Menüs; der Zustand ist sichtbar.
- Keine Waffenkarte zeigt eine Seltenheit (DECISIONS Q14).
- Funkenbaum [M3]: Zurücksetzen erstattet sichtbar 100 %; abgeschaltete Stufen sind in Baum- und Listenansicht ohne Farbe erkennbar.

---

## 17. Annahmen über andere Systeme

| # | System / Dokument | Annahme |
|---|---|---|
| A-Art-1 | `ART_DIRECTION.md` | Liefert alle Token aus 5.1 als CSS-Variablen, einschließlich Farbsehschwäche-Varianten und alternativer Warnfarben. `color.danger` wird ausschließlich für gegnerische Bedrohungen verwendet. **Stand:** `color.danger` = `signal_red` exklusiv (Kanon 1.3, ART K2, DECISIONS MAGIC M6); Alternative Magenta-Weiß (DECISIONS ART A8); Token-Besitz ab M2 beim art-director (DECISIONS TA T1). |
| A-Art-2 | `ART_DIRECTION.md` | Liefert den Symbolsatz (5.2) als Vektorgrafik, Rahmenarten (`frame.ornate`, `frame.jagged`), Seltenheitskerben, Muster der Verderbnisstufen, Pfadsymbole; Schriften mit Tabellenziffern und vollständiger deutscher Zeichenabdeckung. **Stand:** Grafiken entstehen per Code (DECISIONS Q1, Q4); Schriften Cinzel/Alegreya (OFL) zulässig (DECISIONS 5.1 ART A6); Logo-Wortmarke auf Cinzel-Basis, Fraktur nur als Akzent (DECISIONS Q17d). |
| A-Arch-1 | `TECHNICAL_ARCHITECTURE.md` | Event-Bus mit (a) gedrosseltem HUD-Schnappschuss ≤ 10 Hz (Leben, Max-Leben, gesperrtes Max, Pfadressource, Funke, XP, Bossleben, Stagger, temporäre Verderbnis, Winkel der Richtungsziele), (b) Einzelereignissen (Level, Slots, Stufen, Relikte, Pakte, Spezialisierung, Verderbnispegel und -stufe, Statuseffekte mit Dauer, Abklingzeit-Start mit Dauer, Banner-Ereignisse, Boss erscheint/Phase/Mitternacht, Run-Ende), (c) Dialog-Ereignissen mit vollständigen Anzeigedaten. |
| A-Arch-2 | `TECHNICAL_ARCHITECTURE.md` | UI-Befehle an das Spiel: Pause/Fortsetzen, Upgrade wählen, Neu würfeln, Verbannen, Überspringen, Spezialisierung wählen, Pakt schließen, Widerstehen, Run aufgeben, Einstellungen geändert. Das Spiel bestätigt jeden Befehl; die UI zeigt erst nach Bestätigung das Ergebnis. |
| A-Arch-3 | `TECHNICAL_ARCHITECTURE.md` | Die Pause wird von der Spiellogik verwaltet; die UI fordert sie an und erhält den Zustand zurück. Fokusverlust des Fensters wird an beide Seiten gemeldet. **Stand:** in M1 umgesetzt (Pause, Fokusverlust). |
| A-Arch-4 | `TECHNICAL_ARCHITECTURE.md`, Kanon 8.7 | **Neu (M2):** Ein einheitliches Ereignis für Spielerzustände (`player_state`): ID, Unterart (`buff` \| `counter`), Quelle (Pfadressource, Pakt-ID, Klasse, sonstige), Wert, optional Maximum, Start und Dauer, Warnzustand. Außerdem Ausweichladungen (aktuell / max) und Abklingzeit-Start für `dash`; Taktereignis (Tempo, Phasenstart) für R5/`silent_choir` [nach v1]. |
| A-Arch-5 | `TECHNICAL_ARCHITECTURE.md` | Die Spielzeit läuft über **eine zentrale Zeitquelle** mit globalem Zeitfaktor (DECISIONS Q22). Die UI nutzt ihn nicht in v1, CSS-Animationen (Abklingzeiten) müssen aber einen geänderten Faktor über neu gemeldete Dauer übernehmen können. |
| A-Prog-1 | `PROGRESSION_SYSTEM.md` | Angebote (Level-up, Truhe) enthalten fertig berechnete Vorher-/Nachher-Werte, Obergrenzen-Hinweise, Slot-Folge, Evolutionspartner, übereinstimmende Tags. Die UI rechnet nichts. |
| A-Prog-2 | `PROGRESSION_SYSTEM.md` | Funkenbaum-Daten enthalten Knoten, Kanten, Stufen, Kosten, Wirkung je Stufe und eine Layout-Position (oder Reihenfolge), damit das Geflecht stabil dargestellt wird. **Ergänzt:** Der Speicherstand führt je Knoten gekaufte **und** aktive Stufe; Zurücksetzen und Abschalten sind Befehle an die Logik (DECISIONS Q19d, `PROGRESSION_SYSTEM.md` 5.2). |
| A-Prog-3 | `PROGRESSION_SYSTEM.md` | Der Speicherstand enthält „gesehen“-Markierungen für „NEU“-Abzeichen, Bestzeiten je Region, letzte Kombination für „Erneut aufbrechen“, Kodex-Entdeckungen, Achievements mit Fortschritt und Verborgen-Kennzeichen. Einstellungen werden getrennt gespeichert. Es gibt eine Sicherungskopie für den Fall „Spielstand beschädigt“. |
| A-Prog-4 | `PROGRESSION_SYSTEM.md` | Das Run-Ende liefert die Belohnungsrechnung in Teilwerten (gesammelt, Siegbonus, Multiplikator, Funkenkerne mit Bonus, Krone, Freischaltungen, nächstes nahes Ziel). |
| A-Class-1 | `CLASS_SYSTEM.md` | Klassendaten enthalten Anzeigedaten für die Vorschau: Rollensatz, Attributabweichungen, Startwaffe, Klassenfähigkeit (Kosten, Abklingzeit), Ultimate, Merkmal, Schulen, Spezialisierungen mit „verändert“-Texten, Vorschau-Asset. **Ergänzt:** Feld `complexity` 1–3 (K8 angenommen); Startwaffe als reguläre Waffen-ID (DR C01); je Spezialisierung Freischaltbedingung bzw. Kosten für die Umriss-Darstellung (8.11); Klassenzähler als `player_state` `counter`. |
| A-Magic-1 | `MAGIC_SYSTEM.md` | Zauber und Klassen kennzeichnen, welche Schulressourcen (`souls`, `corpses`, Lebenskosten) im HUD gezeigt werden müssen; das Spiel meldet „Zauber wartet auf Mana“ je Slot. **Stand:** automatische Arcane-Zauber verbrauchen Mana (DECISIONS Q5), Union ohne Mana (DR C03); MVP-Zauber laut MAGIC M8 (DECISIONS Q21c). |
| A-Enemy-1 | `ENEMY_BOSS_DESIGN.md` | Bosse und Regionswächter haben Anzeigenamen, Untertitel, Phasenanzahl, Phasenschwellen und (falls vorhanden) Stagger-Werte; Regionsereignisse haben Name und Ein-Zeilen-Beschreibung und werden mindestens 2 s vorher angekündigt. **Stand:** Stagger-Mechanik und Skala nach DR C06 (COMBAT/ENEMY); Regionsmechaniken und -ereignisse mit Kanon-IDs (Kanon 4.3). |
| A-Gameplay-1 | Phaser-Schicht | Phaser rendert Angriffsankündigungen, Elite-Lebensbalken, Schadenszahlen, Interaktionsmarker in der Welt und alle **flächigen** Vignetten (Wenig Leben, Verderbnis, Abyss Gaze) **unterhalb** der Ankündigungsebene. Phaser beachtet die Einstellungen `screen_shake`, `flash_reduction`, `particle_density`, `damage_numbers`, `high_contrast_outlines`, `corruption_vfx_reduced`, `blood_display`, `hit_stop`, `scale_mode`; die Spiellogik beachtet `facing_mode`, `auto_aim`, `madness_no_mirror`, `auto_pause_on_blur` (Kanon 2.3). |
| A-Gameplay-2 | Phaser-Schicht | Die Phaser-Skalierung stellt die sichtbare Canvas-Fläche als messbares Element bereit; Kamera folgt dem Spieler zentriert (Kampfzone ist damit um den Spieler). |
| A-Audio-1 | `AUDIO_DESIGN.md` | Vergibt die Schlüssel für UI-Töne (14.1) und markiert, welche Töne einen visuellen Tonhinweis brauchen (12.4). |
| A-Corr-1 | `CORRUPTION_SYSTEM.md` | Das Datenfeld `hud_elements` nennt Widget-Typen aus 9.5.3 (Stapel, Timer, Leiste, Countdown, Warnung). Der Altardialog erhält die Vorschau (neuer Pegel, Stufenwechsel, Meta-Multiplikator) fertig berechnet. **Ergänzt:** Paktdaten liefern für `madness` Text und Symbol der alternativen Konsequenz bei `madness_no_mirror` (DECISIONS Q12); Feld `anti_synergy_tags` (K7). |
| A-Perf-1 | Performance Engineer | Budget ≤ 1 ms Skriptzeit pro HUD-Takt wird gemeinsam gemessen und ggf. angepasst. |

---

## 18. Kanon-Änderungsvorschläge

Gemeldet an den Project Director zur Weitergabe an den Game Designer (Kanon 8.17). **Ergebnis K1–K8: alle angenommen** (DR 3.7; umgesetzt in Kanon 2.3, 2.4, 8.7, 10.2 – `GAME_DESIGN.md` 8.18-11 und 8.18-16 – bzw. als Auftrag an CORRUPTION und CLASS).

| # | Fundstelle | Problem | Vorschlag | Ergebnis |
|---|---|---|---|---|
| K1 | `GAME_DESIGN.md` 2.3 (Aktions-IDs) | Für Dialoge und Menüs fehlen belegbare Aktions-IDs; Kanon 2.3 verlangt „alle Tasten frei belegbar“. | Aktions-IDs ergänzen: `ui_confirm`, `ui_back`, `ui_tab_prev`, `ui_tab_next`, `ui_compare`; außerdem die vorhandenen IDs `reroll`, `banish`, `skip` (10.3) auch als Eingabeaktionen führen. Standardtasten siehe 12.5. | **angenommen** – Kanon 2.3 (8.18-16); 12.5 übernommen |
| K2 | `GAME_DESIGN.md` 2.3, `CORRUPTION_SYSTEM.md` 6.3 und 12.9 | Optionen, die die Spiellogik betreffen, haben keine IDs; UI, Phaser und Daten müssen denselben Schlüssel nutzen. | Einstellungs-IDs kanonisieren: `facing_mode` (`cursor` \| `movement`), `auto_aim`, `madness_no_mirror`, `corruption_vfx_reduced`, `high_contrast_outlines`, `blood_display`. | **angenommen** – Kanon 2.3 (8.18-16), dort zusätzlich `auto_pause_on_blur`; Abschnitt 12 übernommen |
| K3 | `GAME_DESIGN.md` 2.4 | Ungeklärt, ob die Build-Übersicht (Tab halten) pausiert. | Festlegen: Tab-Übersicht pausiert **nicht** (Mitte bleibt frei, 8.13); die vollständige, pausierte Ansicht liegt im Pausenmenü. Umschalt-Alternative als Barrierefreiheitsoption. | **angenommen** – Kanon 2.4 |
| K4 | `GAME_DESIGN.md` 3.5, 10.2 | Für die Sammlung aus Lore-Einträgen und Entdeckungen fehlt ein Begriff; der Funkenbaum (**Vorschlag**) hat keine ID. | Begriff **Kodex** (`codex`) für die Sammlung aufnehmen; ID für den Funkenbaum festlegen (Vorschlag `spark_tree`, Entscheidung mit `PROGRESSION_SYSTEM.md`). | **angenommen** – Kanon 10.2 (`codex`, `spark_tree`) |
| K5 | `GAME_DESIGN.md` 2.4 | Browser-Spiele verlieren den Fokus (Tabwechsel); ohne Regel läuft der Run weiter. | Regel ergänzen: Das Spiel pausiert automatisch bei Fokusverlust (abschaltbar). | **angenommen** – Kanon 2.4 (`auto_pause_on_blur`) |
| K6 | `GAME_DESIGN.md` 8.7 / `CORRUPTION_SYSTEM.md` 2 | Im Spieltext ist „Verderbnis-Verbesserung“ für Schaltflächen und HUD zu lang. | Kurzform **„Pakt“** als Anzeigebegriff für `corruption_boon` bestätigen (das Verderbnissystem nutzt das Wort bereits im Fließtext); ID bleibt unverändert. | **angenommen** – Kanon 8.7 (8.18-11) |
| K7 | `CORRUPTION_SYSTEM.md` 13 (Datenmodell) | Anti-Synergien stehen nur als Text; der Altar kann Konflikte nicht anzeigen. | Feld `anti_synergy_tags` ergänzen (keine Kanon-Änderung im engeren Sinn, Datenmodell des Game Designers). | **angenommen** – CORRUPTION 13 |
| K8 | `CLASS_SYSTEM.md` (Datenfelder) | Die Klassenvorschau soll Einsteigern einfache Klassen zeigen. | Feld `complexity` (1–3) in den Klassendaten (Entscheidung beim Class System Specialist). | **angenommen** – Auftrag an CLASS (DR 5) |
| K9 | `GAME_DESIGN.md` 2.3; `CORRUPTION_SYSTEM.md` 13 | **Neu (Korrekturrunde):** Die Stummschaltung mit M (DECISIONS Z5) braucht eine belegbare Aktions-ID; der Treffer-Stopp ist laut DECISIONS COMBAT C5 abschaltbar, hat aber keine Einstellungs-ID; der deutsche Untertitel der Verderbnisnamen muss sprachabhängig entfallen können (DECISIONS Q17c). | Aktions-ID `mute` (Standard M) in Kanon 2.3 aufnehmen; Einstellungs-ID `hit_stop` (an/aus) in die Liste der Einstellungs-IDs mit Wirkung auf die Spiellogik; Feld `subtitle_key` im Verderbnis-Datenmodell. | **angenommen** (Kanon 2.3 und 8.1, Abschlussrunde 2026-12-04) |

---

## 19. Offene Fragen

**Stand 2026-12-02:** Alle Fragen O1–O16 sind entschieden oder als technischer Punkt ohne Projektinhaber eingeordnet (DECISIONS Abschnitt 8, Zeile UI). Die Fragen bleiben zur Nachvollziehbarkeit stehen.

| # | Frage | Arbeitsstand (ursprünglich) | Entscheidung |
|---|---|---|---|
| O1 | Pausiert die Build-Übersicht (Tab) das Spiel? (K3) | nein; pausierte Vollansicht im Pausenmenü | **entschieden – siehe DECISIONS UI O1** (Standardentscheidung), Kanon 2.4 |
| O2 | Soll die Regionsauswahl entfallen, solange nur eine Region frei ist und keine Nachtgrade existieren? | ja (2-Klick-Ziel aus Kanon 3.5) | **entschieden – siehe DECISIONS UI O2** |
| O3 | Spezialisierung: Ist die Wahl Pflicht? Was passiert bei 0 freigeschalteten Spezialisierungen? Kommt sie vor oder statt der Level-up-Auswahl von Level 15? | Pflicht bei ≥ 1 frei; bei 0 kein Dialog; vor der Level-up-Auswahl | **entschieden – siehe DECISIONS Q8, 5.1 / DR C22:** Dialog **immer** bei Level 15 (0 kommt nicht vor, erste Spezialisierung mit der Klasse), A wählbar, B als Umriss mit Bedingung, Pflicht, vor der Level-up-Auswahl (8.11) |
| O4 | Werden Evolutionsrezepte vor der ersten Entdeckung angezeigt (Arsenal, Karten-Hinweis)? | nur nach Entdeckung; Hinweis „Evolutionspartner“ nur für bekannte Rezepte | **entschieden – siehe DECISIONS UI O4** |
| O5 | Achievements im Run einblenden? | nein, gesammelt auf dem Ergebnisbildschirm; Option zum Einschalten | **entschieden – siehe DECISIONS UI O5** |
| O6 | Boss-Namen und -Bilder vor der ersten Begegnung zeigen (Spoiler)? | Silhouette und „???“ bis zur ersten Begegnung | **entschieden – siehe DECISIONS UI O6** |
| O7 | Kann man Funkenbaum-Käufe zurücksetzen (Respec)? | nicht vorgesehen; Entscheidung bei `PROGRESSION_SYSTEM.md` | **entschieden – siehe DECISIONS Q19d / DR C22:** kostenlos zurücksetzbar (100 % Erstattung) und je Knoten abschaltbar (8.4, 8.15) |
| O8 | Mehrere Spielstände, Export/Import des Spielstands? | ein Spielstand; Export/Import nach MVP prüfen | **entschieden – siehe DECISIONS UI O8:** ein Spielstand; Export/Import nach v1 |
| O9 | Barrierefreiheitsoption „Spieltempo“ (z. B. 80 %)? Beeinflusst Balancing und Bestenlisten. | nicht vorgesehen; Entscheidung Game Designer und Projektinhaber | **entschieden – siehe DECISIONS Q22:** keine in v1; globaler Zeitfaktor in der Architektur (A-Arch-5) |
| O10 | Klassenvorschau als Phaser-Miniszene oder vorgerenderte Animation? | offen; technisch mit Software Architect und Art Director | **technisch, ohne Projektinhaber – siehe DECISIONS 6 (UI O10);** bis zur Klärung statisches Porträt (M2) |
| O11 | Schadenszahlen standardmäßig an, reduziert oder aus? | an; nach Playtests prüfen | **entschieden – siehe DECISIONS Z4:** standardmäßig an, abschaltbar |
| O12 | Sprachen zum Start (F13) und Schriftabdeckung | Deutsch; alle Texte als Schlüssel | **entschieden – siehe DECISIONS Q11:** Deutsch zuerst, Englisch später; alle Texte als Schlüssel |
| O13 | Zeitpunkt und Umfang der Gamepad-Unterstützung (Glyphen Xbox/PlayStation) | nach MVP; Navigation ist bereits mitgedacht | **entschieden – siehe DECISIONS Z3:** nach der ersten spielbaren Version |
| O14 | Soll die Lore-Tafel beim ersten Betreten einer Region den Run-Start blockieren? | ja, bis „Weiter“; abschaltbar | **entschieden – siehe DECISIONS UI O14** |
| O15 | Darf der Spieler den Altardialog ohne Entscheidung verlassen (und später zurückkehren, solange der Altar steht)? | nein: Pakt oder Widerstehen; Esc öffnet nur die Pause | **entschieden – siehe DECISIONS UI O15** |
| O16 | Frei verschiebbare HUD-Elemente? | nach MVP prüfen; zunächst feste Anordnung mit Dichte-, Skalierungs- und Deckkraftoptionen | **entschieden – siehe DECISIONS UI O16:** feste Anordnung; Verschieben nach v1 prüfen |

**Neue offene Punkte (ohne Projektinhaber):**
- K9 (Aktions-ID `mute`, Einstellungs-ID `hit_stop`, `subtitle_key`) – Game Designer.
- Ereignisformat für `player_state`, Ausweichladungen und Takt (A-Arch-4) – Software Architect.
- Abbildung der M1-Einstellungen auf die Schlüssel aus Abschnitt 12 (Migration) – Software Architect.

---

## Änderungsprotokoll

| Datum | Änderung | Grundlage |
|---|---|---|
| 2026-12-01 | Erster Entwurf (Abschnitte 1–19) | Auftrag ui-ux-designer |
| 2026-12-02 | Korrekturrunde: Status „Entscheidungen eingearbeitet“; neuer Abschnitt 1.1 (Umfang je Milestone mit Marken [M2]/[M3]/[nach v1] und Liste der M2-Umsetzung gegenüber M1) | DECISIONS Q21 |
| 2026-12-02 | Spezialisierungsdialog (8.11): immer bei Level 15, A wählbar, B als Umriss mit Freischaltbedingung, Pflicht, vor der Level-up-Auswahl; Reihenfolge in 10.1 als entschieden markiert; Wireframe angepasst | DECISIONS Q8, 5.1; DR C22 |
| 2026-12-02 | Funkenbaum (8.4): kostenloses Zurücksetzen (Taste Z, Bestätigung 8.15) und Abschalten je Knoten (aktive Stufe), neue Zustände; Käufe mit Lichtscherben ohne Halten (6.4, P7); Bestätigungsfall „Kauf mit Funkenkernen“ | DECISIONS Q19d; DR C22; PROGRESSION 5.2 |
| 2026-12-02 | HUD: neue Komponente `PlayerStateChip` und Abschnitt 9.5.5 (einheitliche Darstellung aller `player_state` mit Ankern); Taktanzeige 9.5.6 für R5/`silent_choir` [nach v1]; Ausweichen mit 1 Ladung und 3 s Abklingzeit (9.4, 9.5.4); Lebensleisten für Verbündete; Stagger-Leiste an DR C06; Takt-, Zustands- und Ladungsereignisse in 9.8 | DR 5 (HUD), Kanon 8.7, DR C06, C12, C24; DECISIONS Q6, CLASS O9, AUDIO AF11 |
| 2026-12-02 | Madness: alternative negative Konsequenz bei `madness_no_mirror` aus den Paktdaten (9.5.3, 11.2, 12.4) | DECISIONS Q12 |
| 2026-12-02 | Einstellungen (12): Spalte Milestone; Kanon-IDs (`auto_pause_on_blur` statt `pause_on_focus_loss`); `blood_display` „Blut aus“ = schwarzes Ichor; `damage_numbers` an; `screen_shake` Standard 70 %; neu `scale_mode`, `hit_stop`, `mute` (Taste M), `audio_in_background` (statt `mute_on_focus_loss`); Warnfarbe Magenta-Weiß; Spieltempo: keine in v1; Hinweis zur Migration der M1-Einstellungen | DECISIONS Q10, Q12, Q22, Z4, Z5, COMBAT C5, C7, ART A3, A8; Kanon 2.3 |
| 2026-12-02 | Tastenbelegung (12.5): `mute` (M), `ui_confirm`, `ui_back`, `ui_tab_prev`, `ui_tab_next` ergänzt; Gamepad nach v1 | DECISIONS Z3, Z5; K1 angenommen |
| 2026-12-02 | Karten und Arsenal: keine sichtbare Waffenseltenheit (5.2, 8.3, 10.2); Synergie über `synergy_tags`; Truhen-IDs; Pool-Verwaltung ab Run 2 | DECISIONS Q14, PROGRESSION P3; DR C09, C15, C17 |
| 2026-12-02 | Titel (8.1): Logo als eigene Wortmarke auf Cinzel-Basis, Fraktur nur als Akzent | DECISIONS Q17d |
| 2026-12-02 | Texte (4.2, 15): Deutsch zuerst, Englisch später, alle Texte als Schlüssel; englische Paktnamen mit deutschem Untertitel; Schriften OFL; Mitwirkende ohne Fremd-Assets | DECISIONS Q1, Q11, Q16, Q17c, 5.1 (ART A6) |
| 2026-12-02 | Responsive (9.1, 13): feste Sichtfläche 1920 × 1080 u, dunkler Rand bei ganzzahliger Skalierung, Pixel-Art-Elemente nur ganzzahlig skaliert; Altar-Radius in Welteinheiten (11.1) | Kanon 8.1, DR C05; DECISIONS Q4, ART A3 |
| 2026-12-02 | Verderbnis (11.1): Freischaltung nach erstem Run ≥ 5:00, 4 Altäre, keine Läuterung | DECISIONS Q18b, Q18c, CORRUPTION V5 |
| 2026-12-02 | Annahmen (17) mit Stand ergänzt; neu A-Arch-4 (Ereignis `player_state`, Ausweichladungen, Takt) und A-Arch-5 (globaler Zeitfaktor) | DECISIONS Q22; Kanon 8.7 |
| 2026-12-02 | Kanon-Vorschläge (18): K1–K8 als angenommen markiert; neuer Vorschlag K9 (`mute`, `hit_stop`, `subtitle_key`) | DR 3.7 |
| 2026-12-02 | Offene Fragen (19): O1–O16 als entschieden bzw. technisch markiert; Abnahmekriterien (16) ergänzt | DECISIONS Abschnitt 2, 4, 5, 6 |
| 2026-12-03 | Madness-Alternative „Bleierne Glieder“ (−35 % Tempo und Ausweichen 4 s gesperrt) in 9.5.3, 9.5.4, 9.5.5 und 12.4 übernommen (HUD-Text, gesperrte Dash-Anzeige, `madness_episode`); Waffen- und Fähigkeitskarten ohne Seltenheitsrahmen, neutraler Typrahmen (5.2, 10.2) | `CORRUPTION_SYSTEM.md` 6.3.1; `ART_DIRECTION.md` 8.2; DECISIONS Q12, Q14 |
| 2026-12-04 | Ausweichsperren auf höchstens 3 s angeglichen: Black Covenant 3 s (Heilsperre bleibt 4 s), „Bleierne Glieder“ 3 s innerhalb der 4-s-Wahnphase (9.5.3, 9.5.4, 12.4); K9 (`mute`, `hit_stop`, `subtitle_key`) als angenommen markiert | Abschlussrunde (project-director); COMBAT 12.4, CORRUPTION 6.3.1 |
| 2026-12-06 | 12.2: `render_quality` mit den Werten Automatisch · 1× · 2× · 3× · 4× (Deckel für k), Standard Automatisch (k ≤ 4); 12.1: `damage_numbers` bleibt dreistufig, Migration eines alten Wahrheitswerts | Umsetzung M2 (TA 17.1, `src/shared/state/settings.ts`), MILESTONE_2_PLAN Doku-Nachträge; DECISIONS PERF O7, Z4 |
