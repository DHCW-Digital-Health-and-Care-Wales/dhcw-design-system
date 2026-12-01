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
| `npm run build:css` | Builds the colour tokens, then compiles the Sass |
| `npm run build:js` | Builds the minified scripts |
| `npm run build:tokens` | Regenerates `src/tokens/_colours.scss` from `src/tokens/colours.tokens.json` |
| `npm run render:njk` | Renders every Nunjucks example, to check the macros |
| `npm run report:tests` | Runs all the tests and writes a report to `test-reports/` |

## Where things are

| Folder | What is in it |
|---|---|
| `src/` | The Sass, tokens and Nunjucks macros that are published |
| `dist/` | The browser scripts, and the built files that are published |
| `preview/` | The documentation site and its examples |
| `specs/` | The automated tests |
| `decisions/` | Architecture decision records |
| `.agent/` | Rules for coding agents: tokens, spacing, classes and usage |

## Making a change

- Add/update automated tests with every new requirement/functionality.
- Use tokens for any new colour variants to be used. To add/change a colour, edit `src/tokens/colours.tokens.json` and run `npm run build:tokens`. It's really important to not edit `src/tokens/_colours.scss` by hand.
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

If a change to published files should reach users, use `feat` or `fix`. Use `docs(site)` for changes that only affect the documentation site, so they do not cause a release.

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
- Merging into `main` will not automatically make the changes available via NPM. This will be a manual process.
- Publishing a new version is controlled through the automated release pull request.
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
| Release       | Managed by `release-please`   | Automated versioning and publishing                          |

### Development and contribution workflow

![Development and contribution workflow](img/development-and-contribution-workflow.svg)

#### Release and versioning strategy

Releases and versioning depends on the commits applied via Commitizen commit standard.

![Release and versioning strategy](img/release-and-version-strategy.svg)

## Releases

Versions follow [semantic versioning](https://semver.org/). Nobody edits the version by hand. [release-please](https://github.com/googleapis/release-please) reads the commit messages on `main` and does the rest:

1. When a `feat`, a `fix` or a breaking change reaches `main`, it opens or updates a release pull request. The pull request has the next version number and the changelog (`CHANGELOG.md`).
2. The workflow rebuilds the compiled files in `dist/` on that branch, so a tagged release has current styles.
3. A maintainer reviews and merges the release pull request. That creates the tag and the GitHub release, attaches the built files and publishes the package to npm.

Notes for maintainers:

- The release pull request is opened with the token in the `RELEASE_PLEASE_TOKEN` secret, so the tests run on it. Check they have passed before you merge it.
- Merging more commits to `main` before you merge the release pull request updates it. Releases can be batched.
- To force a version, add a commit with a `Release-As: x.y.z` line in the body.
- `RELEASE_PLEASE_TOKEN` is a fine-grained personal access token with read and write access to contents, pull requests and issues on this repository only. It expires. Renew it before then and update the secret, or releases will stop. Without the secret the workflow falls back to the default token, which only works if the repository setting "Allow GitHub Actions to create and approve pull requests" is on.
- Pull requests opened with a personal token belong to its owner, who cannot approve their own. Ask another maintainer to review the release pull request if reviews are required.

## Dependencies

Dependabot raises weekly pull requests: one grouped pull request for minor and patch updates in each of npm, Ruby gems and GitHub Actions, and separate ones for major versions. `package.json` has `overrides` for `glob` and `minimatch` that stop two build tools using versions with known advisories. Check whether they are still needed when you update dependencies.
