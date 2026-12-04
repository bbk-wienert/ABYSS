# Verderbnissystem

> Status: Entwurf – Entscheidungen eingearbeitet (2026-12-02), Abschlussrunde eingearbeitet (2026-12-04)

Macht hat einen Preis: riskante Verbesserungen mit Vor- und Nachteilen. Besitzer: **game-designer**.

Dieses Dokument baut auf dem Kanon in `GAME_DESIGN.md` (Abschnitt 8) auf. Begriffe, IDs, Schadensarten, Slots und Attribute stammen von dort. Alle Zahlen sind **Startwerte**, sofern nicht anders angegeben, und werden in den Datendateien gepflegt.

**Entscheidungen des Projektinhabers** (2026-12-02, `docs/DECISIONS.md`) sind eingearbeitet: Madness mit gespiegelter Steuerung und alternativer Konsequenz (Q12, Abschnitt 6.3.1), keine Läuterung (Q18 b), Freischaltung nach dem ersten Run ≥ 5:00 (Q18 c), englische Namen mit deutschem Untertitel (Q17 c), Run-Längen (Q18 a), Umfang der ersten spielbaren Version (Q21). Die offenen Fragen V1–V7 sind entschieden (Abschnitt 15).

---

## Inhalt

1. Grundprinzip
2. Begriffe und IDs
3. Verderbnispegel
4. Stufen und Schwellen
5. Erwerb: Freischaltung, Altäre, Angebote
6. Die Verderbnis-Verbesserungen
7. Verhältnis zur Verderbnismagie
8. Belohnungen für hohe Verderbnis
9. Sondergegner der Verderbnis
10. Visuelle und akustische Rückmeldung
11. Balancing-Regeln
12. Fairness-Regeln und Barrierefreiheit
13. Datenmodell (Felder)
14. Test- und Abnahmekriterien
15. Offene Fragen
16. Änderungsprotokoll

---

## 1. Grundprinzip

**In einem Satz:** An Verderbnis-Altären kann der Funkenträger Pakte mit dem Abgrund schließen, die ihn deutlich stärker machen, aber seinen Spielstil durch einen echten Nachteil verändern. Je mehr Pakte er schließt, desto stärker verändert sich auch die Welt um ihn herum.

**Warum macht das Spaß?** Verderbnis erzeugt die spannendsten Entscheidungen eines Runs: *„Nehme ich die Macht und spiele ab jetzt anders, oder bleibe ich rein und sicher?“* Sie belohnt Mut mit Stärke und Meta-Belohnung, bestraft Leichtsinn aber spürbar.

**Leitsätze:**
1. **Immer Vorteil und Nachteil.** Keine Verderbnis ist reiner Gewinn oder reiner Verlust.
2. **Der Nachteil verändert das Spielen**, er kostet nicht nur eine Zahl.
3. **Immer freiwillig, immer vollständig sichtbar.** Der Spieler sieht alle Werte, bevor er wählt.
4. **Kein Weg zurück im Run.** Ein Pakt bleibt bis zum Run-Ende. Es gibt **keine Läuterung** (entschieden – siehe DECISIONS Q18 b).
5. **Für alle Pfade.** Verderbnis ist keine Magie, sondern ein Pakt. Way of Steel darf sie ohne Bruch der Pfadregel nutzen (Kanon 8.2.1).
6. **Lesbarkeit bleibt unantastbar.** Kein Verderbnis-Effekt verdeckt gegnerische Angriffsankündigungen.

**Einordnung in die Spielschleife:** Gegnerwellen → **Verderbnis-Altar** (4× pro Run) → Build verändert sich → Schwellen verändern die Welt → Boss → **Verderbnis-Bonus auf Meta-Belohnungen**.

---

## 2. Begriffe und IDs

| Begriff | ID | Definition |
|---|---|---|
| Verderbnis-Verbesserung | `corruption_boon` | ein Pakt mit Vorteil, Nachteil und Verderbniswert; Seltenheit `corrupted` |
| Verderbniswert | `corruption_value` | Beitrag einer Verbesserung zum dauerhaften Pegel (10–30) |
| Dauerhafte Verderbnis | `corruption_permanent` | Summe der Verderbniswerte aller gewählten Verbesserungen |
| Temporäre Verderbnis | `corruption_temporary` | vorübergehende Verderbnis aus Verderbnismagie, klingt ab |
| Verderbnispegel (gesamt) | `corruption` | min(100, dauerhaft + temporär), bestimmt die Stufe |
| Verderbnisstufe | `corruption_tier` | 0–4, abgeleitet aus dem Gesamtpegel mit Hysterese |
| Verderbnis-Altar | `corruption_altar` | Interaktionsobjekt, das Verbesserungen anbietet |
| Widerstehen | `resist` | Ablehnen eines Altarangebots, gibt eine kleine sichere Belohnung |
| Abgrundbote | `abyss_herald` | Elite-Jäger ab Stufe 3 |
| Wiedergänger | `revenant` | auferstandener Gegner (Ruhelose Tote) |
| Verderbte Truhe | `chest_corrupted` | Beute des Abgrundboten |
| Abgrundecho | `abyss_echo` | Boss-Modifikator bei Stufe 4 (Abschnitt 9.3) |

Anzeigebegriff im Spiel für eine Verderbnis-Verbesserung: **„Pakt“** (Kanon 8.7). Die ID bleibt `corruption_boon`.

---

## 3. Verderbnispegel

### 3.1 Berechnung

```
corruption_permanent = Summe(corruption_value aller gewählten Verbesserungen)
corruption_temporary = 0 … 50 (aus Verderbnismagie, siehe Abschnitt 7)
corruption           = min(100, corruption_permanent + corruption_temporary)
```

- Der **dauerhafte** Pegel steigt nur durch das Wählen von Verbesserungen und sinkt im Run nie.
- Der **temporäre** Pegel ist auf 50 begrenzt. Er klingt **ständig** ab: Er verliert jede Sekunde **5 % seines aktuellen Werts** (mindestens 0,5 Punkte/s). Nach 3 s ohne neuen Zuwachs verliert er **zusätzlich** 2 Punkte/s.
  - Designabsicht: Ein Dauerstrom automatischer Verderbniszauber hält einen **Gleichgewichtspegel** von etwa Zuwachs pro Sekunde × 20 (Beispiel: 1,1/s → ~22). Klassenfähigkeit und Ultimate erzeugen kurze Spitzen darüber. Ein Dauerzustand auf 50 entsteht nicht mehr von selbst.
  - Zauber dürfen temporäre Verderbnis **verbrauchen** (z. B. `void_eruption`, `MAGIC_SYSTEM.md`). Die dauerhafte Verderbnis kann nie gesenkt werden.
- Der **Gesamtpegel** ist auf 100 begrenzt. Überschüssige Punkte verfallen, Verbesserungen wirken trotzdem vollständig.
- Am Run-Ende werden alle Werte auf 0 zurückgesetzt. Verderbnis überträgt sich nie in die Meta-Progression, nur ihre Belohnungen tun es (Abschnitt 8).

### 3.2 Was den Pegel liest

| System | nutzt |
|---|---|
| Schwellen (Abschnitt 4) | Gesamtpegel |
| Verderbnismagie-Skalierung (Abschnitt 7) | Gesamtpegel |
| Meta-Belohnung (Abschnitt 8) | **nur dauerhaften** Pegel am Run-Ende |
| HUD | beide Anteile getrennt dargestellt |

Der Pegel wird als Event gemeldet, wenn er sich ändert und wenn eine Stufe wechselt (Event-Namen: `TECHNICAL_ARCHITECTURE.md`).

---

## 4. Stufen und Schwellen

### 4.1 Stufentabelle

Die Effekte einer Stufe **ersetzen** die der vorherigen; sie werden nicht addiert. Alle Effekte gelten zusätzlich zu den Effekten der gewählten Verbesserungen.

| Stufe | ID | Name | Gesamtpegel | Vorteil | Nachteil |
|---|---|---|---|---|---|
| 0 | `pure` | Rein | 0–24 | – | – |
| 1 | `tainted` | Befleckt | ≥ 25 | +5 % Schaden | Gegner +5 % Bewegungstempo |
| 2 | `defiled` | Verdorben | ≥ 50 | +12 % Schaden, +15 Glück | Gegner +15 % Leben; Heilung −15 % |
| 3 | `lost` | Verloren | ≥ 75 | +20 % Schaden, +25 % Funkenladung | Heilung −30 %; **Abgrundbote** jagt den Spieler (Abschnitt 9.1) |
| 4 | `abyss_touched` | Abgrundberührt | = 100 | +30 % Schaden; alle Treffer verursachen zusätzlich 10 % ihres Schadens als `corruption`-Schaden; +25 % Funkenladung | Heilung −30 %; max. Leben −20 %; Abgrundbote; Bosse erhalten **Abgrundecho** (Abschnitt 9.3) |

