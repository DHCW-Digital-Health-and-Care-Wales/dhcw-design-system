# NHSW Components

Every component below has a Nunjucks macro under `packages/web/src/components/<name>/macro.njk` (the authoritative param docs for each one), except `nhsw-input-wrapper`, which has no macro of its own — it's rendered internally by `nhswInput` when `prefix`/`suffix` params are used.

### Actions

## nhsw-action-link
Prominent link with a blue circle arrow icon, used for signposting to services.

Supports:
- nhsw-action-link__icon
- nhsw-action-link__text
- nhsw-action-link--navy
- nhsw-action-link--red
- nhsw-action-link--reverse

## nhsw-back-link
Link back to the previous page. Defaults to text "Back" and href "#".

Supports:
- nhsw-back-link--reverse
- nhsw-back-link--flush (no top margin, 24px bottom margin; used by the Prototype Kit and design system websites)
- nhsw-back-link--button (styled to look like a button)

## nhsw-button
Button or button-styled link (`nhswButton`), plus `nhswButtonGroup` for laying out a row of buttons — both macros live in `button/macro.njk`.

Supports:
- nhsw-button--primary
- nhsw-button--secondary
- nhsw-button--exceptional
- nhsw-button--warning
- nhsw-button--outline
- nhsw-button--warning-outline
- nhsw-button--link (text-style, no background/border)
- nhsw-button--small
- nhsw-button--inline (width: auto instead of full-width on mobile)
- nhsw-button--full (stays full-width from tablet up)
- nhsw-button--reverse (pairs with --link, for use on a dark background)
- nhsw-button--disabled
- nhsw-button-group (lays out a row of buttons; children automatically get width: auto)

### Forms

## nhsw-checkboxes
A group of checkboxes, wrapped in a fieldset.

Supports:
- nhsw-checkboxes--small
- nhsw-checkboxes--inline
- nhsw-checkboxes__hint
- nhsw-checkboxes__divider
- nhsw-checkboxes__conditional
- nhsw-checkboxes__conditional--hidden

Requires:
- nhsw-fieldset
- nhsw-form-group
- nhsw-label

## nhsw-date-input
Three-field (day/month/year) date input, wrapped in a fieldset.

Supports:
- nhsw-date-input__item
- nhsw-date-input__label
- nhsw-date-input__input--day / --month / --year
- errorFields param (marks only a subset of the three fields invalid)
- autocomplete param: a string (for example "off") for all three fields, or { day, month, year }; defaults to bday-day, bday-month and bday-year, for a date of birth

Requires:
- nhsw-fieldset
- nhsw-form-group
- nhsw-label

## nhsw-date-picker
Renders only the hook markup for the `nhsw-date-picker` progressive-enhancement JS module (`dist/nhsw-date-picker.js`) — not a full generated calendar. The JS renders the calendar dialog itself, using these classes:

