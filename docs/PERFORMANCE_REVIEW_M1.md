# Performance-Review Milestone 1 – Technical Foundation

Stand: 2026-12-02 · Autor: **performance-engineer** · Status: Prüfbericht (kein Code geändert)

Gegenstand: technische Grundlage aus Milestone 1 (Vite 8.4 + React 19 + TypeScript 6 + Phaser 3.90.0), gemessen gegen `TECHNICAL_ARCHITECTURE.md` Abschnitt 9.2 (Event-Raten) und 13 (Performance-Regeln, vorläufige Budgets).

## Inhalt

1. Zusammenfassung
2. Messumgebung und Methode
3. Messwerte
4. Befunde (nach Schweregrad)
5. Budget-Vorschlag M1/M2 (zur Übernahme durch den software-architect)
6. Manuelle Messanleitung für den Projektinhaber
7. Offene Punkte

---

## 1. Zusammenfassung

- **Ergebnis M1-Messpunkt (`?stress=300`):** stabil **60 FPS**. Frame-Zeit p50 16,7 ms, p99 16,9–17,3 ms, keine Frames über 33 ms in 16 von 17 Messläufen. Hauptthread-Last im Run ≈ 50–115 ms pro Sekunde (≈ 0,8–1,9 ms pro Frame, inklusive Messwerkzeug). Das Budget „Spiel-Logik ≤ 6 ms bei 300 Gegnern“ wird um mehr als den Faktor 3 unterschritten.
- **Aber:** Der Stresstest misst nur Bewegung und Zeichnen von 300 Sprites. Arcade-Physik, Kollisionen, Separation, Animationen, Partikel und Projektile fehlen noch. Das Ergebnis ist eine **Untergrenze** und kein Nachweis für M2 (Befund P-M1).
- **Heiße Pfade:** `GameScene.update`, Stresstest-Pool, Bewegungs-Systeme, HUD-Reporter, Perf-Sampler und `emit` des Event-Busses sind allokationsfrei. Snapshots werden nur beim Senden erzeugt (≤ 10 Hz bzw. 2 Hz).
- **Lebenszyklus:** eine Canvas-Instanz trotz StrictMode. Bus-Handler im Menü 11, im Run 13, nach jedem Run wieder 11 (12 Runs geprüft). DOM-Knoten (87) und JS-Event-Listener (197) bleiben konstant. Im Menü schläft der Loop (≈ 0,3 ms CPU/s).
- **Bundle:** App-Einstieg 82 KB gzip, Phaser-Chunk 323 KB gzip, lazy über `import('@/game')`. Beides liegt im Budget.
- **Browser-Smoke-Test (Production-Build, Edge headless):** Das Hauptmenü rendert, Phaser lädt und der Status „Bereit zum Aufbruch“ erscheint. Es gab keine Skriptfehler. Einzige Konsolenmeldung der Seite: `favicon.ico` 404.
- **Kein kritischer und kein hoher Befund.** 2 mittlere, 6 niedrige und 6 informative Befunde, siehe Abschnitt 4.

## 2. Messumgebung und Methode

| Punkt | Wert |
|---|---|
| Gerät | Windows 11 Home 10.0.26200, iGPU **AMD Radeon(TM) Graphics** (ANGLE / Direct3D 11), entspricht etwa dem „durchschnittlichen Laptop“ |
| Browser | Google Chrome (headless=new, echte GPU, `--enable-gpu`), Microsoft Edge (headless) für den Smoke-Test |
| Build | `npm run build` (Production); Messung des Stresstests auf dem **Dev-Server**, weil `?stress`/`?debug` nur mit `import.meta.env.DEV` wirken (Befund P-L3) |
| Dev-Server | Vite-Dev-Server über die JS-API mit `hmr: false`, `watch: null` (Port 5174). Grund: Parallele Änderungen anderer Agenten an `src/shared/content/*` hatten beim ersten Versuch Seiten-Reloads mitten in der Messung ausgelöst |
| Werkzeug | eigenes Node-Skript (nur Node-Bordmittel: `WebSocket`, `fetch`) über das Chrome DevTools Protocol; **keine** neuen Pakete. Erfasst werden: rAF-Frame-Abstände (unabhängig von Phasers geglättetem `delta`), `Performance.getMetrics` (TaskDuration, ScriptDuration, LayoutCount, RecalcStyleCount, JSHeapUsedSize, JSEventListeners, Nodes), DOM-Text des Perf-Panels, `gameBus.listenerCount()` (gleiche Modulinstanz über den Dev-Server), Anzahl der `<canvas>` |
| Ablauf je Run | „Aufbrechen“ klicken → 3 s Aufwärmen → Messfenster (20 s im ersten Run, sonst 8 s) → Esc (Pause, 2 s messen) → „Aufgeben“ → „Run aufgeben“ → GC erzwingen → Heap, Listener und Knoten im Menü messen |
| Einschränkungen | headless, Fenster 1920 × 1080, 60-Hz-Takt; Spieler steht still (Gegner laufen auf ihn zu); Rechner nicht isoliert (andere Agenten aktiv) → einzelne Ausreißer möglich; Dev-Build von React (StrictMode) |

