# Contributing

Thank you for helping to improve the design system. This guide coves how to set up your development environment, how to make a change, write a commit message and how the release process works. This guide covers how to set up, make a change, write a commit message and how releases work. It follows the [DHCW Software Engineering Handbook](https://gigcymru.github.io/dhcw-software-engineering-handbook/). For what the design system is and how to use it, read the [README](README.md).

## Set up

You need Node.js 22.12 or later. You only need Ruby (version 3 or later) and Bundler to run the documentation site with Jekyll.

```bash
npm ci
```

## Everyday commands

| Command | What it does |
|---|---|
| `npm test` | Runs the unit tests: styles, markup, templates, scripts and tokens |
| `npm run test:e2e` | Builds the documentation site and runs the browser tests in Chromium |
| `npm run build:css` | Builds the design tokens, compiles the Sass into `packages/web/dist/`, and copies it to `preview/dist/` |
| `npm run build:js` | Builds the scripts from `packages/web/src/js` into `packages/web/dist/`, with minified copies, and copies them to `preview/dist/` |
| `npm run build:tokens` | Regenerates `packages/web/src/tokens/_colours.scss` and `packages/web/src/tokens/_spacing.scss` from the `.tokens.json` files in the same folder |
| `npm run render:njk` | Renders every Nunjucks example, to check the macros |
| `npm run report:tests` | Runs all the tests and writes a report to `test-reports/` |

## Where things are

| Folder | What is in it |
|---|---|
| `packages/web/` | The published npm package, `dhcw-design-system`, with its own `package.json` and build scripts |
| `packages/web/src/` | The Sass, tokens, Nunjucks macros and browser scripts (`packages/web/src/js/`) that are published |
| `packages/web/dist/` | The built files that are published. Not committed: `npm run build:npm` makes them |
| `preview/` | The documentation site and its examples |
| `specs/` | The automated tests |
| `decisions/` | Architecture decision records |
| `.agent/` | Rules for coding agents: tokens, spacing, classes and usage |

## Making a change

- Add/update automated tests with every new requirement/functionality.
- Use tokens for any new colour variants to be used. To add/change a colour, edit `packages/web/src/tokens/colours.tokens.json` and run `npm run build:tokens`. It's really important to not edit `packages/web/src/tokens/_colours.scss` by hand.
- Use the spacing scale tokens (`$nhsw-space-8`, `$nhsw-space-16` and so on, defined in `packages/web/src/tokens/spacing.tokens.json`) for margin, padding and gap, instead of typing the number. A test fails if you type one of the scale values (4, 8, 12, 16, 20, 24, 32, 40 or 48px).
- Avoid hardcoding English in a component or script, so that out components are accessible to services offered in Welsh and English. See "Welsh and other languages" in the README.
- Meet WCAG 2.2 AA. The accessibility rules are in `.agent/design-system-rules.md`.
- Check that the unit and browser tests pass before you push.
- Record a significant decision, and the reasons for it, in `decisions/`. See [`decisions/README.md`](decisions/README.md).

## Commit messages

Every commit message follows [Conventional Commits](https://www.conventionalcommits.org/), as the handbook requires, and the releases are worked out from them.

```text
type(scope): description

Why the change was made, wrapped at 72 characters.
```

- Keep the first line to 50 characters or fewer, in the imperative: "add", not "added".
- Add `!` after the type, or a `BREAKING CHANGE:` line in the body, for a breaking change.
- Explain why in the body, not only what.

The type decides whether the change causes a release, and which kind:

| Type | Use it for | Release |
|---|---|---|
| `feat` | A new feature or option that users of the package can use | Minor version |
| `fix` | A fix to something that is published | Patch version |
| `feat!`, `fix!` or `BREAKING CHANGE:` | A change that can break existing users | Minor version while the version is below 1.0.0, major after |
| `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore` | Everything else | No release on its own |

If a change to published files should reach users, use `feat` or `fix`. Use `docs(site)` for changes that only affect the documentation site.

A `feat`, `fix` or breaking commit only causes a release when it changes the library: anything in `packages/web/`, or in `src/` for commits made before the package moved there (`LIBRARY_PATHS` in `scripts/next-version.js`). A `feat` that only changes the docs site, tests or CI does not release.

Examples:

```text
feat(date-picker): add initAll and destroy
fix(tabs): handle ids that are not valid selectors
docs(site): update the content guide
build(deps): bump the npm dependencies
```

## Branching and review

Branching within the DHCW design system aims to use a trunk-based development methodology with short-lived feature branches, protected pull requests and automated semantic versioning.

This recognises that the design system is a shared, versioned dependency consumed by multiple development teams, rather than a conventional application with its own deployment lifecycle.

The fundamental principles for contributing to the code base are:

- The `main` branch is the single source of truth
- All changes should be made through short-lived branches
- All changes are reviewed and validated before merging
- Development and testing can take place in parallel on individual branches
- Merging into `main` publishes a new version to NPM automatically when the change is a `feat`, a `fix` or a breaking change that changes the library. Other changes do not cause a release.
- The new version number is worked out from the commit messages (see Commit messages above).
- Consuming applications should have ultimate control for when they'd like to adopt a new version.

### Branch naming conventions

Every branch created should have a clear purpose, and where applicable, be traceable to an associated work item or Github issue.

| Branch type   | Naming convention             | Purpose                                                      |
| ------------- | ----------------------------- | ------------------------------------------------------------ |
| Main          | `main`                        | Protected, stable branch                                     |
| Feature       | `feature/<id>-<description>`  | Creating a new component or functionality within an existing |
| Fix           | `fix/<id>-<description>`      | Defect resolution within existing functionality              |
| Hotfix        | `hotfix/<id>-<description>`   | Urgent hotfix required for production issues                 |
| Documentation | `docs/<id>-<description>`     | Documentation and usage guidance                             |
| Refactor      | `refactor/<id>-<description>` | Internal code improvements                                   |
| Test          | `test/<id>-<description>`     | Automated test improvements                                  |
| Maintenance   | `chore/<id>-<description>`    | Repository and dependency maintenance                        |
| Release       | Created automatically         | Versioning and publishing on every push to `main`            |

### Development and contribution workflow

![Development and contribution workflow](img/development-and-contribution-workflow.svg)

#### Release and versioning strategy

Releases and versioning depends on the commits applied via Commitizen commit standard.

![Release and versioning strategy](img/release-and-version-strategy.svg)

## Releases

Versions follow [semantic versioning](https://semver.org/). Nobody edits the version by hand. When a change reaches `main` and the tests pass, the pipeline in `.github/workflows/ci.yml` looks at the commit messages since the last release (`scripts/next-version.js`) and:

1. Works out the next version: a breaking change is a major version (a minor version while the version is below 1.0.0), a `feat` is a minor version and a `fix` is a patch version. Only commits that change the library count. If none of them is a `feat`, `fix` or breaking change, nothing is released. A `Release-As` line still forces a release.
2. Commits the new version number to `packages/web/package.json` and tags the commit. The compiled files in `packages/web/dist/` are built in the pipeline and are not committed.
3. Creates the GitHub release, with the built files attached and generated release notes, and publishes the package, built files included, to npm.

Notes for maintainers:

- There is no release pull request and no token to look after. The release commit (`chore(release): vX.Y.Z`) is made by the pipeline directly on `main`.
- To force a version, for example to start at 1.0.0, add a commit with a `Release-As: x.y.z` line in the body. If there is more than one, the most recent wins.
- If the tests fail on `main`, nothing is released until a later commit passes.

## Dependencies

Dependabot raises weekly pull requests: one grouped pull request for minor and patch updates in each of npm, Ruby gems and GitHub Actions, and separate ones for major versions. `package.json` has `overrides` for `glob` and `minimatch` that stop two build tools using versions with known advisories. Check whether they are still needed when you update dependencies.
