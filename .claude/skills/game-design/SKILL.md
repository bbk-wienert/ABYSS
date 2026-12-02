---
name: game-design
description: Spielkonzept, Spielschleifen und Feature-Design für ABYSS – THE LAST SPARK. Verwenden, wenn ein neues Gameplay-Feature entworfen, ein Designdokument in docs/ geschrieben oder geprüft wird, ob eine Idee zum Gesamtkonzept passt (core loop, game design, feature design).
---

# Game Design

## Zweck
Hält das Spielkonzept von ABYSS zusammenhängend. Jede Mechanik muss zur Kernfantasie passen: Der letzte Funke des Lichts kämpft gegen eine erdrückende Übermacht der Dunkelheit.

## Anwendungsfälle
- Ein neues Feature (Klasse, System, Region, Modus) soll entworfen werden.
- Ein Designdokument in `docs/` wird erstellt oder überarbeitet.
- Es soll geprüft werden, ob zwei Mechaniken einander widersprechen.
- Eine Anforderung muss in umsetzbare Aufgaben zerlegt werden.

## Arbeitsanweisungen
1. Lies zuerst `docs/GAME_DESIGN.md` und das passende Systemdokument (`CLASS_SYSTEM.md`, `COMBAT_SYSTEM.md` …).
2. Formuliere das Feature in einem Satz: *Was tut der Spieler, und warum macht das Spaß?*
3. Ordne das Feature in die Spielschleife ein: Charakterauswahl → Regionsauswahl → Gegnerwellen → XP → Level-up (3 Auswahlen) → Boss → Belohnung → Meta-Progression.
4. Beschreibe Regeln präzise: Auslöser, Wirkung, Dauer, Abklingzeit, Stapelbarkeit, Wechselwirkung mit anderen Systemen.
5. Lege alle Zahlenwerte als Datenfelder fest, nicht als Fließtext. Schreibe Startwerte und gib an, wie sie skalieren.
6. Prüfe Widersprüche gegen die Grundregeln:
   - Way of Steel nutzt **keine aktive Magie**.
   - Arcane Power nutzt **keine klassischen Nahkampfwaffen**.
   - Union verbindet beides.
   - Verderbnis bringt immer einen Vorteil **und** einen Nachteil.
7. Prüfe den Umfang: Passt das Feature in einen Run von etwa zehn Minuten? Ist es auf dem Bildschirm lesbar, wenn hunderte Gegner zu sehen sind?
8. Schreibe offene Fragen ans Ende des Dokuments und entscheide sie nicht stillschweigend.

## Qualitätskriterien
- Keine Kopie von Mechaniken, Namen oder Inhalten anderer Spiele. Genre-Konventionen wie Auto-Attack oder Upgrade-Auswahl sind erlaubt.
- Jede Mechanik bietet eine klare Spielerentscheidung oder ein klares Feedback.
- Kernentscheidungen werden nur mit Zustimmung des Projektinhabers geändert.

## Referenzen
`docs/GAME_DESIGN.md`, `docs/DEVELOPMENT_ROADMAP.md`
