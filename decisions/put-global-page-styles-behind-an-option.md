# Put Global Page Styles Behind An Option

- Status: Accepted
- Level: 1
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: Joel Andrew Howe, Senior Technical Architect
- Updated: 2026-12-02

## Summary

The stylesheet set styles globally on `html` and `body`, which whilst in line with the NHS Digital library, this can clash with other styling in the host application, such as Tailwind Preflight. This record covers placing those stylings being the `$nhsw-page-styles` Sass option.

## Drivers

- SPA (Single-page applications) often control `html` and `body` elements themselves.
- Global element styles become difficult for a consuming application to reliably override, without the use of a `!important` modifier.

## Options

### Add a $nhsw-page-styles option

Adds a toggle to the library where we can configure the library to optionally apply the styles globally, or only via localised classes. (`src/tokens/_options.scss` defines `$nhsw-page-styles: true !default;`. The `html` and `body` styles in `_typography.scss` and `_grid.scss` apply only when it is true.)

### Always apply the page styles

The styles stay unconditional.

## Options Analysis

### Add a $nhsw-page-styles option

- Pro: existing sites are unchanged, because the default is true.
- Pro: applications that manage their own page styles can turn it off.
- Con: the default is not the safest for single-page applications.
- Other: not yet confirmed that the CSS is safe next to Tailwind Preflight with the option off.

### Always apply the page styles

- Pro: no option to document.
- Con: conflicts with applications that set their own page styles.

## Recommendation

Put the `html` and `body` page styles behind `$nhsw-page-styles`, which defaults to true.

### Consequences

Single-page applications can turn the page styles off. Whether the default should change for them is still open.

### Confirmation

To be confirmed: a test that compiles the Sass with the option off and checks that no `html` or `body` rules remain.

## More Information

Written after the change was made, to record it. Related: [Use One Canonical Design System](use-one-canonical-design-system.md).

Agreed by Joel Andrew Howe, Senior Technical Architect, on 2026-12-02.
