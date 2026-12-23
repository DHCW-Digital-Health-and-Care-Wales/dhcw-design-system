# DHCW design system for React

The DHCW design system's components, for React 19 and TypeScript. They draw the same HTML as the design system's Nunjucks
macros, use its own CSS and scripts, and add nothing to its look.

This package isn't published yet (`"private": true`).

## Set up

Import the design system's styles and scripts once, before you draw your app:

```tsx
import 'dhcw-design-system/dist/nhsw.css';
import 'dhcw-design-system/dist/nhsw-behaviours.js';
import 'dhcw-design-system/dist/nhsw-date-picker.js';
```

The CSS doesn't include the fonts or logos. Serve those yourself, and pass the logo's address as `logoSrc`.

## A form

A field holds a question's label, hint, answer, rules and error. A component draws it.

```tsx
import {
  DateField, NhswButton, NhswDateInput, NhswErrorSummary, NhswForm, NhswTextInput, TextField, useFields,
} from '@dhcw/design-system-react';

export function Details() {
  const { fullName, dateOfBirth } = useFields(() => ({
    fullName: new TextField('full-name', 'Full name', { autoComplete: 'name', required: 'Enter your full name' }),
    dateOfBirth: new DateField('dob', 'Date of birth', { hint: 'For example, 15 3 1984', required: 'Enter your date of birth' }),
  }));

  return (
    <NhswForm fields={[fullName, dateOfBirth]} onValidSubmit={() => save(fullName.value, dateOfBirth.value)}>
      <NhswErrorSummary />
      <NhswTextInput field={fullName} />
      <NhswDateInput field={dateOfBirth} />
      <NhswButton type="submit">Continue</NhswButton>
    </NhswForm>
  );
}
```

- `NhswForm` checks every field on submit. `NhswErrorSummary` then lists the errors, links to them and takes focus.
- The rules are `MaxLengthRule`, `MinLengthRule`, `PatternRule`, `DateRangeRule`, `FileTypeRule`, `MaxFileSizeRule` and
  `CustomRule`. Rules in the browser are only there to help the user. Always check answers on your server too.
- Set or read `field.value` at any time. To show an error from your server, use `field.setError('…')`.
- Dates are text, year first, such as `'2025-06-27'`, so time zones can't change the day.
- An option's `followUps` are questions asked only while it's chosen.

## Links and routers

Links are ordinary `<a>` elements. To go between pages without loading the app again, give the components your router's
link. It needs to accept `href`:

```tsx
<NhswLinkProvider component={({ href, ...rest }) => <Link to={href!} {...rest} />}>
```

## Good to know

- Any other attribute, such as `id` or `data-*`, goes on the component's main element. `className` is added to its classes.
- Every piece of text can be changed, for Welsh. The defaults are English. Set `errorPrefix` on each field component too.
- The components work with server rendering. The package is marked `'use client'`.
- An app that only needs the fields and rules can import `@dhcw/design-system-react/core`, which doesn't use React.

## How it's organised

| Folder | What's in it |
| --- | --- |
| `src/core` | Fields and rules. Never imports React: a test checks. |
| `src/components` | The components. |
| `src/internal` | Shared code that isn't exported, including how the design system's scripts are started and stopped. |
| `demo` | A page for each component, with its code. |

## Working on it

Run these in `packages/react`, after `npm ci` at the top of the repository:

| Command | What it does |
| --- | --- |
| `npm run demo` | Starts the demo at http://localhost:5117 |
| `npm test` | Tests the fields and components |
| `npm run test:e2e` | Tests the demo in Chromium, including accessibility checks with axe-core (WCAG 2.2 A and AA) |
| `npm run typecheck` | Checks the types |
| `npm run build` | Builds the package into `dist` |

`parity.test.tsx` draws every example in the design system's YAML files, and compares the HTML with what the Nunjucks macro
makes. If it fails after the design system changes, change the React component to match. The few deliberate differences are
listed in that file.

## Known issue

The calendar in the design system's date picker script puts `aria-selected` on buttons, where ARIA doesn't allow it. That
needs fixing in `packages/web`, so the accessibility test leaves the calendar out.