- Die Schadensboni der Stufen gehören zur **Verderbnis-Schadensgruppe** (Abschnitt 11.2).
- Die Heilungsreduktion folgt dem Kanon: Reduktionen multiplizieren sich, die Gesamtheilung sinkt aber nie unter 25 % (`GAME_DESIGN.md` 8.3).
- **Max. Leben −20 % bei Stufe 4:** Das aktuelle Leben wird anteilig mit gekappt (es bleibt beim gleichen Prozentsatz). Fällt die Stufe weg, steigt das Maximum wieder, das aktuelle Leben aber nicht.

### 4.2 Hysterese

Damit Effekte bei schwankender temporärer Verderbnis nicht flackern:
- Eine Stufe **beginnt**, sobald der Gesamtpegel ihre Schwelle erreicht.
- Eine Stufe **endet** erst, wenn der Gesamtpegel unter **Schwelle − 5** fällt (z. B. Stufe 2 endet unter 45).
- Ein Stufenwechsel löst höchstens alle 2 s eine Bildschirm- oder Tonrückmeldung aus. Die Logik selbst ist davon nicht betroffen.

### 4.3 Erreichbarkeit (Designabsicht)

| Ziel | Weg |
|---|---|
| Stufe 1 | eine Verbesserung ab Wert 25 oder zwei leichte |
| Stufe 2 | 2–3 Verbesserungen |
| Stufe 3 | 3–4 Verbesserungen, z. B. 30 + 30 + 20 |
| Stufe 4 | 4 schwere Verbesserungen (30 + 30 + 20 + 20) oder eine kleinere Zahl plus Verderbnismagie |

Stufe 4 ist ein bewusstes Ziel für erfahrene Spieler und nie ein Zufallsergebnis.

---

## 5. Erwerb: Freischaltung, Altäre, Angebote

### 5.1 Freischaltung

- Verderbnis wird nach dem **ersten Run, der mindestens 5:00 gedauert hat**, freigeschaltet, egal ob Sieg oder Niederlage (entschieden – siehe DECISIONS Q18 c; `PROGRESSION_SYSTEM.md` 5.8: `runs_completed` 1, `min_seconds` 300). Der erste Run bleibt damit frei von Verderbnis.
- Der erste Altar eines Spielers zeigt einen kurzen Erklärungstext (einmalig, später erneut aufrufbar).
- Über die Meta-Progression werden weitere Verbesserungen in den Pool aufgenommen. Startpool: Bloodlust, Shadowheart, Madness, Soul Hunger. Weitere Freischaltbedingungen: `PROGRESSION_SYSTEM.md`.
- **Erste spielbare Version** (Milestone 3, `GAME_DESIGN.md` 11.2, DECISIONS Q21): Startpool plus **Restless Dead** als erste über Meta freischaltbare Verbesserung. Sie wird gebraucht, weil der Wiedergänger zum Gegnerumfang der ersten spielbaren Version gehört (DECISIONS Q21 b) und nur aus Restless Dead entsteht (9.2). Die übrigen fünf Verbesserungen folgen danach.

### 5.2 Verderbnis-Altäre

Vier feste Altäre pro Run gelten als Standardentscheidung und werden nach Playtests geprüft (DECISIONS 4, V5). Die Zeitpunkte gelten für alle Regionen; im Abgrund (Run ca. 12 min, DECISIONS Q18 a) bleiben sie gleich, weil der Boss dort erst um 9:00 erscheint.

| Altar | Zeitpunkt (aktive Spielzeit) |
|---|---|
| Altar 1 | 2:00 |
| Altar 2 | nach dem Tod des Regionswächters, spätestens 5:30 |
| Altar 3 | 6:30 |
| Altar 4 | 7:45 |
| Bonus-Altar | Jedes Elite hat 10 % Chance, einen Altar fallen zu lassen (max. 1 pro Run) |
| Warlock-Altar | Nur Warlock: zusätzlicher Altar um 3:30 |

**Regeln:**
- Der Altar erscheint 600–900 px vom Spieler entfernt, außerhalb von Hindernissen. Ein HUD-Pfeil zeigt die Richtung.
- Er bleibt **45 s** bestehen und verblasst in den letzten 10 s sichtbar. Wird er nicht benutzt, verschwindet er ohne Belohnung.
- Interaktion mit `interact` (E) im Radius 80 px. Der Dialog **pausiert** das Spiel.
- Während des Bosskampfs erscheinen **keine** Altäre. Ein noch stehender Altar verschwindet, wenn die Arena sich schließt.
- Maximal **5** Verbesserungen pro Run (Kanon-Slot-Limit). Ist das Limit erreicht, erscheinen keine Altäre mehr.

### 5.3 Angebot am Altar

- Der Altar bietet **2** Verbesserungen an (Warlock: **3**), außerdem immer die Option **Widerstehen**.
- **Ziehung:** gewichtet aus dem freigeschalteten Pool, ohne bereits gewählte Verbesserungen.
  - Grundgewicht 1,0.
  - ×2,0, wenn mindestens ein `synergy_tag` der Verbesserung zu Tags des aktuellen Builds passt (Klasse, Waffen, Fähigkeiten).
  - Angebotsbedingungen werden geprüft (z. B. Gebrochener Eid, siehe 6.10).
- **Vorschau** im Dialog: Vorteil und Nachteil mit allen Zahlen, Verderbniswert, neuer Gesamtpegel, und falls eine Schwelle überschritten wird, die neue Stufe mit ihren Effekten.
- **Widerstehen** (`resist`): heilt 20 % max. Leben und gibt +10 Lichtscherben. Wer widersteht, bekommt also eine kleine sichere Belohnung statt nichts.
- Die Wahl ist **endgültig**.

---

## 6. Die Verderbnis-Verbesserungen

Übersicht (alle mit Seltenheit `corrupted`, Tag `corruption_boon`):

| # | ID | Name | Wert | Nachteil-Achse | Im Startpool |
|---|---|---|---|---|---|
| 1 | `bloodlust` | Bloodlust (Blutdurst) | 20 | Zwang zur Aggression | ✓ |
| 2 | `shadowheart` | Shadowheart (Schattenherz) | 20 | weniger Fehlertoleranz | ✓ |
| 3 | `madness` | Madness (Wahnsinn) | 30 | Kontrollverzerrung | ✓ |
| 4 | `soul_hunger` | Soul Hunger (Seelenhunger) | 20 | Zwang zur Bewegung durch Kill-Felder | ✓ |
| 5 | `hollow_crown` | Hollow Crown (Hohle Krone) | 15 | weniger Mobilität | – |
| 6 | `restless_dead` | Restless Dead (Ruhelose Tote) | 15 | mehr Gegner | – |
| 7 | `cinder_veins` | Cinder Veins (Aschenadern) | 15 | Zwang zur ständigen Bewegung | – |
| 8 | `abyss_gaze` | Abyss Gaze (Abgrundblick) | 20 | weniger Information | – |
| 9 | `black_covenant` | Black Covenant (Schwarzer Bund) | 30 | riskante Ultimate-Momente | – |
| 10 | `broken_oath` | Broken Oath (Gebrochener Eid) | 10 | weniger Build-Flexibilität | – |

Anzeigenamen: Die englischen Namen sind die Hauptnamen, die deutschen stehen als Untertitel darunter (entschieden – siehe DECISIONS Q17 c). Das Spiel erscheint zuerst auf Deutsch (DECISIONS Q11); in der späteren englischen Fassung entfällt der Untertitel. Haupt- und Untertitel sind getrennte Lokalisierungsschlüssel (`name_key`, `subtitle_key`, Abschnitt 13).

**Regel für alle Lebensentzüge über Zeit:** Zeitbasierter Lebensentzug aus Verderbnis-Nachteilen senkt das Leben **nie unter 10 % des Maximums**. Er tötet also nie direkt.

---

### 6.1 Bloodlust – Blutdurst

> *„Jeder Tod nährt dich. Jede Pause frisst dich.“*