## 3. Messwerte

### 3.1 Build und Bundle (`npm run build`, Vite 8.4.0 / Rolldown, Build-Zeit 0,67 s, mit `tsc -b` 9,3 s)

| Datei | roh | gzip (Vite) | brotli | Laden |
|---|---|---|---|---|
| `index.html` | 0,61 KB | 0,36 KB | – | sofort |
| `assets/index-*.css` | 17,5 KB | 4,0 KB | 3,5 KB | sofort |
| `assets/rolldown-runtime-*.js` | 0,6 KB | 0,35 KB | 0,3 KB | `modulepreload` |
| `assets/index-*.js` (React, App, UI, Bridge, Daten) | 259,9 KB | **81,7 KB** | 68,4 KB | sofort (Einstieg) |
| `assets/game-*.js` (Phaser + `src/game`) | 1 208,1 KB | **323,4 KB** | 250,2 KB | **lazy**: `import('./game-*.js')` aus dem Einstieg, erst nach dem ersten Render von `GameContainer` |

- **Code-Splitting korrekt:** Der Einstiegs-Chunk enthält kein Phaser. Der Phaser-Chunk wird nicht vorgeladen (kein `modulepreload`), das Menü erscheint also vor dem Phaser-Download.
- **Ladereihenfolge:** HTML → CSS + Einstieg (+ Runtime) → React rendert das Menü → `useEffect` in `GameContainer` → `acquireGame` → `import('@/game')` → Boot → Preload → `gameReady`.
- Vergleich Phaser-Varianten (minifiziert, gzip): Vollversion 309 KB, `phaser-arcade-physics` 277 KB. Die Vollversion enthält Matter.js (Befund P-L5).

### 3.2 Laufzeit: Stresstest (Chrome headless, echte iGPU)

| Szenario | Läufe | FPS (rAF) | p50 / p95 / p99 Frame | max Frame | Frames > 20 ms | Hauptthread (Task) | davon Skript | Layouts/s | Style-Recalc/s |
|---|---|---|---|---|---|---|---|---|---|
| `?debug=1` (0 Gegner) | 2 | 59,98 | 16,7 / 16,8–17,0 / 17,0–17,2 ms | 18,3 ms | 0 | 62–65 ms/s | 28 ms/s | 1 | 0 |
| `?debug=1&stress=300` | 17 | 59,85–59,98 (1 Lauf 57,6) | 16,7 / 16,8–17,0 / 16,9–17,3 ms | 17,3–21,5 ms (Ausreißer: 33,4 und 100 ms) | 0–1 (Ausreißerlauf: mehrere) | 49–114 ms/s | 24–68 ms/s | 0,9–1 | 0 |

- Der Unterschied zwischen 0 und 300 Gegnern geht im Messrauschen unter. Die Kosten für 300 Sprites (Bewegung + Batch-Rendering) liegen grob bei < 0,5 ms pro Frame.
- Der Ausreißer mit 100 ms (Lauf 11 von 12) war ein einzelner Hänger. Im Code gibt es dafür keine Ursache: keine Allokationen pro Frame, keine Layout-Arbeit. Wahrscheinlich kam er von der Systemlast durch parallele Prozesse. Das Perf-Panel zeigte trotzdem „FPS 60 · Frame 16,7 ms“ (siehe Befund P-M2).
- Layouts ≈ 1/s im Run = HUD-Timer (1 Hz). Das HUD rendert also **nicht** im Spieltakt.
- Perf-Panel während aller Läufe: `FPS 60 · Frame 16,7 ms · Gegner 300 · Projektile 0 · Partikel 0`.

### 3.3 Laufzeit: Menü, Pause, Lebenszyklus

