---
name: weapon-design
description: Waffendesign für ABYSS – physische Waffen (Schwerter, Großschwerter, Dolche, Doppelklingen, Äxte, Speere, Hellebarden, Hämmer, Schilde, Bögen, Armbrüste), magische Waffen (Stäbe, Zauberstäbe, Foki, Katalysatoren) und hybride Klingen. Verwenden beim Entwerfen oder Implementieren von Waffen und Angriffsverhalten.
---

# Weapon Design

## Zweck
Jede Waffengattung hat ein unverwechselbares Angriffsverhalten und passt zu den Klassenpfaden.

## Anwendungsfälle
- Neue Waffe oder Waffengattung.
- Angriffsmuster, Reichweite, Tempo oder Trefferform ändern.
- Waffen-Upgrades und Evolutionen.

## Arbeitsanweisungen
1. Lies `docs/WEAPON_SYSTEM.md`. Ordne die Waffe einer Kategorie zu: **physisch**, **magisch** oder **hybrid** (Runenklinge, Blutklinge, Elementarklinge).
2. Definiere das Angriffsverhalten als Daten:
   - Angriffsform (Bogen-Hieb, Stoß, Rundumschlag, Projektil, Kegel, Kette, Fläche)
   - Reichweite, Breite, Angriffstempo, Schaden, Durchschlag, Knockback
   - Zielverhalten (Blickrichtung, nächster Gegner, Mauszeiger)
   - Schadensart und Tags
   - Upgrade-Stufen und Maximalstufe
3. Jede Gattung braucht eine eigene Identität:
   - Dolche: schnell und kurz.
   - Hämmer: langsam, Fläche, Betäubung.
   - Speere: lang, Linie, Durchschlag.
   - Schilde: Schutz und Konter.
   - Bögen und Armbrüste: Distanz, Projektil.
4. Prüfe, welche Klassenpfade die Waffe nutzen dürfen. Arcane Power nutzt keine klassischen Nahkampfwaffen.
5. Nutze vorhandene Angriffs-Bausteine aus dem Kampfsystem und baue keine Sonderlogik pro Waffe.
6. Treffer-Feedback (Animation, Sound, Partikel) wird pro Waffe in den Daten referenziert.

## Qualitätskriterien
- Zwei Waffen derselben Gattung unterscheiden sich im Verhalten, nicht nur in Zahlen.
- Waffen-Assets sind eigene Entwürfe im Dark-Fantasy-Stil.

## Referenzen
`docs/WEAPON_SYSTEM.md`, `docs/COMBAT_SYSTEM.md`, Skills `combat-system`, `class-design`
