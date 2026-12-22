# Contents list

**Component classes:** `.nhsw-contents-list`, `__list`, `__item`, `__link`, `__current`
**Macro:** `nhswContentsList` (`packages/web/src/components/contents-list/macro.njk`)
**Doc page:** `preview/components/contents-list.html`
**Source:** `packages/web/src/components/navigation/_contents-list.scss`
**Example fixtures:** `contents-list-default.html`, `contents-list-no-current.html`, `contents-list-long-names.html`
**Story:** ST-001

The scenario names below are the story's, so they can be traced back to it. The browser tests in `specs/e2e/contents-list.spec.js` run on the example pages and on a small group of 5 pages that the test renders through the real macro (served under `/contents-list-group/`), so they can follow a link to another page, and try Welsh and custom text.

## Automated test coverage

```gherkin
@ST-001
Feature: Contents list — automated coverage

  Rule: The contents list shows every page in the group, in the order given

    @automated
    # specs/tests/njk/contents-list.test.js — "See every page in the group in order: …"
    # specs/e2e/contents-list.spec.js — "See every page in the group in order"
    Scenario: See every page in the group in order
      Given I am on the "Symptoms" page
      Then I see all 5 pages in the group, in the order the developer gave them

    @automated
    # specs/tests/njk/contents-list.test.js — "Go to another page in the group: …"
    # specs/e2e/contents-list.spec.js — "Go to another page in the group"
    Scenario: Go to another page in the group
      Given I am on the "What is AMD?" page
      When I choose "Treatments" from the contents list
      Then I go to the "Treatments" page

    @automated
    # specs/e2e/contents-list.spec.js — "Long page names stay readable"
    # specs/tests/css/components/contents-list.test.js — "Long page names stay readable: …"
    Scenario: Long page names stay readable
      Given the long page names example at 320px wide
      Then the page does not scroll sideways
      And every name wraps in line after the dash, 24px in

  Rule: The page I am on is shown, but is not offered as somewhere to go

    @automated
    # specs/tests/njk/contents-list.test.js — "The current page cannot be chosen: …"
    # specs/e2e/contents-list.spec.js — "The current page cannot be chosen"
    Scenario: The current page cannot be chosen
      Given I am on the "What is AMD?" page
      Then "What is AMD?" is a span with class "nhsw-contents-list__current", not a link
      And the other 4 pages are links

    @automated @a11y
    # specs/tests/css/components/contents-list.test.js — "Tell which page I am on without relying on colour: …"
    # specs/e2e/contents-list.spec.js — "Tell which page I am on without relying on colour"
    Scenario: Tell which page I am on without relying on colour
      Given I am on the "Getting diagnosed" page
      Then "Getting diagnosed" is bold (700) and not underlined
      And every other page is regular weight and underlined

    @automated @a11y
    # specs/tests/njk/contents-list.test.js — "A screen reader tells me which page I am on: …"
    # specs/e2e/contents-list.spec.js — "A screen reader tells me which page I am on"
    Scenario: A screen reader tells me which page I am on
      Given I am on the "Symptoms" page
      Then its li, and only its li, has aria-current="page"
      And in the accessibility tree it is list item text, not a link

    @automated
    # specs/tests/njk/contents-list.test.js — "No current page shown when the page is not in the group: …"
    # specs/e2e/contents-list.spec.js — "No current page shown when the page is not in the group"
    Scenario: No current page shown when the page is not in the group
      Given an overview page that is not one of the 5 pages
      Then all 5 pages are links
      And nothing has aria-current

  Rule: The contents list can be found and used with assistive technology and a keyboard

    @automated @a11y
    # specs/tests/njk/contents-list.test.js — "A screen reader identifies the contents list as page navigation: …"
    # specs/e2e/contents-list.spec.js — "A screen reader identifies the contents list as page navigation"
    Scenario: A screen reader identifies the contents list as page navigation
      Given I am on the "Treatments" page
      Then there is one navigation landmark named "Pages in this guide"
      And it starts with a visually hidden level 2 heading "Contents"

    @automated @a11y
    # specs/e2e/contents-list.spec.js — "Use the contents list with only a keyboard" and "…: Enter follows the focused link"
    # specs/tests/css/components/contents-list.test.js — "Use the contents list with only a keyboard: …"
    Scenario: Use the contents list with only a keyboard
      Given I am on the "What is AMD?" page
      When I press Tab through the contents list
      Then focus reaches Symptoms, Getting diagnosed, Treatments and Living with AMD, in that order, and skips the current page
      And each focused link has the yellow background and a 4px dark underline
      And Enter follows the focused link

    @automated @a11y
    # specs/e2e/contents-list.spec.js — "Use the contents list at 400% zoom"
    Scenario: Use the contents list at 400% zoom
      Given a 320 x 256 CSS pixel viewport (1280 x 1024 at 400%)
      Then the page does not scroll sideways
      And every page in the list is inside the viewport and can be clicked

  Rule: Developers can change the built-in text, so the contents list works in Welsh

    @automated
    # specs/tests/njk/contents-list.test.js — "Developer replaces the built-in text: …"
    # specs/e2e/contents-list.spec.js — "Developer replaces the built-in text"
    Scenario: Developer replaces the built-in text
      Given ariaLabel "Sections of this guide" and visuallyHiddenText "In this guide"
      Then the navigation is named "Sections of this guide" and the heading reads "In this guide"
      And neither "Pages in this guide" nor "Contents" is left

    @automated @welsh
    # specs/tests/njk/contents-list.test.js — "Use the contents list on a Welsh page: …" (2 tests)
    # specs/e2e/contents-list.spec.js — "Use the contents list on a Welsh page"
    Scenario: Use the contents list on a Welsh page
      Given Welsh page names, ariaLabel "Tudalennau yn y canllaw hwn" and visuallyHiddenText "Cynnwys"
      Then the navigation name, heading and every page name are Welsh
      And no English default text is left in the markup or the accessibility tree

    @automated @welsh
    # specs/e2e/contents-list.spec.js — "Long Welsh page names stay readable"
    Scenario: Long Welsh page names stay readable
      Given "Byw gydag AMD, gan gynnwys help gyda thasgau bob dydd, arian a grwpiau cymorth" at 320px wide
      Then it wraps in line after the dash, and the page does not scroll sideways

  Rule: The contents list is safe and predictable for developers to use

    @automated
    # specs/tests/njk/contents-list.test.js — "Page names given as plain text are shown exactly as written: …" (2 tests) and "Page names are always escaped, and html is ignored: …"
    # specs/e2e/contents-list.spec.js — "Page names given as plain text are shown exactly as written"
    Scenario: Page names given as plain text are shown exactly as written
      Given a page called "Living with AMD <b>today</b>"
      Then "<b>today</b>" is shown as characters, not bold
      And an item's html option is ignored

    @automated
    # specs/tests/njk/contents-list.test.js — "Developer adds their own identifiers and attributes: …" (4 tests)
    # specs/e2e/contents-list.spec.js — "Developer adds their own identifiers and attributes"
    Scenario: Developer adds their own identifiers and attributes
      Given id "guide-contents", classes "app-extra" and data-test="cl" on the list, and classes and attributes on one page
      Then they are on the nav and on that page's li as given
      And the contents list still works as described

    @automated
    # specs/e2e/contents-list.spec.js — "The contents list works without JavaScript"
    Scenario: The contents list works without JavaScript
      Given JavaScript is turned off
      Then the contents list is shown and its links work

  Rule: Decided edge cases (ui-spec.md, decided 2026-12-18)

    @automated
    # specs/tests/njk/contents-list.test.js — "Nothing is rendered with no items …" and "Nothing is rendered when items is left out …"
    Scenario: Nothing is rendered with no items
      Given an empty items array
      Then the output is empty, so there is no empty navigation landmark

    @automated
    # specs/tests/njk/contents-list.test.js — "More than one item current is not guarded …" and "A non-current item with no href is not guarded …"
    Scenario: No guard on several current items or a missing href
      Then each item marked current renders as current
      And a link with no href renders with href=""

  Rule: Styles, contrast and accessibility checks

    @automated
    # specs/tests/css/components/contents-list.test.js
    Scenario: Spacing, dash, links and current page match the spec
      Then the list has 24px below it, 40px from tablet
      And items are indented 24px, 8px apart, with no gap after the last
      And the dash is content "—" / "" in the primary text colour, absolutely positioned
      And links are underlined, lose the underline on hover, and use the DHCW focus state
      And the current page is bold, in the primary text colour

    @automated
    # specs/tests/css/components/contents-list.test.js — "contrast of the colour pairs the spec uses …"
    Scenario: Colour pairs meet contrast (WCAG 2.2 SC 1.4.3 and 1.4.11)
      Then link, visited, hover, active and current text reach 4.5:1 on grey and white
      And the dash and focus underline reach 3:1

    @automated
    # specs/e2e/contents-list.spec.js — "… has no axe violations" (15 tests)
    Scenario: Example pages, docs page and checklist pass axe (WCAG 2.2 AA, with target size)
      Given the 3 example pages, all 3 docs tabs and the testing page, at 375px and 1280px
      When axe runs with wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa
      Then there are no violations

    @automated
    # specs/e2e/contents-list.spec.js — "links are spaced so 24px targets do not overlap, at 375px / 1280px (WCAG 2.2 SC 2.5.8)"
    Scenario: Links meet the target size rule (WCAG 2.2 SC 2.5.8)
      Then consecutive links' centres are at least 24px apart

    @automated
    # specs/e2e/contents-list.spec.js — "Text spacing does not cut off page names (WCAG 2.2 SC 1.4.12)"
    Scenario: Text spacing does not cut off page names (WCAG 2.2 SC 1.4.12)
      Given the long names example at 375px with WCAG text spacing applied
      Then nothing is cut off, overlaps or scrolls sideways

  Rule: Docs pages follow the spec

    @automated
    # specs/tests/markup/contents-list-docs.test.js
    # specs/tests/njk/contents-list.test.js — "example page … has the same markup as the macro renders …"
    Scenario: Docs page, examples and navigation match ui-spec.md and content.md
      Then the docs page has the How to use, Variants and Examples tabs, each ending in Back to top, with content.md's headings
      # The Examples tab wording is a placeholder until the content designer confirms it (content.md, open question 2)
      And the 3 example pages have the macro's markup and their titles from content.md
      And the side navigation and components index list Contents list after Checkboxes
```