| Messgröße | Wert | Bewertung |
|---|---|---|
| Hauptthread im Hauptmenü (vor dem ersten Run) | 0,3–1,0 ms/s | Loop schläft (6.4) ✔ |
| Hauptthread im Menü nach einem Run (inkl. eigener rAF-Messschleife) | 13–30 ms/s | deutlich unter dem Run-Wert → Loop schläft wieder ✔ |
| Hauptthread im Pausenmenü | 39–87 ms/s | ≈ Run-Niveau: Phaser rendert während der Pause weiter (Befund P-L2) |
| `<canvas>`-Anzahl (Menü / Run / nach Run) | 1 / 1 / 1 | keine doppelte Instanz trotz StrictMode ✔ |
| `gameBus.listenerCount()` Menü / Run / nach Run (12×) | 11 / 13 / 11 | kein Handler-Leck ✔ |
| JS-Event-Listener / DOM-Knoten nach jedem Run | 197 / 87 (konstant über 12 Runs) | kein Leck ✔ |
| JS-Heap nach GC, nach Run 1 → 5 → 12 | 7,77 → 8,20 → 8,44 MB (+5,5 % nach 5 Runs, +8,6 % nach 12) | innerhalb ±10 %, Zuwachs pro Run fällt (0,15 → 0,01 MB) → Plateau wahrscheinlich, beobachten (Befund P-L6) |
| JS-Heap im Run | 8–11 MB, Sägezahn ±0,1–0,15 MB/s | sehr klein |
| Zeit bis Menü-Knopf / bis `gameReady` (Dev-Server, localhost, kalt) | 0,97 s / 2,9–3,9 s | Dev-Server liefert unbebündelt; Production nicht gesondert gemessen (siehe 6.4) |

### 3.4 Browser-Smoke-Test Production-Build (`vite preview`)

- Edge headless (`--headless=new --screenshot --virtual-time-budget=8000`, 1920 × 1080) gegen `http://127.0.0.1:4173/`.
- Screenshot: Das Hauptmenü ist vollständig gerendert (Titel ABYSS / THE LAST SPARK, „Aufbrechen“ fokussiert, gesperrte Einträge mit „Noch nicht verfügbar“, Einstellungen). Die Statuszeile zeigt **„Bereit zum Aufbruch“**, also sind der Phaser-Chunk und `gameReady` angekommen.
- Konsole (Seite): keine Fehler und keine Ausnahmen. Im Dev-Lauf über CDP gab es zusätzlich `favicon.ico` 404 (Befund P-L4) und je Run eine Chrome-Warnung „AudioContext was not allowed to start“ (Befund P-I6).
- Run-Screenshot (`?stress=300`): Spieler-Platzhalter in der Mitte, 300 violette Gegner, HUD (Leben 100/100, Timer, Kills, Lvl/XP) und Perf-Panel werden korrekt dargestellt.

## 4. Befunde

Schweregrade: **kritisch** (blockiert) · **hoch** (vor M2 beheben) · **mittel** (in M2 einplanen) · **niedrig** (bei Gelegenheit) · **info** (kein Handlungsbedarf, Dokumentation).

### Mittel

| ID | Befund | Ort | Empfehlung | Zuständig |
|---|---|---|---|---|
| P-M1 | **Der Stresstest misst nicht die teuren Teile.** Die Stresstest-Gegner sind reine `Image`s ohne Physik-Body, Kollision, Separation, Animation oder Tiefensortierung. Gemessen wird nur Bewegung und Batch-Rendering. Das Ergebnis (60 FPS) ist eine Untergrenze. In einem Survivors-like dominieren erfahrungsgemäß Arcade-Overlap/Separation bei 300 dynamischen Bodies sowie Projektil-gegen-Gegner-Prüfungen. | `src/game/objects/StressEnemyPool.ts:15-21`, `:56-80` | Für M2 einen zweiten Stressmodus vorsehen, der dem echten Gegner-Pfad entspricht: Pool aus `physics.add.group` mit Arcade-Bodies, `overlap(enemies, player)`, einfache Separation, animierte Sprites, dazu z. B. `?projectiles=N`. Messen mit `arcade.useTree` true/false. Danach entscheidet der Performance Engineer über ein Spatial Grid (13.1 Regel 3). | gameplay-developer (Umsetzung), performance-engineer (Messung) |
| P-M2 | **Das Perf-Panel kann Ruckler nicht zeigen.** `perfStatsUpdated` mittelt Phasers **geglättetes** `delta`: `TimeStep.smoothStep` mittelt über 10 Frames, Werte > 200 ms werden durch einen alten Wert ersetzt. Bei einem gemessenen 100-ms-Hänger zeigte das Panel weiterhin „60 FPS · 16,7 ms“. Das Budget „keine GC-Spitzen > 5 ms“ ist so im Spiel nicht prüfbar. | `src/game/scenes/GameScene.ts:95`, `:220-234`; `src/game/systems/perfSampler.ts:38-52` | `PerfSampler` mit `game.loop.rawDelta` füttern (nur im GameScene, Zugriff über `this.game.loop`) und zusätzlich die **maximale** Frame-Zeit des Fensters melden. Das erfordert ein neues Feld `maxFrameTimeMs` in `PerfStats`, also eine Schnittstellenänderung (16.1). | software-architect (Event-Map), gameplay-developer (Umsetzung), ui-ux-designer (Anzeige) |

