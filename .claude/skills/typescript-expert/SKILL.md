---
name: typescript-expert
description: TypeScript im Strict Mode für ABYSS – Typmodellierung für Spieldaten, Discriminated Unions, Generics, typisierte Events und Typsicherheit an Systemgrenzen. Verwenden bei Typfehlern, beim Entwerfen von Datentypen oder bei TypeScript-Konfiguration.
---

# TypeScript Expert

## Zweck
Typen, die Fehler früh finden und datengetriebene Inhalte sicher machen.

## Anwendungsfälle
- Datentypen für Klassen, Waffen, Gegner, Upgrades, Effekte.
- Typisierte Events zwischen React und Phaser.
- Compilerfehler, `tsconfig`, Typen von Bibliotheken.

## Arbeitsanweisungen
1. `strict: true` bleibt aktiv. Kein `any`, kein `@ts-ignore`. Wo es unvermeidbar ist, nutze `unknown` mit Prüfung oder `@ts-expect-error` mit Begründung.
2. Modelliere Varianten als **Discriminated Unions**, z. B. `type Effect = { kind: 'damage'; ... } | { kind: 'heal'; ... }`, und prüfe sie vollständig mit `switch` und einer `never`-Prüfung.
3. IDs von Inhalten werden als Literal-Typen oder gebrandete Typen festgelegt (`WeaponId`, `EnemyId`), nicht als beliebige Strings.
4. Datendefinitionen nutzen `as const` und `satisfies`, damit sie geprüft werden und trotzdem genau typisiert bleiben.
5. Events haben eine zentrale Event-Map (`{ eventName: payloadType }`). Senden und Empfangen werden darüber typisiert.
6. Daten von außen (Speicherstand, JSON) werden an der Grenze validiert, bevor sie als typisiert gelten.
7. Öffentliche Funktionen haben explizite Rückgabetypen. Interne Typen dürfen abgeleitet werden.
8. Bevorzuge `readonly` für Daten, die zur Laufzeit nicht verändert werden.

## Qualitätskriterien
- `tsc --noEmit` läuft ohne Fehler.
- Neue Inhalte, die gegen den Datentyp verstoßen, schlagen beim Kompilieren fehl.

## Referenzen
`docs/TECHNICAL_ARCHITECTURE.md`, Skills `game-architecture`, `code-quality`
