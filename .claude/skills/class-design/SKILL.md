---
name: class-design
description: Klassendesign für ABYSS – die Pfade Way of Steel, Arcane Power und Union mit Identität, Spielstil, Waffen, Fähigkeiten, Stärken, Schwächen, Upgrades, Spezialisierungen und Synergien. Verwenden beim Entwerfen, Überarbeiten oder Implementieren einer Klasse.
---

# Class Design

## Zweck
Jede Klasse fühlt sich eigenständig an und bleibt innerhalb der Regeln ihres Pfads.

## Anwendungsfälle
- Eine neue Klasse oder Spezialisierung entwerfen.
- Eine bestehende Klasse überarbeiten oder balancieren.
- Klassen als Daten implementieren.

## Arbeitsanweisungen
1. Lies `docs/CLASS_SYSTEM.md` und prüfe, zu welchem Pfad die Klasse gehört:
   - **Way of Steel:** rein physisch, keine aktive Magie.
   - **Arcane Power:** rein magisch, keine klassischen Nahkampfwaffen.
   - **Union:** hybrid aus Waffe und Magie.
2. Fülle für jede Klasse diese Vorlage vollständig aus:
   - Identität (ein Satz Fantasie + visuelles Leitmotiv)
   - Spielstil (Distanz, Tempo, Risiko)
   - Startwaffe und erlaubte Waffentypen
   - Fähigkeiten (passiv / aktiv / ultimativ)
   - Stärken und Schwächen (je mindestens zwei, konkret)
   - Upgrades (klassenspezifischer Pool)
   - Spezialisierungen (mit spürbar unterschiedlichem Spielstil)
   - Synergien (mit Waffen, Magieschulen, Relikten, Verderbnis)
   - Freischaltbedingung
3. Grenze die Klasse von ähnlichen Klassen ab. Schreibe auf, was sie von ihrem nächsten Verwandten unterscheidet.
4. Lege die Klasse als Datendefinition an. Für Sonderverhalten werden Effekt-Komponenten wiederverwendet, statt neue Codezweige zu bauen.
5. Abstimmung: Waffen → `weapon-design`, Fähigkeiten → `ability-design`, Magie → `magic-system`.

## Qualitätskriterien
- Zwei Klassen dürfen sich nicht nur durch Zahlenwerte unterscheiden.
- Keine Klasse ist eine Kopie einer bekannten Klasse aus einem anderen Spiel.

## Referenzen
`docs/CLASS_SYSTEM.md`, Skills `ability-design`, `weapon-design`, `magic-system`, `game-balancing`
