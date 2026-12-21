# DHCW design system for Blazor

Blazor components that implement the [DHCW design system](../../README.md). They use the
same HTML, classes and accessibility patterns as the Nunjucks macros in
[`packages/web`](../web), so a Blazor app looks and behaves like every other DHCW service.

> **Status:** early foundations, version 0.1.0. The components are text input, select,
> checkboxes, date input and error summary, and they work with Blazor's `EditForm`.

## How it's organised

The library separates **what a field is** from **how it's drawn**, following the approach
of FieldKit.

| Project | What it's for |
|---|---|
| `src/DHCW.DesignSystem.Core` | Form fields and their validation: id, label, hint, value, required, disabled, read-only, rules and errors. **It has no Blazor dependency**, so the same fields could sit behind another UI or be tested on their own. |
| `src/DHCW.DesignSystem.Blazor` | Razor components that draw core fields in DHCW markup. The components never validate anything themselves. |
| `src/DHCW.DesignSystem.Demo` | A component catalogue: a Blazor Server app with a page of examples for each component. |
| `specs/tests/DHCW.DesignSystem.Core.Tests` | xUnit tests for fields and rules. One test also checks that Core never references Blazor. |
| `specs/tests/DHCW.DesignSystem.Blazor.Tests` | bUnit tests that render each component and check its HTML and behaviour, including inside an `EditForm`. |
| `specs/a11y` | Playwright and axe-core accessibility tests that run against the demo catalogue. |

```
packages/blazor/
├── DHCW.DesignSystem.sln
├── Directory.Build.props      NuGet package details shared by every project
├── src/
│   ├── DHCW.DesignSystem.Core/
│   │   ├── Fields/            FieldBase<TValue>, TextField, SelectField, CheckboxesField,
│   │   │                      DateField, FieldOption, IFormField, FormFields
│   │   └── Validation/        IValidationRule<T>, ValidationResult, Rules/
│   ├── DHCW.DesignSystem.Blazor/
│   │   ├── NhswTextInput, NhswSelect, NhswCheckboxes, NhswDateInput
│   │   ├── NhswErrorSummary, NhswFormValidator
│   │   ├── NhswFieldBase      shared parameters and binding for every field component
│   │   └── wwwroot/           nhsw-blazor.js (moves focus from the error summary)
│   └── DHCW.DesignSystem.Demo/
└── specs/
    ├── tests/
    │   ├── DHCW.DesignSystem.Core.Tests/
    │   └── DHCW.DesignSystem.Blazor.Tests/
    └── a11y/
```

### The core field

`FieldBase<TValue>` is the abstract base for every field type. Its generic type is the
type of value the field holds:

