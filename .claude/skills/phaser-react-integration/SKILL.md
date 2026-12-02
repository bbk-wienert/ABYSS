---
name: phaser-react-integration
description: Integration von Phaser 3 in React für ABYSS – Game-Container, Lebenszyklus der Phaser-Instanz, Event-Bus zwischen React und Phaser, Pausieren, Szenenwechsel aus der UI. Verwenden bei allem, was beide Schichten verbindet.
---

# Phaser React Integration

## Zweck
React (Menüs, HUD) und Phaser (Spielwelt) bleiben sauber getrennt und kommunizieren über eine klar definierte, typisierte Schnittstelle.

## Anwendungsfälle
- Game-Container und Start/Stopp der Phaser-Instanz.
- HUD zeigt Spielwerte (Leben, XP, Zeit, Kills).
- Die UI löst Spielaktionen aus (Pause, Upgrade gewählt, Run beenden).
- Szenenwechsel, Hot Reload, doppelte Instanzen.

## Arbeitsanweisungen
1. Es gibt **genau eine** Phaser-Instanz. Sie wird in einer Container-Komponente in `useEffect` erzeugt und im Cleanup mit `game.destroy(true)` zerstört. Schutz gegen doppelte Erzeugung (React Strict Mode) ist Pflicht.
2. Die Kommunikation läuft **ausschließlich** über einen typisierten Event-Bus mit zentraler Event-Map:
   - Phaser → React: Zustandsänderungen (`hudUpdate`, `levelUpOptions`, `runEnded`, `sceneReady`).
   - React → Phaser: Befehle (`pauseGame`, `resumeGame`, `upgradeChosen`, `startRun`).
3. React importiert keine Phaser-Scenes, und Phaser importiert keine React-Komponenten.
4. Häufige Daten (HUD) werden gedrosselt oder nur bei Änderung gesendet, nie pro Frame.
5. Bei der Level-up-Auswahl pausiert Phaser, React zeigt die Optionen, und die Wahl geht als Event zurück.
6. Jede Seite meldet ihre Listener selbst ab: React im `useEffect`-Cleanup, Phaser beim Scene-`shutdown`.
7. Die Eingabe-Hoheit ist klar geregelt. Wenn ein React-Menü offen ist, ignoriert Phaser die Spieleingaben.
8. Dokumentiere jedes neue Event in `docs/TECHNICAL_ARCHITECTURE.md`.

## Tests
- Der Event-Bus kann ohne Phaser getestet werden: Abonnieren, Senden, Abmelden.
- Mount → Unmount → Mount erzeugt keine zweite Phaser-Instanz und keine verwaisten Listener.

## Referenzen
`docs/TECHNICAL_ARCHITECTURE.md`, Skills `react-development`, `phaser-development`
