# Read Script Text From Data Attributes

- Status: Accepted
- Level: 1
- Proposer: To be confirmed
- Authors: To be confirmed
- Stakeholders / Reviewers: Joel Andrew Howe, Senior Technical Architect
- Updated: 2026-12-02

## Summary

The long term strategy for the design system is that it should be usable across both English and Welsh. However, the current implementation has hard coded English messages that are in the scripts. (For example, month names, button labels, and character count messages) This record covers reading that text from `data-nhsw-*` attributes, with English as the default.

## Drivers

- NHS Wales services need Welsh and English to be treated with equal priority.
- Text inside a script cannot currently be translated without changing the core library script.

## Options

### Read text from data attributes, with English defaults

The markup supplies the text in `data-nhsw-*` attributes. If an attribute is missing, the script uses an English default.

### Keep English text in the scripts

Text stays in the script files.

## Options Analysis

### Read text from data attributes, with English defaults

- Pro: the page or macro controls the language, and no script change is needed to add Welsh.
- Pro: existing pages keep working because of the English defaults.
- Con: English defaults are still shipped in the scripts, and Welsh strings are not yet provided.
- Other: tested in `behaviours-translations.test.js` and `date-picker-lifecycle-translations.test.js`.

### Keep English text in the scripts

- Pro: no change.
- Con: Welsh cannot be supported without forking the scripts.

## Recommendation

Read user-facing script text from `data-nhsw-*` attributes, falling back to English.

### Consequences

Services can supply Welsh text via markup. Every new piece of decoration text must be readable from an attribute. We still need to get Welsh localised text, and tests that use them to be added, and coverage of every component macro needs to be checked.

### Confirmation

The translation tests run in CI. To be confirmed: who checks Welsh content.

## More Information

Written after the change was made, to record it. Related: [Manage Script Lifecycle With Init And Destroy](manage-script-lifecycle-with-init-and-destroy.md).

Agreed by Joel Andrew Howe, Senior Technical Architect, on 2026-12-02.