### Niedrig

| ID | Befund | Ort | Empfehlung | Zuständig |
|---|---|---|---|---|
| P-L1 | **Budget-Werte widersprechen sich zwischen Dokumenten:** Partikel 1500 (TA 13.2) gegenüber 1200 (ART 7.7); Schadenszahlen 60 gegenüber 50; „Aktive Projektile ≤ 400“ (TA) gegenüber gegnerischen Projektilen ≤ 200 (ENEMY 8.9) ohne Spieler-Anteil; Kanon-Verweis für 300 Gegner „9.6“ (TA) gegenüber „2.2“ (GDD/ENEMY/AUDIO). | `docs/TECHNICAL_ARCHITECTURE.md` 13.2 | Werte aus Abschnitt 5 dieses Berichts übernehmen und auf eine Quelle zeigen lassen. | software-architect |
| P-L2 | **Pausenmenü verbraucht Run-Leistung.** `scene.pause()` stoppt nur `update`. Der Loop rendert weiter mit 60 Hz (gemessen 39–87 ms/s Hauptthread, ≈ Run-Niveau, dazu GPU-Last). Auf Laptops kostet das Akku und Wärme. | `src/game/scenes/GameScene.ts:111`; `src/game/core/runController.ts:35-40` | Bei Pause den Loop schlafen lassen (`game.loop.sleep()`, Canvas behält das letzte Bild) und bei `resumeRun` wecken, analog zu 6.4. Vorher prüfen, dass Fokus-Pause und `HIDDEN` damit zusammenspielen. | gameplay-developer |
| P-L3 | **Stresstest nur im Dev-Build möglich.** `readDebugOptions` liefert in Production immer `DEBUG_DISABLED`, deshalb sind `?stress` und `?debug` im minifizierten Build nicht messbar. Dev-React (StrictMode, Dev-Checks) verfälscht die Messung leicht. | `src/bridge/debugOptions.ts:9-15` | Optionaler Profiling-Build, z. B. `vite build --mode profile` mit `import.meta.env.MODE === 'profile'` als zweite Freigabe; nie im Release-Build. Kein neues Paket nötig. | web-platform-engineer |
| P-L4 | **`favicon.ico` 404** bei jedem Seitenaufruf (Dev und Preview). Das ist Konsolenrauschen und macht die Abnahme „keine Konsolenfehler“ unsauber. | `index.html` | Icon-Link ergänzen (Asset vom Art Director) oder vorläufig `<link rel="icon" href="data:,">`. | web-platform-engineer |
| P-L5 | **Phaser-Vollversion inklusive Matter.js** im Spiel-Chunk (323 KB gzip). ABYSS nutzt nur Arcade-Physik. Ein Arcade-only-Build spart etwa 32 KB gzip bzw. 107 KB roh. | `vite.config.ts` (Auflösung von `phaser`) | Frühestens ab M2 prüfen: Alias auf `phaser/dist/phaser-arcade-physics.js` oder ein Custom Build. Typen bleiben gleich. Nutzen gering, kein Muss. | web-platform-engineer |
| P-L6 | **Leichter Heap-Anstieg über Runs** (+0,67 MB in 12 Runs nach GC, Zuwachs pro Run abnehmend). Kein Listener- oder DOM-Leck. Wahrscheinlich JIT- und Dev-Modus-Effekte, nicht belegt. | – (Messung) | Im Profiling-Build (P-L3) mit 20 Runs und Heap-Snapshot-Vergleich wiederholen; bei weiterem linearem Anstieg Retainer-Analyse. | performance-engineer |

### Info (kein Handlungsbedarf)

