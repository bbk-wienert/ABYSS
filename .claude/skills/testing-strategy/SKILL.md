---
name: testing-strategy
description: Teststrategie für ABYSS – Unit-Tests für Spiellogik, Komponententests für React, End-to-End-Tests im Browser (Playwright), deterministischer Zufall und Testdaten. Verwenden beim Schreiben von Tests, beim Planen der Testabdeckung oder wenn ein neues Feature getestet werden muss.
---

# Testing Strategy

## Zweck
Jede neue Funktion wird getestet. Tests sind schnell, zuverlässig und prüfen Verhalten statt Implementierungsdetails.

## Anwendungsfälle
- Neue Funktion oder neues System.
- Ein Fehler wurde behoben → Regressionstest.
- Testabdeckung oder Testaufbau planen.

## Arbeitsanweisungen
1. **Testpyramide:**
   - **Unit** (die meisten Tests): reine Logik ohne Phaser oder React, z. B. Schaden, XP-Kurve, Upgrade-Auswahl, Verderbnispegel, Speicherstand-Migration, Event-Bus.
   - **Komponenten:** React-Komponenten mit simulierten Events.
   - **End-to-End** (wenige Tests): Spiel starten, Menü bedienen, Run beginnen, Pause. Werkzeug: Playwright.
2. Das Testwerkzeug wird mit Milestone 1 festgelegt (naheliegend für Vite: Vitest). Bis dahin keine Werkzeugwahl vorwegnehmen.
3. **Determinismus:** Zufall und Zeit werden injiziert (Seed-RNG, Fake-Timer). Kein Test hängt von echter Zeit oder echtem Zufall ab.
4. **Datenvalidierung:** Ein Test prüft alle Inhaltsdefinitionen auf Gültigkeit, z. B. eindeutige IDs, existierende Referenzen und Werte im erlaubten Bereich.
5. Jeder behobene Fehler bekommt einen Test, der ihn vorher reproduziert hat.
6. Testnamen beschreiben das Verhalten: `"grants three distinct upgrade options"`.
7. Tests liegen in `tests/` oder neben dem Code. Die gewählte Konvention wird einheitlich eingehalten.
8. Vor Abschluss einer Aufgabe: alle Tests, Typprüfung und Build laufen lassen und das Ergebnis berichten.

## Qualitätskriterien
- Die Testsuite läuft lokal in wenigen Sekunden (ohne E2E).
- Keine flackernden Tests. Ein instabiler Test wird repariert oder entfernt, nicht ignoriert.

## Referenzen
`docs/TECHNICAL_ARCHITECTURE.md`, Skills `bug-hunting`, `code-quality`