| Feld | Wert |
|---|---|
| ID | `bloodlust` |
| Verderbniswert | **20** |
| Vorteil | Jeder Kill gibt 1 Stapel **Raserei** (`frenzy`): +1,5 % Schaden und +1 % Angriffstempo pro Stapel, **max. 25 Stapel** (+37,5 % / +25 %). Jeder neue Kill setzt die Dauer aller Stapel auf **4 s** zurück. Jeder Kill heilt **0,4 Leben** (max. 4 Leben/s). |
| Nachteil | `health_regen` wirkt nicht mehr. Heilphiolen heilen **50 % weniger**. Nach **3 s ohne Kill** verliert der Spieler **3 % max. Leben pro Sekunde** (Untergrenze 10 %), bis zum nächsten Kill. |
| Sonderregel Boss | Treffer gegen Bosse und Elites setzen den 3-s-Timer zurück, geben aber keine Raserei-Stapel. |
| Spielstil | Ständig töten, nie zögern. Ruhephasen der Druckkurve werden zur Gefahr. |
| Synergien (`synergy_tags`) | `on_kill`, `aoe`, `blood_magic`, `status_bleed`; Klassen: Berserker, Bloodblade, Gladiator, Necromancer (Kills durch Beschwörungen zählen) |
| Anti-Synergien | Einzelziel-Builds (Duelist), Shadowheart (Heilung), Builds mit langsamem Flächenschaden |
| Hinweis an Klassen | Berserker (Bonus bei wenig Leben) plus die 10-%-Untergrenze ist eine starke Kombination. Ihr Bonus muss gedeckelt oder bewusst freigegeben werden (Abschnitt 11). |

### 6.2 Shadowheart – Schattenherz

> *„Dein Herz schlägt nicht mehr. Nichts kann es treffen, aber nichts heilt es mehr.“*

| Feld | Wert |
|---|---|
| ID | `shadowheart` |
| Verderbniswert | **20** |
| Vorteil | **Schattenschleier** (`shadow_veil`): Alle **8 s** erhält der Spieler eine Ladung (max. 1), die den nächsten erlittenen Treffer **vollständig negiert**. Jedes Ausweichen (`dash`) verkürzt die verbleibende Ladezeit um 2 s. Zusätzlich +15 % Bewegungstempo. |
| Nachteil | Max. Leben **−30 %**. Heilung aus allen Quellen **−50 %**. |
| Spielstil | Treffer werden zu einer Ja/Nein-Frage. Der Spieler lebt von Ausweichen, Bewegung und Timing. |
| Synergien | `on_dash`, `movement`, `shadow_magic`, `crit`; Klassen: Assassin, Shadowblade, Illusionist, Duelist |
| Anti-Synergien | Tank-Builds (Knight, Paladin), Bloodlust, Black Covenant (Lebenskosten) |
| Darstellung | Der aktive Schleier ist als dunkle Hülle um den Spieler und als HUD-Symbol mit Ladebalken sichtbar. |

### 6.3 Madness – Wahnsinn

> *„Die Stimmen geben dir Kraft. Manchmal führen sie auch deine Schritte.“*

| Feld | Wert |
|---|---|
| ID | `madness` |
| Verderbniswert | **30** |
| Vorteil | +25 % Schaden. **Echo:** 15 % Chance, dass ein Waffenangriff oder eine automatische Fähigkeit sofort ein zweites Mal ausgelöst wird (ein Echo löst kein weiteres Echo aus). |
| Nachteil (Standard) | Alle **30 s** eine **Wahnphase**: 2 s **Ankündigung** (anschwellendes Flüstern, Countdown im HUD, Bildrand pulsiert violett), dann **4 s**, in denen die **Bewegungssteuerung horizontal gespiegelt** ist (links ↔ rechts). Die Zielrichtung bleibt unverändert. Leichte Bildverzerrung am Rand, mit begrenzter Stärke. Gespiegelte Steuerung ist der **Standard** (entschieden – siehe DECISIONS Q12). |
| Fairness | Die Wahnphase beginnt **nicht**, solange ein Boss-Großangriff angekündigt wird. Sie verschiebt sich um bis zu 3 s. Angriffsankündigungen werden nie verzerrt. Der Timer läuft nur in aktiver Spielzeit. |
| Barrierefreiheit | Option **„Wahnsinn ohne Spiegelung“** (`madness_no_mirror`, Standard: aus): Statt der Spiegelung gilt in der Wahnphase die alternative Konsequenz **„Bleierne Glieder“** – Bewegungstempo −35 % **und** kein Ausweichen. Vollständige Regeln: 6.3.1. |
| Spielstil | Der Spieler plant seine Position im 30-s-Rhythmus: vor der Wahnphase in sicheres Gelände. |
| Synergien | `chaos_magic`, `timed`, `aura`, `orbit`, `zone`; Klassen: Arcanist, Illusionist, Weaponmaster, Battlemage |
| Anti-Synergien | Cinder Veins (Bewegungszwang), Builds, die präzises Ausweichen brauchen |

#### 6.3.1 Alternative Konsequenz „Bleierne Glieder“ (Option `madness_no_mirror`)

**Auftrag:** DECISIONS Q12 – gespiegelte Steuerung als Standard, als Option eine alternative negative Konsequenz. Sie muss **gleichwertig im Risiko**, **fair** und **angekündigt** sein.

**In einem Satz:** Statt die Richtung zu verdrehen, nehmen die Stimmen dem Funkenträger in der Wahnphase Tempo und für 3 s das Ausweichen – er kann sich nicht herauswinden und muss die Phase vorher planen.

**Was gleich bleibt** (beide Varianten identisch):
- Vorteil (+25 % Schaden, Echo 15 %), Verderbniswert 30, Angebotsregeln.
- Rhythmus **alle 30 s**, **2 s Ankündigung** (Flüstern, Countdown im HUD, Bildrand pulsiert violett), **4 s Dauer**.
- Fairness: keine Wahnphase während einer Boss-Großangriffsankündigung (Verschiebung bis 3 s), Timer nur in aktiver Spielzeit, Angriffsankündigungen werden nie verzerrt.
- Bildverzerrung am Rand mit begrenzter Stärke (über „Verderbnis-Bildeffekte reduzieren“ weiter abschwächbar, Abschnitt 12).

**Was die Option ersetzt** – ausschließlich die Spiegelung. Während der 4 s Wahnphase gilt:

| Regel | Wert (Startwert) | Erläuterung |
|---|---|---|
| Bewegungstempo | **−35 %** | Zählt zur Verlangsamungsobergrenze des Spielers (insgesamt max. −50 %, Kanon 8.6); was darüber hinausgeht, verfällt. |
| Ausweichen | **3 s gesperrt** | Buff-Modifikator `dash_lock` (`COMBAT_SYSTEM.md` 12.4, Deckel 3 s): Die Sperre beginnt mit der Wahnphase und endet nach **3 s**, also **1 s vor** Phasenende; in der letzten Sekunde ist Ausweichen wieder möglich. Ankündigung ≥ 0,5 s (erfüllt durch die 2-s-Ankündigung der Phase). Zwischen zwei Sperren liegen mindestens **6 s** (erfüllt durch den 30-s-Takt; eine Sperre aus Black Covenant zählt mit, siehe unten). Die Abklingzeit läuft weiter. Eine bereitstehende Ladung bleibt erhalten und ist mit Ende der Sperre sofort nutzbar. |
| Steuerung | **unverändert** | Richtungen, Zielrichtung und Tastenbelegung bleiben normal. Keine Eingabeverzögerung, kein Zufall, kein Zwangsweg. |

**Warum gleichwertig im Risiko:**
- Beide Varianten treffen dieselbe Nachteil-Achse („weniger Kontrolle“, 11.1): In der Wahnphase kann der Spieler Gefahren schlechter ausweichen.
- **Spiegelung:** Das Ausweichen bleibt möglich, aber jede Bewegung und jeder Dash ist fehleranfällig; geübte Spieler gewöhnen sich innerhalb der Phase teilweise daran.
- **Bleierne Glieder:** Der Spieler macht keine Richtungsfehler, kann sich aber die vollen 4 s nicht schnell bewegen und 3 s lang nicht herausdashen – Gewöhnung hilft nicht. Das gleicht den Vorteil der klaren Steuerung aus.
- Die Spielstil-Folge ist dieselbe: Vor der Phase (2 s Ankündigung) sicheres Gelände aufsuchen und den Dash nicht kurz davor verbrauchen.
- Weil der Dash gesperrt ist, reicht der Tempoabzug allein nicht als Maß; ein reiner Tempoabzug (alter Stand: −35 % ohne Dash-Sperre) wäre schwächer als die Spiegelung gewesen und ein bloßer Zahlenabzug (Leitsatz 2).

