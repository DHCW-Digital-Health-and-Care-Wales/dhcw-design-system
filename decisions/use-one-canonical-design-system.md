# Use One Canonical Design System

- Status: Proposed
- Level: 3
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: DHCW User Centred Design community (to be confirmed)
- Updated: 2026-12-01

## Summary

Design system work for Digital Health and Care Wales (DHCW) exists in multiple places. This record proposes that `dhcw-design-system` is the single canonical design system and visual language for DHCW products and services.

## Drivers

- Having multiple versions of a design system duplicates effort and results in people having inconsistent experiences across NHS Wales services.

- Accessibility and safety fixes have to be made more than once, when noted.

- More code is being written by AI, which would benefit from having a singular set of rules and components to follow.

- Other NHS organisations have moved from separate design systems to a single one. (For reference, see [One design system is better than 2 - NHS England Digital](https://digital.nhs.uk/blog/design-matters/2026/one-design-system-is-better-than-2))

  

## Options

### Use one canonical design system

`dhcw-design-system` keeps its name and repository and becomes the source of truth. Useful work and features from elsewhere are brought into it together, alongside the teams who built it.

### Share engineering standards but keep separate design systems

Each system maintains its own visual language and design scope, such as one for public services and one for clinical applications. Teams collaborate to agree common standards for tooling, accessibility and clinical safety.

### Make no decision

Each team chooses its own approach.

## Options Analysis

### Use one canonical design system

- Pro: one set of tokens, components and guidance, and fixes that reach every service that upgrades.
- Pro: one visual language, so people who use several services see the same patterns.
- Con: teams with a different visual language have to plan design and code changes.
- Con: this design system has to meet needs it does not meet yet, such as single-page applications.
- Other: needs agreed ownership, contribution and release processes for several teams.

### Share engineering standards but keep separate design systems

- Pro: needs the least agreement now.
- Pro: each system stays close to its main audience.
- Con: two or more visual languages, token pipelines and sets of documentation to maintain.
- Con: services that fit neither system are likely to fork their own.

### Make no decision

- Pro: no cost now.
- Con: more divergence over time, and the duplication in the drivers continues.

## Recommendation

Use one canonical design system: `dhcw-design-system`. The DHCW User Centred Design community owns the brand and visual language.

This record does not decide the focus indicator, colour themes, density, dark mode, repository structure or choice of front-end libraries. Each needs its own record.

### Consequences

- Easier: one set of rules for teams and coding agents, and each improvement is made once.
- Harder: teams with another visual language have to plan their move.
- Follow-up decisions are needed on the visual language including the focus indicator, the design token format and build pipeline, repository structure, versioning and publishing, front-end component libraries and how they are styled, and clinical safety requirements for clinical components.

### Confirmation

To be agreed when the decision is accepted.
