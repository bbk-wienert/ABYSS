---
name: magic-system
description: Magiesystem von ABYSS – Elementarmagie, Nekromantie, Blutmagie, Seelenmagie, Chaosmagie, Schattenmagie und Verderbnismagie mit Zaubern, Ressourcen und Synergien. Verwenden beim Entwerfen oder Implementieren von Zaubern und Magieschulen.
---

# Magic System

## Zweck
Sieben Magieschulen mit klarer eigener Identität, die untereinander und mit Union-Klassen sinnvoll kombinierbar sind.

## Anwendungsfälle
- Neue Magieschule, neuer Zauber oder neue Zauber-Synergie.
- Ressourcen und Kosten von Magie (Mana, Leben, Seelen, Verderbnis …).
- Zusammenspiel von Magie und Waffen bei Union-Klassen.

## Arbeitsanweisungen
1. Lies `docs/MAGIC_SYSTEM.md`. Jede Schule hat ein eigenes **Thema**, eine eigene **Mechanik** und einen eigenen **Preis**, zum Beispiel:
   - Blutmagie kostet Leben.
   - Nekromantie lebt von Leichen und Beschwörungen.
   - Seelenmagie sammelt Seelen von Kills.
   - Chaosmagie arbeitet mit Zufall und hoher Varianz.
   - Verderbnismagie ist eng mit dem Verderbnissystem verknüpft.
   Was in den Docs festgelegt ist, gilt. Weiche nicht ohne Abstimmung davon ab.
2. Zauber verwenden dieselben Effekt-Bausteine wie Fähigkeiten (siehe `ability-design`). Ihre Schule steht als Tag in den Daten.
3. Synergien zwischen Schulen werden über Tags und Statuseffekte definiert, nicht über Einzelfälle im Code.
4. Arcane-Power-Klassen nutzen ausschließlich Magie. Union-Klassen verbinden Magie mit Waffen (z. B. Verzauberung der Klinge). Way-of-Steel-Klassen haben keine aktive Magie.
5. Jede Schule bekommt eine eigene Farbe und Effektsprache, abgestimmt mit `dark-fantasy-art-direction`.
6. Ressourcen sind als Daten pro Schule beschrieben: Maximum, Regeneration, Kosten.

## Qualitätskriterien
- Jede Schule spielt sich spürbar anders, nicht nur mit anderer Farbe.
- Starke Magie hat einen sichtbaren Preis.

## Referenzen
`docs/MAGIC_SYSTEM.md`, `docs/CORRUPTION_SYSTEM.md`, Skills `ability-design`, `corruption-system`
