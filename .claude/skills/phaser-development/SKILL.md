---
name: phaser-development
description: Implementierung mit Phaser 3 – Scenes, Game Objects, Arcade Physics, Input, Kamera, Tweens, Partikel und Asset-Loading. Verwenden beim Schreiben oder Ändern von Code in der Phaser-Schicht von ABYSS (Spielwelt, Bewegung, Gegner, Projektile, Kollisionen, Game Loop).
---

# Phaser Development

## Zweck
Sauberer, performanter Phaser-3-Code für die Spielwelt von ABYSS.

## Anwendungsfälle
- Neue Scene, neues Game Object oder neues Gameplay-System in Phaser.
- Bewegung, Kollisionen, Projektile, Kamera, Effekte.
- Laden und Verwalten von Assets.

## Arbeitsanweisungen
1. Lies die bestehende Scene-Struktur und `docs/TECHNICAL_ARCHITECTURE.md`, bevor du Code schreibst.
2. **Scenes** haben klare Aufgaben, etwa Boot, Preload und Game. Halte `update()` schlank und delegiere an Systeme.
3. **Physik:** Nutze Arcade Physics. Fasse Kollisionen über `physics.add.group` und `overlap`/`collider` zwischen Gruppen zusammen, nicht pro Objekt.
4. **Pooling:** Projektile, Gegner, Schadenszahlen und Pickups kommen aus Pools (`group.get()`, `setActive(false).setVisible(false)`). Erzeuge im Game Loop keine neuen Objekte.
5. **Zeit:** Bewegung und Timer hängen von `delta` ab. Verwende `this.time` und Tweens statt `setTimeout`/`setInterval`.
6. **Daten:** Werte wie Geschwindigkeit, Schaden oder Spawnraten kommen aus Datendefinitionen und werden nicht im Code festgelegt.
7. **Kommunikation mit React** läuft nur über den Event-Bus (siehe Skill `phaser-react-integration`).
8. **Aufräumen:** Melde Event-Listener, Timer und Tweens in `shutdown`/`destroy` ab.
9. **Assets:** Lade Assets zentral in der Preload-Scene und nutze Texture-Atlases. Asset-Keys stehen als Konstanten, nicht als Strings im Code verstreut.
10. Teste reine Logik (Formeln, Zustandsmaschinen) ohne Phaser-Abhängigkeit.

## Qualitätskriterien
- Kein `any`. Phaser-Typen werden korrekt verwendet.
- Keine Allokationen pro Frame in heißen Pfaden.
- Ein Szenenwechsel hinterlässt keine Listener- oder Speicherlecks.

## Referenzen
`docs/TECHNICAL_ARCHITECTURE.md`, Skills `game-performance`, `phaser-react-integration`
