---
name: combat-system
description: Kampfmechaniken von ABYSS – Schadensberechnung, Treffer, kritische Treffer, Statuseffekte, Rüstung, Knockback, Unverwundbarkeit und Projektile. Verwenden beim Entwerfen, Implementieren oder Debuggen von Kampflogik.
---

# Combat System

## Zweck
Ein klarer, nachvollziehbarer und testbarer Kampfkern für physische, magische und hybride Angriffe.

## Anwendungsfälle
- Schadensformeln entwerfen oder ändern.
- Neue Schadensarten oder Statuseffekte (Blutung, Brand, Fluch …).
- Treffererkennung, Knockback, Unverwundbarkeitsphasen (I-Frames).
- Fehler wie doppelte Treffer oder falscher Schaden.

## Arbeitsanweisungen
1. Lies `docs/COMBAT_SYSTEM.md`. Die Schadensformel ist dort die einzige verbindliche Quelle.
2. Die Schadensberechnung ist eine **reine Funktion**: `(attacker stats, defender stats, hit context) → damage result`. Sie ist vollständig getestet.
3. Schadensarten (z. B. physisch, Element, Schatten, Blut, Seele, Chaos) sind ein TypeScript-Union-Typ, keine freien Strings.
4. Statuseffekte haben ein gemeinsames Datenformat: Dauer, Tick-Intervall, Stapelregel (`refresh` / `stack` / `ignore`) und Maximalstapel.
5. Treffer pro Ziel werden pro Angriffsinstanz begrenzt (Hit-Registry). Mehrfachtreffer entstehen nur, wenn sie gewollt sind.
6. Jeder Treffer gibt Feedback: Trefferblitz, Schadenszahl (gepoolt), Sound. Das Feedback ist von der Logik entkoppelt und läuft über Events.
7. Spieler-I-Frames und Kontaktschaden der Gegner sind Datenwerte.
8. Achte auf Performance. Kollisionen laufen über Gruppen. Es gibt keine Schleife über alle Gegner pro Projektil, wenn eine Physikgruppe oder ein Spatial Grid das übernehmen kann.

## Tests
- Grenzfälle der Formel: 0 Rüstung, sehr hohe Rüstung, kritischer Treffer, Resistenz 100 %.
- Stapelregeln der Statuseffekte.
- Deterministischer Zufall (Seed), damit Crit-Tests reproduzierbar sind.

## Referenzen
`docs/COMBAT_SYSTEM.md`, `docs/WEAPON_SYSTEM.md`, Skill `game-balancing`
