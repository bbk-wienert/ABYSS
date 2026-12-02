---
name: ability-design
description: Fähigkeitendesign für ABYSS – passive, aktive und ultimative Fähigkeiten, Abklingzeiten, Ressourcen, Skalierung, Evolutionen und Synergien. Verwenden beim Entwerfen oder Implementieren einer Fähigkeit oder eines Upgrades.
---

# Ability Design

## Zweck
Fähigkeiten, die sich gut anfühlen, im Getümmel lesbar sind und mit den übrigen Systemen zusammenspielen.

## Anwendungsfälle
- Neue Fähigkeit oder neues Fähigkeits-Upgrade.
- Fähigkeit wirkt zu schwach, zu stark oder unklar.
- Evolution oder Synergie zwischen zwei Fähigkeiten.

## Arbeitsanweisungen
1. Bestimme den Typ: **passiv** (dauerhaft), **automatisch** (löst selbst aus, Survivors-typisch), **aktiv** (Spielereingabe) oder **ultimativ**.
2. Beschreibe die Fähigkeit vollständig als Daten:
   - Auslöser (Timer, Treffer, Kill, Schaden erhalten, Level-up …)
   - Zielauswahl (nächster Gegner, Zufall, Richtung, Fläche um den Spieler)
   - Wirkung (Schaden, Statuseffekt, Beschwörung, Buff)
   - Abklingzeit, Kosten, Dauer, Reichweite, Fläche
   - Skalierung pro Upgrade-Stufe und Maximalstufe
   - Tags (z. B. `fire`, `projectile`, `aoe`, `summon`) für Synergien
3. Baue Fähigkeiten aus wiederverwendbaren Effekt-Bausteinen zusammen (Projektil, Fläche, Aura, Kette, Beschwörung). Schreibe keinen Einzelcode pro Fähigkeit.
4. Prüfe die Pfadregel. Way-of-Steel-Fähigkeiten sind physische Techniken, keine Zauber.
5. Jede Upgrade-Stufe bringt eine spürbare Änderung. Kleine Prozentschritte allein reichen nicht.
6. Lesbarkeit: Die Fähigkeit ist auch bei voller Gegnerdichte erkennbar. Effekte des Spielers dürfen gegnerische Angriffsankündigungen nicht verdecken.
7. Lege fest, mit welchen Tags die Fähigkeit synergiert und ob es eine Evolution gibt (Bedingung + Ergebnis).

## Qualitätskriterien
- Jede Fähigkeit lässt sich in einem Satz erklären.
- Upgrade-Texte nennen konkrete Zahlen und werden aus den Daten erzeugt.

## Referenzen
`docs/CLASS_SYSTEM.md`, `docs/MAGIC_SYSTEM.md`, Skills `class-design`, `magic-system`, `game-balancing`
