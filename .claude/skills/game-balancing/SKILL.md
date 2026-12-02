---
name: game-balancing
description: Balancing von ABYSS – Zahlenwerte, Skalierungskurven, Schwierigkeit, Klassen- und Waffenbalance, Run-Dauer und Machtkurve. Verwenden, wenn Werte festgelegt, angepasst oder auf Ausreißer geprüft werden.
---

# Game Balancing

## Zweck
Faire, spannende Runs von etwa zehn Minuten mit einer spürbaren Machtkurve und ohne dominante Einzelstrategie.

## Anwendungsfälle
- Startwerte für Klassen, Waffen, Gegner oder Upgrades festlegen.
- Eine Option ist zu stark oder zu schwach.
- Schwierigkeitskurve pro Region oder Minute anpassen.
- Prüfen, ob Verderbnis-Upgrades Risiko und Belohnung im Gleichgewicht halten.

## Arbeitsanweisungen
1. Ändere Werte **nur in den Datendateien**, nie im Logikcode.
2. Arbeite mit Referenzgrößen:
   - Schaden pro Sekunde (DPS) eines Builds zu einem bestimmten Zeitpunkt.
   - Lebenspunkte der Gegner pro Welle.
   - Time-to-Kill für normale Gegner, Elites und Bosse.
3. Lege Zielwerte fest, bevor du Zahlen änderst (z. B. „Boss 1 fällt bei einem durchschnittlichen Build nach 60–90 s“).
4. Vergleiche Klassen nur innerhalb ihrer Rolle. Ein Tank darf weniger Schaden machen, muss aber dafür etwas bieten.
5. Prüfe Synergien auf Explosionen: Multiplikative Boni werden gedeckelt, oder ihre Kombination wird bewusst freigegeben.
6. Verderbnis: Der Vorteil soll verlockend sein, der Nachteil muss den Spielstil wirklich verändern, nicht nur eine Zahl kosten.
7. Dokumentiere jede Balanceänderung mit altem Wert, neuem Wert und Begründung (Changelog oder Abschnitt im passenden Doc).
8. Nutze, wo möglich, kleine Simulationsskripte oder Tests für DPS-Berechnungen statt Bauchgefühl.

## Qualitätskriterien
- Kein Upgrade ist in jedem Build die beste Wahl.
- Die ersten Runs sind für Einsteiger schaffbar, das Endgame fordert erfahrene Spieler.

## Referenzen
`docs/COMBAT_SYSTEM.md`, `docs/PROGRESSION_SYSTEM.md`, `docs/CORRUPTION_SYSTEM.md`
