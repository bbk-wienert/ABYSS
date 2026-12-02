---
name: react-development
description: React-Entwicklung für ABYSS – Menüs, HUD, Charakterauswahl, Inventar, Skilltrees und Einstellungen als Komponenten mit Hooks und State. Verwenden beim Schreiben oder Ändern von React-Komponenten.
---

# React Development

## Zweck
Schnelle, wartbare React-Oberflächen, die das laufende Spiel nicht ausbremsen.

## Anwendungsfälle
- Neue Bildschirme oder Komponenten (Hauptmenü, HUD, Level-up-Auswahl, Inventar …).
- State-Management für UI.
- Darstellung von Spieldaten, die aus Phaser kommen.

## Arbeitsanweisungen
1. Prüfe vorhandene Komponenten und Muster, bevor du neue anlegst.
2. Schreibe Funktionskomponenten mit Hooks. Eine Komponente hat eine Aufgabe. Props werden typisiert (kein `any`).
3. State:
   - Lokaler UI-State gehört in die Komponente.
   - Geteilter App-State (aktueller Bildschirm, Einstellungen, Meta-Progression) liegt an einer zentralen Stelle.
   - Füge erst dann eine State-Bibliothek hinzu, wenn sie nachweislich nötig ist.
4. Spieldaten aus Phaser kommen über den Event-Bus (siehe `phaser-react-integration`). Komponenten greifen nie direkt auf Phaser-Objekte zu.
5. HUD-Performance:
   - Werte gedrosselt aktualisieren (z. B. höchstens 10 Mal pro Sekunde).
   - `memo` und stabile Callbacks nur dort einsetzen, wo die Messung es rechtfertigt.
   - Keine großen Re-Renders pro Spiel-Frame.
6. Event-Abonnements werden in `useEffect` angelegt und im Cleanup wieder abgemeldet.
7. Texte für die Oberfläche liegen gesammelt und nicht verstreut im JSX. Das hält die Tür für eine spätere Übersetzung offen.
8. Bedienung per Tastatur und Gamepad mitdenken (siehe `game-accessibility`).

## Tests
- Komponententests für Logik und Interaktion (React Testing Library oder das im Projekt festgelegte Werkzeug).

## Referenzen
`docs/UI_UX_GUIDELINES.md`, Skills `frontend-architecture`, `game-ui-ux`
