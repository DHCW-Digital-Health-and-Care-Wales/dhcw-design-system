# Strict CSS class and error-message reference

Quick reference for `.claude/skills/component-checklist/SKILL.md` in `dhcw-design-system`. Derived from `.agent/design-system-rules.md`, the GOV.UK Design System, and the NHS digital service manual.

---

## 1. Strict CSS class creation rules

### Do vs Do not

| Rule | Good (`dhcw-design-system`) | Bad (never write) |
|---|---|---|
| Prefix & casing | `.nhsw-summary-card`, `.nhsw-date-picker__nav-button` | `.nhsuk-card`, `.govuk-input`, `.nhswSummaryCard`, `.nhsw_card` |
| No BEM grandchildren (`__a__b`) | `.nhsw-autocomplete__option-secondary`, `.nhsw-site-header__menu-toggle` | `.nhsw-autocomplete__option__secondary`, `.nhsw-site-header__menu__toggle` |
| Modifiers paired with base class | `class="nhsw-button nhsw-button--secondary"` | `class="nhsw-button--secondary"` (standalone modifier) |
| Purpose/state names, not CSS values | `.nhsw-step-list--tight`, `.nhsw-site-header--compact`, `.nhsw-button--warning` | `.nhsw-step-list--mb-12`, `.nhsw-text--bold`, `.nhsw-box--float-right` |
| Explicit element classes, not bare tags | `.nhsw-error-summary__list { … }` | `.nhsw-error-summary ul { … }` or top-level `table { … }` |
| SPA / `$nhsw-page-styles: false` safety | Scope root defaults to `.nhsw-template` / `.nhsw-template__body` when `$nhsw-page-styles` is `false` | Unconditional `html { … }` or `body { … }` rules |
| JS hooks vs CSS classes | `data-module="nhsw-error-summary"`, `data-nhsw-autocomplete-*` | `.js-error-summary`, `.nhsw-js-open` |
| State selectors | `.nhsw-is-invalid` + `[aria-invalid="true"]`, `[aria-selected="true"]`, `[hidden]` | `.nhsw-option--focused-and-selected-active` |
| Tokens & spacing | `padding: s.$nhsw-space-8 s.$nhsw-space-12;`, `color: c.$nhswales-primary-text-colour;` | `padding: 0.5rem 0.75rem;`, `color: #212b32;` |

### Checklist before adding any CSS class
1. Checked `.agent/component-registry.md` — no existing component, modifier or `nhsw-u-*` utility covers it.
2. Class follows `nhsw-<block>[__<element>][--<modifier>]` with **at most one `__`** and **at most one `--`**.
3. Sass nesting is ≤ 2 levels deep, uses zero `#id` selectors, zero bare tag leaks, and zero `!important` (outside `nhsw-visually-hidden` / `forced-colors` / `prefers-reduced-motion`).
4. Added to `.agent/component-registry.md` and verified with `npx vitest run specs/tests/css/component-registry.test.js`.

---

## 2. Strict error-message, label and hint copy rules (GOV.UK + NHS Digital + DHCW)

### Hard rules
- **Identical in two places:** `nhswErrorSummary` link text and `nhswErrorMessage` inline text must match **word for word** (English and Welsh).
- **Prefix `<title>` and inline hidden text:** `<title>` starts with `"Error: "` (`"Gwall: "`); `nhswErrorSummary` heading is `"There is a problem"` (`"Mae problem wedi codi"`); `nhswErrorMessage` has visually hidden `"Error: "` (`"Gwall: "`).
- **Sentence case, no full stop** at the end of labels, single-sentence hints, error summary links or inline error messages.
- **Banned words:** `please`, `sorry`, `oops`, `invalid`, `illegal`, `forbidden`, `required`, `you forgot`, `you didn't`, `an error occurred`, `incorrect`, `select an option`, `e.g.`, `i.e.`, `etc.`, `click`, and negative contractions (`don't`, `can't` → use `do not`, `cannot`).
- **Never clear user input**, and **never use field validation errors for technical/API failures**.

### Standard validation templates

| Situation | Good (GOV.UK / NHS / DHCW) | Bad (never write) |
|---|---|---|
| Empty text input | `Enter your full name` / `Enter the vaccine batch number` | `This field is required` / `Please enter a name.` |
| Empty Yes/No radio | `Select yes if the patient has given consent` | `Select an option` / `Please choose yes or no` |
| Empty radio / select list | `Select a health board` | `You must select a valid option.` |
| Empty checkboxes | `Select which vaccines were given, or select none` | `At least one checkbox is required` |
| Partial `nhsw-date-input` | `Date of birth must include a year` (link to `#dob-year`, `errorFields: ["year"]`) | `Invalid date` |
| Impossible date | `Date of birth must be a real date` | `29/02/2025 is not a valid date` |
| Date in wrong period | `Date of birth must be in the past` / `End date must be the same as or after the start date` | `Date out of range` |
| Wrong format | `Enter an NHS number in the correct format, like 999 123 4567` | `Invalid NHS number format` |
| Character limit | `Summary must be 200 characters or less` | `Maximum length exceeded (200)` |
| Number validation | `Dose must be a number, like 0.5` / `Age must be between 0 and 120` | `Illegal numeric value` |
| Disallowed characters | `Last name must only include letters, spaces, hyphens and apostrophes` | `Invalid characters in input` |