| ID | Befund | Ort |
|---|---|---|
| P-I1 | Der Platzhalter-Boden ist ein `Graphics` mit ≈ 128 Rechtecken (6000 × 6000, Raster 96 px), das jeden Frame neu tesselliert wird. Gemessen unkritisch. Für die echte Region kommen Tiles aus dem Atlas (ART 9.2), das Objekt fällt dann weg. Sollte der Platzhalter länger leben: einmal per `generateTexture` als Kachel, dann `TileSprite`. | `src/game/objects/worldBackdrop.ts:24-33` |
| P-I2 | `StressEnemyPool.destroy()` zerstört Images, die die DisplayList beim `SHUTDOWN` schon zerstört hat (`DisplayList.start` registriert sich vor `GameScene.create`). Harmlos, weil `GameObject.destroy` ohne `scene` sofort zurückkehrt. | `src/game/objects/StressEnemyPool.ts:83-88` |
| P-I3 | Event-Bus: `emit` ist allokationsfrei (copy-on-write, kein Rest-Parameter). Der Bridge-Listener in `useGameEvent` nutzt `...args` und erzeugt damit ein Array pro Event, bei ≤ 10 Hz bedeutungslos. | `src/shared/events/eventBus.ts:132-151`; `src/bridge/useGameEvent.ts:16-18` |
| P-I4 | HUD: Widgets sind `memo` auf gerundeten Primitiven, Perf-Panel abonniert getrennt (2 Hz), Balken über `transform: scaleX`, Puls bei wenig Leben nur über `opacity`. `hudUpdated` sendet faktisch 1 Hz (nur der Timer ändert sich). Regeln aus UI_UX 9.8 eingehalten. | `src/ui/hud/Hud.tsx`, `HudWidgets.tsx`, `src/ui/styles/hud.css:92-137` |
| P-I5 | `App` ruft `readDebugOptions()` (erzeugt `URLSearchParams`) bei jedem App-Render auf. Die App rendert nur bei Zustandswechseln, daher unkritisch. Optional einmalig als Modulkonstante. | `src/app/App.tsx:92` |
| P-I6 | Chrome warnt bei jedem Run „AudioContext was not allowed to start“. Ursache in der Messung: synthetische Klicks über CDP sind keine Nutzergeste. Ein echter Klick auf „Aufbrechen“ entsperrt den Kontext. Für die Audio-Umsetzung (M2+) vormerken: Kontext beim ersten echten Klick im Menü entsperren. | Phaser `WebAudioSoundManager` |

### Geprüft und in Ordnung

- `GameScene.update` (`GameScene.ts:74-96`): keine Allokationen, keine Closures. Arbeitsobjekte sind Felder (`moveInput`, `moveDirection`, `playerPosition`), Zeit über `delta` mit Obergrenze (`frameTime.ts`).
- Stresstest-Pool: feste Größe, einmal beim Run-Start erzeugt, Wiederverwendung am Spawn-Ring, ein gemeinsamer Arbeitsvektor, eine Textur für alle Gegner (ein Batch). Begrenzung auf 300 (`gameInput.ts:8`, `GameScene.ts:169`).
- HUD-Drosselung (`hudReporter.ts`): ≤ 10 Hz **und** nur bei Änderung gerundeter Werte, Snapshot-Objekt nur beim Senden. Perf-Sampler (`perfSampler.ts`): ≤ 2 Hz, nur bei `debug`/`showFps` (`GameScene.ts:221`). `loadProgress` ≤ 10 Hz über `rateLimiter`, Abschluss immer.
- Aufräumen: `BLUR`/`HIDDEN` werden bei `SHUTDOWN` abgemeldet (`GameScene.ts:240-256`), Loader-Handler ebenso (`PreloadScene.ts:95-98`), WebGL-Kontextverlust bei `DESTROY` (`BootScene.ts:45-48`). Tasten entfernt das Keyboard-Plugin selbst (Phaser `KeyboardPlugin.shutdown` → `removeAllKeys`). Der Command-Router wird in `GameHandle.destroy` abgemeldet, Zerstörung idempotent, schlafender Loop wird zum Zerstören geweckt (`createGame.ts:31-42`).
- `gameHost`: Referenzzähler, verzögerte Zerstörung, kein Doppelstart, verwaiste Instanz nach Unmount während des Ladens wird verworfen, HMR-`dispose`. Gemessen: genau ein Canvas.
- Renderer-Konfiguration (`config.ts`): `Phaser.AUTO` (WebGL 2 über ANGLE/D3D11 aktiv), `pixelArt: true`, `antialias: false`, `roundPixels: true`, `powerPreference: 'high-performance'`, `banner: false`, Gamepad aus, `FIT` 1920 × 1080. Kamera-Follow mit `roundPixels`. Arcade-Debug nur mit `?debug=1`.
- Asset-Laden: Manifest leer, Platzhalter-Texturen einmalig in `BootScene` erzeugt, `Graphics` danach zerstört.

## 5. Budget-Vorschlag M1/M2 (zur Übernahme in `TECHNICAL_ARCHITECTURE.md` 13.2)

Referenzgerät: Laptop mit integrierter GPU (Klasse AMD Radeon Vega/680M bzw. Intel Iris Xe), aktueller Chrome, 60-Hz-Anzeige, Netzbetrieb. Alle Werte gelten im Zielszenario „Minute 8–10, 300 aktive Gegner, Flächenbuild, Verderbnisstufe 4“ (AUDIO 7.3, ENEMY 8.9). Gemessen wird mit dem Messablauf aus Abschnitt 6.

### 5.1 Bildrate und Frame-Zeit