**Abnahme (Playtest, Kalibrierung):** Erlittener Schaden je Wahnphase und Anteil der Tode in Wahnphasen liegen bei beiden Varianten innerhalb von **±20 %** zueinander (Referenz-Builds der drei Pfade, Regionen 1–3). Stellschraube ist nur der Tempoabzug (Spanne −25 % bis −45 %); Dash-Sperre (3 s, Deckel), Dauer und Ankündigung bleiben fest.

**Fairness und Darstellung:**
- **Angekündigt** wie die Spiegelung (2 s). Im HUD zeigt das Madness-Widget in der Phase Symbol, Text **„Bleierne Glieder – verlangsamt, kein Ausweichen“** und die Restzeit; die Dash-Anzeige ist für die 3 s der Sperre sichtbar gesperrt und zeigt deren Restzeit (Umsetzung `UI_UX_GUIDELINES.md`).
- **Altarvorschau und Tooltips** zeigen den **tatsächlich geltenden** Nachteil der eingestellten Variante, mit Hinweis „Variante aktiv (Einstellungen)“.
- **Keine Benachteiligung:** Runs mit der Option zählen voll für Belohnungen, Achievements und lokale Bestenlisten (die Varianten sind gleichwertig).
- **Umschalten:** Die Option ist jederzeit änderbar (auch im Pausenmenü). Sie wirkt ab der **nächsten** Wahnphase, nie mitten in einer laufenden.
- Kein Konflikt mit Zugeffekten: Zugeffekte sind je Quelle und in Summe auf ≤ 120 u/s begrenzt, bei verlangsamtem Spieler auf ≤ 60 % des aktuellen Tempos (Kanon 8.6, Bewegungskontrolle). Während der Phase hat der Spieler 130 u/s, Züge wirken also mit höchstens 78 u/s (bei weiteren Verlangsamungen bis zur Obergrenze entsprechend weniger).

**Zusammenspiel mit anderen Pakten:**
- **Shadowheart:** Der Schleier lädt normal; die Verkürzung um 2 s pro Dash entfällt in der Phase mangels Dash.
- **Hollow Crown:** Die verdoppelte Dash-Abklingzeit läuft während der Phase weiter.
- **Black Covenant:** Beide Sperren nutzen `dash_lock` und unterliegen gemeinsam dem Mindestabstand von 6 s (`COMBAT_SYSTEM.md` 12.4). Fällt der Beginn einer Wahnphase in die 6 s nach einer Black-Covenant-Sperre (oder umgekehrt), entfällt die spätere Sperre; Tempoabzug bzw. Heilsperre gelten trotzdem. Keine zusätzliche Strafe, keine Verlängerung.
- **Cinder Veins:** Bewegung mit −35 % gilt weiter als Bewegung (Schwelle 10 % Bewegungstempo); bleibt Anti-Synergie wie bisher.

**Daten:** Die Wahnphase ist ein Spielerzustand `madness_episode` (Kanon 8.7, Unterart `buff`) mit dem Feld `variant`: `mirror` (Standard) oder `leaden` (Option). Die alternative Konsequenz steht im Feld `accessibility_variant` der Verbesserung `madness` (Abschnitt 13) als eigene Liste von Effekt-Bausteinen: Tempo-Modifikator auf den Spieler und Buff-Modifikator `dash_lock` (`duration` 3, `telegraph` aus der Phasenankündigung).

### 6.4 Soul Hunger – Seelenhunger

> *„Du wirst stärker mit jeder Seele, die du verschlingst. Und du hörst nie auf, hungrig zu sein.“*

| Feld | Wert |
|---|---|
| ID | `soul_hunger` |
| Verderbniswert | **20** |
| Vorteil | Getötete Gegner hinterlassen **Seelenfragmente** (`soul_fragment`): normale Gegner mit 25 % Chance, Elites garantiert 5. Bosse und Elites verlieren außerdem bei je 5 % verlorenem Leben ein Fragment. Jedes eingesammelte Fragment gibt dauerhaft für diesen Run **+0,25 % Schaden** (max. +50 % bei 200 Fragmenten). |
| Nachteil | **Hungerleiste** (`hunger`) 0–100 steigt um **4 pro Sekunde**. Jedes Fragment senkt sie um **6**. Ab 70 pulsiert der Bildrand. Bei **100**: −20 % Schaden und Verlust von **4 % max. Leben pro Sekunde** (Untergrenze 10 %), bis die Leiste unter 50 fällt. |
| Einsammeln | Für Fragmente gilt nur **50 % des Sammelradius**. Funkensog (`spark_lure`) zieht sie aber vollständig an. |
| Spielstil | Der Spieler muss sich durch die Felder bewegen, in denen er tötet, und kann nicht am Rand kiten. |
| Synergien | `soul_magic`, `pickup`, `aoe`, `on_kill`; Klassen: Soul Mage, Soul Warrior, Summoner. Für Klassen mit `souls`-Ressource zählt jedes Fragment zusätzlich als 1 Seele. |
| Anti-Synergien | Fernkampf-Builds mit großem Abstand (Hunter), Abyss Gaze (Pickups außerhalb der Sicht) |
| Rechnung | Um die Leiste stabil zu halten, braucht man etwa 0,7 Fragmente pro Sekunde, also etwa 2,7 Kills pro Sekunde. Das ist ab der Spielmitte erreichbar, früh nur mit Elites. |

### 6.5 Hollow Crown – Hohle Krone

> *„Die Krone eines toten Königs. Sie zeigt dir alle Wege und lässt dich keinen davon schnell gehen.“*

| Feld | Wert |
|---|---|
| ID | `hollow_crown` |
| Verderbniswert | **15** |
| Vorteil | Level-up- und Truhenauswahlen zeigen **4 statt 3** Optionen. **+20 Glück**. |
| Nachteil | Abklingzeit des Ausweichens **×2** (3 s → 6 s). **−10 % Bewegungstempo**. |
| Spielstil | Stärkerer, gezielterer Build, aber der Spieler muss Gefahren früher sehen und kann sich nicht mehr herausdashen. |
| Synergien | `defense`, `aura`, Builds, die auf Evolutionen hinarbeiten; Klassen: Knight, Paladin, Runeknight, Weaponmaster |
| Anti-Synergien | Shadowheart, `on_dash`-Builds, Cinder Veins |

### 6.6 Restless Dead – Ruhelose Tote

> *„Was du tötest, bleibt nicht liegen, aber es trägt mehr Licht in sich.“*

| Feld | Wert |
|---|---|
| ID | `restless_dead` |
| Verderbniswert | **15** |
| Vorteil | **+35 % XP-Gewinn**. Wiedergänger lassen **doppelte Essenz** fallen. |
| Nachteil | **12 %** der getöteten normalen Gegner (keine Elites oder Bosse) erheben sich nach **2 s** als **Wiedergänger** (`revenant`): 50 % des ursprünglichen Lebens, +20 % Bewegungstempo, gleicher Angriff. Das Aufstehen ist sichtbar (violettes Glühen am Boden). Wiedergänger erheben sich nicht erneut. |
| Grenzen | Wiedergänger zählen zum Gegnerlimit. Ist das Limit erreicht, erhebt sich niemand. |
| Spielstil | Mehr Druck, schnelleres Leveln. Flächenschaden und Bewegung werden wichtiger, weil Tote hinter dem Spieler wieder aufstehen. |
| Synergien | `aoe`, `zone`, `status_rot`, `necromancy`; Necromancer: Wiedergänger hinterlassen beim zweiten Tod garantiert eine Leiche. |
| Anti-Synergien | schwache Flächen-Builds, Duelist |

### 6.7 Cinder Veins – Aschenadern

> *„Asche fließt in deinen Adern. Bleib in Bewegung, oder sie verbrennt dich.“*