Supports:
- nhsw-date-picker__input-group (+ --separated, set with `data-variant="separated"` or the macro's `variant: "separated"`: Day, Month and Year boxes with the calendar button beside them, inside a fieldset), __input, __part (--day, --month, --year), __toggle
- nhsw-date-picker__dialog, __dialog-header, __dialog-footer
- nhsw-date-picker__calendar, __month-year, __nav-button
- nhsw-date-picker__day (+ --today, --other-month, --pending)
- Generated text is translated with `data-nhsw-date-*` attributes; call `NhswDatePicker.initAll(element)` and `NhswDatePicker.destroy(element)` when markup is added or removed after page load

Requires:
- nhsw-form-group
- nhsw-label

## nhsw-error-message
Inline field-level error message, referenced by a field's `aria-describedby`.

No modifier classes — `visuallyHiddenText` controls the screen-reader-only "Error:" prefix (pass `""` to omit it).

## nhsw-error-summary
Summary of validation errors at the top of a form, linking to each field. `tabindex="-1"` lets JS focus it programmatically on submit.

Supports:
- nhsw-error-summary__title
- nhsw-error-summary__list
- nhsw-error-summary__link

Requires:
- nhsw-link

## nhsw-fieldset
Wraps related fields with a `<legend>`. Used internally by checkboxes, radios and date-input; also usable standalone via `{% call %}...{% endcall %}`.

Supports:
- nhsw-fieldset__legend (defaults to heading-styled, `nhsw-h2`)

## nhsw-file-upload
File input styled as a status line + "Choose file" button.

Supports:
- nhsw-file-upload--reverse (button before the status text)
- nhsw-file-upload__status (+ --filled, added by JS once a file is chosen)
- nhsw-file-upload__hint ("or drop file")

Requires:
- nhsw-form-group
- nhsw-label
- nhsw-button (the "Choose file" control is a `nhsw-button nhsw-button--secondary`)

## nhsw-hint
Supporting hint text under a label, referenced by a field's `aria-describedby`.

No modifier classes — `classes` is used by callers for context-specific hints, e.g. `nhsw-checkboxes__hint` for a per-item hint.

## nhsw-autocomplete
Text input that shows matching options as the person types, for choosing one item from a long list (`nhswAutocomplete`). Options come from a fixed list in the page (`options`) or the service's search (`sourceUrl` or `source`). `nhsw-behaviours.js` makes the input an ARIA 1.2 combobox; without JavaScript it is a plain text input. The typed text is submitted as `name` and the chosen option's value as `{name}-value`.

Supports:
- nhsw-autocomplete__wrapper (positions the list under the field)
- nhsw-autocomplete__input (on the nhsw-input)
- nhsw-autocomplete__listbox, holding nhsw-autocomplete__option rows (alternating white and grey; the active option, `aria-selected="true"`, is link blue with white text; no focus styling)
- nhsw-autocomplete__option-text and nhsw-autocomplete__option-secondary (optional grey second line, same size)
- nhsw-autocomplete__status, holding an nhsw-autocomplete__message ("No results found", or "Searching" with an nhsw-autocomplete__spinner), or nhsw-warning-text and an nhsw-autocomplete__retry button when the search can't run
- `minLength` (default 1) and `searchDelay` (milliseconds, default 0)
- Strings: `data-nhsw-autocomplete-*` attributes, set by the macro's `*Text` params
- nhsw-is-invalid

Requires:
- nhsw-input
- nhsw-label
- nhsw-form-group
- nhsw-warning-text
- nhsw-button--link

## nhsw-filter
Filter bar and panel for narrowing a long list of results by several filters at once (`nhswFilter`). The bar is always shown: a "Filters" toggle with the number applied, each applied filter as a removable chip (a link to the page without it), and "Clear filters" (a link to the page with no filters, or unavailable when nothing is applied). The panel is a plain GET form of existing form macros in up to 3 columns, with a secondary "Apply filters" button. `nhsw-behaviours.js` (`data-module="nhsw-filter"`) shows the toggle, opens and closes the panel (closing resets the form) and moves focus to the toggle after a reload to `#{id}`, after `data-focus-toggle="true"`, or after a single-page app replaces the filter while focus was inside it. Without JavaScript the panel is always shown and the toggle's words are plain text.

Supports:
- nhsw-filter__bar
- nhsw-filter__toggle (on an nhsw-button nhsw-button--link; dark text, bold, underlined, 40px)
- nhsw-filter__label (the visible toggle text and count, one flex item beside the icon; `aria-hidden` when a count is shown, with the whole name, "Filters, 3 filters applied", in an nhsw-visually-hidden span)
- nhsw-filter__toggle-text
- nhsw-filter__title (the toggle's words without JavaScript)
- nhsw-filter__icon (20px filter icon, also in the title)
- nhsw-filter__chips, holding nhsw-filter__chips-item list items
- nhsw-filter__chip (a link; 40px, white, 1px secondary border, bold; dark blue with white text on hover)
- nhsw-filter__chip-text
- nhsw-filter__chip-icon (16px x)
- nhsw-filter__clear (on an nhsw-link; link colour, underlined, bold, 40px)
- nhsw-filter__clear--unavailable (nothing applied: no href, role="link", aria-disabled="true", described by a visually hidden reason; looks the same as the link)
- nhsw-filter__panel
- nhsw-filter__form
- nhsw-filter__columns (1 column, 2 from 769px, 3 from 990px)
- nhsw-filter__columns--max-1 / --max-2 (`maxColumns`)
- nhsw-filter__column
- nhsw-filter__actions
- Group types: checkboxes (small by default), radios (small by default; give a no-filter option such as "All" a value of its own, for example `all`; an item's `conditional.dateRange` reveals a start and end date), search (one per panel), select (unchanged), dateRange. Every date the filter renders has autocomplete "off"
- Strings: every visible and spoken string is a macro param; with `lang: "cy"` none of the English defaults are written

Requires:
- nhsw-button
- nhsw-button--link
- nhsw-button--secondary
- nhsw-link
- nhsw-visually-hidden
- nhsw-form-group
- nhsw-fieldset
- nhsw-label

## nhsw-input
Single-line text input, with optional prefix/suffix and character-count support.

Supports:
- nhsw-input--full / --three-quarters / --two-thirds / --half / --third / --quarter
- nhsw-input--width-2 / -3 / -4 / -5 / -10 / -20
- nhsw-is-invalid
- Character count: set `maxlength` to add the attribute and an auto-generated "You have N characters remaining" hint (unless `characterCount: false`)
- `prefix` / `suffix` params render the input inside nhsw-input-wrapper

Requires:
- nhsw-label
- nhsw-form-group

## nhsw-input-wrapper
Prefix/suffix wrapper around a text input. Not a standalone macro — rendered by `nhswInput` when `prefix`/`suffix` params are set.

Supports:
- nhsw-input-wrapper__prefix
- nhsw-input-wrapper__suffix

Requires:
- nhsw-input
- nhsw-form-group
- nhsw-label

## nhsw-label
Field label.

Supports:
- nhsw-label--s / --m / --l / --xl (--xl for page-question labels standing in for an `<h1>`)

## nhsw-radios
A group of radio buttons, wrapped in a fieldset.

Supports:
- nhsw-radios--small
- nhsw-radios--inline
- nhsw-radios__hint
- nhsw-radios__divider
- nhsw-radios__conditional
- nhsw-radios__conditional--hidden

Requires:
- nhsw-fieldset
- nhsw-form-group
- nhsw-label

## nhsw-select
Dropdown select component.

Supports:
- nhsw-select--xs / -s / -m / -l / -xl
- nhsw-select--full / --three-quarters / --two-thirds / --half / --third / --quarter (fluid widths; full width on small screens)
- nhsw-select--width-2 / -3 / -4 / -5 / -10 / -20 (fixed widths holding that many characters beside the arrow)
- nhsw-is-invalid

Requires:
- nhsw-label
- nhsw-form-group

## nhsw-textarea
Multi-line text input, with the same label/hint/error/character-count composition as nhsw-input.

Supports:
- nhsw-textarea--small / --large / --xlarge (min-height presets)
- nhsw-textarea--fixed (disables resize)
- nhsw-textarea--full
- nhsw-textarea__count (character-count hint; + --count--error once over the limit)
- nhsw-is-invalid

Requires:
- nhsw-label
- nhsw-form-group

### Content

## nhsw-details
Native HTML details/summary disclosure component.

Supports:
- nhsw-details__summary
- nhsw-details__summary-text
- nhsw-details__text
- `open` attribute (via the `open` param)

## nhsw-example-screenshot
Bordered frame for a real product screenshot used on component "Examples" tabs, with a caption below (replaces `nhsw-screenshot-placeholder` once a real image is available). Rendered via the `example-screenshot.html` include (`src`, `alt`, `text`, `width`, `height` and `variant` params) rather than a macro.

Supports:
- nhsw-example-screenshot__image
- nhsw-example-screenshot__caption
- nhsw-example-screenshot--boxed (set with `variant="boxed"`: the figure becomes a white box, with 8px of padding at every breakpoint, around an image with no border and the caption underneath. Used for every screenshot in the prototype kit; give each one its `alt`, `width` and `height`)

## nhsw-code-example
A block of code on a documentation page, rendered with the `code-example.html` include (`code` and `variant` params). The default is a grey block with a left bar.

Supports:
- nhsw-code-example--boxed (set with `variant="boxed"`: the code sits in a white box with a grey outline, like the basic card, inside a grey area, with a Copy code button at the top right of the box. Used for every code snippet in the prototype kit)
- nhsw-code-example__box
- nhsw-code-example__copy

The Copy code button has `data-nhsw-copy-code` and starts hidden, because it needs JavaScript. `NhswBehaviours.initAll` shows it and `destroy` puts it back, so it works in single-page apps. A `data-nhsw-copy-status` live region next to it announces the result. Colour the code with the `nhsw-code-token--tag`, `--attr`, `--value`, `--keyword`, `--function` and `--comment` spans, as the code viewer does.

## nhsw-expander
Collapsible content block toggled by a button. Renders correct static/initial markup only — the click-to-toggle behaviour (aria-expanded/hidden) is provided by existing JS keyed off `.nhsw-expander__button`'s `aria-controls`.

Supports:
- nhsw-expander__button
- nhsw-expander__heading
- nhsw-expander__icon
- nhsw-expander__link-text
- nhsw-expander__content
- nhsw-expander--reverse

## nhsw-inset-text
Text set apart in a coloured left-bordered box.

Supports:
- nhsw-inset-text--navy
- nhsw-inset-text--blue
- nhsw-inset-text--grey
- nhsw-inset-text--red
- nhsw-inset-text--yellow

## nhsw-pagination
Two variants, both from the same macro:

Supports:
- nhsw-pagination--numbered (page-number links + prev/next arrows): __list, __item, __item--current, __item--ellipsis, __number-link, __previous, __next, __icon, __title
- nhsw-pagination (default, unset variant — previous/next content links showing the adjacent page's title): __list, __link, __title, __page, plus li classes `nhsw-pagination-item--previous` / `nhsw-pagination-item--next`

## nhsw-panel
Confirmation panel, typically for a "your request has been submitted" style page.

Supports:
- nhsw-panel--navy
- nhsw-panel__title--l (Heading L title; pairs with `titleSize: "l"`, which also omits the tick icon unless `icon` is explicitly set)
- nhsw-panel__title--m (Heading M title; pairs with `titleSize: "m"`). Without a modifier the title is Heading XL, as in the NHS.UK panel
- nhsw-panel__icon

## nhsw-session-row
A clickable row summarising a clinic session.

Supports:
- nhsw-session-row__main, __title, __meta
- nhsw-session-row__detail
- nhsw-session-row__badges, __badge
- nhsw-session-row__chevron
- nhsw-session-row__location
- nhsw-session-row__recurring, __icon

Requires:
- nhsw-link (the optional location link inside __detail)

## nhsw-summary-card
Wraps one or more summary lists with a header (title + actions), or repeats a subheading + summary list per section when `sections` is given.

Supports:
- nhsw-summary-card__header, __title, __actions
- nhsw-summary-card__subheader
- nhsw-summary-card__body

Requires:
- nhsw-summary-list
- nhsw-link (header actions)

## nhsw-summary-list
Key-value summary using a definition list.

Supports:
- nhsw-summary-list__row
- nhsw-summary-list__key
- nhsw-summary-list__value
- nhsw-summary-list__actions
- nhsw-summary-list--no-border
- nhsw-summary-list__row--no-border

Requires:
- nhsw-link (row actions)

## nhsw-table
Data table with caption, row headers and numeric alignment.

Supports:
- nhsw-table__caption (--s, --m, --l, --xl)
- nhsw-table__head / __body / __row
- nhsw-table__header / __cell
- nhsw-table__header--numeric / __cell--numeric
- nhsw-table-responsive (implies `firstCellIsHeader`; adds ARIA table roles and a hidden `nhsw-table-responsive__heading` mobile label in each data cell)

## nhsw-tabs__list
A set of tabs (macro: `nhswTabs`, `packages/web/src/components/tabs/`). The outer wrapper div carries no styling of its own — `nhsw-tabs__list` is the first styled element. Renders correct static initial markup only — the shipped JS handles click/arrow-key switching.

Supports:
- nhsw-tabs__list
- nhsw-tabs__tab (+ --selected)
- nhsw-tabs__panel (+ --hidden)
- count badge: pass `count` on an item to render an `nhsw-tag nhsw-tag--blue` badge after the tab label (reuses the Tag component, not a tabs-specific class)

## nhsw-tag
Status indicator tag.

Supports:
- nhsw-tag--white
- nhsw-tag--grey
- nhsw-tag--green
- nhsw-tag--aqua-green
- nhsw-tag--blue
- nhsw-tag--purple
- nhsw-tag--pink
- nhsw-tag--red
- nhsw-tag--orange
- nhsw-tag--yellow
- nhsw-tag--dhcw-blue
- nhsw-tag--no-colour (transparent background, grey border, inherited text colour)
- nhsw-tag--no-border (transparent border)
- nhsw-tag-group (wraps multiple tags with consistent spacing)

## nhsw-timeout-modal
Session-timeout warning dialog (macro: `nhswTimeout`, `packages/web/src/components/timeout/`). Renders correct static initial markup only — the shipped JS drives the countdown, live region and dismiss button.

Supports:
- nhsw-timeout-modal__title
- nhsw-timeout-modal__text

Requires:
- nhsw-button (the "Stay logged in" dismiss button)

## nhsw-warning-text
Inline warning message with an icon, for use within page content (lighter-weight than nhsw-warning-callout).

Supports:
- nhsw-warning-text__icon
- nhsw-warning-text__text
- nhsw-warning-text--reverse (white icon/text on a dark background)

### Navigation

## nhsw-breadcrumb
Breadcrumb trail. When there is 1 or more items, an automatic mobile-only "Back to &lt;parent&gt;" link is rendered above the full list, pointing at the last item. Every item, including the last, renders as a real link — the trail should stop at the current page's parent, not include the current page itself.

Supports:
- nhsw-breadcrumb__list
- nhsw-breadcrumb__list-item
- nhsw-breadcrumb__link
- nhsw-breadcrumb__current (styling kept in the stylesheet, no longer emitted by the macro)
- nhsw-breadcrumb__mobile-back
- nhsw-breadcrumb--reverse
- nhsw-breadcrumb--flush (no top margin, 24px bottom margin; used by the Prototype Kit and design system websites)

Requires:
- nhsw-back-link (renders the mobile back link)

## nhsw-contents-list
Contents list for a small group of related pages (up to 8), such as pages about one health condition. A `<nav>` with an accessible name (default "Pages in this guide") and a visually hidden `h2` (default "Contents"), then an ordered list. Each item starts with an em dash; long names wrap in line after it. The current page is bold text, not a link, with `aria-current="page"` on its list item. Page names are plain text only (no `html` option). Renders nothing when there are no items.

Supports:
- nhsw-contents-list__list
- nhsw-contents-list__item
- nhsw-contents-list__link
- nhsw-contents-list__current

No modifier classes.

Requires:
- nhsw-visually-hidden (the hidden heading)

## nhsw-skip-link
"Skip to main content" link.

No modifier classes — it's off-screen (`position: absolute; top:0; left:0`) until `:focus`, entirely state-driven.

### Callouts

## nhsw-notification-banner
Notification banner with default (blue, `role="region"`) and success (green, `role="alert"`) variants.

Supports:
- nhsw-notification-banner--success
- nhsw-notification-banner__header
- nhsw-notification-banner__title
- nhsw-notification-banner__content
- nhsw-notification-banner__heading
- nhsw-notification-banner__link

## nhsw-warning-callout
Callout with a warning icon and heading tab, for cautionary information.

Supports:
- nhsw-warning-callout__heading
- nhsw-warning-callout__icon
- nhsw-warning-callout__content
- nhsw-warning-callout--important (navy heading + grey-bordered content, for non-warning "important information" callouts)

### Cards

## nhsw-card
A single flexible shell composed from params rather than a fixed set of variants: plain, clickable (via a title link), or a stat card.

Supports:
- nhsw-card__title / __title-link
- nhsw-card__description
- nhsw-card__header (title + actions row)
- nhsw-card__actions
- nhsw-card__icon
- nhsw-card__image
- nhsw-card__preview / __preview-image (bordered image frame; set `previewSrc`/`previewAlt` instead of `imageSrc`/`imageAlt` to use it)
- nhsw-card__stat
- nhsw-card--flat (no border/shadow/padding)
- nhsw-card--preview (full-width preview image at the top, then a link title and description; the title link covers the whole card). Uses nhsw-card__preview, nhsw-card__preview-image and nhsw-card__content.
- nhsw-card--secondary (grey background, no border or shadow; for less important content or actions)
- nhsw-card--chevron (adds a trailing chevron; clickable cards only)

Requires:
- nhsw-link (card actions)

Group cards in `nhsw-card-group`, with each card in an `nhsw-card-group__item`.

### Site

## nhsw-bottom-nav
Fixed mobile bottom navigation bar, hidden from tablet up (the header nav takes over there).

Supports:
- nhsw-bottom-nav__list, __item
- nhsw-bottom-nav__link (+ --current)
- nhsw-bottom-nav__icon, __label

Add `nhsw-has-bottom-nav` to `<body>` separately to give page content the bottom padding needed so it's never obscured by the fixed bar.

## nhsw-site-footer
Site footer (macro: `nhswFooter`, `packages/web/src/components/footer/`) with three mutually-exclusive modes: links/copyright (default, optionally with nav columns), org/version, or open-licence.

Supports:
- nhsw-site-footer__container (+ --stacked, licence mode; --wide, lines up with nhsw-wide-container)
- nhsw-site-footer__links, __copyright
- nhsw-site-footer__nav, __nav-column, __nav-heading, __nav-list (when `navigation` is given)
- nhsw-site-footer__meta (wraps nav + links together when `navigation` is given)
- nhsw-site-footer__org, __version (org/version mode)
- nhsw-site-footer__licence, __licence-badge, __licence-text (licence mode)

Requires:
- nhsw-link

## nhsw-cookie-banner
Cookie consent banner shown at the top of the page until the user makes a choice. No macro yet; the docs site's markup is in `preview/_includes/cookie-banner.html`.

Supports:
- nhsw-cookie-banner__actions (the accept and reject buttons)
- nhsw-cookie-banner__confirmation (the message shown after a choice)
- nhsw-cookie-settings-link (footer link to reopen cookie settings)

Requires:
- nhsw-button

## nhsw-site-header
Site header (macro: `nhswHeader`, `packages/web/src/components/header/`): logo/service name, optional search form, an optional nav row, and an optional full-width hero band.

Supports:
- nhsw-site-header__container (+ --centered; --wide, lines up with nhsw-wide-container)
- nhsw-site-header__brand, __logo, __title
- nhsw-site-header__search, __search-input, __search-button
- nhsw-site-header__hero-band, __hero, __hero-title, __hero-text

Requires:
- nhsw-button (optional hero `action` link)

Pass a `nav` param (`{ items, ariaLabel, classes, attributes }`) and `nhswHeader` renders `nhswSiteNavigation` for you immediately after the header, rather than needing a separate call.

Pass `phaseBanner` (`{ tag, text, html }`) to show an Alpha/Beta `nhsw-phase-banner--reverse` inside the dark header, and `user` (`{ name, logoutText, logoutHref }`) to show the signed-in user and a log out link on the right:
- nhsw-site-header__account, __user, __user-icon, __user-name, __logout
- header variants: nhsw-site-header--light (white header), nhsw-site-header--compact (shorter bar for the logged-in header), nhsw-site-header__logo--icon (small icon in place of the full logo); account information is bordered chips (nhsw-site-header__account-info > __user) with a 32px icon square (__user-icon) holding a transparent glyph, then the sign out link

## nhsw-site-header__nav
Primary navigation row (macro: `nhswSiteNavigation`, `packages/web/src/components/site-navigation/`) — never hidden: items that do not fit move into a "More" menu, as in the NHS.UK header. Pass `overflowMenu: false` to hide it below the tablet breakpoint instead. Callable standalone, or via `nhswHeader`'s `nav` param.

Supports:
- nhsw-site-header__nav-container (+ --wide, lines up with nhsw-wide-container)
- nhsw-site-header__nav-list
- nhsw-site-header__nav-link (+ --current)
- nhsw-site-header__nav-badge
- nhsw-site-header__nav--reverse
- nhsw-site-header__nav--secondary (sub-section links in the page content: transparent, regular-weight links, grey rule, link-blue current bar, outlined badges; macro `variant: "secondary"`)
- nhsw-site-header__nav--no-menu (opt-out: hides the navigation on small screens instead of moving items that do not fit into the "More" menu, which is the default)
- nhsw-site-header__nav--enhanced (added by the behaviour script: the bar stops wrapping and overflow goes to the menu)
- nhsw-site-header__menu (hidden list item holding the "More" button, shown by the script when items overflow)
- nhsw-site-header__menu-toggle
- nhsw-site-header__menu-list (the drop-down of items that did not fit)

Requires:
- nhsw-site-header

## nhsw-phase-banner
Phase banner (macro: `nhswPhaseBanner`, `packages/web/src/components/phase-banner/`): a phase tag such as Beta or Alpha followed by a sentence and a feedback link. The docs site includes it under the primary navigation on every page via `preview/_includes/phase-banner.html`.

Supports:
- nhsw-phase-banner__container, __content, __tag, __text
- nhsw-phase-banner__container--wide (lines up with nhsw-wide-container)
- nhsw-phase-banner--reverse (inside the dark header, white text and a solid blue tag)

## nhsw-dashboard
Dashboard page shell (macro: `nhswDashboard`, `packages/web/src/components/dashboard/`, used with `{% call %}`): left-hand navigation with icons, a top bar with location/user chips and an Exit link, the page content and the footer. Used by the dashboard page templates.

Supports:
- nhsw-dashboard__sidebar, __brand, __nav-group, __nav-link (+ --current), __nav-icon
- nhsw-dashboard__nav-text (plain text in the navigation, not a link, such as the location the user has set; macro: a `nav` entry `{ text }` with no items)
- nhsw-dashboard__main, __topbar, __chip, __chip-icon, __exit, __content

Requires:
- nhsw-site-footer (rendered through `nhswFooter`)

## nhsw-side-nav (nested items)
The docs side navigation accepts `children` on an item in its data file. When the item is the current page, its children are listed beneath it behind an em dash and the active group gets a single left bar.

Supports:
- nhsw-side-nav__item (+ --active), __sublist, __link--group, __link--child

## nhsw-type-specimen
Fixed-size heading specimens for the Typography page (`nhsw-type-specimen--desktop-h1` to `--mobile-h5`): they show a heading size regardless of the viewport.

## nhsw-colour-swatch
Colour swatches for the Colours page (`nhsw-colour-swatches` wrapper, `nhsw-colour-swatch` with `__name`, `__hex` and one modifier per colour).

## nhsw-code
Inline code in the destructive red colour, used for code and variable names in documentation text.

Supports:
- nhsw-code--highlight (monospace on a white background with ligatures off, for commands and values users need to type exactly)

## nhsw-step-list
Ordered list of instructions with each number in a navy square (macro: `nhswStepList`, `packages/web/src/components/step-list/`).

Supports:
- nhsw-step-list__item
- nhsw-step-list__sublist (a numbered list inside a step)
- nhsw-step-list--tight (12px below the list, for a note that belongs to it)

## nhsw-kbd
A keyboard key in a dark outline, such as Enter (macro: `nhswKbd`, `packages/web/src/components/kbd/`).

## nhsw-section-break
Space between two sections of content, with an optional thin line. It is an `hr` element, with no macro (documented on the Styles Layout page). Add a size class to set the space above and below.

Supports:
- nhsw-section-break--m (16px on mobile, 24px from tablet)
- nhsw-section-break--l (32px on mobile, 40px from tablet)
- nhsw-section-break--xl (48px on mobile, 56px from tablet)
- nhsw-section-break--visible (a 1px line below, in `$nhswales-grey-border-colour`)

## Prototype kit pages
The prototype kit website is in its own repository, `dhcw-prototype-kit-site`, and takes its styles from the published npm package. It has no page styles of its own: do not add any here. Every hero has 48px above and below, 24px under its title and 32px under its text. The landing page hero uses `nhsw-site-header__hero--large` (a wider lead paragraph in larger text), which is also available through `nhswHeader` as `hero.large`.

## nhsw-patient-header
Patient banner shown above the page content, from the Figma banner: a white bar with 20px above and below and 32px of space after it, in 16px text. `nhsw-patient-header__inner` holds the rows (8px gap, 8px 40px 16px padding from desktop). A row (`nhsw-patient-header__row`, `--identity` for the first) holds the patient name (`nhsw-patient-header__name`, 26px bold) and a `nhsw-patient-header__details` description list of `nhsw-patient-header__item` entries (bold term, value), separated by 1px dividers. Further rows can hold items such as adverse reactions, with a `nhsw-link` such as View or change.


## nhsw-search
Search box for the search results page: `nhsw-search` holds `nhsw-search__field` (the 40px input, `nhsw-search__input`, with a `nhsw-search__clear` button inside it) and the blue `nhsw-search__button`. Results sit in an `nhsw-search-results` list of `nhsw-search-results__item` entries, each with a 24px bold `nhsw-search-results__title` link and an `nhsw-search-results__description`; `nhsw-search-results__summary` is the "1 – 10 of 23 results" line and `nhsw-search-results__pagination` wraps the Next/Previous links. `nhsw-main-wrapper--grey` gives the page the light grey background. The docs site search page is `preview/search.html`; `preview/assets/nhsw-search.js` reads the `q` and `page` query values and searches `preview/assets/search-index.js`, which `npm run build:search` generates from every documentation page (title, address, section, intro or first paragraph, headings and the start of the text). Results are ordered by how close each page is to the search (a page called exactly that first, then headings, descriptions and body text), and a whole section name in the search, such as components or styles, limits the results to that section.

### Utilities

## nhsw-visually-hidden
Hides content visually but keeps it available to screen readers, for example the "Error:" prefix on error messages.

## nhsw-caption-s / -m / -l / -xl
Caption text shown above a heading, such as the section a question page belongs to.
Pair nhsw-caption-xl with nhsw-h1, nhsw-caption-l with nhsw-h2 and nhsw-caption-m with nhsw-h3, as a `span` directly before the heading. Documented as "Headings with captions" on the Styles Typography page.

## nhsw-u-secondary-text-colour
Sets text to the secondary text colour.
