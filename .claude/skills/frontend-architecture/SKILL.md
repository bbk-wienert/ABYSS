---
name: frontend-architecture
description: Frontend-Architektur von ABYSS – Ordnerstruktur, Modulgrenzen, Vite-Konfiguration, Build, Umgebungsvariablen, Asset-Pipeline und Abhängigkeiten. Verwenden beim Strukturieren des Projekts, beim Hinzufügen von Abhängigkeiten oder bei Build-Fragen.
---

# Frontend Architecture

## Zweck
Eine klare Projektstruktur, ein schneller Build und so wenige Abhängigkeiten wie möglich.

## Anwendungsfälle
- Neue Ordner oder Module anlegen.
- Vite-, `tsconfig`- oder Build-Konfiguration ändern.
- Eine neue Abhängigkeit hinzufügen.
- Assets einbinden oder die Bundle-Größe prüfen.

## Arbeitsanweisungen
1. Halte dich an die in `docs/TECHNICAL_ARCHITECTURE.md` festgelegte Ordnerstruktur. Änderungen daran werden dort zuerst dokumentiert.
2. Trenne die Bereiche nach Verantwortung:
   - UI (React)
   - Spiel (Phaser)
   - gemeinsame Logik und Daten
   - Event-Bus
   - Hilfsfunktionen
3. Imports laufen nur in die erlaubte Richtung: UI und Spiel dürfen gemeinsame Logik importieren, aber UI und Spiel importieren sich nicht gegenseitig.
4. **Neue Abhängigkeiten:**
   - Prüfe zuerst, ob die Aufgabe ohne Paket lösbar ist.
   - Prüfe Größe, Wartung, Lizenz und Sicherheit.
   - Begründe die Wahl im Commit oder in den Docs.
5. Vite:
   - Konfiguration minimal halten.
   - Pfad-Aliase nur, wenn sie in `tsconfig` und Vite identisch sind.
   - Phaser in einen eigenen Chunk auslagern, falls die Bundle-Größe das rechtfertigt.
6. Statische Assets liegen in `public/` oder werden importiert. Das Verfahren ist einheitlich und dokumentiert.
7. Umgebungsvariablen nur mit `VITE_`-Präfix und ohne Geheimnisse. Alles im Frontend ist öffentlich.
8. Nach Änderungen an Build oder Konfiguration: Production-Build ausführen und die Vorschau prüfen.

## Qualitätskriterien
- `npm run build` ist erfolgreich und erzeugt keine neuen Warnungen.
- Keine ungenutzten Abhängigkeiten in `package.json`.

## Referenzen
`docs/TECHNICAL_ARCHITECTURE.md`, Skills `game-architecture`, `release-checklist`
