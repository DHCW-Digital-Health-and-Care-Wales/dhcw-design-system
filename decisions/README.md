# Decisions

Architecture decision records (ADRs) for the DHCW design system. This follows the [DHCW ADR template and process](https://gigcymru.github.io/architecture/design-authority/dhcw/architecture-decision-record-process/) and the [DHCW Software Engineering Handbook](https://gigcymru.github.io/dhcw-software-engineering-handbook/). See also the general guidance in [architecture-decision-record](https://github.com/architecture-decision-record/architecture-decision-record).

## Decisions

| Decision | Level | Status | Updated |
|---|---|---|---|
| [Generate Sass Tokens From Token Files](generate-sass-tokens-from-token-files.md) | 1 | Accepted | 2026-12-02 |
| [Keep Built Files Out Of Git](keep-built-files-out-of-git.md) | 1 | Proposed | 2026-12-10 |
| [Manage Script Lifecycle With Init And Destroy](manage-script-lifecycle-with-init-and-destroy.md) | 1 | Accepted | 2026-12-02 |
| [Move The Package Into An Npm Workspace](move-the-package-into-an-npm-workspace.md) | 1 | Proposed | 2026-12-11 |
| [Publish To The Public Npm Registry](publish-to-the-public-npm-registry.md) | 1 | Accepted | 2026-12-02 |
| [Put Global Page Styles Behind An Option](put-global-page-styles-behind-an-option.md) | 1 | Accepted | 2026-12-02 |
| [Read Script Text From Data Attributes](read-script-text-from-data-attributes.md) | 1 | Accepted | 2026-12-02 |
| [Release Only For Features, Fixes And Breaking Changes](release-only-for-features-fixes-and-breaking-changes.md) | 1 | Accepted | 2026-12-11 |
| [Use One Canonical Design System](use-one-canonical-design-system.md) | 3 | Proposed | 2026-12-01 |

## Which decisions belong here

| Level | Scope | Where it is made |
|---|---|---|
| 1 | This repository only, and easy to reverse | A pull request to this repository |
| 2 to 4 | Several teams, the whole organisation, or national impact | The DHCW architecture decision process. A copy may be kept here for reference once it is accepted |

Please note, an ADR is not needed for minor implementation details, temporary solutions or low-risk decisions that have no impact outside this repository.

## Writing a record

1. Copy [`template.md`](template.md).
2. Name the file in kebab-case with no number, for example `use-a-managed-database-service.md`. Give it a Title Case title.
3. Record one decision per file, and give the reasons for it.
4. Set the status to `Proposed` and open a pull request.
5. Add the record to the table above.

## Writing a record with Claude Code

This repository includes the `architecture-decision-record-skill` Claude Code skill from [architecture-decision-record](https://github.com/architecture-decision-record/architecture-decision-record/tree/main/skills/architecture-decision-record-skill), in [`.claude/skills/architecture-decision-record-skill/`](../.claude/skills/architecture-decision-record-skill/SKILL.md). Start Claude Code in the repository root and ask it to write an ADR, or type:

```text
/architecture-decision-record-skill what was decided, or the record to supersede
```

The skill helps:

- decide whether a decision you need to make requires an ADR
- sets up the ADR document repository
- name the decision file
- write the Context, Decision and Consequences
- supersede an old record instead of editing it

Check what it wrote before you open a pull request. A Level 2 to 4 record is still submitted through the DHCW architecture decision process.

### Where the skill comes from

The skill is copied from the [architecture-decision-record repository]([architecture-decision-record/architecture-decision-record: Architecture decision record (ADR) examples for software planning, IT leadership, and template documentation](https://github.com/architecture-decision-record/architecture-decision-record?ref=blog.fintech.works)). We use the Open Government Licence. The templates in the skill's `reference` folder remain under their original authors' licences. The only change is the added "Rules for this repository" section. To update the skill, copy the upstream folder again and add that section back.

## Status

| Status | Meaning |
|---|---|
| Proposed | Open for discussion |
| Under Review | Being reviewed by the people who decide |
| Accepted | Agreed |
| Rejected | Considered and not agreed |
| Superseded | Replaced by a newer record, which it links to |
| Deprecated | No longer current, and not replaced by a specific record |

## Changing a decision

Do not delete or rewrite an accepted record. Write a new record that supersedes it, set the old one to `Superseded`, and add a note to it that links to the new one.
