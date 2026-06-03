# Skillset

A native macOS-first desktop client for browsing, editing, and managing [Claude Code](https://docs.claude.com/en/docs/claude-code) skills (and friends — Cursor, Codex, OpenCode, Windsurf, Gemini CLI, and more) on your local machine and inside any project.

Skills are just folders containing a `SKILL.md` file with YAML frontmatter, scattered across `~/.claude/skills/...` (global) and `<project>/.claude/skills/...` (project-scoped). Skillset gives them a single UI to discover, preview, edit, install, export, and clean up.

## Features

- **Browse & search** every skill across all supported tools, global + project scope
- **Live preview** with frontmatter card and rendered markdown (GFM, code highlighting)
- **Edit & create** skills with a side-by-side editor
- **Install** from a local folder / `.zip` / `.skill` archive, into any tool + scope
- **Export** selected skills as a portable `.zip`
- **Bulk delete** with multi-select
- **Reveal in Finder** with one click
- **Dark / light / system** theme, **English / 中文** UI

## Supported tools

Claude Code · Cursor · Codex · OpenCode · Kilo · Amp · Roo · Windsurf · Gemini CLI · Goose · Antigravity · Droid

## Getting started

```bash
npm install
npm run dev          # launch Electron in dev mode
```

Other scripts:

```bash
npm run build        # production build (main + preload + renderer)
npm start            # preview the production build
npm run typecheck    # tsc --noEmit for both node and web projects
```

Open the Vite URL (`http://localhost:5173`) directly in a browser to iterate on the renderer without launching Electron — read-only paths render against a no-op stub.

## Conventions

A skill is a directory containing a `SKILL.md` with YAML frontmatter. The minimum shape Skillset recognizes:

```markdown
---
name: my-skill
description: One-line summary of what this skill does and when to use it.
---

# my-skill

Long-form instructions for the agent.
```

`name` and `description` from the frontmatter are surfaced in the UI; everything else (version, tools allowed, model hints, etc.) is preserved verbatim on save.

Global skills live at `~/.{tool}/skills/`. Project skills live at `<projectRoot>/.{tool}/skills/`. You can pin a project root in the top bar to scope the sidebar to that project.

## Project structure

```
src/
  main/        Electron main process (IPC, filesystem, packaging)
  preload/     contextBridge API surface (window.skillset)
  renderer/    React + Tailwind UI
  shared/      Cross-process constants and path conventions
```

## License

MIT
