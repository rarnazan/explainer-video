# Explainer Video (`doorlessai/explainer-video`) — Agent Guide

Welcome! This repository is an open-source (MIT) pure-code motion graphics & YouTube explainer video studio for AI coding agents (**Google Antigravity**, **Claude Code**, **OpenAI Codex**, **Cursor**, and **Gemini CLI**).

## Key Entry Points
- **Main Skill Workflow**: [`skills/explainer-video/SKILL.md`](skills/explainer-video/SKILL.md)
- **Director & Retention Playbook**: [`skills/explainer-video/references/director-playbook.md`](skills/explainer-video/references/director-playbook.md)
- **Engine & CLI Architecture**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **100+ YouTube 3D & Animation Styles and Developer Launches** (132 templates): [`styles/INDEX.md`](styles/INDEX.md)
- **Antigravity Interactive Studio MCP Server**: [`core/mcp/server.mjs`](core/mcp/server.mjs)
- **Map effects library** (`mapfx`): [`docs/MAPFX.md`](docs/MAPFX.md) — for any map-based film (history, geopolitics, geography), use the effects (`core/runtime/mapfx.js`), camera moves (`core/runtime/mapcam.js`) and their matching sounds (`core/runtime/mapfx-sfx.js`) that fit the topic (glow/dim, routes, measure arrows, hatch/flag fills, badges, narrator, dive/pull-back/follow/cuts, …) — and open the film with the opening hook (`core/runtime/mapfx-hooks.js`, `pickHook(topic)`) that fits the topic without asking the user first. The user pre-approved this.

## Golden Guardrails
1. **Deterministic Frame Function**: Scene visuals must depend strictly on `t` (seconds). Never use `Math.random()` or wall-clock `Date.now()`.
2. **Dual-Aspect Native**: Every scene must adapt cleanly to `16:9` (`1920×1080`) and `9:16` (`1080×1920`) using `st.isPortrait` and `st.safe`.
3. **Mandatory QA**: Always run `node core/render/readcheck.mjs <style-or-html> --aspect both` and `npm test` after modifying core runtime or style demos.
4. **Live render panel on every render**: render every video through `node core/scripts/render-dashboard.mjs <html> --aspect <a> --out <mp4> --port <n> --linger 5` (start it detached with `setsid nohup … & disown`), never with a bare `build-film`. While it runs, mirror its `/state.json` into the user's "Canlı Render Paneli" artifact (db document `render/state`) without being asked. The user pre-approved this.
