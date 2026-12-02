---
name: release-checklist
description: Release-Checkliste für ABYSS – Build, Tests, Performance, Browserkompatibilität, Barrierefreiheit, Sicherheit, Lizenzen, Versionierung und Changelog. Verwenden vor jedem Release, Milestone-Abschluss oder Deployment.
---

# Release Checklist

## Zweck
Kein Release ohne vollständige Prüfung. Jeder Punkt wird abgehakt oder begründet ausgelassen.

## Anwendungsfälle
- Abschluss eines Milestones.
- Veröffentlichung einer spielbaren Version.
- Deployment auf einen Server.

## Checkliste
Arbeite die Punkte der Reihe nach ab und berichte das Ergebnis jedes Punktes.

**Build und Code**
- [ ] Typprüfung ohne Fehler.
- [ ] Linting ohne Fehler.
- [ ] Alle Tests grün (Unit, Komponenten, E2E).
- [ ] `npm run build` erfolgreich, Vorschau des Builds getestet.
- [ ] Keine Debug-Ausgaben, Testschalter oder Cheats aktiv.

**Spiel**
- [ ] Kompletter Run spielbar: Menü → Charakter → Region → Run → Boss → Ergebnis.
- [ ] Speicherstand: neues Spiel, Fortsetzen, Migration eines alten Stands.
- [ ] Performance-Stresstest (volle Gegnerdichte) hält das FPS-Ziel.
- [ ] Speicherverbrauch steigt über mehrere Runs nicht stetig an.

**Plattform**
- [ ] Aktuelle Versionen von Chrome, Firefox, Edge und Safari geprüft.
- [ ] Bildschirmgrößen laut `responsive-ui` geprüft.

**Qualität**
- [ ] Barrierefreiheit laut `game-accessibility` geprüft.
- [ ] Sicherheitsprüfung laut `security-audit`.
- [ ] Lizenzen und Herkunft aller Assets und Audiodateien dokumentiert.

**Abschluss**
- [ ] Versionsnummer erhöht (SemVer).
- [ ] Changelog und Docs aktualisiert.
- [ ] Git-Tag für das Release gesetzt.
- [ ] Bekannte Probleme dokumentiert.

## Arbeitsanweisungen
1. Fehlschläge werden nicht übergangen. Ein Release wird nur nach Freigabe durch den Projektinhaber trotz offener Punkte durchgeführt.
2. Abschlussbericht: geprüfte Punkte, Ergebnisse, offene Punkte und Risiken.

## Referenzen
`docs/DEVELOPMENT_ROADMAP.md`, Skills `testing-strategy`, `security-audit`, `game-performance`
