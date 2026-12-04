# Antigravity configuration

`AGENTS.md` is loaded automatically alongside this file and links to `.agent/design-system-rules.md` and `.agent/component-registry.md`.

- Workspace skills in `.claude/skills/` (`architecture-decision-record-skill`, `component-checklist`, `apply-factory-patch`) are registered via `.agents/skills.json`.
- On Windows PowerShell, if script execution policy blocks `npm` or `npx`, run `npm.cmd` and `npx.cmd` instead.
- While iterating on a component, run the targeted Vitest file (`npx.cmd vitest run specs/tests/...`) for fast feedback, then run `npm.cmd run build:css`, `npm.cmd run render:njk`, and `npm.cmd test` before finishing.
- Never commit, push, or publish unless explicitly asked by the user.
