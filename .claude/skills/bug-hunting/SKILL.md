---
name: bug-hunting
description: Systematische Fehlersuche in ABYSS – Reproduktion, Eingrenzung, Ursachenanalyse und Fix mit Regressionstest, inklusive typischer Fehler in Phaser, React und Browser. Verwenden, wenn etwas kaputt ist, abstürzt, ruckelt oder sich unerwartet verhält.
---

# Bug Hunting

## Zweck
Fehler an der Ursache beheben, nicht am Symptom, und belegen, dass sie behoben sind.

## Anwendungsfälle
- Absturz, Fehlermeldung in der Konsole, falsches Verhalten.
- Fehler tritt nur manchmal oder nur nach längerer Spielzeit auf.
- Speicherleck oder Performance-Einbruch.

## Arbeitsanweisungen
1. **Reproduzieren:** Schreibe genaue Schritte, erwartetes und tatsächliches Verhalten sowie Browser und Version auf. Ohne Reproduktion keine Behauptung, der Fehler sei behoben.
2. **Eingrenzen:** Untersuche das kleinste betroffene System. Nutze Logs, Breakpoints und Seed-Zufall, damit der Fehler reproduzierbar wird.
3. **Hypothesen prüfen,** nicht raten. Bestätige jede Vermutung mit einem Experiment.
4. **Typische Ursachen in diesem Stack:**
   - Doppelte Phaser-Instanz durch React Strict Mode oder Hot Reload.
   - Nicht abgemeldete Event-Listener nach Szenenwechsel → doppelte Auslösung.
   - Gepoolte Objekte werden mit altem Zustand wiederverwendet (fehlender Reset).
   - Zeitabhängige Logik ohne `delta` → anderes Verhalten bei anderer Bildrate.
   - Veralteter State in React-Closures (stale closure).
   - Audio blockiert vor der ersten Benutzerinteraktion.
5. **Fix:** Behebe die Ursache mit möglichst kleiner Änderung. Schreibe einen Regressionstest, der vorher fehlschlägt und nachher besteht.
6. Prüfe, ob derselbe Fehler an ähnlichen Stellen existiert.
7. **Bericht:** Ursache, Fix, Test und betroffene Dateien.

## Qualitätskriterien
- Kein Fix ohne verstandene Ursache.
- Keine Fehler durch `try/catch` verschlucken.

## Referenzen
Skills `testing-strategy`, `game-performance`, `phaser-react-integration`
