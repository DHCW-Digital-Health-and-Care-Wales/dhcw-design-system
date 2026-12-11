# Move The Package Into An Npm Workspace

- Status: Proposed
- Level: 1
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: DHCW design system team
- Updated: 2026-12-11

## Summary

The repository held one npm package at its root, with the docs site, tests and CI mixed in around it. [Use One Canonical Design System](use-one-canonical-design-system.md) plans a monorepo that will also hold tokens, React, clinical and .NET packages. This record moves the existing package into `packages/web` as the first workspace, and uses npm workspaces for now.

## Drivers

- New packages need somewhere to go that isn't the root of the existing one.
- The package's own files, build scripts and `package.json` should be separate from the docs site, tests and CI, which aren't published.
- The move should change nothing for people who install the package.

## Options

### Npm workspaces now, pnpm and Changesets later

Move the package into `packages/web`, keep its name, and make the root a private npm workspace. Keep npm, the lockfile format and the current release script.

### Pnpm workspaces and Changesets now

Move the package and, in the same change, switch to pnpm and replace the release script with Changesets.

### Stay a single package at the root

Add new packages later, when the first one is ready.

## Options Analysis

### Npm workspaces now, pnpm and Changesets later

- Pro: The smallest change that gives the monorepo layout. The lockfile only gains the workspace link, with no dependency versions changed.
- Pro: CI, the docs site build and the release job keep working with small path changes.
- Con: A second move to pnpm and Changesets is still to come.

### Pnpm workspaces and Changesets now

- Pro: One disruption instead of two, and it matches Single Record's setup.
- Con: Changes the package manager, lockfile, release process and contributor workflow at the same time as the layout, so a problem is harder to trace.

### Stay a single package at the root

- Pro: No work now.
- Con: The first new package would arrive together with the restructure.

## Recommendation

Npm workspaces now, pnpm and Changesets later.

### Consequences

- The package, `dhcw-design-system`, is in `packages/web` with its own `package.json`, build scripts and `dist/`. Consumers install and import it exactly as before. Its built files are byte-identical to the last build before the move.
- The root is private and publishes nothing. Its npm scripts call the package's scripts with `-w dhcw-design-system`, then copy the built files into `preview/dist` for the docs site.
- The package's README and licences are copied in from the root when it's packed, with the README's relative links pointed at GitHub. The logos are still copied from `preview/assets`, so the package reaches into the docs site for them until they move into the package.
- A release counts commits that change anything in `packages/web/`.

### Confirmation

`specs/tests/scripts/npm-package.test.js` checks the workspace, the package's fields and what it ships. `specs/tests/scripts/workflows.test.js` checks the CI and release job use the workspace.

## More Information

Follows [Keep Built Files Out Of Git](keep-built-files-out-of-git.md). The pnpm and Changesets move, and its own record, are still to come.
