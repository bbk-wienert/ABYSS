---
name: game-audio-design
description: Audiodesign für ABYSS – Musik, Soundeffekte, Atmosphäre, Mixing und Umsetzung mit Web Audio API bzw. Phaser Sound. Verwenden beim Planen, Einbinden oder Optimieren von Audio.
---

# Game Audio Design

## Zweck
Eine bedrückende Klangatmosphäre und klares Audio-Feedback, auch wenn hunderte Treffer gleichzeitig passieren.

## Anwendungsfälle
- Soundeffekte für Treffer, Fähigkeiten, Pickups, Level-ups, UI.
- Musik pro Region und für Bosskämpfe.
- Lautstärke, Mixing, zu viele gleichzeitige Sounds.

## Arbeitsanweisungen
1. Lege Audio-Kategorien mit eigenen Lautstärkereglern an: Master, Musik, Effekte, UI, Ambiente.
2. Begrenze gleichzeitige Instanzen pro Sound (Voice Limit), z. B. höchstens 4 gleiche Trefferklänge gleichzeitig. Leichte Variation in Tonhöhe und Lautstärke verhindert Monotonie.
3. Wichtige Signale haben Vorrang: Spielerschaden, Boss-Ankündigungen, Level-up. Sie werden nicht vom Kampflärm überdeckt.
4. Browser-Regel: Audio startet erst nach einer Benutzerinteraktion. Fange das ab und zeige es gegebenenfalls an.
5. Musik: pro Region ein Thema, Bosse mit eigener Musik, Übergänge per Crossfade.
6. Formate: komprimiert (z. B. OGG/MP3 je nach Browserunterstützung), Sprites für viele kurze Effekte, Lazy Loading für Musik.
7. Audio wird über Events ausgelöst und ist von der Spiellogik entkoppelt. Sound-Keys stehen in den Daten der Waffen, Gegner und Fähigkeiten.
8. **Nur eigene oder korrekt lizenzierte Audiodateien.** Herkunft und Lizenz werden dokumentiert.
9. Wichtige Audio-Informationen haben immer auch ein visuelles Gegenstück (siehe `game-accessibility`).

## Qualitätskriterien
- Kein Übersteuern bei maximaler Gegnerdichte.
- Lautstärkeeinstellungen werden gespeichert.

## Referenzen
`docs/ART_DIRECTION.md`, Skills `game-accessibility`, `game-performance`