> **Coverage note:** the browser tests use Chromium only. Screen reader announcements, real Windows high contrast, real browser zoom, voice control and Firefox and Safari are manual (below).

## Manual test scenarios

Practical checks — look at the component and try it. The checklist with links to each example is `preview/testing/contents-list.html`.

```gherkin
@ST-001
Feature: Contents list — manual verification

  @manual @a11y
  Scenario: Use the contents list in a high contrast mode
    Given I use my operating system's high contrast mode
    When I look at the contents list
    Then I can see every page name, which link has focus, and which page I am on

  @manual @a11y
  Scenario: Screen readers announce the current page (WCAG 2.2 SC 4.1.2)
    Given I use NVDA with Firefox, JAWS with Chrome, or VoiceOver with Safari
    And I am on the "What is AMD?" page
    When I move through the "Pages in this guide" list
    Then "What is AMD?" is announced as the current page
    And it is not announced as a link

  @manual @a11y
  Scenario: Screen readers do not read the dash before each item (WCAG 2.2 SC 1.1.1)
    Given I use NVDA with Firefox or VoiceOver with Safari
    When I move through the "Pages in this guide" list
    Then I hear each page name without "dash" or "em dash" before it

  @manual @a11y
  Scenario: Screen readers find the contents list as page navigation, with its heading (WCAG 2.2 SC 1.3.1)
    Given I use a screen reader
    When I list the landmarks, then the headings
    Then I find a navigation region "Pages in this guide" and a level 2 heading "Contents"

  @manual @a11y
  Scenario: Remains usable at 200% and 400% browser zoom (WCAG 2.2 SC 1.4.4 and 1.4.10)
    Given the long page names example in a window about 1280px wide
    When I zoom the browser to 200%, then 400%
    Then every page name can be read in full without scrolling sideways

  @manual @a11y
  Scenario: Voice control follows each link by its name (WCAG 2.2 SC 2.5.3)
    Given Voice Control or Dragon
    When I say "click Symptoms"
    Then the Symptoms link is followed

  @manual
  Scenario: Looks the same in Firefox and Safari
    Given the 3 example pages in Firefox and Safari
    Then the dash, bold current page, underlined links, wrapping and focus style match Chromium

  @manual @a11y
  Scenario: Enough space around the links that you don't tap the wrong one (WCAG 2.2 SC 2.5.8)
    Given the example on a phone
    When I tap each link in turn
    Then I reach the page I tapped each time
```

## Additional implementation advice

These depend on the service that uses the component, not the component itself.

- **The right page is marked as current** — each page in the group marks itself, and an overview page marks none.
- **Each link goes to the right page** — the addresses come from the service.
- **Welsh pages are fully Welsh** — the service passes Welsh page names, `ariaLabel` and `visuallyHiddenText`, and sets `lang="cy"` on the page.
- **The same list, in the same order, on every page in the group** (WCAG 2.2 SC 3.2.3) — the service passes the same items on each page.
