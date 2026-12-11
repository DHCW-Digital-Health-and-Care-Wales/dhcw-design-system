# NHSW Component Library

[![CI](https://github.com/DHCW-Digital-Health-and-Care-Wales/dhcw-design-system/actions/workflows/ci.yml/badge.svg)](https://github.com/DHCW-Digital-Health-and-Care-Wales/dhcw-design-system/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A Sass and Nunjucks component library for building consistent, accessible web
applications across Digital Health and Care Wales (DHCW). It provides a
single compiled stylesheet (`nhsw.css`) plus a matching set of Nunjucks
macros, so applications get the same look, markup and accessibility
behaviour without re-implementing it each time — in the spirit of
[GOV.UK Frontend](https://github.com/alphagov/govuk-frontend) and
[NHS.UK Frontend](https://github.com/nhsuk/nhsuk-frontend).

- **42 components** — actions, forms, navigation, content, cards and
  layout — see [`src/components/`](packages/web/src/components/) for the full list, or
  browse them with live examples on the docs site below.
- **Accessible by default** — components are built and tested against
  WCAG 2.2 AA (colour contrast, focus visibility, keyboard behaviour).
- **Styles and markup, decoupled** — use the Sass alone against your own
  markup, use the Nunjucks macros alone against your own CSS, or use both
  together.

## Installation

Releases follow [semantic versioning](https://semver.org/) and are published
automatically when a change reaches `main` (see [`CONTRIBUTING.md`](CONTRIBUTING.md)). Check the
[latest release](https://github.com/DHCW-Digital-Health-and-Care-Wales/dhcw-design-system/releases/latest)
for the current version number and use it in place of `vX.Y.Z` below.

### Requirements

- [Node.js](https://nodejs.org/) 22 or later (what CI and releases use)
- [Dart Sass](https://sass-lang.com/dart-sass/) 1.93 or later, only if you
  compile the Sass yourself
- [Nunjucks](https://mozilla.github.io/nunjucks/) 3.2 or later, only if you
  use the macros

### Option 1: install with npm (recommended)

Pin a version so your service only changes when you choose to upgrade:

```bash
npm install dhcw-design-system@X.Y.Z
```

This adds `dhcw-design-system` to your `dependencies` and installs the Sass
source, the compiled CSS and the JavaScript into
`node_modules/dhcw-design-system/`. To upgrade, run the same command with the
newer version.

#### Installing from a GitHub tag

Release tags up to and including v1.7.0 contain the compiled files, so
`npm install github:DHCW-Digital-Health-and-Care-Wales/dhcw-design-system#v1.7.0`
still works. Later tags contain only the source, so a tagged install from
GitHub would have no compiled CSS or JavaScript. Move to the npm install above
when you next upgrade.

### Option 2: download the release files

If your project doesn't use npm, download these files from the
[latest release](https://github.com/DHCW-Digital-Health-and-Care-Wales/dhcw-design-system/releases/latest):

| File | What it is |
|---|---|
| `nhsw.min.css` | Compiled styles for production (`nhsw.css` and `nhsw.css.map` for development) |
| `nhsw-behaviours.min.js` | Behaviours for interactive components (`nhsw-behaviours.js` for development) |
| `nhsw-date-picker.min.js` | Date picker, only if you use it (`nhsw-date-picker.js` for development) |
| `nhsw-nunjucks-components.zip` | A drop-in `components/` folder of Nunjucks macros |

## Quick start

### 1. Add the styles

**Without a Sass toolchain**, link the compiled stylesheet. From an npm
install, serve `node_modules/dhcw-design-system/dist/nhsw.min.css` (or
`nhsw.css` while developing); from a download, serve `nhsw.min.css`.
Releases up to v0.1.69 contain an out-of-date `dist/nhsw.css`, so with those,
use the release download or compile from source instead.

```html
<link rel="stylesheet" href="/assets/nhsw.min.css">
```

**With Dart Sass**, compile from source so you can use the design tokens in
your own styles. Add `node_modules` to Sass's load paths:

```scss
// your-app.scss
@use "dhcw-design-system/src" as nhsw;

.my-panel {
  color: nhsw.$nhswales-primary-text-colour;
}
```

```bash
npx sass --load-path=node_modules your-app.scss public/app.css
```

### 2. Add the scripts

Some components need JavaScript to be interactive — character counts,
conditionally revealed content, tabs, the expander, file upload status, error
summary focus, double-click prevention and the session-timeout countdown.
Include the behaviours script once, after your page content:

```html
<script src="/assets/nhsw-behaviours.min.js"></script>
```

It's a self-contained script with no dependencies — it wires itself up
against whatever matching markup is already on the page. The date picker
ships separately as `nhsw-date-picker.js` / `.min.js` for the same reason
(not every app that uses this library needs a date picker). From an npm
install, both are in `node_modules/dhcw-design-system/dist/`.

#### Single-page apps

Both scripts enhance the page once when they load. If your framework adds or
removes markup after that, as React does, start and stop them yourself. Pass the
element you render into:

```js
useEffect(() => {
  const root = ref.current;
  window.NhswBehaviours.initAll(root);
  window.NhswDatePicker.initAll(root);
  return () => {
    window.NhswBehaviours.destroy(root);
    window.NhswDatePicker.destroy(root);
  };
}, []);
```

- `initAll(element)` enhances that element and everything inside it. Calling it
  again does not bind anything twice. With no argument it uses the whole page.
- `destroy(element)` removes the event listeners, timers and observers, and
  puts back the markup the script changed. With no argument it stops everything.
- Passing `null` does nothing.
- Double-click prevention is set up once for the whole page and needs no calls.

Some components add or move elements (the character count, the navigation
"More" menu and the date picker). Do not let your framework re-render the
elements inside a component while a script is enhancing it.

#### Welsh and other languages

The scripts write English by default. Replace the text with `data-nhsw-*`
attributes on the component or on any element around it, such as `<body>`. Set
`lang="cy"` so plural forms follow Welsh rules. The design system does not supply
Welsh wording, so have your text translated.

Counted text takes one attribute for each plural form, ending `-zero`, `-one`,
`-two`, `-few`, `-many` and `-other`. Welsh uses all six. Always supply
`-other`, which is used when a form is missing. `{count}` is replaced with the
number.

| Attribute | English default |
|---|---|
| `data-nhsw-count-remaining-*` | You have {count} characters remaining |
| `data-nhsw-count-over-*` | You have {count} characters too many |
| `data-nhsw-timeout-minutes-*` | {count} minutes |
| `data-nhsw-timeout-seconds-*` | {count} seconds |
| `data-nhsw-timeout-minutes-and-seconds` | {minutes} and {seconds} |
| `data-nhsw-timeout-remaining` | {time} remaining |
| `data-nhsw-menu-text` | More |
| `data-nhsw-menu-hidden-text` | Browse |
| `data-nhsw-copy-done` | Copied! (the Copy code button, after copying) |
| `data-nhsw-copy-done-status` | Code copied (said to screen readers) |
| `data-nhsw-copy-failed` | Could not copy. The code is selected, so you can copy it yourself. |

The menu attributes apply when the script creates the menu. The Nunjucks macros
write it into the page, so set `toggleMenuText` and
`toggleMenuVisuallyHiddenText` there instead.

Date picker attributes all start `data-nhsw-date-`:

| Ending | English default |
|---|---|
| `open-calendar` | Open calendar for {label} |
| `choose` | Choose {label} |
| `label` | date (used when the input has no label) |
| `placeholder` | DD-MMM-YYYY |
| `previous-year`, `previous-month`, `next-month`, `next-year` | Previous year, and so on |
| `ok`, `cancel` | Select, Close |
| `day`, `month`, `year` | Day, Month, Year (the labels of the separated variant) |
| `month-names` | 12 names separated by commas |
| `short-month-names` | 12 short names separated by commas |
| `weekday-names` | 7 names from Monday, separated by commas |
| `short-weekday-names` | 7 short names from Monday, separated by commas |

`short-month-names` changes the value the input holds and submits, for example
the month part of `27-Jun-2025`. Make sure your server accepts the new names.
English short names are still read.

With the Nunjucks macros, pass these through `attributes`:

```njk
{{ nhswTextarea({
  id: "details",
  maxlength: 200,
  characterCountMessage: welsh.countStart,
  attributes: { "data-nhsw-count-remaining-other": welsh.remainingOther }
}) }}
```

### 3. Use the Nunjucks macros

Every component has a matching macro under `src/components/<name>/macro.njk`,
with its parameters documented in `src/components/<name>/<name>.yaml`. Install
Nunjucks, then point a loader at the components folder:

```bash
npm install nunjucks
```

```js
const nunjucks = require("nunjucks");

const env = nunjucks.configure(
  ["views", "node_modules/dhcw-design-system/src/components"],
  { autoescape: true }
);
```

```njk
{% from "button/macro.njk" import nhswButton %}
{{ nhswButton({ text: "Continue", classes: "nhsw-button--primary" }) }}
```

If you downloaded the release files instead, unzip
`nhsw-nunjucks-components.zip` into your project and point the loader at the
`components` folder inside it. See
[`src/components/README.md`](packages/web/src/components/README.md) for macro conventions
and a worked example.

### 4. Check your page shell

Each page needs a skip link, the site header, `<main class="nhsw-main-wrapper"
id="maincontent">` with a width container inside, and the site footer. The
[page templates](https://dhcw-digital-health-and-care-wales.github.io/dhcw-design-system/patterns/page-templates.html)
show complete public-facing and staff dashboard examples.

### Page styles

By default `nhsw.css` styles `html` and `body` directly: the root font size, the
body margin and text style, and the grey page background. If your app sets its
own base styles, for example with Tailwind, add `nhsw-template` to `<html>` and
`nhsw-template__body` to `<body>` to get the same styles from classes, and leave
the bare rules out when you compile from Sass:

```scss
@use "dhcw-design-system/src" as nhsw with ($nhsw-page-styles: false);
```

The compiled `nhsw.css` always includes the bare rules.

### CSS custom properties

`nhsw.css` starts with a `:root` block that exposes every colour, typography
and spacing token as a CSS custom property with the same name, for example
`--nhswales-link-colour`. The components use these properties, so a theme can
change a token by overriding the property, with no recompile.

Browsers without custom property support, such as Internet Explorer 11 and the
.NET Framework `WebBrowser` control, show unstyled values for these. If you
need them, compile from Sass with the properties turned off, which puts the real
values back into every rule and leaves out the `:root` block:

```scss
@use "dhcw-design-system/src" as nhsw with ($nhsw-css-variables: false);
```

If you `@use` single token files such as `tokens/colours` instead of the whole
library, the variables there hold `var(--name)` too, so include the whole
library, or set the option to `false`, to get values you can use in Sass maths.

### Dark mode (placeholder)

A placeholder dark theme is included so teams can try it. Its colours haven't
been agreed with the User Centred Design community or tested with users, so
don't use it in a live service yet. It's off by default and needs the CSS
custom properties. To try it, compile with it turned on and set the attribute
on the page, or on the part of the page you want dark:

```scss
@use "dhcw-design-system/src" as nhsw with ($nhsw-dark-mode: true);
```

```html
<html lang="en" data-nhsw-theme="dark">
```

The dark values are in `src/tokens/colours.dark.tokens.json`.

### Using AI coding agents

[`.agent/design-system-rules.md`](.agent/design-system-rules.md) and
[`.agent/component-registry.md`](.agent/component-registry.md) give coding
agents the design system's tokens, spacing, classes and usage rules. They
aren't part of the installed package, so take them from the release tag you
installed (for example
`https://github.com/DHCW-Digital-Health-and-Care-Wales/dhcw-design-system/tree/vX.Y.Z/.agent`)
to keep your agents' rules matched to your version.

## Documentation site

Every component, pattern and design token is documented with live,
interactive examples on the docs site, built with Jekyll from
[`preview/`](preview/). To run it locally you'll need Ruby 3+ and Bundler:

```bash
bundle install
npm run build:css   # regenerates preview/dist/nhsw.css — Jekyll treats it as a static asset
npm run build:js    # regenerates preview/dist/nhsw-behaviours.js and nhsw-date-picker.js
bundle exec jekyll serve
```

Every push to `main` also builds and deploys this site to GitHub Pages
automatically ([`.github/workflows/pages.yml`](.github/workflows/pages.yml)).
That workflow needs the repo's **Settings → Pages → Build and deployment →
Source** set to "GitHub Actions" (a one-time, manual setting — not something
a workflow file can change).

## Architecture decisions

Significant decisions, and the reasons for them, are recorded in
[`decisions/`](decisions/README.md).

## Development

```bash
npm install
npm run build:css   # compile packages/web/src/index.scss once, expanded + minified
npm run watch:css   # rebuild on every change
npm test             # Vitest: component styling, accessibility and token checks
npm run test:e2e     # Playwright: renders preview/ and exercises it in a real browser
npm run render:njk   # renders every component's yaml examples through its macro, for visual review
```

`npm run build:preview` and `npm run test:e2e` render the docs site through a
small Liquid renderer (`scripts/build-preview-site.js`) rather than real
Jekyll, so the full test suite runs without a Ruby install — including in
CI. It covers the same Liquid feature set the site actually uses; it's a
test fixture, not a substitute for the real Jekyll build above.

### Project layout

The repository is an npm workspace. Run npm scripts from the root.

```
packages/web/   the published npm package, dhcw-design-system
├─ src/
│  ├─ tokens/       design tokens — colour, spacing, type
│  ├─ utilities/     shared mixins (focus states, hidden-control pattern, ...)
│  ├─ foundations/    shared styling recipes used by several components
│  ├─ layouts/       page-shell partials (header, footer, width containers)
│  ├─ components/    one folder per component: _*.scss + macro.njk + *.yaml
│  └─ js/          the browser scripts
├─ scripts/      builds the package: tokens, scripts, Nunjucks zip
└─ dist/        built files, not committed

preview/    Jekyll docs/preview site — every component's live examples,
            plus manual QA checklists under preview/testing/
specs/      Vitest specs (CSS + accessibility) and Playwright e2e specs
scripts/    docs site, test report and release tooling used by npm scripts and CI
```

## Testing and quality gates

- **Vitest** (`specs/tests/`) compiles each component's SCSS in isolation
  and asserts on the output — colours, focus states, spacing, WCAG contrast
  ratios, and shared-mixin usage.
- **Playwright** (`specs/e2e/`) renders the full docs site and drives real
  browser behaviour — tab order, focus trapping, keyboard interaction.
- Manual accessibility scenarios that can't be automated (screen reader
  behaviour, visual QA) are tracked as checklists under `preview/testing/`.
- Both suites run in CI on every push and pull request to `main`
  ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) and must pass
  before a release is cut.

## Releasing

Releases are automatic. When a change reaches `main` and CI passes, the
pipeline ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) reads the
commit messages since the last release. If a `feat`, `fix` or breaking commit
changed the package in `packages/web/`, it works out the next version, tags it,
attaches the built files to a GitHub release and publishes the package to npm.
Changes that only touch the docs site, tests or CI don't release. See
[CONTRIBUTING.md](CONTRIBUTING.md#releases) for the details.

The package is published with
[npm trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm
token is stored. The package's settings on npmjs.com must list `ci.yml` as a
trusted publisher, allowed to use `npm publish`.

## Contributing

Issues and pull requests are welcome. Before adding or changing a component:

- Reuse existing tokens and utilities rather than one-off values. See
  [`.agent/design-system-rules.md`](.agent/design-system-rules.md) for
  colour, typography, spacing and usage rules, and keep it in step with any
  token or guidance change.
- Add or extend automated tests for any styling or behavioural change.
- Run `npm test` and `npm run test:e2e` before opening a PR.

## Licence

- **Code** (Sass, JavaScript, Nunjucks macros and build scripts) is available under the [MIT licence](LICENSE).
- **Documentation and written content**, such as the text of the guidance pages and examples, is available under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/), unless otherwise stated. See [LICENSE-CONTENT.md](LICENSE-CONTENT.md).
- **Logos, crests and other branding** (including the Digital Health and Care Wales and NHS Wales logos in `preview/assets`, which the npm package also contains in `dist/assets`) are not covered by either licence. You must not use them without permission from the owner.

© Digital Health and Care Wales
