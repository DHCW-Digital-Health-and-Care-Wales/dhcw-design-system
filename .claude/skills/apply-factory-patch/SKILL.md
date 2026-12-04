---
name: apply-factory-patch
description: Safely check, apply, rebuild and verify a changes.patch produced by dhcw-service-factory in this design system clone, without committing or pushing until the user asks. Use when applying a patch from ../dhcw-service-factory/work/<area>/<name>/build/changes.patch.
---

# Apply and verify a service-factory patch

Use this workflow when bringing a reviewed component or fix patch from `dhcw-service-factory` (typically `../dhcw-service-factory/work/<area>/<name>/build/changes.patch`) into this repository.

## Steps

1. **Inspect context first:**
   - Run `git status -s` in this repository to ensure existing local changes won't collide with the patch.
   - If the patch sits in a `dhcw-service-factory` build folder, read its sibling `BASELINE.txt`, `changed-files.txt` and `qa-report.md` (and `../a11y-review.md` if present) to check whether any blockers or known branch-drift files were noted.

2. **Dry-run the patch before changing anything:**
   ```bash
   git apply --check <path-to-changes.patch>
   ```
   - If `--check` fails because `main` has moved on since `BASELINE.txt` (often in generated files like `preview/dist/*` or `preview/assets/search-index.js`), test `git apply --check --3way <path-to-changes.patch>` or apply excluding generated files (`--exclude="preview/dist/*" --exclude="preview/assets/search-index.js"`) since step 4 regenerates them cleanly. Stop and ask the user if source files conflict.

3. **Apply without committing:**
   ```bash
   git apply <path-to-changes.patch>
   ```
   Keep changes in the working tree (or create a branch only if the user explicitly asks). Never commit or push automatically.

4. **Rebuild generated files against current `main`:**
   Use `npm.cmd` / `npx.cmd` on Windows PowerShell if needed:
   ```bash
   npm run build:js
   npm run build:css
   npm run render:njk
   ```

5. **Run verification tests:**
   - Run the new/changed Vitest files plus the cross-cutting suites (`specs/tests/css/component-registry.test.js`, `specs/tests/njk/components.test.js`, `specs/tests/markup/agent-config.test.js`, `specs/tests/markup/documentation-gaps.test.js`, `specs/tests/markup/example-sample-completeness.test.js`), then `npm test`.
   - If Playwright Chromium is installed and E2E specs changed, run `npx playwright test <spec-file>`.

6. **Hand back a clear review summary:**
   - List `git status -s` and `git diff --stat`.
   - Report build and test counts.
   - Propose a Conventional Commit message matching this repository's semantic-release rules (`feat(<scope>): …` for a minor release, `fix(<scope>): …` for a patch release, `docs(site): …` if docs-only so no npm release is triggered).