| Messgröße | Budget | Bemerkung |
|---|---|---|
| Bildrate | **60 FPS**; p95 Frame ≤ 17,5 ms, p99 ≤ 20 ms; höchstens 1 Frame > 33 ms pro Minute | M1 gemessen: p99 ≤ 17,3 ms |
| Frame-Zeit gesamt | ≤ 16,7 ms | |
| davon Simulation (alle `update`-Systeme inkl. KI, Spawns, Waffen) | ≤ **4 ms** | |
| davon Arcade-Physik und Kollisionen | ≤ **3 ms** | zusammen mit Simulation ≤ 7 ms (bisher: Spiel-Logik ≤ 6 ms) |
| davon Render-Übergabe (Phaser CPU-Seite) | ≤ **3 ms**; ≤ **40 Draw Calls**/Frame, ≤ 8 Textur-Wechsel | Atlanten nach ART 9.2 |
| davon React/DOM | ≤ 1 ms Skript pro HUD-Takt (UI_UX 9.8), im Mittel ≤ 0,3 ms/Frame | M1: ≈ 1 Layout/s |
| GC | keine einzelne Pause > 5 ms; Allokationsrate im Run ≤ 200 KB/s | M1: Heap-Sägezahn ≈ 0,1–0,15 MB/s |
| Reserve (Browser, Compositor, Schwankung) | ≥ 5 ms | |
| Hauptmenü / Einstellungen | ≤ 2 ms CPU pro Sekunde (Loop schläft) | M1: 0,3–1 ms/s |
| Pausenmenü und Dialoge (Level-up, Altar) | ≤ 10 ms CPU pro Sekunde | nach Umsetzung von P-L2 |

### 5.2 Objektanzahl (gleichzeitig aktiv, alle gepoolt)

| Objekt | Budget | Quelle |
|---|---|---|
| Gegner gesamt (hart) | **300** = 280 normale/Wiedergänger/Horde + 20 reserviert (Elites, Wächter, Abgrundbote, Boss, Adds) | ENEMY 8.9 |
| Boss-Adds | ≤ 16 | ENEMY 8.9 |
| Gegnerische Projektile | ≤ **200**, pro Gegner ≤ 3 | ENEMY 8.9 |
| Spieler-Projektile (inkl. Beschwörungen-Geschosse) | ≤ **250** (vorläufig, in M2 messen) | neu; ersetzt „Projektile ≤ 400“ |
| Arcade-Bodies dynamisch gesamt | ≤ **800** | Gegner + Projektile + Pickups im Magnetradius |
| Pickups | ≤ **500**; darüber verschmelzen Essenz-Kristalle zum nächsten | TA 13.2 |
| Bodenmarken (Telegraphs) | ≤ 64 | ENEMY 8.9 |
| Gegnerische Zonen | ≤ 40 | ENEMY 8.9 |
| Todeseffekte | ≤ 40, darüber vereinfachte Variante | ENEMY 8.9 |
| Partikel gesamt | **≤ 1200** (200 Gegner-Gefahren reserviert, 600 Spieler, 250 Treffer/Tode, 150 Umgebung) | ART 7.7 (ersetzt 1500) |
| Emitter | ≤ 40 | ART 7.7 |
| Additive Licht-Sprites sichtbar | ≤ 48 | ART 7.7 |
| Schadenszahlen sichtbar | ≤ **50** (Zusammenfassen 150 ms) | ART 7.7 (ersetzt 60) |
| Bildschirmgroße transparente Ebenen | ≤ 3 | ART 7.7 |
| Offscreen-Gegner | keine Animation, KI-Takt ≤ 10 Hz außerhalb 1,2 × Bildschirm | game-performance |

### 5.3 Audio

| Messgröße | Budget | Quelle |
|---|---|---|
| SFX-Stimmen gleichzeitig | ≤ 40 (4 P0, 6 P1 reserviert) | AUDIO 7.3 |
| Neue SFX-Stimmen pro Frame | ≤ 12 | AUDIO 7.3 |
| Bündelungsfenster | 50 ms | AUDIO 7.3 |
| Dekodierter Ton im Speicher | Ziel ≤ 100 MB, hart ≤ 120 MB | AUDIO 8.7 |
| Audio-Mischung (Main-Thread-Anteil) | ≤ 0,5 ms/Frame | neu |

### 5.4 HUD und Events

| Messgröße | Budget |
|---|---|
| `hudUpdated` | ≤ 10 Hz und nur bei Änderung (M1: faktisch 1 Hz) |
| `perfStatsUpdated` | ≤ 2 Hz, nur Debug/`showFps` |
| React-Commits während eines Runs | ≤ 10 pro Sekunde (gesamt) |
| Layout/Style-Neuberechnungen im Run | ≤ 10 pro Sekunde |
| Neue Events > 1 Hz | nur mit dokumentierter Rate (TA 9.2) |

