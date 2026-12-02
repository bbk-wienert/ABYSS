---
name: responsive-ui
description: Responsive Oberflächen für ABYSS – Skalierung von Spielfeld und HUD auf verschiedene Bildschirmgrößen und Seitenverhältnisse, Vollbild, hohe Pixeldichten und Safe Areas. Verwenden, wenn Layouts, HUD-Positionen oder die Canvas-Skalierung angepasst werden.
---

# Responsive UI

## Zweck
Spiel und Oberfläche sind auf Laptop, großem Monitor und verschiedenen Seitenverhältnissen gut lesbar und bedienbar.

## Anwendungsfälle
- Canvas-Skalierung und Vollbild.
- HUD-Elemente verrutschen oder überlappen.
- Unscharfe Darstellung auf Bildschirmen mit hoher Pixeldichte.

## Arbeitsanweisungen
1. Phaser-Skalierung über den Scale Manager mit einem festgelegten Modus (z. B. `FIT` oder `RESIZE`). Die Wahl wird in `docs/TECHNICAL_ARCHITECTURE.md` dokumentiert.
2. Das React-HUD liegt als Overlay über dem Canvas und richtet sich an dessen sichtbarer Fläche aus, nicht am ganzen Fenster.
3. Nutze relative Einheiten (`rem`, `%`, `clamp()`) und CSS-Variablen für Abstände und Schriftgrößen. Vermeide feste Pixelwerte für das Layout.
4. HUD-Elemente stehen in den Ecken bzw. am Rand und halten Abstand zu Safe Areas.
5. Teste mindestens diese Größen: 1280×720, 1920×1080, 2560×1440 sowie ein Ultrawide-Format (21:9).
6. Pixel-Art oder scharfe Kanten: Beachte `pixelArt`/`roundPixels` in Phaser und `image-rendering` in CSS, passend zur Art Direction.
7. Fensterwechsel (Resize, Vollbild an/aus) darf den Spielzustand nicht stören.
8. Ob Touch und Mobilgeräte unterstützt werden, legt der Projektinhaber fest. Bis dahin ist der Desktop das Ziel.

## Qualitätskriterien
- Kein Text ist bei 1280×720 abgeschnitten.
- Das Spielfeld bleibt bei jedem Seitenverhältnis fair: Kein Spieler sieht durch ein breiteres Format deutlich mehr Gegner früher.

## Referenzen
`docs/UI_UX_GUIDELINES.md`, Skills `game-ui-ux`, `frontend-architecture`
