---
name: security-audit
description: Sicherheitsprüfung für ABYSS – Abhängigkeiten (npm audit), Geheimnisse im Code, Umgebungsvariablen, Speicherstand-Manipulation, XSS in React, Content Security Policy und Deployment. Verwenden vor Releases, beim Hinzufügen von Abhängigkeiten oder bei sicherheitsrelevanten Änderungen.
---

# Security Audit

## Zweck
Ein Browserspiel ohne vermeidbare Sicherheitslücken und ohne geleakte Geheimnisse.

## Anwendungsfälle
- Neue Abhängigkeit oder Update von Abhängigkeiten.
- Vor einem Release oder Deployment.
- Änderungen an Speicherstand, externen Daten oder Konfiguration.

## Arbeitsanweisungen
1. **Abhängigkeiten:** `npm audit` ausführen und Funde bewerten (betrifft es den Production-Build oder nur Entwicklung?). Neue Pakete auf Herkunft, Wartung und Downloadzahlen prüfen.
2. **Geheimnisse:** Keine Tokens, Passwörter oder Schlüssel im Code oder Repo. `.env` ist in `.gitignore`. Alles mit `VITE_`-Präfix landet öffentlich im Bundle.
3. **Speicherstand:** Daten aus `localStorage` oder Dateien sind nicht vertrauenswürdig. Validieren, bevor sie verwendet werden, und bei Fehlern sauber zurückfallen statt abstürzen.
4. **XSS:** Kein `dangerouslySetInnerHTML` mit nicht vertrauenswürdigen Daten. Keine dynamische Code-Ausführung (`eval`, `new Function`).
5. **Deployment:** HTTPS, sinnvolle Content Security Policy, keine Source Maps mit sensiblen Informationen.
6. **Claude-Code-Setup:** Berechtigungen in `.claude/settings.json` minimal halten. `.env`-Dateien sind für das Lesen gesperrt. Persönliche Einstellungen bleiben in `settings.local.json`.
7. Für die automatische Prüfung können die installierten Plugins `security-guidance` und der Befehl `/security-review` genutzt werden.
8. Jeden Fund mit Schweregrad, betroffener Datei und Empfehlung berichten.

## Qualitätskriterien
- Keine bekannten hohen oder kritischen Schwachstellen im Production-Build.
- Kein Geheimnis in der Git-Historie.

## Referenzen
Skills `release-checklist`, `frontend-architecture`
