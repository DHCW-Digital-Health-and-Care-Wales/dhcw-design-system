---
name: component-checklist
description: Step-by-step checklist and cross-cutting test guide for adding or modifying a component, token, macro, JS behaviour or docs page in the DHCW design system (dhcw-design-system). Use whenever creating or changing a component in src/, dist/ or preview/.
---

# Add or update a DHCW design system component

Use this checklist whenever adding a new component or modifying an existing one in `dhcw-design-system`, so none of the repository's cross-cutting Vitest, Nunjucks, Sass or accessibility checks fail.

## 1. Read before editing

1. Read `.agent/design-system-rules.md`, `.agent/component-registry.md`, and `references/css-and-errors.md` (strict BEM class creation & GOV.UK/NHS/DHCW error-message rules).
2. Find the closest existing component in `packages/web/src/components/`, `preview/components/` and `specs/tests/` and match its structure and naming (`nhsw-block__element--modifier`).
3. If modifying an existing component, search across `packages/web/src/`, `preview/`, `specs/` and `.agent/` for all existing references to its classes and macro.

## 2. Build in layer order

1. **Tokens (rare — confirm first):**
   - Edit `packages/web/src/tokens/colours.tokens.json` or `packages/web/src/tokens/spacing.tokens.json` (never `_colours.scss` or `_spacing.scss` directly), then run `npm run build:tokens`.
   - If a core `$nhswales-*` colour token changes, also update `.agent/design-system-rules.md`, `specs/tests/css/figma-tokens.test.js` and `specs/tests/css/components/colour-swatch.test.js`.
2. **Styles (`packages/web/src/components/<group>/_<name>.scss`):**
   - Import tokens (`@use "../../tokens/colours" as c;`, `spacing as s`, `typography as t`, `utilities/breakpoints as b`).
   - Forward the partial in `packages/web/src/components/<group>/_index.scss`.
   - **Strict CSS class rules (`references/css-and-errors.md`):** `nhsw-<block>[__<element>][--<modifier>]` in lowercase kebab-case; **no BEM grandchildren** (`__a__b` is banned — flatten to `__a-b`); modifiers always paired with base class in HTML and named semantically (never CSS values); explicit element classes instead of bare tag selectors (safe with `$nhsw-page-styles: false`); no `#id` selectors, no `.js-*` classes, Sass nesting ≤ 2 levels, no `!important`.
   - Spacing in `px` only, using `$nhsw-space-*` tokens for `margin`, `padding` and `gap`. Responsive rules via `@include b.nhsw-from-tablet` / `-from-desktop` / `-from-large-desktop` (no raw media queries, no hex values, no inline styles).
   - Pair yellow (`#ffeb3b`) focus states on white or light grey surfaces with a dark `$nhswales-primary-text-colour` border/underline (≥ 3:1 contrast, WCAG 1.4.11 / 2.4.7) and ensure visibility in `@media (forced-colors: active)`.
   - Keep interactive targets at least 24 × 24 CSS px (WCAG 2.5.8).
3. **Nunjucks macro (`packages/web/src/components/<name>/`):**
   - Create or update `macro.njk` (`nhsw<PascalName>`) and `<name>.yaml` (`name`, `macro`, `description`, `params`, and `examples` covering key states including error states).
   - Export new macros in `packages/web/src/components/all-components.njk` (`specs/tests/njk/components.test.js` enforces this).
   - **Every user-visible string must be a parameter** with an English default so services can pass Welsh translations.
   - **Error examples (`references/css-and-errors.md`):** any YAML or docs error example must follow GOV.UK / NHS Digital / DHCW wording (`"Enter …"`, `"Select …"`, `"[Thing] must …"`, sentence case, no full stop, identical in `nhswErrorSummary` and `nhswErrorMessage`, no `"please"` / `"invalid"` / `"required"`).
4. **JavaScript behaviour (if interactive):**
   - Edit `packages/web/src/js/nhsw-behaviours.js` (or `packages/web/src/js/nhsw-date-picker.js`). `packages/web/dist/` is built output and isn't committed.
   - Read any dynamic/announced text from `data-nhsw-*` attributes rather than hard-coding English. Guard cleanly so the script does nothing when the component isn't on the page.
   - Run `npm run build:js` from the repository root to build into `packages/web/dist/` and copy to `preview/dist/`.
5. **Registry and rules:**
   - Add every new or renamed `nhsw-*` class and modifier to `.agent/component-registry.md` (`specs/tests/css/component-registry.test.js` verifies every documented class exists in compiled CSS).
   - Update `.agent/design-system-rules.md` only where usage guidance or token tables changed.
6. **Documentation, examples and checklists (`preview/`):**
   - **Never change the surrounding written content of existing pages** unless explicitly asked (`specs/tests/markup/agent-config.test.js`).
   - For public components: `preview/components/<name>.html` (pairing each `example-preview.html` with a `code-viewer.html` carrying both `html` and `njk` samples, enforced by `example-sample-completeness.test.js`), standalone pages in `preview/examples/`, link in `preview/_data/side_nav.yml`, and card on `preview/components/index.html`.
   - Manual accessibility/browser checklist in `preview/testing/<name>.html` + `preview/testing/index.html` when `@manual` scenarios apply.

## 3. Rebuild and verify

On Windows PowerShell, use `npm.cmd` and `npx.cmd` if `.ps1` wrappers are blocked:

```bash
npm run build:css
npm run render:njk
npx vitest run specs/tests/css/component-registry.test.js specs/tests/njk/components.test.js specs/tests/markup/agent-config.test.js
```

Write or update tests for the component:
- `specs/tests/css/components/<name>.test.js` (`compileProbe`, token/contrast assertions)
- `specs/tests/njk/` (macro markup, defaults, and Welsh string override via params)
- `specs/tests/js/` (JSDOM behaviour, keyboard, focus, no-op when absent)
- `specs/e2e/<name>.spec.js` (Playwright keyboard, 320px reflow, target size, and axe with `['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']`)
- `specs/gherkin/<name>.md` + `specs/gherkin/README.md`

Finish by running `npm test` (and `npm run test:e2e` when Chromium is installed). Do not commit or push unless asked.