### 5.5 Speicher

| Messgröße | Budget |
|---|---|
| JS-Heap im Run (Production) | ≤ **150 MB**; M1: 8–11 MB |
| GPU-Texturen | ≤ **96 MB** (2048²-RGBA-Seite = 16 MB → höchstens 6 Seiten gleichzeitig: Kern, Waffen, Klasse, Region, Boss, Reserve) |
| Tab gesamt (Task-Manager, inkl. GPU-Prozess-Anteil) | ≤ 600 MB |
| Stabilität | JS-Heap nach GC über 5 Runs ±10 %, über 20 Runs ohne linearen Anstieg; Bus-Handler, DOM-Knoten, JS-Listener nach jedem Run gleich (M1: 11 / 87 / 197) |

### 5.6 Bundle und Laden

| Messgröße | Budget | M1 |
|---|---|---|
| Einstieg JS (React + App, gzip) | ≤ **120 KB** (bisher ≤ 250 KB) | 81,7 KB |
| CSS (gzip) | ≤ 20 KB | 4,0 KB |
| Spiel-Chunk (Phaser + Spielcode, gzip) | ≤ **380 KB** (Phaser ≈ 310 KB + ≤ 70 KB Spielcode) | 323,4 KB |
| Erster Download gesamt ohne Spiel-Assets | ≤ 500 KB gzip | ≈ 410 KB |
| Erster Start Assets (Kern-Atlas, UI-Ton, Schriften) | ≤ 5 MB, davon Ton ≤ 2 MB (AUDIO 8.7) | 0 |
| Pro Region / Boss (Run-Start) | ≤ 12 MB (Atlas + Ton ≤ 8 MB) / ≤ 5 MB | – |
| Zeit bis Hauptmenü | ≤ 2 s (Breitband 20 Mbit/s, Cache leer) | – |
| Zeit bis „Bereit“ (`gameReady`) | ≤ 4 s (gleiche Bedingungen) | – |
| Run-Start (Klick bis `runStarted`) | ≤ 1 s mit gecachten Region-Assets | – |

## 6. Manuelle Messanleitung für den Projektinhaber

Dauer etwa 15 Minuten. Bitte die Werte in die Tabelle in 6.5 eintragen und an den performance-engineer zurückgeben.

### 6.1 Vorbereitung

1. Laptop an das Netzteil, Energiemodus „Ausbalanciert“ oder „Beste Leistung“. Andere Programme und Browser-Tabs schließen.
2. Bildschirm auf **60 Hz** stellen (Windows-Einstellungen → System → Anzeige → Erweiterte Anzeige). Bei 120/144 Hz zeigt das Panel höhere FPS-Werte; das Budget gilt für 60 Hz.
3. Im Projektordner `npm run dev` starten.
4. Chrome öffnen, Inkognito-Fenster (keine Erweiterungen), Browserfenster maximieren.

### 6.2 Stresstest 300 Gegner

1. URL öffnen: `http://localhost:5173/?debug=1&stress=300`
2. Warten, bis unten links „Bereit zum Aufbruch“ steht, dann **Aufbrechen** klicken.
3. Oben rechts erscheint das Perf-Panel: `FPS · Frame · Gegner 300 · Projektile 0 · Partikel 0`.
4. **15 Sekunden warten**, bis sich die Gegner um den Spieler sammeln. Dann 30 Sekunden mit WASD im Kreis laufen.
5. Beobachten und notieren: niedrigster FPS-Wert, höchster Frame-Wert. **Zielwerte:** FPS ≥ 59, Frame ≤ 17,0 ms. Sichtbares Ruckeln (Kamera springt) notieren, auch wenn das Panel 60 zeigt: Das Panel glättet kurze Hänger (Befund P-M2).

### 6.3 Genaue Messung mit den DevTools

1. `F12` → Tab **Performance**. Zahnrad: „CPU: No throttling“, „Screenshots“ aus.
2. Im laufenden Run (nach den 15 s Aufwärmen) **Aufzeichnen**, 20 Sekunden mit WASD laufen, **Stopp**.
3. Ablesen:
   - Spur **Frames**: Anteil roter/gelber (verworfener/teilweiser) Frames. **Ziel: 0 rot**, höchstens vereinzelt gelb.
   - Spur **Main**: einen typischen Frame anklicken → „Animation Frame Fired“ bzw. Task-Dauer. **Ziel: ≤ 3 ms** in M1 (Budget M2: Simulation + Physik ≤ 7 ms).
   - Unten **Summary** (Gesamtzeitraum): Scripting und Rendering in ms. Geteilt durch 20 s ergibt ms pro Sekunde. **Ziel M1: Scripting ≤ 100 ms/s.**
   - Nach „GC“ bzw. „Minor GC“ suchen (Strg+F im Flame-Chart). **Ziel: keine einzelne GC > 5 ms.**
