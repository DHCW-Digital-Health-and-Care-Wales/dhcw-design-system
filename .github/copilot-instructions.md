# DHCW Design System — GitHub Copilot Instructions

Read and follow [`AGENTS.md`](../AGENTS.md), [`.agent/design-system-rules.md`](../.agent/design-system-rules.md) and [`.agent/component-registry.md`](../.agent/component-registry.md) before changing styles, macros, JavaScript, documentation pages or tests.

## Core design system rules

- **Use real tokens and strict `nhsw-` BEM classes:**
  - Check `.agent/component-registry.md` and `packages/web/src/tokens/` first; never invent page-specific or one-off classes.
  - Follow `nhsw-<block>[__<element>][--<modifier>]` (lowercase kebab-case): **no BEM grandchildren** (`__a__b` → `__a-b`), never use a `--modifier` without its base class, name modifiers semantically (never raw CSS values like `--bold` or `--16px`), avoid bare tag selectors (`ul`, `p`, `div`, `table`) that leak when `$nhsw-page-styles: false`, avoid `#id` selectors, `.js-*` classes (use `data-module` / `data-nhsw-*`), deep Sass nesting (> 2 levels) and `!important`, write spacing in `px` with `$nhsw-space-*` tokens, and register every class in `.agent/component-registry.md`.
- **Error messages, labels and hints (GOV.UK + NHS Digital + DHCW):**
  - Say what went wrong and how to fix it using the field's label (`"Enter your full name"`, `"Select yes if…"`, `"Date of birth must include a year"`, `"Enter an NHS number in the correct format, like 999 123 4567"`), sentence case, **no full stop**, and **word-for-word identical text** in `nhswErrorSummary` and `nhswErrorMessage`.
  - Prefix `<title>` with `"Error: "` (`"Gwall: "`), title the summary `"There is a problem"` (`"Mae problem wedi codi"`), link summary items to the errored input (first errored subfield on `nhsw-date-input`), never clear user input, and never use `"please"`, `"sorry"`, `"oops"`, `"invalid"`, `"illegal"`, `"this field is required"`, `"select an option"`, `"e.g."`, `"click"`, or negative contractions (`"don't"`, `"can't"`).
- **Protect existing docs-page wording:** do not change the written content of existing pages under `preview/` (headings, descriptions, guidance text, lists, links) outside the example preview/code-viewer areas unless explicitly asked, and never as a side effect of another task. Report wording issues in your summary instead.
- **Source vs generated files:**
  - Edit `packages/web/src/tokens/colours.tokens.json` and `spacing.tokens.json` (`npm run build:tokens`), never `_colours.scss` or `_spacing.scss`.
  - Edit `packages/web/src/js/nhsw-behaviours.js` and `packages/web/src/js/nhsw-date-picker.js`, then run `npm run build:js` from the repository root to build `packages/web/dist/` and copy the scripts to `preview/dist/`.
  - Run `npm run build:css` after Sass or preview changes, `npm run render:njk` after macro/YAML changes, and `npm test` to verify cross-cutting CSS, macro and markup rules.
- **Bilingual (Welsh & English) by construction:** every user-visible string in a Nunjucks macro must be a parameter with an English default, and any string written by JavaScript must come from a `data-nhsw-*` attribute — never hard-coded English.
- **WCAG 2.2 AA accessibility:** pair the yellow `#ffeb3b` focus colour with a dark `$nhswales-primary-text-colour` border/underline on light backgrounds (3:1 contrast, WCAG 1.4.11 / 2.4.7), keep focus visible in `forced-colors` mode, keep interactive targets ≥ 24 × 24 CSS px (WCAG 2.5.8), and include `wcag22aa` in Playwright axe scans.

## Skills available in `.claude/skills/`

- `architecture-decision-record-skill` — author or supersede DHCW Architecture Decision Records in `decisions/`
- `component-checklist` — step-by-step file and test checklist when adding or changing a component
- `apply-factory-patch` — check, apply, rebuild and test a `changes.patch` from `dhcw-service-factory`

## Commit messages & semantic releases

Every commit message MUST follow Conventional Commits (`type(scope): description`), imperative mood, lower case after the colon, no trailing full stop, subject ~72 characters or fewer.

**Important — commit types control automatic npm releases on `main` (`scripts/next-version.js`):**

- `feat(component): …` — publishes a **minor** npm release (`v1.x.0`)
- `fix(component): …` — publishes a **patch** npm release (`v1.4.x`)
- `feat!:` / `BREAKING CHANGE:` — publishes a **major** npm release
- `docs(site): …`, `docs(adr): …`, `test: …`, `refactor: …`, `ci: …`, `chore: …` — **no npm release** (use `docs(site)` for documentation-site-only changes so they deploy to GitHub Pages without bumping the package version)

Rules:
- Choose the type from the actual diff, not the branch name, and use a clear component or area scope (`button`, `date-picker`, `tokens`, `site`, `a11y`, `ai`).
- Add a concise bulleted body whenever a commit touches multiple files or concerns.
- If a branch matches `feature/us/{number}` or `fix/bug/{number}`, append `Refs AB#{number}` in the footer; never guess or invent work-item IDs.
- Return only the commit message when asked to generate one, with no surrounding code fences or commentary.