| Feld | Wert |
|---|---|
| ID | `cinder_veins` |
| Verderbniswert | **15** |
| Vorteil | **+10 % Bewegungstempo**. Bewegung hinterlässt eine **Aschespur** (`ash_trail`, Form `zone`): bleibt 2 s bestehen und verursacht **15 + 3 × Spielerlevel** `corruption`-Schaden pro Sekunde an Gegnern darin. Skaliert mit `damage`, `area` und `duration`. |
| Nachteil | Bewegt sich der Spieler länger als **1 s** nicht (weniger als 10 % Bewegungstempo), verliert er **5 % max. Leben pro Sekunde** (Untergrenze 10 %), bis er sich wieder bewegt. |
| Pfadhinweis | Die Aschespur ist ein Pakteffekt und keine Magie. Für Way of Steel ist sie zulässig (Kanon 8.2.1). |
| Spielstil | Nie stehen bleiben. Kiting wird zur Waffe, stationäre Fähigkeiten werden riskant. |
| Synergien | `movement`, `zone`, `on_dash`, `dot`; Klassen: Hunter, Shadowblade, Storm Knight, Assassin |
| Anti-Synergien | Kanalisierte oder stationäre Fähigkeiten, Knight (Blocken), Madness, Hollow Crown |

### 6.8 Abyss Gaze – Abgrundblick

> *„Du siehst die Schwachstellen aller Dinge, aber nur noch das, was dir nahe ist.“*

| Feld | Wert |
|---|---|
| ID | `abyss_gaze` |
| Verderbniswert | **20** |
| Vorteil | **+20 % kritische Chance**, **+50 Prozentpunkte kritischer Schaden** (z. B. 150 % → 200 %). |
| Nachteil | Das **Sichtfeld schrumpft**: Ab 55 % des Bildschirmradius liegt eine dunkle Vignette. Gegner und **Spieler-Projektile** außerhalb davon sind **nur als heller Umriss** zu sehen (ohne leuchtende Augen: rote Augen sind bei Gegnern das Signal für einen Angriffsaufbau, `ART_DIRECTION.md`). Pickups und Altäre außerhalb sind nicht sichtbar (Altäre bleiben über den HUD-Pfeil auffindbar). |
| Fairness | Der Umriss gilt **nur für Spieler-Projektile**. Angriffsankündigungen und **gegnerische Projektile** bleiben unverändert lesbar: Sie werden **immer** voll (Farbe, Form, Leuchten) über der Vignette dargestellt. Sichtreduktionen (z. B. Nebel im Verlorenen Wald) stapeln sich nicht; es gilt nur die stärkste. |
| Spielstil | Näher am Geschehen spielen, Informationen aktiv suchen, Pickups bewusst ansteuern. |
| Synergien | `crit`, `on_crit`, `status_mark`; Klassen: Assassin, Duelist, Arcane Duelist, Hunter (Krit), Shadowblade |
| Anti-Synergien | Soul Hunger, Builds mit großer Reichweite |

### 6.9 Black Covenant – Schwarzer Bund

> *„Der Funke brennt heller, wenn du ihn mit deinem Blut nährst. Und er brennt schwarz.“*

| Feld | Wert |
|---|---|
| ID | `black_covenant` |
| Verderbniswert | **30** |
| Vorteil | Funkenladung **+100 %** (Ultimate doppelt so schnell bereit). Ultimate **+30 % Schaden**, außerdem verursacht sie zusätzlich 20 % ihres Schadens als `corruption`-Schaden (**Schwarze Entladung**). |
| Nachteil | Das Auslösen der Ultimate kostet **25 % des aktuellen Lebens** (kann nicht töten). Danach **4 s** lang **keine Heilung** und **3 s** lang **kein Ausweichen** (`dash_lock`, Deckel 3 s; Ankündigung ≥ 0,5 s durch Aufladeanimation und HUD-Symbol beim Auslösen; mind. 6 s Abstand zu jeder anderen Ausweichsperre, `COMBAT_SYSTEM.md` 12.4). |
| Spielstil | Die Ultimate kommt doppelt so oft, aber jede Auslösung ist ein bewusster Risikomoment, der gutes Timing verlangt. |
| Synergien | `ultimate`, `radiant`, `defense` (für die Sperrzeit); Klassen: Paladin, Berserker (Lebensverlust erwünscht), Dragon Knight, Elementalist |
| Anti-Synergien | Shadowheart, Bloodlust (Heilsperre), Soul Hunger |

### 6.10 Broken Oath – Gebrochener Eid

> *„Brich deinen Schwur und greif nach jeder Waffe, aber vergiss, wer du warst.“*

| Feld | Wert |
|---|---|
| ID | `broken_oath` |
| Verderbniswert | **10** |
| Vorteil | **+1 Waffen-Slot** (sofort). |
| Nachteil | **−1 Passiv-Slot** (von 4 auf 3, sofort). |
| Angebotsbedingung | Wird nur angeboten, wenn **höchstens 3 Passiv-Slots belegt** sind. So geht nie ein vorhandenes Passiv verloren. |
| Spielstil | Mehr Angriffsquellen, weniger Attributbasis. Der Build wird offensiver und kantiger. |
| Synergien | `weapon`, `physical_weapon`, `magic_weapon`, `hybrid_weapon`; Klassen: Weaponmaster (bis 5 Waffen), Hunter, Battlemage |
| Anti-Synergien | Builds, die von vielen Passiven leben (Evolutionen mit Passiv-Partnern) |
| Hinweis | Der Paladin-Lore-Konflikt (Eidbruch) ist gewollt. Klassen dürfen darauf mit besonderen Texten oder Effekten reagieren (`CLASS_SYSTEM.md`). Die Paladin-Reaktion „Gebrochenes Licht“ (`CLASS_SYSTEM.md` 8.2) ist **freigegeben**: Sie ist ein Pakteffekt, darf `corruption`-Schaden verursachen (Kanon 8.2.2) und hat Vor- und Nachteil. |

---

## 7. Verhältnis zur Verderbnismagie

Verderbnismagie (`corruption_magic`) ist eine **Magieschule** (Kanon 8.12). Verderbnis-Verbesserungen sind **Pakte**. Beide nutzen denselben Pegel, sind aber getrennte Systeme.

| Aspekt | Verderbnis-Verbesserung | Verderbnismagie |
|---|---|---|
| Art | Pakt, keine Magie | Zauber (aktive Magie) |
| Pfade | alle | **nur Arcane** |
| Quelle | Altäre | Level-up-Pool, Klassen (Warlock primär, Soul Mage sekundär) |
| Wirkung auf den Pegel | dauerhaft (+Verderbniswert) | **temporär** (+`corruption_temporary`) |
| Slots | Verderbnis-Slots (max. 5) | Fähigkeits-Slots |
| Schadensart | `corruption` (nur bei bestimmten Verbesserungen) | `corruption` |

**Schnittstellenregeln (verbindlich für `MAGIC_SYSTEM.md`):**
1. **Skalierung:** Zauber der Verderbnismagie erhalten **+0,5 % Schaden pro Punkt Gesamtpegel** (max. +50 % bei 100). Dieser Bonus gehört zur Verderbnis-Schadensgruppe.
2. **Preis:** Jede Auslösung eines Verderbniszaubers erhöht die temporäre Verderbnis (Startwerte: automatischer Zauber **+1**, Klassenfähigkeit **+5**, Ultimate **+10**). Die temporäre Verderbnis ist auf 50 begrenzt und klingt ständig ab (Abschnitt 3.1). Zauber dürfen temporäre Verderbnis verbrauchen (Ventil); Klassenregeln dürfen das Abklingen verlangsamen (Warlock), aber nicht abschalten.
3. **Folge:** Ein Verderbnismagier kann kurzzeitig höhere Stufen erreichen, mit **allen** Vor- **und** Nachteilen dieser Stufen. Der Preis der Schule ist also, die Schwellen-Nachteile selbst auszulösen.
4. Temporäre Verderbnis zählt **nicht** für Meta-Belohnungen und nicht für das geheime Ende.
5. Verderbnismagie gewährt nie selbst Verderbnis-Verbesserungen und belegt keine Verderbnis-Slots.
6. Der Status `taint` gehört zur Verderbnismagie. Verderbnis-Verbesserungen dürfen ihn nicht verursachen; sie verursachen nur direkten `corruption`-Schaden.
7. **Warlock:** sieht 3 statt 2 Angebote pro Altar und bekommt einen zusätzlichen Altar um 3:30. Weitere Warlock-Mechaniken regelt `CLASS_SYSTEM.md` innerhalb dieser Regeln.

---

## 8. Belohnungen für hohe Verderbnis

