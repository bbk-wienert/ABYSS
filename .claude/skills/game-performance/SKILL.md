---
name: game-performance
description: Performance von ABYSS im Browser – FPS, Rendering, Draw Calls, Object Pooling, Garbage Collection, Speicherverbrauch, Partikel und viele gleichzeitige Gegner. Verwenden beim Optimieren, beim Profilen oder bei neuem Code in heißen Pfaden.
---

# Game Performance

## Zweck
Stabile 60 FPS auf durchschnittlicher Hardware, auch mit hunderten Gegnern, Projektilen und Partikeleffekten.

## Anwendungsfälle
- Ruckler, FPS-Einbrüche oder wachsender Speicherverbrauch.
- Neuer Code im Game Loop, in Kollisionen oder bei Effekten.
- Review vor einem Release.

## Arbeitsanweisungen
1. **Erst messen, dann optimieren.** Nutze das Performance-Profil der Browser-DevTools, den Memory-Tab und eine FPS-Anzeige im Debug-Modus.
2. Prüfe die typischen Ursachen der Reihe nach:
   - Objekterzeugung pro Frame (Arrays, Vektoren, Closures) → wiederverwenden oder poolen.
   - Zu viele Draw Calls → Texture-Atlases, gleiche Textur pro Gruppe, wenige Blend-Mode-Wechsel.
   - Kollisionen ohne Gruppen oder mit O(n²)-Prüfungen → Physikgruppen oder Spatial Grid.
   - Unbegrenzte Partikel → Obergrenzen pro Emitter und insgesamt.
   - React-Rerenders durch häufige HUD-Updates → Werte drosseln, nur Änderungen senden.
3. Lege Budgets fest und halte sie ein: maximale Zahl aktiver Gegner, Projektile und Partikel.
4. Objekte außerhalb des Bildschirms brauchen keine teuren Updates wie Animation oder KI-Details.
5. Teste regelmäßig einen Stresstest-Fall, etwa Minute 10 mit voller Gegnerdichte.
6. Halte Messwerte vor und nach jeder Optimierung fest.

## Qualitätskriterien
- Keine sichtbaren GC-Spitzen im Spielverlauf.
- Speicherverbrauch steigt über mehrere Runs nicht stetig an.
- Optimierungen verschlechtern die Lesbarkeit des Codes nur dort, wo die Messung es rechtfertigt.

## Referenzen
`docs/TECHNICAL_ARCHITECTURE.md`, Skill `phaser-development`
