---
name: game-accessibility
description: Barrierefreiheit in ABYSS – Lesbarkeit, Kontrast, Farbenblindheit, Tastenbelegung, Bildschirmwackeln, Blitze, Textgröße und Bedienbarkeit per Tastatur und Gamepad. Verwenden beim Entwerfen oder Prüfen von UI, Effekten und Steuerung.
---

# Game Accessibility

## Zweck
Möglichst viele Menschen können ABYSS spielen, ohne dass die düstere Atmosphäre verloren geht.

## Anwendungsfälle
- Neue UI, neue Effekte, neue Steuerung.
- Einstellungsmenü planen.
- Prüfung vor einem Release.

## Arbeitsanweisungen
1. **Kontrast:** Text erfüllt mindestens WCAG AA (4,5:1). Gefahren heben sich deutlich vom Hintergrund ab.
2. **Farbe nie allein:** Gefahren, Seltenheit und Schadensarten werden zusätzlich durch Form, Symbol oder Muster unterschieden.
3. **Einstellungen**, die geplant werden:
   - Bildschirmwackeln reduzieren oder abschalten
   - Blitz- und Flackereffekte reduzieren
   - Partikeldichte
   - Text- und UI-Skalierung
   - Schadenszahlen ein/aus
   - Untertitel bzw. visuelle Hinweise für wichtige Sounds
   - Freie Tastenbelegung
4. **Photosensitivität:** keine schnellen Vollbildblitze. Halte Blitzeffekte unter drei pro Sekunde.
5. **Steuerung:** Alles ist per Tastatur bedienbar, Gamepad ist mitgedacht. Halten-Aktionen haben eine Umschalt-Alternative.
6. **Pausieren** ist jederzeit möglich, außer während eines laufenden Speichervorgangs.
7. Menüs sind für Screenreader beschriftet, wo sinnvoll (semantisches HTML in React).
8. Optionen werden gespeichert und wirken sofort.

## Qualitätskriterien
- Das Spiel ist mit simulierter Farbenblindheit (Protanopie, Deuteranopie, Tritanopie) spielbar. Teste mit den Browser-DevTools.
- Alle Menüs sind ohne Maus bedienbar.

## Referenzen
`docs/UI_UX_GUIDELINES.md`, Skills `game-ui-ux`, `dark-fantasy-art-direction`
