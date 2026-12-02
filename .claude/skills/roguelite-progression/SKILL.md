---
name: roguelite-progression
description: Progression in ABYSS – XP, Level-ups, Upgrade-Auswahl mit drei Optionen, Relikte, Freischaltungen, permanente Verbesserungen, Achievements und Speicherstand. Verwenden beim Entwerfen oder Implementieren von Run- oder Meta-Progression.
---

# Roguelite Progression

## Zweck
Eine motivierende Progression innerhalb eines Runs und über viele Runs hinweg, ohne dass Meta-Upgrades das Können des Spielers ersetzen.

## Anwendungsfälle
- XP-Kurve und Ablauf beim Level-up.
- Upgrade-Pool und Auswahlregeln.
- Freischaltungen, Relikte, permanente Upgrades, Achievements.
- Speichern und Laden des Meta-Fortschritts.

## Arbeitsanweisungen
1. Lies `docs/PROGRESSION_SYSTEM.md`.
2. Trenne strikt:
   - **Run-Progression:** XP, Level, gewählte Upgrades. Wird am Ende des Runs verworfen.
   - **Meta-Progression:** Währung, Freischaltungen, permanente Verbesserungen, Achievements. Wird gespeichert.
3. Die XP-Kurve ist eine parametrisierte Funktion. Die Parameter stehen in den Daten, nicht als Tabelle im Code.
4. Beim Level-up werden **drei Optionen** aus einem gewichteten Pool gezogen. Dabei gilt:
   - Es gibt keine Duplikate.
   - Das Maximallevel eines Upgrades wird beachtet.
   - Klassen- und Pfadbeschränkungen werden beachtet (Way of Steel bekommt keine aktiven Zauber).
   - Voraussetzungen und Synergien werden beachtet.
5. Die Zufallsauswahl nutzt einen injizierbaren Zufallsgenerator mit Seed, damit sie testbar ist.
6. Der Speicherstand hat ein Versionsfeld und eine Migrationsfunktion. Alte Speicherstände dürfen nicht kaputtgehen.
7. Meta-Upgrades sind spürbar, aber begrenzt. Notiere für jedes Upgrade den maximalen Gesamteffekt.
8. Freischaltbedingungen stehen in den Daten (Bedingungstyp + Parameter).

## Tests
- Die Auswahl liefert immer drei gültige, unterschiedliche Optionen. Ist der Pool kleiner, liefert sie weniger, aber stürzt nicht ab.
- Speichern → Laden → Migration einer älteren Version.

## Referenzen
`docs/PROGRESSION_SYSTEM.md`, Skills `game-balancing`, `corruption-system`
