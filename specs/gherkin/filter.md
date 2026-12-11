# Filter

**Component classes:** `.nhsw-filter`, `__bar`, `__toggle`, `__toggle-text`, `__title`, `__icon`, `__chips`, `__chips-item`, `__chip`, `__chip-text`, `__chip-icon`, `__clear`, `__clear--unavailable`, `__panel`, `__form`, `__columns`, `__columns--max-1`, `__columns--max-2`, `__column`, `__actions`
**Doc page:** `preview/components/filter.html` (not in the navigation yet)
**Source:** `packages/web/src/components/forms/_filter.scss`, `packages/web/src/components/filter/macro.njk`, `packages/web/src/js/nhsw-behaviours.js` (`data-module="nhsw-filter"`)
**Example fixtures:** `filter-default.html`, `filter-nothing-applied.html`, `filter-many-applied.html`, `filter-start-open.html`, `filter-one-group.html`
**Story:** ST-017. Also covers the `autocomplete` param added to `nhswDateInput` for it.

Most browser scenarios run against a stand-in service (`specs/e2e/support/filter-service.js`) that renders the real macro and reloads with the filters in the address, as a full-page service does. "The service is given" means the request that stand-in receives. Specific dates are optional and in no example, so their scenarios use the stand-in's `test-results-dates` page, which turns them on.

## Automated test coverage