| Field | Value type | Drawn by |
|---|---|---|
| `TextField` | `string?` | `NhswTextInput` |
| `SelectField` | `string?` (the chosen option's value) | `NhswSelect` |
| `CheckboxesField` | `IReadOnlyList<string>` (the ticked options' values) | `NhswCheckboxes` |
| `DateField` | `DateOnly?` | `NhswDateInput` |

The base class holds:

- the field's details: `Id`, `Label`, `Hint`, and `NameInErrors` (see below)
- its value: `Value`
- its state: `IsDisabled`, `IsReadOnly` and `IsRequired`
- its validation: `Rules`, `ErrorMessage` and `IsValid`

HTML has no read-only select or checkbox, so `NhswSelect` and `NhswCheckboxes` show a
read-only field as disabled and ignore any change to it. A text or date input uses the
`readonly` attribute.

A `SelectField` or `CheckboxesField` only ever holds values from its own options. Anything
else, such as a value from a tampered page or a web address, is dropped as soon as it's set,
so it can't pass validation or be saved.

You call `Validate()` to check it:

1. A disabled field is always valid.
2. An empty field fails only if it's required, with the message you gave `Require(...)`.
3. A field type can check its own format next. A date, for example, checks it's a real date.
4. Otherwise each rule runs in order, and the first one that fails sets the error.

Ready-made rules are in `Validation/Rules`: `MaxLengthRule`, `MinLengthRule`, `PatternRule`,
`DateRangeRule` and `CustomRule<T>`. To write your own, implement `IValidationRule<TValue>`.

To check a whole form at once, call `FormFields.ValidateAll(fields)`. It checks every
field, not just the first one with a problem, so all the errors show together.

**`NameInErrors`** is the name used in automatic messages, when the label is a question.
For a date labelled "What is your date of birth?", set `NameInErrors = "Date of birth"` so
the message reads "Date of birth must be a real date".

## Using the components

Add these to your `_Imports.razor`:

```razor
@using DHCW.DesignSystem.Blazor
@using DHCW.DesignSystem.Core.Fields
@using DHCW.DesignSystem.Core.Validation.Rules
```

The components only output HTML. Your app must also load the design system's CSS and
font from the [`packages/web`](../web) npm package (see "Running it" for how the demo does it).

### On its own

```razor
<NhswTextInput Field="fullName" Width="NhswInputWidth.TwoThirds" />
<button type="button" class="nhsw-button nhsw-button--primary" @onclick="Continue">Continue</button>

@code {
    private readonly TextField fullName = new("full-name", "What is your full name?")
    {
        Hint = "As shown on your passport",
        AutoComplete = "name",
    };

    protected override void OnInitialized()
    {
        fullName.Require("Enter your full name");
        fullName.AddRule(new MaxLengthRule(100));
    }

    private void Continue()
    {
        if (fullName.Validate())
        {
            // Save fullName.Value
        }
        // If it isn't valid, the input shows fullName.ErrorMessage when the page re-renders.
    }
}
```

To keep the value in your own model as well, bind it: `<NhswTextInput Field="fullName" @bind-Value="Patient.Name" />`.

### In an EditForm, with an error summary

`NhswFormValidator` runs the fields' rules when the form is submitted and tells the
`EditForm`, so `OnValidSubmit` and `OnInvalidSubmit` work as usual. `NhswErrorSummary` lists
the errors at the top, moves focus to itself, and links each error to its field.

```razor
<EditForm Model="this" OnValidSubmit="Save" FormName="contact-details">
    <NhswFormValidator Fields="fields" />
    <NhswErrorSummary Fields="fields" />

    <NhswTextInput Field="fullName" />
    <NhswDateInput Field="dateOfBirth" />
    <NhswSelect Field="reason" />
    <NhswCheckboxes Field="contact" />

    <button type="submit" class="nhsw-button nhsw-button--primary">Continue</button>
</EditForm>

@code {
    private readonly TextField fullName = new("full-name", "Full name");
    private readonly DateField dateOfBirth = new("dob", "Date of birth");
    private readonly SelectField reason = new("reason", "Reason for your visit",
    [
        new FieldOption("", "Select a reason"),
        new FieldOption("check-up", "Check-up"),
        new FieldOption("injury", "Injury"),
    ]);
    private readonly CheckboxesField contact = new("contact", "How would you like to be contacted?",
    [
        new FieldOption("email", "Email"),
        new FieldOption("phone", "Phone"),
        new FieldOption("none", "Do not contact me") { IsExclusive = true },
    ]);

    private IFormField[] fields = [];

    protected override void OnInitialized()
    {
        fullName.Require("Enter your full name");
        dateOfBirth.Require("Enter your date of birth");
        dateOfBirth.AddRule(new DateRangeRule("Date of birth must be in the past",
            latest: DateOnly.FromDateTime(DateTime.Today).AddDays(-1)));
        reason.Require("Select a reason for your visit");
        contact.Require("Select how you would like to be contacted");

        // The order here is the order of the errors in the summary.
        fields = [fullName, dateOfBirth, reason, contact];
    }
}
```

Add "Error: " to the start of the page title while there are errors, as the design system
advises. The demo's form page shows one way to do it.

### Parameters

The **field** provides the label, hint, value, disabled, read-only, error and autocomplete.
The components' own parameters only change how they look.

**Every field component:**

| Parameter | Default | What it does |
|---|---|---|
| `Field` | (required) | The core field to draw. |
| `Value` / `ValueChanged` | | Optional two-way binding, with `@bind-Value`. |
| `ErrorPrefix` | `"Error"` | Hidden text read out before the error by screen readers. Set it to the Welsh word on Welsh pages. |
| anything else | | Passed through to the main element, for example `data-testid`. |

**`NhswTextInput`:**

| Parameter | Default | What it does |
|---|---|---|
| `Width` | `Default` | `Full`, `ThreeQuarters`, `TwoThirds`, `Half`, `Third` or `Quarter`, or `Characters2` up to `Characters20` for values with a known length. |
| `LabelSize` | `Default` | `Small`, `Medium`, `Large` or `ExtraLarge` (use `ExtraLarge` when the label is the page's only question). |
| `Type` | `"text"` | The HTML input type, such as `email` or `tel`. |
| `InputMode` | | Which on-screen keyboard to show, such as `numeric`. |
| `Name` | the field's `Id` | The name the value is posted under. |
| `InputClass` | | Extra classes, added after `nhsw-input`. |

**`NhswSelect`:** `Width` and `LabelSize`, as for the text input.

**`NhswCheckboxes`:**

| Parameter | Default | What it does |
|---|---|---|
| `LegendStyle` | `Heading2` | How the question looks: `Heading1`, `Heading2`, `Heading3` or `Body`. |
| `Small` | `false` | Smaller checkboxes, for filter panels. |
| `Inline` | `false` | Side by side, for two short options. |
| `DividerText` | `"or"` | The word shown before an exclusive option such as "None". |

**`NhswDateInput`:**

| Parameter | Default | What it does |
|---|---|---|
| `LegendStyle` | `Heading2` | As for checkboxes. |
| `DayLabel`, `MonthLabel`, `YearLabel` | `"Day"`, `"Month"`, `"Year"` | The box labels. |

Set the date's automatic messages, for example in Welsh, with
`new DateField(...) { Messages = new DateFieldMessages { NotARealDate = "..." } }`. Each
message can use `{label}`. The boxes suggest the user's date of birth unless you set
`AutoComplete = DateAutoComplete.Off`.

**`NhswErrorSummary`:**

| Parameter | Default | What it does |
|---|---|---|
| `Fields` | (required) | The fields to list errors for, in page order. |
| `TitleText` | `"There is a problem"` | The heading. |
| `TitleId` | `"error-summary-title"` | The heading's id. Change it only if a page has 2 summaries. |
| `Description` | | Optional text under the heading. |
| `AutoFocus` | `true` | Move focus to the summary when errors appear. |

**`NhswFormValidator`:** `Fields` only. Put it inside an `EditForm`.

### Following the design system

- **Every piece of text can be changed,** so Welsh pages can pass Welsh text: the field's label, hint and messages, and the components' `ErrorPrefix`, `DividerText`, `DayLabel`, `MonthLabel`, `YearLabel` and `TitleText`. Get Welsh wording from Welsh Language Services, not a translation tool.
- **There's no `placeholder` parameter.** DHCW guidance says not to use placeholder text in place of a label or hint.
- **There's no HTML `required` attribute.** That would show the browser's own pop-up error instead of the DHCW error message.
- **Errors appear only after you validate,** usually when the form is submitted, not while the user is typing.
- **Set `AutoComplete` on fields that ask for the user's own details,** such as `name` or `email` (WCAG 1.3.5).
- **Use a select only as a last resort,** for long lists. Radios are easier for a few options.

## Running it

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download). From `packages/blazor`:

```
dotnet build
dotnet test
dotnet run --project src/DHCW.DesignSystem.Demo
```

Then open <http://localhost:5116> to see the component catalogue.

The demo uses the design system's built CSS and font straight from this repository
(`preview/dist/nhsw.css` and `preview/assets`), so it always shows the current styles. If
you change the SCSS in `packages/web`, run `npm run build` at the repository root and
refresh the demo.

The .NET projects sit outside the npm workspace. `packages/blazor` has no `package.json`,
so `npm install` and the npm release scripts ignore it.

### Accessibility tests

The accessibility tests use the same Playwright and axe-core setup as the design system's
own pages, and the same rules: WCAG 2.0, 2.1 and 2.2, levels A and AA. They check every
catalogue page as it loads and with its errors showing, and that the error summary moves
focus correctly. From the repository root, after `npm ci`:

```
npx playwright test -c packages/blazor/specs/a11y/playwright.config.js
```

Playwright starts the demo itself, or uses it if it's already running. Automated tests
find only some problems, so still check new components with a keyboard and a screen reader.

### NuGet packages

To build the 2 packages, `DHCW.DesignSystem.Core` and `DHCW.DesignSystem.Blazor`:

```
dotnet pack src/DHCW.DesignSystem.Core -c Release -o ./artifacts
dotnet pack src/DHCW.DesignSystem.Blazor -c Release -o ./artifacts
```

The version and package details are in `Directory.Build.props`. The packages aren't
published anywhere yet.

## Adding a new component

Take radios as an example.

1. **Add the field to Core,** if it needs a new value type. Radios hold one choice, like a
   select, so a `RadiosField : FieldBase<string>` could share most of `SelectField`. Override
   `IsEmpty` if "empty" means something other than `null`, and `CheckFormat` if the field has
   its own format to check. Keep it free of anything from Blazor.
2. **Test the field** in `Core.Tests`: required, rules, disabled and so on.
3. **Find the markup** in the design system's macro, at
   `packages/web/src/components/<name>/macro.njk`, and its classes in
   `.agent/component-registry.md`.
4. **Write `Nhsw<Name>.razor`** in the Blazor project:
   - inherit `NhswFieldBase<TField, TValue>`, which gives you `Field`, `Value`, `ValueChanged`,
     `ErrorPrefix` and the hint and error ids
   - output the macro's HTML exactly, including the ids, `aria-describedby` and error classes
   - when the user changes something, update the field, then call `NotifyValueChangedAsync()`
   - leave validation to the field
5. **Tell the error summary where to send focus,** in `NhswFieldTargets.FocusTargetId`, if it
   isn't the field's `Id`. For radios, it's the first radio.
6. **Test the component** in `Blazor.Tests` with bUnit. Compare the full HTML with
   `MarkupMatches`, then test the interactions and an `EditForm`.
7. **Add a catalogue page** to the demo, a link in `Layout/CatalogueNav.razor`, and the page
   to `specs/a11y/blazor-a11y.spec.js`.

## Not built yet

- Radios, textarea, and character count, prefix and suffix on the text input.
- Conditional reveals on checkboxes.
- Publishing the NuGet packages to a feed.
