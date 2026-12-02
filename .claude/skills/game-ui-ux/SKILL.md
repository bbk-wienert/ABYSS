---
name: game-ui-ux
description: UI/UX von ABYSS – Hauptmenü, HUD, Charakterauswahl, Level-up-Auswahl, Inventar, Skilltrees, Einstellungen und Benutzerführung im Dark-Fantasy-Stil. Verwenden beim Entwerfen oder Prüfen von Bildschirmen, Abläufen und Interaktionen.
---

# Game UI/UX

## Zweck
Eine Oberfläche, die schnell verstanden wird, das Spielgeschehen nicht verdeckt und zur düsteren Atmosphäre passt.

## Anwendungsfälle
- Neuer Bildschirm oder Ablauf (Menü → Charakter → Region → Run → Ergebnis).
- HUD-Layout und Informationsdichte.
- Level-up-Auswahl, Inventar, Skilltree, Einstellungen.

## Arbeitsanweisungen
1. Lies `docs/UI_UX_GUIDELINES.md`.
2. Beschreibe für jeden Bildschirm: Zweck, wichtigste Aktion, Informationen, Navigation (vor/zurück), Zustände (leer, gesperrt, Fehler).
3. **HUD:** nur, was im Kampf gebraucht wird: Leben, XP-Balken, Zeit, Level, aktive Fähigkeiten mit Abklingzeit, Verderbnispegel. Alles andere gehört in das Pausenmenü.
4. **Level-up-Auswahl:**
   - Drei Karten, die sich klar unterscheiden.
   - Neu oder Upgrade ist erkennbar, die aktuelle und die nächste Stufe stehen da.
   - Konkrete Zahlen, keine vagen Texte.
   - Verderbnis-Optionen sind optisch eindeutig als riskant markiert.
5. **Navigation:** Jede Aktion geht mit Maus, Tastatur und (geplant) Gamepad. Der Fokus ist immer sichtbar.
6. Feedback auf jede Eingabe: Hover, Auswahl, Bestätigung und Ton.
7. Der Stil folgt `dark-fantasy-art-direction` (Paletten-Tokens, Typografie, Rahmen). Der Kontrast für Text erfüllt `game-accessibility`.
8. Keine Interaktionsmuster oder Layouts 1:1 aus anderen Spielen übernehmen.
9. Die Umsetzung erfolgt in React gemäß `react-development` und `responsive-ui`.

## Qualitätskriterien
- Ein neuer Spieler startet einen Run in höchstens drei Klicks vom Hauptmenü aus.
- Wichtige Informationen sind in unter einer Sekunde erfassbar.

## Referenzen
`docs/UI_UX_GUIDELINES.md`, Skills `react-development`, `responsive-ui`, `game-accessibility`