```gherkin
Feature: Filter — automated coverage

  Rule: Filters change nothing until I apply them

    @automated
    # specs/e2e/filter.spec.js "Apply several filters at once"
    Scenario: Apply several filters at once
      Given I have opened the filters
      When I choose ECG and Haematology and the last 3 months, and apply
      Then the service is given those filters, 3 chips show and the toggle is named "Filters, 3 filters applied"

    @automated
    # specs/e2e/filter.spec.js "Choosing filters does not change the results before I apply them"
    # specs/tests/js/filter.test.js "does not submit the form or change the address"
    Scenario: Choosing filters does not change the results before I apply them

    @automated
    # specs/e2e/filter.spec.js "A search term is applied with the other filters", "A search term is applied by pressing Enter in the search field"
    Scenario: A search term is applied with the other filters

    @automated
    # specs/e2e/filter.spec.js "The search looks through the results, not the list of options"
    # specs/tests/njk/filter.test.js "renders the search as a full-width text input …"
    Scenario: The search looks through the results, not the list of options

    @automated
    # specs/e2e/filter.spec.js "A choice from a list of options is applied"
    Scenario: A choice from a list of options is applied

    @automated
    # specs/e2e/filter.spec.js "A custom date range is applied (fixture with specific dates turned on)"
    Scenario: A custom date range is applied

    @automated
    # specs/e2e/filter.spec.js "My applied filters are already chosen when I open the filters again"
    # specs/tests/njk/filter.test.js "keeps the chosen options of the applied set as the fields' defaults"
    Scenario: My applied filters are already chosen when I open the filters again

    @automated
    # specs/e2e/filter.spec.js "Applying twice with no change has no further effect"
    # specs/tests/njk/filter.test.js "has a secondary "Apply filters" submit button with double-click prevention"
    Scenario: Applying twice with no change has no further effect

  Rule: Only filters that narrow the results are shown as applied

    @automated
    # specs/e2e/filter.spec.js "A no-filter choice is not shown as applied"
    # specs/e2e/filter.spec.js ""All" on the documented example sends an empty value, so a service can treat it as no filter"
    Scenario: A no-filter choice is not shown as applied

    @automated
    # specs/e2e/filter.spec.js "With nothing applied there is nothing to remove"
    # specs/tests/njk/filter.test.js "shows no count when nothing is applied", "renders no chip list when nothing is applied"
    Scenario: With nothing applied there is nothing to remove

  Rule: The way to clear filters is always shown, and is unavailable when nothing is applied

    @automated
    # specs/e2e/filter.spec.js "With nothing applied the way to clear filters is shown but unavailable"
    # specs/tests/njk/filter.test.js "with nothing applied is shown, with role link, aria-disabled and no href"
    Scenario: With nothing applied the way to clear filters is shown but unavailable

    @automated
    # specs/e2e/filter.spec.js "Trying to clear with nothing applied does nothing", "The unavailable Clear filters is never reached with Tab"
    Scenario: Trying to clear with nothing applied does nothing

    @automated
    # specs/e2e/filter.spec.js "The way to clear filters becomes available once a filter is applied"
    Scenario: The way to clear filters becomes available once a filter is applied

    @automated
    # specs/e2e/filter.spec.js "With the filters open and nothing applied the way to clear is still unavailable"
    Scenario: With the filters open and nothing applied the way to clear is still unavailable

    @automated @a11y
    # specs/e2e/filter.spec.js "A screen reader tells me clearing is unavailable when nothing is applied"
    # Real screen reader output is a manual check (below)
    Scenario: A screen reader tells me clearing is unavailable when nothing is applied

    @automated
    # specs/e2e/filter.spec.js "An empty search is not an applied filter"
    Scenario: An empty search is not an applied filter

  Rule: Every applied filter is always visible

    @automated @clinical-safety
    # specs/e2e/filter.spec.js "Applied filters are visible with the filters closed"
    Scenario: Applied filters are visible with the filters closed

    @automated
    # specs/e2e/filter.spec.js "Applied filters stay visible while the filters are open"
    Scenario: Applied filters stay visible while the filters are open

    @automated @clinical-safety
    # specs/e2e/filter.spec.js "Many applied filters are all visible, in full, with no sideways scroll …", "A very long search term wraps inside its chip"
    # specs/tests/njk/filter.test.js "shows all 8 applied filters in full, never summarised"
    # specs/tests/css/components/filter.test.js "wrap long text in full, never cut off or ended with an ellipsis"
    Scenario: Many applied filters are all visible

    @automated @clinical-safety
    # specs/e2e/filter.spec.js "A custom date range is shown without ambiguity (fixture with specific dates turned on)"
    Scenario: A custom date range is shown without ambiguity

  Rule: I can remove one filter or all filters straight away

    @automated
    # specs/e2e/filter.spec.js "Remove one filter", "Focus is on the toggle after removing a filter, and the browser does not take it away"
    Scenario: Remove one filter

    @automated
    # specs/e2e/filter.spec.js "Remove the search term"
    Scenario: Remove the search term

    @automated
    # specs/e2e/filter.spec.js "Clear all filters"
    Scenario: Clear all filters

    @automated
    # specs/e2e/filter.spec.js "Removing the last filter leaves nothing to clear"
    Scenario: Removing the last filter leaves nothing to clear

    @automated
    # specs/e2e/filter.spec.js "Clearing again has no further effect"
    Scenario: Clearing again has no further effect

    @automated
    # specs/e2e/filter.spec.js "Clearing again from an earlier page has no further effect"
    Scenario: Clearing again from an earlier page has no further effect

  Rule: Changes I do not apply are discarded

    @automated
    # specs/e2e/filter.spec.js "Closing the filters without applying discards my changes"
    # specs/tests/js/filter.test.js "puts every field back to the applied set", "closes the specific dates reveal again when its radio is reset"
    Scenario: Closing the filters without applying discards my changes

    @automated
    # specs/e2e/filter.spec.js "Leaving the page without applying discards my changes"
    Scenario: Leaving the page without applying discards my changes

    @automated
    # specs/e2e/filter.spec.js "Removing a filter discards other changes I had not applied"
    # specs/tests/njk/filter.test.js "is outside the form, so it never submits unapplied choices"
    Scenario: Removing a filter discards other changes I had not applied

  Rule: The filters start closed unless the service chooses otherwise

    @automated
    # specs/e2e/filter.spec.js "The filters start closed"; specs/tests/js/filter.test.js "shows the toggle, hides the plain-text title and closes the panel"
    Scenario: The filters start closed

    @automated
    # specs/e2e/filter.spec.js "A service can start with the filters open", "A service that starts open is open again after applying"
    Scenario: A service can start with the filters open

  Rule: A custom date range must be valid before anything is applied (fixture with specific dates turned on)

    @automated @clinical-safety
    # specs/e2e/filter.spec.js "An invalid date range applies nothing: 31 2 2026 to 30 11 2026", "… 1 9 2026 to 31 9 2026", "… 30 11 2026 to 1 9 2026"
    # specs/tests/js/filter.test.js "stays open when the panel holds an error, whatever open says"
    Scenario Outline: An invalid date range applies nothing

    @automated
    # specs/e2e/filter.spec.js "Correct the date range and apply"
    Scenario: Correct the date range and apply

  Rule: Any service can use it with its own groups and wording

    @automated
    # specs/e2e/filter.spec.js "A service uses its own groups, options and wording"; specs/tests/njk/filter.test.js same name
    Scenario: A service uses its own groups, options and wording

    @automated
    # specs/e2e/filter.spec.js "A service uses only some group types"; specs/tests/njk/filter.test.js same name
    Scenario: A service uses only some group types

  Rule: It still works without JavaScript

    @automated
    # specs/e2e/filter.spec.js "Without JavaScript I can open and apply the filters"
    Scenario: Without JavaScript I can open and apply the filters

    @automated
    # specs/e2e/filter.spec.js "Without JavaScript I can remove one filter or clear them all"
    Scenario: Without JavaScript I can remove one filter or clear them all

    @automated @clinical-safety
    # specs/e2e/filter.spec.js "Without JavaScript an invalid date range applies nothing"
    Scenario: Without JavaScript an invalid date range applies nothing

  Rule: It keeps working when a page adds, removes or replaces it without reloading

    @automated
    # specs/e2e/script-lifecycle.spec.js "Filters added after the page has loaded work once started"
    # specs/tests/js/behaviours-lifecycle.test.js "starts on filter markup added after the page has loaded …"
    Scenario: Filters added after the page has loaded work once started

    @automated
    # specs/e2e/script-lifecycle.spec.js and specs/tests/js/behaviours-lifecycle.test.js "Starting the filters twice does not double their behaviour" / "binds once however many times it is started"
    Scenario: Starting the filters twice does not double their behaviour

    @automated
    # specs/e2e/script-lifecycle.spec.js "Stopping the filters removes their behaviour and puts back the markup"
    # specs/tests/js/behaviours-lifecycle.test.js "puts the markup back as the macro rendered it and stops listening", "cancels a focus frame that has not run yet"
    Scenario: Stopping the filters removes their behaviour and puts back the markup

    @automated
    # specs/e2e/script-lifecycle.spec.js "Filters work again after being stopped and started again"
    # specs/tests/js/behaviours-lifecycle.test.js "works again after destroy and initAll, one action per press", "starts again from data-open, not from how it was left"
    Scenario: Filters work again after being stopped and started again

    @automated
    # specs/e2e/script-lifecycle.spec.js "Stopping one set of filters leaves others on the page working"; lifecycle unit test of the same name
    Scenario: Stopping one set of filters leaves others on the page working

    @automated @a11y
    # specs/e2e/script-lifecycle.spec.js "After the page replaces the filters without reloading I still know where I am (no focusToggle)", "focusToggle focuses the toggle once after a re-render", "Restoring focus never takes it from somewhere else"
    # specs/tests/js/behaviours-lifecycle.test.js A11Y-3 cases. Announcing the service's result count is the service's job.
    Scenario: After the page replaces the filters without reloading I still know where I am

    @automated
    # specs/e2e/script-lifecycle.spec.js "Filters started without a reload open or closed as the service chose"; lifecycle unit test
    Scenario: Filters started without a reload open or closed as the service chose

  Rule: I can use it in Welsh (Welsh copy not written yet: tested with marked placeholders)

    @automated @welsh
    # specs/e2e/filter.spec.js "Everything I see and hear is in Welsh"
    # specs/tests/njk/filter.test.js "renders the Welsh strings everywhere …", "writes none of the English defaults with %i applied", "picks the Welsh plural form …"
    Scenario: Everything I see and hear is in Welsh

    @automated @welsh
    # specs/e2e/filter.spec.js "The unavailable way to clear filters is in Welsh"; specs/tests/njk/filter.test.js same name
    Scenario: The unavailable way to clear filters is in Welsh

    @automated @welsh
    # specs/e2e/filter.spec.js "Date problems and applied dates are in Welsh (fixture with specific dates turned on)"
    Scenario: Date problems and applied dates are in Welsh

  Rule: Everyone can use it, whatever device or assistive technology they use

    @automated @a11y
    # specs/e2e/filter.spec.js "Filter using only a keyboard, with focus always visible", "Focus order is toggle, chips, Clear filters, then the panel's fields and Apply filters", "Hidden parts really are hidden …"
    Scenario: Filter using only a keyboard

    @automated @a11y
    # specs/e2e/filter.spec.js "A screen reader tells me whether the filters are open"; specs/tests/js/filter.test.js "opens and closes the panel and says so with aria-expanded each time"
    Scenario: A screen reader tells me whether the filters are open

    @automated @a11y
    # specs/e2e/filter.spec.js "A screen reader tells me how many filters are applied, as "Filters, 3 filters applied""
    Scenario: A screen reader tells me how many filters are applied

    @automated @a11y
    # specs/e2e/filter.spec.js "Each remove control says what it removes, in a list named "Applied filters" read once"
    Scenario: Each remove control says what it removes

    @automated
    # specs/tests/njk/filter.test.js "names a chip by its own text when there is no remove text in the page's language…" (D6, the person's decision)
    Scenario: A chip with no remove text in the page's language is named by its own text, never left without a name or named in English

    @automated @a11y
    # specs/e2e/filter.spec.js "Every group and field has a visible name"; specs/tests/njk/filter.test.js and specs/tests/markup/filter-docs.test.js label checks
    Scenario: Every group and field has a visible name

    @automated @a11y
    # specs/e2e/filter.spec.js "A screen reader tells me about a date problem: the summary link goes to the dates"
    Scenario: A screen reader tells me about a date problem

    @automated @a11y
    # specs/e2e/filter.spec.js "Controls are big enough to use", and the axe scans with wcag22aa (target-size)
    Scenario: Controls are big enough to use

    @automated @a11y
    # specs/e2e/filter.spec.js "Usable at 400% zoom and on a small screen"
    Scenario: Usable at 400% zoom and on a small screen

    @automated @a11y
    # specs/e2e/filter.spec.js "Text and controls are readable (axe colour contrast and the chip border)"
    # specs/tests/css/components/filter.test.js contrast tests
    Scenario: Text and controls are readable

  Rule: Design and accessibility checks (ui-spec.md section 5, a11y-review.md)

    @automated
    # specs/tests/css/components/filter.test.js and specs/e2e/filter.spec.js "Design checks" at 375 and 1280px:
    #   bar padding, toggle dark text, Clear filters look in both states, chip hover and focus, status select,
    #   legend-to-hint gap, forced-colours focus outlines and GrayText
    Scenario: The filter looks as specified

    @automated @clinical-safety
    # specs/tests/njk/filter.test.js "gives every start and end date field autocomplete "off" …"; specs/e2e/filter.spec.js "Filter dates don't ask for a date of birth"
    Scenario: Filter dates don't ask for a date of birth

    @automated
    # specs/tests/njk/date-input-autocomplete.test.js; specs/tests/markup/filter-docs.test.js "date input docs …"
    Scenario: The date input keeps its date of birth default, and takes "off" or { day, month, year }

    @automated
    # specs/e2e/filter.spec.js "Accessibility scan with WCAG 2.2 AA rules, including target size" (9 states and 7 pages)
    Scenario: No axe violations with wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa
```

