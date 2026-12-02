# Publish To The Public Npm Registry

- Status: Accepted
- Level: 1
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: Joel Andrew Howe, Senior Technical Architect
- Updated: 2026-12-02

## Summary

The design system was not available easily as a packageable unit. This record covers publishing the design system to the public npm registry via the CD pipeline.

## Drivers

- Teams need to install and upgrade their design system using industry wide tooling, such as npm, and not via manual replication.

## Options

### Publish to the public npm registry from CI

The `release` job in `ci.yml` will publish the package via npm. This job relies on trusted publishing being set up for npm.

### Do not publish a package

Teams copy files or install from the repository.

## Options Analysis

### Publish to the public npm registry from CI

- Pro: standard installs and version pinning for consuming teams.
- Pro: publishing happens only from CI.
- Con: the package is public, so nothing internal may be included.
- Other: a NuGet package for .NET consumers does not exist yet.

### Do not publish a package

- Pro: nothing to maintain.
- Con: harder to upgrade, and no clear version for consumers to rely on.

## Recommendation

Publish `dhcw-design-system` to the public npm registry from CI.

### Consequences

Published versions are public and cannot be changed. Publishing depends on the release rules in [Release Only For Features, Fixes And Breaking Changes](release-only-for-features-fixes-and-breaking-changes.md). Another registry or NuGet needs its own record.

### Confirmation

The `release` job in CI, and the package page on npm. To be confirmed: who owns the npm package.

## More Information

Written after the change was made, to record it. Related: [Use One Canonical Design System](use-one-canonical-design-system.md), which lists versioning and publishing as a follow-up record.

Agreed by Joel Andrew Howe, Senior Technical Architect, on 2026-12-02.
