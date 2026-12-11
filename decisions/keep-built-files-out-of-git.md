# Keep Built Files Out Of Git

- Status: Proposed
- Level: 1
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: DHCW design system team
- Updated: 2026-12-10

## Summary

The release job built the CSS, the minified scripts and the Nunjucks zip, then committed them to `dist/` on `main`, so that installing from a GitHub tag got the compiled files. The hand-written browser scripts also lived in `dist/`, mixed in with the built files. This record moves the scripts' source to `src/js/` and stops committing anything in `dist/`.

## Drivers

- The repository is moving to a monorepo of separately versioned packages (see [Use One Canonical Design System](use-one-canonical-design-system.md)). npm can't install a package from a subfolder of a GitHub repository, so GitHub tag installs stop working at that point whatever we do. The package has been on the public npm registry since [Publish To The Public Npm Registry](publish-to-the-public-npm-registry.md).
- Committing build output means every release adds a commit of generated files, and a pull request can't show whether the built files match the source.
- Source files kept in a `dist/` folder are easy to mistake for output, by people and by coding agents.

## Options

### Keep committing built files to dist

The release job carries on committing the compiled files, and the scripts stay in `dist/`.

### Build in the pipeline and publish to npm and GitHub releases

The scripts' source moves to `src/js/`. `dist/` is ignored. CI and the release job build it, and the release attaches the built files to the GitHub release and publishes them to npm.

## Options Analysis

### Keep committing built files to dist

- Pro: GitHub tag installs keep getting compiled files.
- Con: Generated files on `main` and in every release diff.
- Con: Blocks the monorepo, where tag installs can't work anyway.

### Build in the pipeline and publish to npm and GitHub releases

- Pro: Only source is committed, and every published file is built from it in CI.
- Pro: The repository layout is ready to move into a `packages/web` folder.
- Con: Tags after v1.7.0 can't be installed from GitHub with compiled files. Services installing that way need to move to npm.

## Recommendation

Build in the pipeline and publish to npm and GitHub releases.

### Consequences

- Edit `src/js/nhsw-behaviours.js` and `src/js/nhsw-date-picker.js`. `npm run build:js` builds them into `dist/` and `preview/dist/`.
- The release commit holds only the new version in `package.json` and `package-lock.json`.
- v1.7.0 is the last tag that can be installed from GitHub with compiled files. The README says so and points to the npm install.
- Downloads keep working: the GitHub release still has the compiled CSS, the scripts and the Nunjucks zip.

### Confirmation

`specs/tests/scripts/build-js.test.js` fails if anything under `dist/` is tracked, or if the scripts' source leaves `src/js/`. `specs/tests/scripts/workflows.test.js` fails if the release job commits anything in `dist/`.

## More Information

Next step: the monorepo conversion, with this package published from `packages/web` under its current name, `dhcw-design-system`.
