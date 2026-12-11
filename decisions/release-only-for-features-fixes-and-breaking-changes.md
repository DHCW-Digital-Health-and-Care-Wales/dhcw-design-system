# Release Only For Features, Fixes And Breaking Changes

- Status: Accepted
- Level: 1
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: Joel Andrew Howe, Senior Technical Architect
- Updated: 2026-12-11

## Summary

A new version of the design system used to be released on every merge, even if there were no changes to the underlying components. (E.g., documentation change) This record covers deriving a release from commit messages, so that through the use of Commitizen standard, only `feat`, `fix` and breaking changes will publish a new version.

## Drivers

- Consumers had to upgrade for releases that seemingly had no changes.
- Version numbers didn't clearly convey how big of a change a release is.

## Options

### Release from conventional commit types

We could write a script in the library (`scripts/next-version.js`) to skim the recent commit messages. A `feat` will result in a raising of the minor version, a `fix` raises the patch version, and a ! or `BREAKING CHANGE:` is a breaking change. `chore` and `docs` commits do not result in a release.

### Release on every merge

Every merge to `main` publishes a new version.

## Options Analysis

### Release from conventional commit types

- Pro: versions are deterministic, and they follow the size of the change. Documentation only changes do not result in a new release.
- Con: Relies on contributors writing commit messages in the right format. This can be mitigated via the use of the co-pilot instructions when generating the commit message. 

### Release on every merge

- Pro: simple, with nothing for contributors to remember.
- Con: noisy releases, and versions say nothing about the change.

## Recommendation

Release only when a merge includes a `feat`, a `fix` or a breaking change.

### Consequences

Contributors must follow the Commitizen format. A change that should release but is typed `chore` will not.

### Confirmation

The `version` job in `.github/workflows/ci.yml` decides whether a release runs. To be confirmed: whether commit format is checked on pull requests.

## More Information

Written after the change was made, to record it. Related: [Publish To The Public Npm Registry](publish-to-the-public-npm-registry.md).

Agreed by Joel Andrew Howe, Senior Technical Architect, on 2026-12-02.

### Amendment, 2026-12-11

A `feat`, `fix` or breaking commit now only causes a release when it changes the library: anything in the package's source, or one of the scripts that build the published files. These are listed in `LIBRARY_PATHS` in `scripts/next-version.js`. A commit typed `feat` or `fix` that only changes the documentation site, tests or CI no longer publishes a new version. Checked against the history, 10 of the first 83 releases changed nothing in the package and would not have been made under this rule.

A merge commit is judged by what it brings into `main`, so a merge titled `feat` or `fix` that changes the library still releases. A `Release-As` line still forces a release whatever the commit changes. Changes to the root `package.json`, such as Dependabot updates to development tools, don't count; use `Release-As` if one of those has to reach users.

This rule is meant to carry over when releases move to Changesets.