### 8.1 Im Run
- Schadensboni und Glück der Stufen (Abschnitt 4).
- **Abgrundbote** ab Stufe 3: lässt eine verderbte Truhe fallen (Abschnitt 9.1).
- Ruhelose Tote: mehr XP. Soul Hunger: dauerhafte Stapel.

### 8.2 Meta (am Run-Ende)

| Belohnung | Bedingung | Startwert |
|---|---|---|
| **Lichtscherben-Multiplikator** | dauerhafter Pegel am Run-Ende | ×(1 + `corruption_permanent` / 100), max. ×2,0; gilt für alle Lichtscherben des Runs inkl. Siegbonus |
| **Funkenkern-Bonus** | Boss besiegt bei dauerhaftem Pegel ≥ 75 | +1 Funkenkern |
| | Boss besiegt bei dauerhaftem Pegel = 100 | +2 Funkenkerne (statt +1) |
| **Verderbte Relikte** | Abgrundbote besiegt | schaltet verderbte Relikte im Meta-Pool frei; sie haben Vor- und Nachteil, aber keinen Verderbniswert, und gelten für alle Pfade (DECISIONS 4, V3; Details: `PROGRESSION_SYSTEM.md` 4.4) |
| **Achievements** | z. B. „Boss X bei Stufe 4 besiegt“, „Alle 10 Verbesserungen je einmal gewählt“ | `PROGRESSION_SYSTEM.md` |
| **Geheimes Ende** (eingeplant, DECISIONS Z1) | The Origin besiegt, während `corruption_permanent` = 100 (Moment des tödlichen Treffers; temporäre Verderbnis zählt nicht) | „Der Schwarze Funke“ (`GAME_DESIGN.md` 10.6; vorläufig empfohlen, DECISIONS 4) |

Die Meta-Belohnung nutzt bewusst nur den dauerhaften Pegel. So kann man sie nicht durch kurzfristige Spitzen aus Verderbnismagie ausnutzen.

---

## 9. Sondergegner der Verderbnis

Werte und Verhalten im Detail: `ENEMY_BOSS_DESIGN.md`. Hier steht der verbindliche Rahmen.

### 9.1 Abgrundbote (`abyss_herald`)

- **Erscheint**, solange Stufe 3 oder 4 aktiv ist: das erste Mal 10 s nach Erreichen der Stufe, danach alle **75 s**. Höchstens **3 pro Run**, nie während des Bosskampfs.
- **Rolle:** Elite-Jäger. Er folgt dem Spieler gezielt, ist schneller als normale Gegner, alle seine Angriffe werden angekündigt.
- **Stärke:** etwa das 1,5-Fache eines Elites zum selben Zeitpunkt.
- **Beute:** **Verderbte Truhe** (`chest_corrupted`): ein verderbtes Relikt (1 aus 2) und 25 % Chance auf 1 Funkenkern. Zusätzlich **15 % Chance auf ein Lore-Fragment** (DECISIONS 4, V7/P7; Inhalte `PROGRESSION_SYSTEM.md`).
- Ankündigung: 3 s vor dem Erscheinen ein eigener Ton und ein HUD-Hinweis mit Richtung.
- **Ergänzend** (aus `ENEMY_BOSS_DESIGN.md` 7.1 übernommen): höchstens **ein** Abgrundbote gleichzeitig, der 75-s-Takt startet nach seinem Tod neu; kein neuer Abgrundbote ab 7:45 (Abgrund 8:15); lebt er beim Schließen der Arena noch, verschwindet er ohne Beute. Kontrollregeln wie `elite` (Kanon 8.6).

### 9.2 Wiedergänger (`revenant`)

- Nur aus **Restless Dead** (6.6). Werte: 50 % des Originallebens, +20 % Tempo, gleiches Verhalten wie das Original, violette Färbung.

### 9.3 Abgrundecho (`abyss_echo`, Boss-Modifikator)

- Gilt bei **Stufe 4**. Geprüft wird beim Erscheinen des Bosses und bei jedem Phasenwechsel.
- Boss **+15 % Leben** (nur wenn beim Erscheinen aktiv) und **eine zusätzliche Angriffsvariante pro Boss**, die nur unter Abgrundecho auftritt (Design: `ENEMY_BOSS_DESIGN.md`).

---

## 10. Visuelle und akustische Rückmeldung

Abstimmung: `ART_DIRECTION.md`, `AUDIO_DESIGN.md`, `UI_UX_GUIDELINES.md`. Leitmotiv: **Das warme Licht des Funkens wird mit steigender Verderbnis kälter und dunkler.**

### 10.1 HUD
- **Verderbnisanzeige** direkt neben der Lebensleiste. Der dauerhafte Anteil ist gefüllt, der temporäre schraffiert. Markierungen bei 25, 50, 75 und 100. Der Zahlenwert wird immer angezeigt.
- **Symbol der aktuellen Stufe** mit Tooltip (Build-Übersicht `Tab`): alle Stufeneffekte und alle gewählten Verbesserungen mit Vor- und Nachteil.
- **Eigene Anzeigen pro Verbesserung**, wo nötig: Raserei-Stapel und 3-s-Timer (Bloodlust), Schleier-Ladung (Shadowheart), Countdown zur Wahnphase (Madness), Hungerleiste (Soul Hunger), Stillstands-Warnung (Cinder Veins).
- Die Farbe der Anzeige verläuft von dunklem Violett (Stufe 1) zu Blutrot (Stufe 4). Zusätzlich gibt es Muster, damit sie auch ohne Farbwahrnehmung lesbar ist.

### 10.2 Spielfigur

| Stufe | Veränderung |
|---|---|
| 1 Befleckt | dunkle Adern auf der Figur, der Funke flackert |
| 2 Verdorben | violetter Rauch steigt auf, das Funkenlicht wird kühler |
| 3 Verloren | Augen glühen in dunklem Rosenrot (`color.corruption.eye`, nie Signalrot), Risse in der Rüstung, Lichtradius kleiner |
| 4 Abgrundberührt | **schwarzer Funke**: dunkle Flamme statt Licht, Ascheschweif |

Der Spieler bleibt auf jeder Stufe klar vom Hintergrund und von Gegnern unterscheidbar.

### 10.3 Umgebung
- Farbabstimmung des Bildes verschiebt sich je Stufe leicht in Richtung Violett und Blutrot, die Vignette wird dunkler, der Mond (wo vorhanden) färbt sich blutrot.
- Der Ascheregen und die Partikel werden dichter. Die Partikel-Obergrenze gilt weiter (Performance).
- **Nie betroffen:** gegnerische Angriffsankündigungen, Pickups im Sichtbereich, die Spielerumrandung.

### 10.4 Audio

| Ereignis / Stufe | Klang |
|---|---|
| Pakt geschlossen | tiefer Akkord mit verzerrtem Chor |
| Stufe 1 | leises Flüstern als Klangschicht |
| Stufe 2 | dumpfes Dröhnen kommt hinzu |
| Stufe 3 | Herzschlag kommt hinzu, Musik wird gefiltert |
| Stufe 4 | dissonanter Chor; die Musik der Region wird „verdorben“ (Variante) |
| Stufenwechsel | kurzer Stinger (max. einmal pro 2 s) |
| Madness-Ankündigung | anschwellendes Flüstern über 2 s |
| Soul Hunger ab 70 | Magenknurren, Puls |
| Cinder Veins Stillstand | Zischen und Knistern |
| Abgrundbote naht | eigenes Leitmotiv, 3 s vorher |

Verderbnis-Klangschichten haben eine niedrigere Priorität als Warnsounds von Gegnern. Der **Herzschlag** gehört ausschließlich zu Stufe 3 und 4; „wenig Leben“ nutzt einen anderen Klang (`AUDIO_DESIGN.md`). Jede akustische Ankündigung hat ein visuelles Gegenstück (Kanon 8.6).

---

## 11. Balancing-Regeln

### 11.1 Machtbudget
- **Faustregel:** Der Vorteil einer Verbesserung entspricht zum Zeitpunkt der Wahl etwa **1,5 % effektiver Stärke pro Verderbnispunkt** (Wert 20 ≈ +30 % effektive Stärke, gemessen als Schaden oder als Überlebensfähigkeit).
- Der Nachteil muss den Spielstil auf **mindestens einer Achse** verändern: Aggressionszwang, Bewegungszwang, weniger Fehlertoleranz, weniger Kontrolle oder Information, weniger Build-Flexibilität, mehr Gegner. Ein reiner Zahlenabzug reicht nicht.
- Kein einzelnes Passiv oder Relikt darf einen Nachteil vollständig aufheben.
- Keine Verbesserung darf den Nachteil einer anderen vollständig aufheben. Kombinationen werden gegen diese Regel getestet.

