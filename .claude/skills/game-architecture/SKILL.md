---
name: game-architecture
description: Architektur der Spiellogik – Systeme, Datenmodelle, Zustände, Events und Modulgrenzen in ABYSS. Verwenden, wenn ein neues System geplant, Code strukturiert oder eine Schnittstelle zwischen Modulen festgelegt wird (game architecture, systems, data-driven design).
---

# Game Architecture

## Zweck
Eine modulare, datengetriebene Architektur, in der neue Klassen, Waffen, Gegner und Fähigkeiten ohne Umbau hinzukommen.

## Anwendungsfälle
- Ein neues Gameplay-System wird geplant.
- Es ist unklar, wo Code hingehört.
- Zwei Systeme sollen miteinander kommunizieren.
- Refactoring wegen wachsender Abhängigkeiten.

## Arbeitsanweisungen
1. Untersuche die bestehende Struktur und `docs/TECHNICAL_ARCHITECTURE.md`. Ändere nichts, bevor du beides verstanden hast.
2. Trenne drei Ebenen:
   - **Daten:** Definitionen von Klassen, Waffen, Gegnern und Upgrades als typisierte, serialisierbare Objekte.
   - **Logik:** reine Funktionen und Systeme ohne Rendering, z. B. Schadensberechnung oder Upgrade-Auswahl.
   - **Darstellung:** Phaser-Objekte und React-Komponenten.
3. Neue Inhalte kommen über Daten hinzu, nicht über neue Klassenhierarchien. Bevorzuge Komposition (Komponenten, Effekte) statt Vererbung.
4. Jedes System hat eine kleine öffentliche Schnittstelle. Andere Systeme greifen nicht auf interne Felder zu.
5. Systemübergreifende Ereignisse wie `enemyKilled`, `playerLevelUp` oder `bossDefeated` laufen typisiert über Events, nicht über direkte Referenzen.
6. Der Zustand eines Runs (Run State) bleibt getrennt vom dauerhaften Zustand (Meta-Progression, Speicherstand).
7. Dokumentiere jede neue Schnittstelle in `docs/TECHNICAL_ARCHITECTURE.md`.
8. Nimm neue Abhängigkeiten nur mit schriftlicher Begründung auf.

## Qualitätskriterien
- Keine zirkulären Imports.
- Logik ist ohne Phaser oder React testbar.
- Ein neuer Gegner oder eine neue Waffe braucht im Idealfall nur neue Daten und Assets.

## Referenzen
`docs/TECHNICAL_ARCHITECTURE.md`, Skills `frontend-architecture`, `typescript-expert`
