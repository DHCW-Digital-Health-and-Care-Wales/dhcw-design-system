---
description: Generate a semantic-release-safe Conventional Commit message for dhcw-design-system from current Git changes.
---

Generate a commit message for the current changes in `dhcw-design-system`, following [`.github/copilot-commit-message-instructions.md`](../copilot-commit-message-instructions.md).

## Process

1. Check the current branch (`git branch --show-current`) and inspect changes (`git diff --staged` if staged changes exist, otherwise `git status -s` and `git diff`, noting that changes are unstaged).
2. Choose the Conventional Commit type from the actual diff, bearing in mind that `feat` (minor) and `fix` (patch) trigger automatic npm releases on `main`, whereas `docs(site)`, `docs(adr)`, `test`, `refactor`, `ci`, `build` and `chore` do not.
3. Infer a concise component or area scope (`button`, `date-picker`, `tokens`, `site`, `adr`, `a11y`, `ai`), or omit scope if cross-cutting.
4. If the branch name matches `feature/us/{number}` or `fix/bug/{number}`, add `Refs AB#{number}` in the footer (enriching with read-only Azure DevOps work-item context if MCP tools are available, without failing if unavailable). Never invent an ID.
5. Return only the plain-text commit message (no surrounding Markdown code fences). If there are no changes, say so.