4. Dieselbe Aufzeichnung mit **„CPU: 4× slowdown“** wiederholen (simuliert ein schwaches Gerät). Notieren, ob FPS ≥ 55 bleiben.
5. `Strg+Umschalt+P` → „Show Performance monitor“. Während des Runs ablesen: **JS heap size**, **DOM Nodes**, **JS event listeners**, **Layouts / sec**, **Style recalcs / sec**. **Ziel:** Layouts/s ≤ 2, Style recalcs/s ≤ 2.

### 6.4 Lebenszyklus und Speicher (5 Runs)

1. Im Run `Esc` → Pausenmenü → **Aufgeben** → **Run aufgeben**. Das Hauptmenü erscheint.
2. Im Performance-Monitor JS-Heap, DOM-Knoten und JS-Event-Listener notieren (vorher im Memory-Tab mit dem Mülleimer-Symbol „Collect garbage“ auslösen).
3. Schritte 6.2.2 → 6.4.2 insgesamt **5-mal** wiederholen.
4. **Ziel:** DOM-Knoten und Event-Listener nach jedem Run gleich, JS-Heap nach Run 5 höchstens 10 % über Run 1. Im Hauptmenü zeigt der Performance-Monitor „CPU usage“ nahe 0 %.
5. Ladezeit Production: `npm run build`, dann `npm run preview`, URL `http://localhost:4173/`. DevTools → Network → „Disable cache“ und Drosselung „Fast 4G“ → Seite neu laden. Notieren: Zeit bis das Menü sichtbar ist (Ziel ≤ 2 s ohne Drosselung) und bis „Bereit zum Aufbruch“ (Ziel ≤ 4 s). `?stress` wirkt in Production nicht (Befund P-L3). Danach den Ordner `dist/` wieder leeren.

### 6.5 Ergebnistabelle (bitte ausfüllen)

| Messung | Ziel | Ergebnis |
|---|---|---|
| Gerät (CPU, GPU, RAM), Chrome-Version, Bildwiederholrate | – | |
| Perf-Panel FPS min / Frame max (300 Gegner) | ≥ 59 / ≤ 17,0 ms | |
| DevTools: rote Frames in 20 s | 0 | |
| DevTools: typische Main-Task-Dauer pro Frame | ≤ 3 ms | |
| DevTools: Scripting ms/s | ≤ 100 | |
| Größte GC-Pause | ≤ 5 ms | |
| 4× CPU-Drosselung: FPS | ≥ 55 | |
| Layouts/s, Style recalcs/s im Run | ≤ 2 / ≤ 2 | |
| JS-Heap nach GC Run 1 / Run 5 | ±10 % | |
| DOM-Knoten / Event-Listener nach Run 1 / Run 5 | gleich | |
| Menü sichtbar / „Bereit“ (Preview, ohne Drosselung) | ≤ 2 s / ≤ 4 s | |

## 7. Offene Punkte

| # | Punkt | Wer |
|---|---|---|
| O1 | Budgets aus Abschnitt 5 in `TECHNICAL_ARCHITECTURE.md` 13.2 übernehmen und Widersprüche (P-L1) bereinigen; ART 7.7 und ENEMY 8.9 auf 13.2 verweisen lassen | software-architect |
| O2 | `PerfStats` um `maxFrameTimeMs` erweitern, Quelle `game.loop.rawDelta` (P-M2) | software-architect → gameplay-developer, ui-ux-designer |
| O3 | Realistischer Stressmodus mit Arcade-Bodies, Overlaps und Projektilen als Abnahmekriterium für M2 (P-M1); danach Entscheidung `useTree` / Spatial Grid | gameplay-developer, performance-engineer |
| O4 | Profiling-Build ohne Debug im Release (P-L3); Favicon (P-L4) | web-platform-engineer |
| O5 | Pause: Loop schlafen lassen (P-L2) | gameplay-developer |
| O6 | Messung auf dem echten Referenz-Laptop des Projektinhabers (Abschnitt 6), vor allem mit 4× CPU-Drosselung; Heap-Verlauf über 20 Runs im Profiling-Build (P-L6) | Projektinhaber, performance-engineer |
| O7 | `render_quality` (UI_UX 12): Stufen definieren (z. B. Partikeldichte, Licht-Sprites, Nebel, Auflösungsskalierung), sobald M2-Messwerte vorliegen | performance-engineer, art-director |
