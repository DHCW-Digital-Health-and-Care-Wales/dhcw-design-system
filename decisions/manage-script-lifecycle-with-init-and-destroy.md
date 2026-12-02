# Manage Script Lifecycle With Init And Destroy

- Status: Accepted
- Level: 1
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: Joel Andrew Howe, Senior Technical Architect
- Updated: 2026-12-02

## Summary

The design system's `nhsw-behaviours.js` used to only run once via an IIFE, with no way to start them on dynamically added content, or stop them. (Very common on an SPA) This record covers exposing `initAll(scope)` and `destroy(scope)`, with each behaviour also having a dispose clean-up function.

## Drivers

- SPA's add and remove markup after a page has been loaded, so behaviours must be able to start and stop on that markup.
- Without teardown of existing behaviours, event listeners and other state are left behind when a content is removed, leading to unnecessary processing burden.

## Options

### Expose initAll and destroy, with clean-up functions

`dist/nhsw-behaviours.js` exposes `initAll(scope)` and `destroy(scope)`. Each behaviour returns a clean-up function that undoes what it set up.

### Keep the one-shot script

Behaviours start once on page load and cannot be stopped.

## Options Analysis

### Expose initAll and destroy, with clean-up functions

- Pro: works with content that is added or removed after page load.
- Pro: removes the listeners it added, so nothing is left behind.
- Con: every behaviour has to return a correct clean-up function, and each needs tests for it.
- Other: tested in `specs/tests/js/behaviours-lifecycle.test.js` and `specs/e2e/script-lifecycle.spec.js`.

### Keep the one-shot script

- Pro: no change.
- Con: cannot be used safely in single-page applications.

## Recommendation

Expose `initAll(scope)` and `destroy(scope)`, and have every behaviour return a clean-up function.

### Consequences

Consuming applications can start and stop behaviours on any part of the page. New behaviours must follow the same pattern and include lifecycle tests. The date picker and some other behaviours still build markup in ways the paper flags for React, which is tracked separately.

### Confirmation

The lifecycle unit and end-to-end tests run in CI.

## More Information

Written after the change was made, to record it. Related: [Use One Canonical Design System](use-one-canonical-design-system.md).

Agreed by Joel Andrew Howe, Senior Technical Architect, on 2026-12-02.
