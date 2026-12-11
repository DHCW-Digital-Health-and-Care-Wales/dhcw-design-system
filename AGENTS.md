# DHCW Design System — Agent Instructions

This repository (`dhcw-design-system`) is the public Sass, Nunjucks and JavaScript component library and documentation site for Digital Health and Care Wales (DHCW).

## Read first

Before creating or changing components, styles, macros, scripts or documentation pages, read:

- [`.agent/design-system-rules.md`](.agent/design-system-rules.md) — design principles, tokens, layout, component usage, WCAG 2.2 AA accessibility and Welsh language rules
- [`.agent/component-registry.md`](.agent/component-registry.md) — every valid `nhsw-*` class and modifier (enforced by `specs/tests/css/component-registry.test.js`)
- `packages/web/src/components/<name>/<name>.yaml` — exact macro parameters and examples for any component you touch

## Repository architecture & generated files

The repository is an npm workspace. The published package, `dhcw-design-system`, is in `packages/web/` with its own `package.json` and build scripts (`packages/web/scripts/`). The docs site, tests, CI and release scripts are at the root. Run npm scripts from the root; they call the package's scripts with `-w dhcw-design-system`.

| Area | Source of truth (edit these) | Generated (never hand-edit; rebuild with scripts) |
|---|---|---|
| Tokens | `packages/web/src/tokens/colours.tokens.json`, `packages/web/src/tokens/spacing.tokens.json`, `packages/web/src/tokens/_typography.scss` | `packages/web/src/tokens/_colours.scss`, `packages/web/src/tokens/_spacing.scss` (`npm run build:tokens`) |
| Styles | `packages/web/src/index.scss`, `packages/web/src/utilities/`, `packages/web/src/foundations/`, `packages/web/src/components/<group>/_*.scss`, `packages/web/src/layouts/` | `preview/dist/nhsw.css`, `preview/dist/nhsw.min.css` (`npm run build:css`), `packages/web/dist/nhsw.css` (`npm run build:npm`, not committed) |
| Macros | `packages/web/src/components/<name>/macro.njk`, `<name>.yaml`, `packages/web/src/components/all-components.njk` | `packages/web/dist/nhsw-nunjucks-components.zip` (`npm run package:njk`) |
| JavaScript | `packages/web/src/js/nhsw-behaviours.js`, `packages/web/src/js/nhsw-date-picker.js` | `packages/web/dist/*.js` (not committed), copied to `preview/dist/*.js` (`npm run build:js`) |
| Docs site | `preview/` (layouts, components, examples, patterns, styles, testing) | `preview/assets/search-index.js` (`npm run build:search`, included in `build:css`), `preview/_site_test/` (`npm run build:preview`) |
| Tests | `specs/tests/` (Vitest), `specs/e2e/` (Playwright + axe), `specs/gherkin/` | `test-reports/`, `playwright-report/` |

## Non-negotiable guardrails

- **Protect existing page wording:** do not change the written content of existing pages under `preview/` (headings, descriptions, intro and guidance text, lists, links) outside the example areas unless explicitly asked, and never as a side effect of another task. Report wording that looks wrong in your summary instead (`specs/tests/markup/agent-config.test.js`).
- **Tokens and strict CSS classes (`nhsw-` BEM):**
  - Never invent a class before checking `.agent/component-registry.md`; never create page-specific or one-off spacing classes.
  - Follow `nhsw-<block>`, `nhsw-<block>__<element>`, `nhsw-<block>--<modifier>` (kebab-case, lowercase). **Never chain `__` twice** (no BEM grandchildren like `nhsw-a__b__c` — flatten to `nhsw-a__b-c`), never use a `--modifier` without its base class, and name modifiers by semantic role/state/scale rather than raw CSS values.
  - Style via explicit `nhsw-*` classes only: no bare HTML tag selectors (`div`, `ul`, `p`, `table`) that leak into consuming apps or break `$nhsw-page-styles: false`, no `#id` selectors, no `.js-*` classes (use `data-module` / `data-nhsw-*`), Sass nesting ≤ 2 levels, no `!important`, no hex colours, `px` spacing with `$nhsw-space-*` tokens, and breakpoint mixins instead of raw media queries. Every class must be registered in `.agent/component-registry.md`.
- **Error messages, labels and hints (GOV.UK + NHS Digital + DHCW):**
  - Error messages say plainly **what went wrong and how to fix it**, matching the field's label (`"Enter your full name"`, `"Select yes if…"`, `"Date of birth must include a year"`, `"Enter an NHS number in the correct format, like 999 123 4567"`), in sentence case with **no trailing full stop**.
  - Use **identical wording** in `nhswErrorSummary` and `nhswErrorMessage`, prefix `<title>` with `"Error: "` (`"Gwall: "`), title the summary `"There is a problem"` (`"Mae problem wedi codi"`), link each summary item to the errored input (first errored subfield on `nhsw-date-input`), and never clear user input.
  - Never write `"please"`, `"sorry"`, `"oops"`, `"invalid"`, `"illegal"`, `"this field is required"`, `"an error occurred"`, `"select an option"`, `"e.g."`, `"click"`, or negative contractions (`"don't"`, `"can't"`). Never use validation errors for server/network failures.
- **Every visible string must be translatable (Welsh & English):** in Nunjucks macros, expose every user-visible string (including built-in labels or hidden prefixes) as a parameter with an English default. In JavaScript behaviours, read strings from `data-nhsw-*` attributes — never hard-code English text inside scripts.
- **WCAG 2.2 AA accessibility:**
  - Visible labels with matching `for`/`id`; hints and errors wired via `aria-describedby` and `aria-invalid="true"`; `fieldset` + `legend` for radios, checkboxes and date inputs.
  - Yellow (`#ffeb3b`) focus indicators on white or light grey backgrounds **must** include a dark `$nhswales-primary-text-colour` border, underline or inner outline so the focus state achieves at least 3:1 contrast (WCAG 1.4.11, 2.4.7), and must stay visible under `@media (forced-colors: active)`.
  - Minimum 24 × 24 CSS px target size (WCAG 2.5.8). Run axe with `wcag22aa` included when testing new or changed components.
- **Public repository & releases:** never include internal credentials, real patient data or non-test NHS numbers. Never run `npm publish` or `npm version` manually. Conventional Commits merged to `main` trigger semantic releases automatically (`feat:` = minor release, `fix:` = patch release, `!` / `BREAKING CHANGE:` = major release; `docs(site):`, `test:`, `refactor:`, `chore:` do not publish a new package version). Only commits that change `packages/web/src/` or the build scripts listed in `LIBRARY_PATHS` in `scripts/next-version.js` count.

## Skills in this repository

Skills live in `.claude/skills/` and are shared across **Claude Code**, **GitHub Copilot**, and **Google Antigravity** (via `.agents/skills.json`):

- `architecture-decision-record-skill` — create or supersede DHCW Architecture Decision Records in `decisions/` and validate with `specs/tests/scripts/adr.test.js`
- `component-checklist` — end-to-end checklist and verification commands when adding or changing a component in this repository
- `apply-factory-patch` — safely check, apply, rebuild and test a `changes.patch` produced by `dhcw-service-factory`