### 11.2 Deckel und Gruppen
- **Verderbnis-Schadensgruppe:** Alle Schadensboni aus Verbesserungen, Stufen und der Skalierung der Verderbnismagie werden **addiert** und bei **+100 %** gedeckelt. Diese Gruppe multipliziert sich mit den anderen Schadensgruppen (Formel: `COMBAT_SYSTEM.md`).
- Kritwerte aus Abyss Gaze unterliegen den Obergrenzen aus Kanon 8.3.
- Heilungsreduktionen: multiplikativ, Gesamtheilung mindestens 25 % (Kanon 8.3).
- Lebensentzug über Zeit: Untergrenze 10 % max. Leben.

### 11.3 Zielwerte
- Erfahrene Spieler mit dauerhaftem Pegel ≥ 50 sollen eine Siegquote haben, die höchstens **15 Prozentpunkte** unter der ohne Verderbnis liegt. Der Meta-Multiplikator (bis ×2,0) gleicht das aus.
- Stufe 4 soll die **schnellsten** Bosskills ermöglichen (Ziel: Boss-TTK 30–40 % unter Referenz), aber auch die meisten Tode verursachen.
- Jede Verbesserung soll in Tests von mindestens **20 %** der Spieler gewählt werden, denen sie angeboten wird. Liegt eine darunter, ist sie zu schwach. Liegt eine über 70 %, ist sie zu stark.
- Jede Verbesserung wird gegen **drei Referenz-Builds** (einen pro Pfad) und ihre wichtigste Anti-Synergie geprüft.

### 11.4 Dokumentation
Jede Änderung eines Startwerts wird mit altem Wert, neuem Wert und Begründung im Änderungsprotokoll (Abschnitt 16) vermerkt.

---

## 12. Fairness-Regeln und Barrierefreiheit

1. **Freiwillig:** Verderbnis wird nur am Altar gewählt. Es gibt keine erzwungene Verderbnis und keine versteckte Verderbnis aus Relikten oder Upgrades.
2. **Vollständige Information:** Der Altardialog zeigt alle Zahlen, den neuen Pegel und neue Stufeneffekte. Das Spiel pausiert, solange der Dialog offen ist.
3. **Keine unsichtbaren Effekte:** Jeder aktive Nachteil hat ein HUD-Element (Symbol, Leiste oder Countdown).
4. **Kontrollverlust nur angekündigt:** mindestens **1,5 s** Ankündigung (Madness: 2 s), höchstens **4 s** Dauer, nie während einer Boss-Großangriffsankündigung.
5. **Nicht direkt tödlich:** Lebensentzug über Zeit endet bei 10 % max. Leben. Lebenskosten (Black Covenant) können nicht töten.
6. **Gefahren bleiben sichtbar:** Angriffsankündigungen und gegnerische Projektile werden nie verdeckt, abgedunkelt oder verzerrt.
7. **Kein Altar zu ungünstiger Zeit:** keine Altäre vor 2:00 und keine während des Bosskampfs.
8. **Run-Grenze:** Verderbnis endet mit dem Run. Kein dauerhafter Nachteil im Meta-Spiel.
9. **Barrierefreiheit** (Optionen, Umsetzung: `UI_UX_GUIDELINES.md`):
   - „Verderbnis-Bildeffekte reduzieren“: Vignette, Verzerrung und Farbverschiebung um 50 % schwächer. Die Mechanik bleibt.
   - „Wahnsinn ohne Spiegelung“ (`madness_no_mirror`): gleichwertiger Ersatz-Nachteil „Bleierne Glieder“ (−35 % Tempo, 3 s kein Ausweichen; Regeln 6.3.1, DECISIONS Q12).
   - Abyss Gaze: Option für Umrisse in hohem Kontrast.
   - Keine Blitzeffekte über 3 Hz.

---

## 13. Datenmodell (Felder)

Datenschema und Typen legt `TECHNICAL_ARCHITECTURE.md` fest. Fachlich muss eine Verderbnis-Verbesserung diese Felder haben:

| Feld | Bedeutung |
|---|---|
| `id` | ID nach Kanon (z. B. `bloodlust`) |
| `name_key`, `subtitle_key`, `description_key`, `flavor_key` | Texte als Lokalisierungsschlüssel; `name_key` = englischer Hauptname, `subtitle_key` = deutscher Untertitel (in der englischen Fassung leer; DECISIONS Q11, Q17 c) |
| `corruption_value` | Verderbniswert |
| `rarity` | immer `corrupted` |
| `tags` | immer `corruption_boon`, dazu Themen-Tags |
| `synergy_tags` | Tags für die Angebotsgewichtung (5.3); Bezüge auf andere Objekte (Kanon 8.11) |
| `anti_synergy_tags` | Tags, mit denen die Verbesserung schlecht zusammenspielt; der Altar zeigt Konflikte mit dem aktuellen Build an |
| `advantage_effects` | Liste von Effekt-Bausteinen (gemeinsame Bausteine aus Kampf und Magie) |
| `drawback_effects` | Liste von Effekt-Bausteinen |
| `offer_conditions` | Bedingungen für ein Angebot (z. B. belegte Passiv-Slots ≤ 3) |
| `hud_elements` | benötigte Anzeigen (Symbol, Leiste, Countdown) |
| `accessibility_variant` | optionaler Ersatz-Nachteil: Einstellungs-ID (z. B. `madness_no_mirror`) und die Liste von Effekt-Bausteinen, die bei aktiver Einstellung die betroffenen `drawback_effects` ersetzt (Beispiel 6.3.1) |
| `vfx_key` | visuelle Rückmeldung (Namen nach `ART_DIRECTION.md`) |
| `sfx_keys` | Klangschlüssel als Objekt: `on_select`, `loop`, `warning`, `end` (je optional, Typ `sound`, `AUDIO_DESIGN.md`) |
| `unlock_condition` | Freischaltbedingung (Meta) |

Stufen sind ebenfalls Daten: `tier_id`, `threshold`, `hysteresis` (5), `advantage_effects`, `drawback_effects`. Altäre: Zeitpunkte, Anzahl Angebote, Lebensdauer, Spawnabstand, Bonus-Chance.

**Grundsatz:** Vorteil und Nachteil einer Verbesserung werden **gemeinsam** angewendet und **gemeinsam** entfernt (am Run-Ende). Es gibt keinen Zustand, in dem nur eine Hälfte aktiv ist.

---

## 14. Test- und Abnahmekriterien

Für den QA & Test Engineer:
- Pegelberechnung: Summe, Deckel 100, temporärer Deckel 50, Abklingen der temporären Verderbnis.
- Stufen: Beginn an der Schwelle, Ende unter Schwelle − 5 (Hysterese), Ersetzen statt Addieren.
- Vorteil und Nachteil werden zusammen angewendet und zusammen entfernt.
- Lebensentzug endet bei 10 % max. Leben; Black Covenant tötet nicht.
- Jede `dash_lock`-Sperre dauert höchstens 3 s, ist ≥ 0,5 s angekündigt, und zwischen zwei Sperren (Madness-Alternative, Black Covenant) liegen mindestens 6 s.
- Abyss Gaze: außerhalb der Sicht nur Spieler-Projektile als Umriss; gegnerische Projektile und Angriffsankündigungen unverändert.
- Angebote: keine Duplikate, Angebotsbedingungen werden eingehalten, max. 5 Verbesserungen, keine Altäre im Bosskampf.
- Meta-Multiplikator nutzt nur den dauerhaften Pegel.
- Madness-Phase verschiebt sich bei aktiver Boss-Großangriffsankündigung.
- Madness mit `madness_no_mirror`: keine Spiegelung; −35 % Tempo innerhalb der Verlangsamungsobergrenze; `dash` in den ersten 3 s der Phase gesperrt (letzte Sekunde frei), Abklingzeit läuft weiter, bereitstehende Ladung bleibt erhalten; Umschalten der Option wirkt erst ab der nächsten Phase; Ankündigung, Rhythmus und Dauer identisch mit der Standardvariante.
- Freischaltung: Verderbnis erst nach dem ersten Run ≥ 5:00; vorher erscheinen keine Altäre.
- Keine Möglichkeit, einen Pakt im Run zu entfernen (keine Läuterung).
- Deterministischer Zufall (Seed) für Ziehungen und Echo-Chancen.

