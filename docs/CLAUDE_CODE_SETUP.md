# Claude-Code-Setup

> Status: eingerichtet am 2026-12-01, aktualisiert am 2026-12-02

Konfiguration der Claude-Code-Umgebung für ABYSS – THE LAST SPARK.

## Voraussetzungen

| Werkzeug | Version (Stand Einrichtung) |
|---|---|
| Windows 11 | 10.0.26200 |
| Claude Code (VS-Code-Erweiterung) | 2.1.333 |
| Node.js | 22.14.0 (Projekt verlangt `^22.13.0 \|\| >=24.0.0`) |
| npm | 11.1.0 |
| Git | 2.48.1 |
| GitHub CLI (`gh`) | 2.105.0 |
| typescript-language-server (global) | 5.3.0 |

Repository: `https://github.com/bbk-wienert/ABYSS` (Branch `main`, Stand 2026-12-02 noch ohne Commit).

## Claude Code im richtigen Ordner starten

Projekt-Subagents (`.claude/agents/`), Projekt-Einstellungen (`.claude/settings.json` mit Plugins und Berechtigungen) und `CLAUDE.md` gehören zum Projektordner `Abbis/`. Damit sie wirken:

1. **Claude Code im Ordner `Abbis/` starten** (CLI: `cd Abbis` und dann `claude`) bzw. in VS Code genau diesen Ordner als Workspace öffnen. Wird Claude Code in einem übergeordneten Ordner (z. B. `games/`) gestartet, werden die 16 Projekt-Subagents **nicht** geladen. Die Projekt-Skills erscheinen dann höchstens als Skills eines Unterordners („applies when working on files under Abbis/“), die Plugins aus `.claude/settings.json` sind nicht aktiv.
2. **Ordner einmal als vertrauenswürdig bestätigen.** Beim ersten Start in `Abbis/` fragt Claude Code, ob dem Ordner vertraut wird. Erst nach der Bestätigung gelten Projekt-Einstellungen, Plugins und Berechtigungen.
3. Prüfen: `/agents` listet die 16 Projekt-Subagents (u. a. `project-director`, `software-architect`, `technical-documentation`).

Neue oder geänderte Agenten-Dateien werden erst in einer neuen Sitzung sicher geladen.

## Plugins und Erweiterungen

Alle Plugins stammen aus dem offiziellen Anthropic-Plugin-Verzeichnis (`anthropic-plugin-directory`) und sind mit **Projekt-Scope** in `.claude/settings.json` unter `enabledPlugins` eingetragen. Wer das Repo klont, bekommt sie beim Öffnen in Claude Code angeboten.

| Plugin | Herkunft | Zweck | Hinweise |
|---|---|---|---|
| `frontend-design` | anthropics/claude-plugins-official | UI-Gestaltung | – |
| `feature-dev` | anthropics/claude-plugins-official | Feature-Workflow mit Analyse-Agenten | – |
| `code-review-anthropics` | anthropics/claude-plugins-official | Code-Review von Pull Requests | Katalogname weicht von „code-review“ ab |
| `code-simplifier` | anthropics/claude-plugins-official | Code vereinfachen | – |
| `security-guidance` | anthropics/claude-plugins-official | Sicherheitswarnungen beim Bearbeiten | – |
| `typescript-lsp` | anthropics/claude-plugins-official | TypeScript-Sprachserver | benötigt global `typescript-language-server` |
| `superpowers` | obra/superpowers (Partner) | Skill-Bibliothek: TDD, Debugging, Planung | belegt zusätzlichen Kontext |
| `context7` | Upstash (Partner) | Aktuelle Bibliotheksdoku (Phaser, React, Vite) | externer Dienst `mcp.context7.com`, Anmeldung beim ersten Aufruf |
| `playwright` | Microsoft (Partner) | Browser- und E2E-Tests | startet `npx @playwright/mcp@latest` |
| `github` | GitHub (Partner) | Issues, PRs, Repos | benötigt Umgebungsvariable `GITHUB_PERSONAL_ACCESS_TOKEN` |

**Nicht verfügbar:** Chrome DevTools. Im Verzeichnis gibt es kein geprüftes Plugin dafür. Für Browser-Prüfungen werden `playwright` und die Browser-DevTools selbst verwendet.

Installation (so wurde eingerichtet):

```
claude plugin install <name> --scope project
```

## Projekt-Skills

27 Skills unter `.claude/skills/<name>/SKILL.md`. Jeder Skill enthält Zweck, Anwendungsfälle, Arbeitsanweisungen und Qualitätskriterien.

| Bereich | Skills |
|---|---|
| Design | `game-design`, `class-design`, `ability-design`, `weapon-design`, `magic-system`, `corruption-system`, `enemy-ai`, `roguelite-progression`, `game-balancing` |
| Technik Spiel | `phaser-development`, `game-architecture`, `combat-system`, `game-performance` |
| Technik Web | `react-development`, `typescript-expert`, `phaser-react-integration`, `responsive-ui`, `frontend-architecture` |
| Gestaltung | `dark-fantasy-art-direction`, `game-ui-ux`, `game-audio-design`, `game-accessibility` |
| Qualität | `testing-strategy`, `bug-hunting`, `code-quality`, `security-audit`, `release-checklist` |

## Subagents

16 Subagents unter `.claude/agents/`. Liste, Dateizuständigkeiten und Berichtsformat stehen in [AGENT_RESPONSIBILITIES.md](AGENT_RESPONSIBILITIES.md).

- Frontmatter je Agent: `name`, `description` (wann Claude delegiert), `skills` (vorgeladene Projekt-Skills), optional `tools`.
- Reine Design- und Doku-Agenten haben eingeschränkte Werkzeuge (ohne Shell bei Game Designer). Entwickler-Agenten erben alle Werkzeuge, auch MCP-Server wie Playwright und Context7.
- Aufruf in einer Sitzung: Claude delegiert automatisch anhand der Beschreibung, oder ausdrücklich, z. B. „Lass den combat-weapon-specialist …“.
- Project Director als Hauptsitzung: `claude --agent project-director` (im Ordner `Abbis/` ausführen). Nur so kann er andere Agenten beauftragen.

## Berechtigungen

Projektweit in `.claude/settings.json`:

- **Erlaubt ohne Nachfrage:** `npm run *`, `npm test *`, `git status`, `git diff *`, `git log *`.
- **Gesperrt:** Lesen von `.env` und `.env.*`.
- Persönliche Einstellungen gehören in `.claude/settings.local.json` (in `.gitignore`).
