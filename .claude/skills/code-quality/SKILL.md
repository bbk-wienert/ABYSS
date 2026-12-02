---
name: code-quality
description: Codequalität in ABYSS – Lesbarkeit, Benennung, Modulgröße, Linting, Formatierung, Kommentare, Fehlerbehandlung und Review-Kriterien. Verwenden beim Review, beim Refactoring oder vor dem Abschluss einer Aufgabe.
---

# Code Quality

## Zweck
Code, den andere Agenten und Menschen schnell verstehen und sicher ändern können.

## Anwendungsfälle
- Code-Review vor einem Commit oder Pull Request.
- Refactoring.
- Einrichtung oder Anpassung von Linting und Formatierung.

## Arbeitsanweisungen
1. **Sprache:** Code, Bezeichner und Code-Kommentare auf Englisch. Kommunikation mit dem Projektinhaber auf Deutsch.
2. **Benennung:**
   - Beschreibende Namen.
   - Boolesche Werte mit `is`/`has`/`can`.
   - Funktionen als Verben.
   - Keine Abkürzungen außer etablierten (`hp`, `xp`, `dps`).
3. **Struktur:**
   - Kleine Funktionen mit einer Aufgabe.
   - Dateien mit klarer Verantwortung.
   - Frühe Rückgaben statt tiefer Verschachtelung.
4. **Keine magischen Zahlen.** Spielwerte gehören in die Daten, technische Konstanten in benannte Konstanten.
5. **Fehlerbehandlung:**
   - An Systemgrenzen (Laden von Assets, Speicherstand, Events von außen) prüfen und verständlich melden.
   - Fehler nicht stumm verschlucken.
   - Ein Error Boundary in React fängt UI-Fehler ab.
6. **Kommentare** erklären das *Warum*, nicht das *Was*. Kein auskommentierter Code.
7. **Linting/Formatierung:** Die Werkzeuge werden mit Milestone 1 festgelegt (z. B. ESLint + Prettier). Danach müssen sie ohne Fehler durchlaufen.
8. **Review-Checkliste:**
   - Typprüfung und Tests grün.
   - Keine neuen Abhängigkeiten ohne Begründung.
   - Keine Debug-Ausgaben.
   - Architekturgrenzen eingehalten.
   - Docs aktualisiert.
9. Für Aufräumarbeiten kann das Plugin `code-simplifier`, für Reviews `code-review` genutzt werden.

## Qualitätskriterien
- Ein neuer Entwickler versteht ein Modul ohne Erklärung.
- Kein Duplikat von Logik, die bereits existiert.

## Referenzen
Skills `typescript-expert`, `testing-strategy`, `game-architecture`