---

## 15. Offene Fragen

> **Stand 2026-12-02: Alle Fragen V1–V7 sind entschieden** (`docs/DECISIONS.md`; Zuordnung DECISIONS Abschnitt 8). Die Fragen bleiben zur Nachvollziehbarkeit stehen. Neue Fragen an den Projektinhaber werden in `DECISIONS.md` gesammelt.

| # | Frage | Entscheidung |
|---|---|---|
| V1 | Soll es eine **Läuterung** im Run geben (z. B. einen seltenen Schrein, der eine Verbesserung entfernt)? | **entschieden – siehe DECISIONS Q18 b:** nein, Verderbnis ist im Run endgültig (Leitsatz 4). |
| V2 | Ist die **gespiegelte Steuerung** bei Madness gewünscht? (siehe auch `GAME_DESIGN.md` F10) | **entschieden – siehe DECISIONS Q12:** ja, Spiegelung als Standard; Option `madness_no_mirror` mit alternativer Konsequenz „Bleierne Glieder“ (6.3.1). |
| V3 | Sollen **verderbte Relikte** ebenfalls Vor- und Nachteil haben (Vorschlag: ja, aber ohne Verderbniswert)? | **entschieden (Standardentscheidung) – siehe DECISIONS 4:** ja, ohne Verderbniswert, für alle Pfade; ausgearbeitet in `PROGRESSION_SYSTEM.md` 4.4 (Kanon 8.2.2). |
| V4 | Soll Verderbnis **schon im ersten Run** verfügbar sein (statt nach einem Run ≥ 5:00)? | **entschieden – siehe DECISIONS Q18 c:** erst nach dem ersten Run ≥ 5:00 (5.1). |
| V5 | Sind **4 feste Altäre** pro Run richtig, oder fühlt sich das zu häufig an? | **entschieden (Standardentscheidung) – siehe DECISIONS 4:** 4 feste Altäre; nach Playtests prüfen (5.2). |
| V6 | Englische Namen als Hauptnamen (Bloodlust, Shadowheart …) mit deutschem Untertitel? | **entschieden – siehe DECISIONS Q17 c:** ja; in der englischen Fassung entfällt der Untertitel (6, 13). |
| V7 | Soll der **Abgrundbote** auch eine Chance auf Kronen-Lore oder Geheimnisse haben? | **entschieden (Standardentscheidung) – siehe DECISIONS 4:** 15 % Chance auf ein Lore-Fragment (9.1; PROGRESSION P7). |

Die frühere Sammelliste in `DESIGN_REVIEW.md` Abschnitt 4 ist durch `docs/DECISIONS.md` ersetzt.

---

## 16. Änderungsprotokoll

| Datum | Abschnitt | Alt | Neu | Begründung |
|---|---|---|---|---|
| 2026-12-02 | 3.1, 7 | temporäre Verderbnis klingt nur nach 3 s ohne Zuwachs ab (2/s) | ständiges Abklingen 5 % des Werts pro Sekunde (mind. 0,5/s), nach 3 s ohne Zuwachs zusätzlich 2/s; Zauber dürfen temporäre Verderbnis verbrauchen | automatische Zauber hätten einen Dauerzustand auf 50 erzeugt (`DESIGN_REVIEW.md` C08, MAGIC K5) |
| 2026-12-02 | 2, 9.3 | Abgrundecho ohne ID | `abyss_echo`; Anzeigebegriff „Pakt“ | ENEMY K7, UI K6 |
| 2026-12-02 | 6.8, 10.2 | Gegner außerhalb der Sicht „mit glühenden Augen“; Spieleraugen „rot“ | heller Umriss ohne Augenleuchten; Spieleraugen `color.corruption.eye` | rote Augen sind Angriffssignal der Gegner (C20, ART K5) |
| 2026-12-02 | 6.10 | Paladin-Reaktion offen | „Gebrochenes Licht“ freigegeben | CLASS O2, Kanon 8.2.2 (C13) |
| 2026-12-02 | 9.1 | – | Ergänzungsregeln für den Abgrundboten aus ENEMY 7.1 übernommen | ENEMY 7.1 |
| 2026-12-02 | 10.4 | – | Herzschlag nur Stufe 3/4; visuelles Gegenstück zu jeder Tonankündigung | AUDIO K5, K1 |
| 2026-12-02 | 13 | `sfx_key` | `sfx_keys` (Objekt), neues Feld `anti_synergy_tags` | AUDIO K3, UI K7 |
| 2026-12-02 | 15 | V3 offen | V3 beantwortet (PROGRESSION 4.4) | PROGRESSION P6 |
| 2026-12-02 | Kopf | Status „Entwurf – zur Freigabe“ | „Entwurf – Entscheidungen eingearbeitet (2026-12-02)“; Verweis auf `DECISIONS.md` | Korrekturrunde nach den Entscheidungen des Projektinhabers |
| 2026-12-02 | 6.3, 6.3.1, 12, 13 | Option „Wahnsinn ohne Spiegelung“: nur −35 % Bewegungstempo | Spiegelung bleibt Standard; Option `madness_no_mirror` = „Bleierne Glieder“: −35 % Tempo **und** Ausweichen gesperrt (4 s), sonst identisch; Kalibrierung ±20 % im Playtest; `player_state` `madness_episode` mit `variant`; Feld `accessibility_variant` präzisiert | DECISIONS Q12; reiner Tempoabzug war schwächer als die Spiegelung und ein bloßer Zahlenabzug (Leitsatz 2) |
| 2026-12-02 | 1, 15 | Läuterung als offene Frage | keine Läuterung | DECISIONS Q18 b |
| 2026-12-02 | 5.1 | Freischaltung nach Run ≥ 5:00 (Arbeitsstand) | bestätigt; erste spielbare Version: Startpool plus `restless_dead` als erste Meta-Freischaltung | DECISIONS Q18 c, Q21 b (Wiedergänger gehört zum Umfang) |
| 2026-12-02 | 5.2 | – | Hinweis: 4 feste Altäre als Standardentscheidung, gleiche Zeitpunkte im Abgrund | DECISIONS 4 (V5), Q18 a |
| 2026-12-02 | 6, 13 | deutsche Lokalisierung offen (F13) | englischer Hauptname mit deutschem Untertitel bestätigt; neues Feld `subtitle_key` | DECISIONS Q11, Q17 c |
| 2026-12-02 | 8.2, 9.1 | geheimes Ende „Vorschlag“; Lore beim Abgrundboten offen | geheimes Ende eingeplant; 15 % Lore-Fragment; verderbte Relikte mit Vor-/Nachteil ohne Verderbniswert | DECISIONS Z1, 4 (V3, V7) |
| 2026-12-02 | 14 | – | Tests für `madness_no_mirror`, Freischaltung und fehlende Läuterung | DECISIONS Q12, Q18 |
| 2026-12-02 | 15 | V1–V7 mit Arbeitsstand | V1–V7 als entschieden markiert (Verweise auf DECISIONS) | `DECISIONS.md` |
| 2026-12-04 | 6.3.1, 6.9, 14 | Ausweichsperre 4 s (Madness-Alternative, Black Covenant) | `dash_lock` ≤ 3 s je Sperre, Ankündigung ≥ 0,5 s, mind. 6 s Abstand; Madness-Alternative: 4-s-Phase mit −35 % Tempo, davon 3 s Sperre | Abschlussrunde (project-director); COMBAT 12.4 |
| 2026-12-04 | 6.3.1 | Zugeffekte ≤ 120 u/s | zusätzlich ≤ 60 % des aktuellen Tempos bei Verlangsamung (78 u/s in der Phase) | Abschlussrunde (project-director); Kanon 8.6 |
| 2026-12-04 | 6.8, 14 | „Gegner und Projektile“ als Umriss | Umriss nur für Spieler-Projektile; Gegnerprojektile unverändert lesbar | Abschlussrunde (project-director) |
| 2026-12-04 | 8.2 | geheimes Ende „bei dauerhaftem Pegel 100“ | präzisiert: `corruption_permanent` = 100 im Moment des Siegs, temporäre zählt nicht | Abschlussrunde (project-director); GDD 10.6, DECISIONS 4 |
