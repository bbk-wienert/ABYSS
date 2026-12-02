---
name: dark-fantasy-art-direction
description: Art Direction von ABYSS – Dark-Fantasy-Stil mit Gothic-Architektur, verfallenen Kathedralen, verfluchten Wäldern, Blutmonden, Nebel, Asche und Runen; Farbpalette, Lesbarkeit und Asset-Konsistenz. Verwenden beim Erstellen, Beschreiben oder Prüfen von Grafiken, Effekten, Farben und visuellem Stil.
---

# Dark Fantasy Art Direction

## Zweck
Eine eigenständige, konsequent düstere visuelle Identität, in der das Spiel trotzdem gut lesbar bleibt.

## Anwendungsfälle
- Neue Sprites, Tiles, Effekte, Icons oder UI-Grafiken.
- Farbwahl für Klassen, Magieschulen, Gegner und Regionen.
- Visuelle Prüfung, ob ein Asset zum Stil passt.

## Arbeitsanweisungen
1. Lies `docs/ART_DIRECTION.md`.
2. **Farbpalette:** Schwarz, Anthrazit, Blutrot, dunkles Violett, kaltes Blau, verrottetes Grün, verwittertes Gold. Lege Paletten als Design-Tokens an (CSS-Variablen bzw. Konstanten) und verstreue keine Hex-Werte im Code.
3. **Motive:**
   - Gothic-Architektur und verfallene Kathedralen
   - Verfluchte Wälder und blutrote Monde
   - Schwarze Rüstungen
   - Nebel, Asche und düstere Partikel
   - Alte Runen und verfluchte Artefakte
   - Unheimliche Gegnerdesigns
4. **Regionen** haben jeweils einen eigenen Farbschwerpunkt und eigene Motive: Verlorener Wald, Versunkenes Königreich, Blutlande, Ewige Asche, Verdammnis, Abgrund.
5. **Lesbarkeit vor Atmosphäre:**
   - Spieler, Gegnerangriffe und Pickups heben sich klar vom Hintergrund ab.
   - Gegnerische Gefahren haben eine einheitliche Warnfarbe.
   - Der Hintergrund bleibt dunkel und kontrastarm, Interaktives ist hell und kontrastreich.
6. Der Funke des Lichts ist das visuelle Leitmotiv: warmes Licht gegen kalte Dunkelheit.
7. **Assets:** nur eigene oder korrekt lizenzierte Assets. Keine Grafiken, Figuren oder unverwechselbaren Designs aus anderen Spielen. Herkunft und Lizenz jedes Fremd-Assets werden dokumentiert.
8. Technik: einheitliche Auflösung bzw. Pixeldichte, Texture-Atlases, konsistente Lichtrichtung.

## Qualitätskriterien
- Ein Screenshot ist auch in Graustufen lesbar.
- Ein neues Asset passt neben bestehende, ohne dass es heraussticht.

## Referenzen
`docs/ART_DIRECTION.md`, Skills `game-ui-ux`, `game-accessibility`