## Manual test scenarios

Checklist: `preview/testing/filter.html`.

```gherkin
Feature: Filter — manual checks

  @manual @a11y
  Scenario: Filter using voice control
    Given I use voice control software
    When I say the names of the controls to open the filters, choose ECG, apply them and remove ECG
    Then each of those actions happens

  @manual @a11y
  Scenario: Remove controls can be used by saying their visible text (WCAG 2.2 SC 2.5.3)
    Given I use iOS Voice Control and ECG is applied
    When I say "Tap ECG"
    Then the ECG filter is removed

  @manual @a11y
  Scenario: Filter using a screen reader on a phone
    Given I use a phone with its built-in screen reader
    When I open the filters, choose Haematology and apply them
    Then I am told Haematology is applied
    And I can remove it again

  @manual @a11y
  Scenario: The unavailable way to clear filters is understood with a screen reader (WCAG 2.2 SC 4.1.2)
    Given I use NVDA with Firefox and nothing is applied
    When I read the filter bar in browse mode
    Then NVDA reads "Clear filters", that it is unavailable, and "No filters to clear"
    And pressing Tab from the toggle does not land on it

  @manual @a11y
  Scenario: Focus after a change is helpful with a screen reader
    Given I use NVDA or JAWS
    When I follow a chip, "Clear filters" or "Apply filters"
    Then I hear "Filters, n filters applied, collapsed, button" once, without confusion

  @manual @a11y
  Scenario: Applied filters and the toggle are read once and in order

  @manual @a11y
  Scenario: Windows high contrast mode shows focus, chip borders and the unavailable Clear filters

  @manual @a11y
  Scenario: Screen magnifier and 200% text-only zoom

  @manual
  Scenario: Touch targets on a real phone
```

Not the design system's job (the service's): switching language keeps the applied filters; filters never carry over to another patient; navigation stays the same when filters change; the result count and an empty list that says filters are on; announcing a changed result count in a single-page app.
