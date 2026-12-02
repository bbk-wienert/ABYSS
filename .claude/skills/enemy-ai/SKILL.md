---
name: enemy-ai
description: Gegnerverhalten, Bossmechaniken und Spawn-Systeme in ABYSS – Bewegungsmuster, Zustandsmaschinen, Angriffsankündigungen (Telegraphs), Wellen und Schwärme. Verwenden beim Entwerfen oder Implementieren von Gegnern, Bossen oder Gegnerwellen.
---

# Enemy AI

## Zweck
Gegner mit klaren Kampfrollen, die auch in großer Zahl performant bleiben, und Bosse mit lesbaren, fairen Mechaniken.

## Anwendungsfälle
- Neuer Gegnertyp oder neues Verhalten.
- Bossphasen und Angriffsmuster.
- Wellen- und Spawn-Logik pro Region.
- Performanceprobleme bei vielen Gegnern.

## Arbeitsanweisungen
1. Lies `docs/ENEMY_BOSS_DESIGN.md`. Jeder Gegner hat eine **Rolle**, z. B. Schwarm, Tank, Fernkämpfer, Ansturm, Unterstützer oder Elite.
2. Normale Gegner haben einfache, günstige Verhalten wie „auf den Spieler zu“, „Abstand halten und schießen“ oder „aufladen und stürmen“. Welches Verhalten ein Gegner nutzt, steht in seinen Daten.
3. Komplexe Gegner und Bosse nutzen eine explizite Zustandsmaschine (z. B. `idle → telegraph → attack → recover`).
4. **Jeder gefährliche Angriff wird angekündigt**, etwa durch eine Bodenmarkierung, ein Aufleuchten oder einen Sound. Die Mindestdauer der Ankündigung ist ein Datenwert.
5. Bosse haben Phasen mit klaren Übergängen, z. B. bei 66 % und 33 % Leben. Jede Phase führt höchstens eine neue Mechanik ein.
6. Spawns kommen aus Wellendefinitionen pro Region (Zeitpunkt, Gegnertyp, Anzahl, Spawnmuster), nicht aus Code.
7. Gegner spawnen außerhalb des sichtbaren Bereichs, aber nah genug, damit keine Leerlaufzeit entsteht.
8. Performance:
   - Gegner kommen aus einem Pool.
   - KI-Entscheidungen laufen gestaffelt, nicht für jeden Gegner in jedem Frame.
   - Die Zahl aktiver Gegner hat eine feste Obergrenze.
9. Die Bosse (Bone King, Fallen Queen, Devourer, Blood Judge, The Origin) sind eigene Entwürfe und orientieren sich nicht an Bossen anderer Spiele.

## Tests
- Zustandsübergänge der Boss-Zustandsmaschine.
- Wellenplan: Zahl der gespawnten Gegner pro Zeitabschnitt.

## Referenzen
`docs/ENEMY_BOSS_DESIGN.md`, Skills `game-performance`, `game-balancing`
