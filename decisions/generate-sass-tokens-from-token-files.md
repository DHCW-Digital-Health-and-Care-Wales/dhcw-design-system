# Generate Sass Tokens From Token Files

- Status: Accepted
- Level: 1
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: Joel Andrew Howe, Senior Technical Architect
- Updated: 2026-12-02

## Summary

Colour and spacing values were written by hand in Sass, and some were declared twice or hardcoded in components. This record covers defining tokens in `src/tokens/*.tokens.json` and generating the Sass from them with Style Dictionary.

## Drivers

- The focus colour was declared twice, and tag colours were hardcoded.
- A single source of values is needed before tokens can be shared with other platforms.
- The unification paper lists a token pipeline as part of the target architecture.

## Options

### Define tokens in JSON and generate Sass with Style Dictionary

Tokens are written in DTCG-style files, currently `colours` and `spacing`. `npm run build:tokens` generates the Sass, and components use the generated variables.

### Keep tokens hand-written in Sass

Values stay in Sass partials.

## Options Analysis

### Define tokens in JSON and generate Sass with Style Dictionary

- Pro: one declaration per value, so a change is made in one place.
- Pro: the same files can later produce other outputs.
- Con: adds a build step, and generated files must be kept up to date.
- Other: only Sass is generated today. Typography, radii, focus, density, dark mode and CSS variable, Tailwind and XAML outputs are not.

### Keep tokens hand-written in Sass

- Pro: no build step.
- Con: duplicates and hardcoded values continue, and other platforms cannot reuse the values.

## Recommendation

Define tokens in JSON files and generate the Sass from them with Style Dictionary.

### Consequences

Token changes go through the token files, not the generated Sass. Several component partials still contain literal hex values, so the change is only partly complete.

### Confirmation

`figma-tokens.test.js` and `contrast.test.js` check the values. To be confirmed: whether CI checks that generated files are current.

## More Information

Written after the change was made, to record it. Related: [Use One Canonical Design System](use-one-canonical-design-system.md), which lists the token format and build pipeline as a follow-up record.

Agreed by Joel Andrew Howe, Senior Technical Architect, on 2026-12-02.
