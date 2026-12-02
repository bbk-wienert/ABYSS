---
name: corruption-system
description: Verderbnissystem von ABYSS – riskante Verbesserungen mit Vor- und Nachteilen (z. B. Bloodlust, Shadowheart, Madness, Soul Hunger), Verderbnisstufen und ihre Folgen. Verwenden beim Entwerfen, Balancieren oder Implementieren von Verderbnis-Mechaniken.
---

# Corruption System

## Zweck
Macht hat einen Preis. Verderbnis bietet dem Spieler verlockende Stärke und verlangt dafür ein echtes Risiko.

## Anwendungsfälle
- Neue Verderbnis-Verbesserung entwerfen.
- Verderbnisstufen, Schwellen und Folgen festlegen.
- Darstellung von Verderbnis im HUD und in der Spielwelt.

## Arbeitsanweisungen
1. Lies `docs/CORRUPTION_SYSTEM.md`.
2. Jede Verderbnis-Verbesserung hat **immer**:
   - einen Vorteil (konkret, mit Zahlen),
   - einen Nachteil, der den Spielstil verändert, z. B. „Heilung halbiert“, „Leben sinkt ohne Kills“ oder „Steuerung zeitweise verzerrt“,
   - einen Verderbniswert, der zum Gesamtpegel beiträgt.
3. Schwellen auf dem Gesamtpegel lösen zusätzliche Effekte aus, sowohl Vorteile als auch Nachteile. Die Schwellen stehen in den Daten.
4. Die Auswahl ist immer freiwillig. Der Spieler sieht Vor- und Nachteil vollständig, bevor er sich entscheidet.
5. Nachteile dürfen das Spiel schwerer machen, aber nicht unfair: keine unsichtbaren Effekte, kein Kontrollverlust ohne Ankündigung.
6. Verknüpfe Verderbnis mit der Verderbnismagie und mit Meta-Belohnungen (z. B. mehr Belohnung bei höherer Verderbnis), sofern die Docs das vorsehen.
7. Visuelle Rückmeldung: steigende Verderbnis verändert Charakter, HUD und Umgebung sichtbar (abgestimmt mit `dark-fantasy-art-direction`).
8. Auch Verderbnis-Effekte werden mit den gemeinsamen Effekt-Bausteinen umgesetzt.

## Tests
- Pegelberechnung und das Auslösen von Schwellen.
- Vor- und Nachteil werden zusammen angewendet und zusammen entfernt.

## Referenzen
`docs/CORRUPTION_SYSTEM.md`, Skills `game-balancing`, `magic-system`
