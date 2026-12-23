# DHCW design system for Blazor

Blazor components that implement the [DHCW design system](../../README.md). They use the
same HTML, classes and accessibility patterns as the Nunjucks macros in
[`packages/web`](../web), so a Blazor app looks and behaves like every other DHCW service.

> **Status:** version 0.1.0, not published yet. It covers all 44 components that the design system has
> a template for. [Not built yet](#not-built-yet) lists what's left out, and why.

## Supported .NET versions

The library works in apps on **.NET 8** and **.NET 10**. Each package has a build for both, and NuGet picks the
right one. The demo runs on .NET 10.

When you change a component, keep it working on both. If you need something that .NET 8 doesn't have, put it
inside `#if NET9_0_OR_GREATER` and give .NET 8 another way to do the same thing, as `NhswAutocomplete` does.

## Supported render modes

The components work in **Interactive Server** and **WebAssembly**. They don't use anything that only exists on
the server.

| Mode | How it's tested |
|---|---|
| Interactive Server | The demo runs this way, so the browser tests cover it. |
| WebAssembly | Not part of the automated tests. They were run once against a standalone WebAssembly copy of the demo, on .NET 8 and .NET 10. |
| Static server rendering | Works, with limits. See [Using the components](#using-the-components). |
| Interactive Auto | Not tested. |

## The components

| Group | Components |
|---|---|
| Form fields | `NhswTextInput`, `NhswTextArea`, `NhswSelect`, `NhswRadios`, `NhswCheckboxes`, `NhswDateInput`, `NhswDatePicker`, `NhswAutocomplete`, `NhswFileUpload` |
| Parts of a form | `NhswErrorSummary`, `NhswErrorMessage`, `NhswLabel`, `NhswHint`, `NhswFieldset`, `NhswFilter` |
| Actions | `NhswButton`, `NhswButtonGroup`, `NhswActionLink`, `NhswBackLink` |
| Messages | `NhswNotificationBanner`, `NhswInsetText`, `NhswWarningCallout`, `NhswWarningText`, `NhswPanel`, `NhswTimeout` |
| Content | `NhswDetails`, `NhswExpander`, `NhswCard`, `NhswSessionRow`, `NhswSummaryList`, `NhswSummaryCard`, `NhswTable`, `NhswTabs`, `NhswTag`, `NhswTagGroup`, `NhswStepList`, `NhswKbd` |
| Navigation | `NhswBreadcrumb`, `NhswPagination`, `NhswSiteNavigation`, `NhswBottomNav`, `NhswSkipLink` |
| Whole pages | `NhswHeader`, `NhswHero`, `NhswPhaseBanner`, `NhswFooter`, `NhswDashboard` |

There are also two helpers with no HTML of their own: `NhswFormValidator` connects fields to an `EditForm`,
and `NhswField` draws any core field with the right component.

The demo has a page for each of these, with the code to copy (see [Running it](#running-it)).

## How it's organised

The library separates **what a field is** from **how it's drawn**, following the approach
of FieldKit.

| Project | What it's for |
|---|---|
| `src/DHCW.DesignSystem.Core` | Form fields and their validation: id, label, hint, value, required, disabled, read-only, rules and errors. **It has no Blazor dependency**, so the same fields could sit behind another UI or be tested on their own. |
| `src/DHCW.DesignSystem.Blazor` | Razor components in DHCW markup. The field components draw core fields and never validate anything themselves. The rest only display things, so they don't need a field. |
| `src/DHCW.DesignSystem.Demo` | A component catalogue: a Blazor Server app with examples of every component. |
| `specs/tests/DHCW.DesignSystem.Core.Tests` | xUnit tests for fields and rules. One test also checks that Core never references Blazor. |
| `specs/tests/DHCW.DesignSystem.Blazor.Tests` | bUnit tests of each component's HTML and behaviour, including a comparison with the design system's own examples. |
| `specs/parity` | The design system's examples and the HTML its macros produce, for that comparison. |
| `specs/a11y` | Playwright tests that run against the demo: accessibility checks with axe-core, and how the interactive components behave in a browser. |

### The core field

`FieldBase<TValue>` is the abstract base for every field type. Its generic type is the
type of value the field holds:

| Field | Value type | Drawn by |
|---|---|---|
| `TextField` | `string?` | `NhswTextInput` |
| `TextAreaField` | `string?` | `NhswTextArea` |
| `SelectField` | `string?` (the chosen option's value) | `NhswSelect` |
| `RadiosField` | `string?` (the chosen option's value) | `NhswRadios` |
| `CheckboxesField` | `IReadOnlyList<string>` (the ticked options' values) | `NhswCheckboxes` |
| `DateField` | `DateOnly?` | `NhswDateInput` |
| `DatePickerField` | `DateOnly?` | `NhswDatePicker` |
| `AutocompleteField` | `string?` (the chosen item's value) | `NhswAutocomplete` |
| `FileUploadField` | `IReadOnlyList<ChosenFile>` (each file's name, size and type) | `NhswFileUpload` |

The base class holds:

- the field's details: `Id`, `Label`, `Hint`, and `NameInErrors` (see below)
- its value: `Value`
- its state: `IsDisabled`, `IsReadOnly` and `IsRequired`
- its validation: `Rules`, `ErrorMessage` and `IsValid`

Components ignore any change to a disabled or read-only field, in case the page has been tampered
with. HTML has no read-only version of a select, radios, checkboxes, file upload or date picker, so those
are shown disabled. The others use the `readonly` attribute.

A field with options only ever holds values from its own options. Anything else, such as a value from a
tampered page or a web address, is dropped as soon as it's set, so it can't pass validation or be saved.
The exception is an autocomplete with no list of options. With `Search`, users can only choose what your search
returned, but a value your own code sets isn't checked. With `SourceUrl`, the value comes from the browser, so
check it on the server.

You call `Validate()` to check it:

1. A disabled field is always valid.
2. An empty field fails only if it's required, with the message you gave `Require(...)`.
3. A field type can check its own format next. A date, for example, checks it's a real date.
4. Otherwise each rule runs in order, and the first one that fails sets the error.

Ready-made rules are in `Validation/Rules`: `MaxLengthRule`, `MinLengthRule`, `PatternRule`,
`DateRangeRule`, `FileTypeRule`, `MaxFileSizeRule` and `CustomRule<T>`. To write your own, implement `IValidationRule<TValue>`.

To check a whole form at once, call `FormFields.ValidateAll(fields)`. It checks every
field, not just the first one with a problem, so all the errors show together.

**`NameInErrors`** is the name used in automatic messages, when the label is a question.
For a date labelled "What is your date of birth?", set `NameInErrors = "Date of birth"` so
the message reads "Date of birth must be a real date".

**Follow-up questions** belong to the option that asks them. They're shown and checked only while that
option is chosen:

```csharp
var phone = new TextField("phone", "Phone number");
phone.Require("Enter your phone number");

var contact = new RadiosField("contact", "How should we contact you?",
[
    new FieldOption("post", "Post"),
    new FieldOption("phone", "Phone") { FollowUpFields = [phone] },
]);
```

## Using the components

Add these to your `_Imports.razor`:

```razor
@using DHCW.DesignSystem.Blazor
@using DHCW.DesignSystem.Core.Fields
@using DHCW.DesignSystem.Core.Validation.Rules
```

Your app must also load the design system's CSS, font and scripts from the [`packages/web`](../web) npm
package. Copy them to your app's `wwwroot`, then add them to `App.razor` (or `wwwroot/index.html` in a standalone
WebAssembly app):

```html
<!-- In the head -->
<link rel="stylesheet" href="nhsw.css" />

<!-- At the end of the body, before Blazor's own script -->
<script src="nhsw-behaviours.js"></script>
<script src="nhsw-date-picker.js"></script>
```

Tabs, menus, the date picker and so on use these scripts, so they behave exactly as they do on every other
DHCW site. On interactive pages you don't need to start them: each component does that itself.

**On pages that aren't interactive** (static server rendering), the scripts start when a page loads, but not
when the user follows a link, because Blazor then changes the page without loading it again. It keeps what the
2 pages share and removes what the scripts added to it, so they must stop before the change and start again
after it. Add this after Blazor's own script:

```html
<script>
  Blazor.addEventListener('enhancednavigationstart', () => {
    NhswBehaviours.destroy();
    NhswDatePicker.destroy();
  });
  Blazor.addEventListener('enhancedload', () => {
    NhswBehaviours.initAll();
    NhswDatePicker.initAll();
  });
</script>
```

### On its own

```razor
<form novalidate @onsubmit="Continue">
    <NhswTextInput Field="fullName" Width="NhswInputWidth.TwoThirds" />
    <NhswButton Text="Continue" Type="submit" Style="NhswButtonStyle.Primary" />
</form>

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

The form lets users press Enter to continue, as on the rest of the design system. `novalidate` turns off the
browser's own pop-up errors, so users see the DHCW ones.

To keep the value in your own model as well, bind it: `<NhswTextInput Field="fullName" @bind-Value="Patient.Name" />`.

### In an EditForm, with an error summary

`NhswFormValidator` runs the fields' rules when the form is submitted and tells the
`EditForm`, so `OnValidSubmit` and `OnInvalidSubmit` work as usual. `NhswErrorSummary` lists
the errors at the top, moves focus to itself, and links each error to its field.

```razor
<EditForm Model="this" OnValidSubmit="Save" FormName="contact-details" novalidate>
    <NhswFormValidator Fields="fields" />
    <NhswErrorSummary Fields="fields" />

    <NhswTextInput Field="fullName" />
    <NhswDateInput Field="dateOfBirth" />
    <NhswSelect Field="reason" />
    <NhswCheckboxes Field="contact" />

    <NhswButton Text="Continue" Type="submit" Style="NhswButtonStyle.Primary" />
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
        new FieldOption("none", "Do not contact me") { IsExclusive = true, DividerBefore = "or" },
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

Every parameter has a description that shows up in your editor, and the demo shows each one in use. These
rules are the same everywhere:

- **A field component's `Field`** provides the label, hint, value, disabled, read-only and error. The component's own parameters only change how it looks.
- **Any other attribute** you add, such as `data-testid` or `@onclick`, goes on the component's main element.
- **A `class` is added** to the design system's own classes. It never replaces them.
- **Text is always made safe,** so it can't add HTML to the page. Where the design system lets you pass HTML, pass Blazor markup instead, usually as the component's content.

**Every field component** has these:

| Parameter | Default | What it does |
|---|---|---|
| `Field` | (required) | The core field to draw. |
| `Value` / `ValueChanged` | | Optional two-way binding, with `@bind-Value`. |
| `Name` | the field's `Id` | The name the answer is sent with when a form is posted. |
| `ErrorPrefix` | `"Error"` | Hidden text read out before the error by screen readers. Set it to the Welsh word on Welsh pages. |

The ones you're most likely to need as well:

| Component | Parameters |
|---|---|
| `NhswTextInput` | `Width`, `LabelSize`, `Type` (such as `email`), `InputMode` (such as `numeric`), `Prefix`, `Suffix`, `ShowCharacterCount` |
| `NhswTextArea` | `Rows`, `Size`, `LabelSize`, `ShowCharacterCount` |
| `NhswRadios`, `NhswCheckboxes` | `LegendStyle`, `Small`, `Inline`, and `FollowUpContent` for your own follow-up markup |
| `NhswDateInput` | `LegendStyle`, `DayLabel`, `MonthLabel`, `YearLabel` |
| `NhswAutocomplete` | `Search` for your own C# search, or `SourceUrl`, when the field has no list of options |
| `NhswFileUpload` | `OnFilesChosen`, to read the files |
| `NhswErrorSummary` | `Fields` (required), in page order, and `AutoFocus` |
| `NhswFilter` | `Groups`, `Applied`, and `OnApply` to update the results without reloading the page |

A character count needs a `MaxLengthRule` on the field, which sets the limit.

To give an autocomplete that uses a search a starting answer, call `Choose` with the item's value and text.
Setting only `Value` leaves the box empty, because the field doesn't know that item's text.

A filter draws its fields for you. Set other parameters for them on their group, for example for Welsh:
`new NhswFilterGroup(from, to) { Parameters = new Dictionary<string, object> { ["DayLabel"] = "..." } }`.
Use the filter's own `ErrorPrefix` for all its fields.

Set a date's automatic messages, for example in Welsh, with
`new DateField(...) { Messages = new DateFieldMessages { NotARealDate = "..." } }`. Each
message can use `{label}`. The boxes suggest the user's date of birth unless you set
`AutoComplete = DateAutoComplete.Off`.

### Following the design system

- **Every piece of text can be changed,** so Welsh pages can pass Welsh text: the field's label, hint and messages, and each component's text parameters. No Welsh is included. Get Welsh wording from Welsh Language Services, not a translation tool.
- **There's no `placeholder` parameter.** DHCW guidance says not to use placeholder text in place of a label or hint.
- **There's no HTML `required` attribute, and forms need `novalidate`.** Otherwise the browser shows its own pop-up error instead of the DHCW error message.
- **Accept a unit if the user types it,** such as "72kg" in a box that ends in "kg". The design system says not to show an error for that. Allow for it in your rule, as the demo's weight example does.
- **Errors appear only after you validate,** usually when the form is submitted, not while the user is typing.
- **Set `AutoComplete` on fields that ask for the user's own details,** such as `name` or `email` (WCAG 1.3.5).
- **Turn autofill off for dates that aren't a date of birth,** with `AutoComplete = DateAutoComplete.Off`.
- **Put a "none" checkbox last, after an "or",** with `DividerBefore = "or"`.
- **Use `Important` on a warning callout only for things that aren't urgent.** Leave it off for a real warning.
- **Use a select only as a last resort,** for long lists. Radios are easier for a few options.

### Where it differs from the macros

The HTML is the same as the macros', apart from these deliberate differences. The comparison test lists each one.

- **Links within a page** include the page's address. In a Blazor app, a plain `#main` would go to the home page.
- **Follow-up questions** are hidden from the start, not only once the script has run.
- **Tabs** are marked `type="button"`, so they don't send a form they're in.
- **The error summary and header search** are run by Blazor, not by the design system's script.
- **The dashboard** has a copyright line for its footer unless you give it your own. The macro's default has example links that go nowhere.
- **A file upload** always has a label.

## Running it

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download), which builds both versions. `dotnet test` runs
every test on both, so it also needs the .NET 8 runtime. From `packages/blazor`:

```
dotnet build
dotnet test
dotnet run --project src/DHCW.DesignSystem.Demo
```

Then open <http://localhost:5116> to see the component catalogue. Its menu starts with the same components, names and
order as the menu on the design system's site. The components that menu doesn't list come after, each with a note.

The demo uses the design system's built CSS, scripts and font straight from this repository. The copy that's
committed, in `preview/dist`, can be behind the source. To see exactly what the live site shows, and after any
change to `packages/web`, run these at the repository root and restart the demo:

```
npm ci
npm run build -w dhcw-design-system
```

That builds into `packages/web/dist`, which isn't committed and which the demo uses if it's there. Build it
again after you pull. It also rewrites the generated files in `packages/web/src/tokens`, so don't commit those
unless you changed a token.

The .NET projects sit outside the npm workspace. `packages/blazor` has no `package.json`,
so `npm install` and the npm release scripts ignore it.

### Comparing with the design system

A test draws every example in the design system's own component files (`packages/web/src/components`), 163
in all, and checks the HTML is the same as the macro's. When a macro or its examples change, update the
expected HTML from the repository root, after `npm ci`:

```
node packages/blazor/specs/parity/generate-fixtures.js
```

Then run `dotnet test`. Any component that no longer matches fails, and so does a new component that hasn't
been built in Blazor yet. Add `--check` to see if the file is out of date without changing it.

### Browser tests

These use the same Playwright and axe-core setup as the design system's own pages, and the same rules:
WCAG 2.0, 2.1 and 2.2, levels A and AA. They check every catalogue page as it loads, the forms with their
errors showing, and how the interactive components work with a mouse and keyboard. From the repository
root, after `npm ci`:

```
npx playwright test -c packages/blazor/specs/a11y/playwright.config.js
```

Playwright starts the demo itself, or uses it if it's already running. Automated tests
find only some problems, so still check new components with a keyboard and a screen reader.

One known problem is left out of these tests: the open calendar in the date picker marks its days with
`aria-selected`, which isn't allowed on a button. That comes from the design system's own script
(`nhsw-date-picker.js`), so it needs fixing there.

### NuGet packages

To build the 2 packages, `DHCW.DesignSystem.Core` and `DHCW.DesignSystem.Blazor`:

```
dotnet pack src/DHCW.DesignSystem.Core -c Release -o ./artifacts
dotnet pack src/DHCW.DesignSystem.Blazor -c Release -o ./artifacts
```

The version and package details are in `Directory.Build.props`. The packages aren't
published anywhere yet.

## Adding a new component

1. **Find the markup** in the design system's macro, at
   `packages/web/src/components/<name>/macro.njk`, and its classes in
   `.agent/component-registry.md`.
2. **Update the expected HTML** with `generate-fixtures.js`, as above. The new component's examples now fail,
   which gives you something to work towards.
3. **If it's a form field, add the field to Core.** Start from the nearest one: `SingleChoiceField` for choosing
   one option, or `FieldBase<TValue>` for a new type of value. Override `IsEmpty` if "empty" means something
   other than `null`, and `CheckFormat` if the field has its own format to check. Keep it free of anything
   from Blazor, and test it in `Core.Tests`.
4. **Write `Nhsw<Name>.razor`** in the Blazor project, with the same HTML as the macro.
   - Something that only displays: inherit `NhswComponentBase`. Use `Css(...)` for its classes and
     `@attributes="OtherAttributes"` on its main element.
   - A field: inherit `NhswFieldBase<TField, TValue>`. When the user changes something, stop if `CannotChange`,
     update the field, then call `NotifyValueChangedAsync()`. Leave validation to the field.
   - If the design system has a script for it, start it with `NhswScript`. `NhswExpander` is a short example.
5. **For a field, add it to `NhswField`,** and to `NhswFieldTargets.FocusTargetId` if an error should focus
   something other than the field's `Id`.
6. **Add it to `DesignSystemExample.cs`** in `Blazor.Tests`, which turns the macro's settings into the component's
   parameters. Then test anything it does, such as clicks and typing.
7. **Add a catalogue page** to the demo, one for each component. Add it to `Catalogue.cs`, which the menu uses: in the
   first group if it's in the menu on the design system's site (`preview/_data/side_nav.yml`), or in the second if
   not. Then add it to `specs/a11y/blazor-a11y.spec.js`. A browser test fails if the menus stop matching.

## Not built yet

- **Patient header, cookie banner, side navigation, search, code viewer, section break and grid.** The design system has styles for
  these but no template or agreed settings, so there's nothing to match yet.
- **Some header and back link variants on the design system's site:** the compact header, the icon-only logo, more than
  one piece of account information, and a back link that's a button. The macros can't draw these either.
- **Contents list.** It isn't in the design system yet.
- **Showing the timeout warning over the page.** The design system doesn't say how, so `NhswTimeout` appears where you
  put it, as the macro does.
- **Publishing the NuGet packages** to a feed.

## Checking the tests with Stryker

[Stryker.NET](https://stryker-mutator.io/docs/stryker-net/introduction/) checks how good the tests are. It makes small
changes to a copy of the code, such as `<=` to `<`, and runs the tests against each one. If the tests still pass, they
might have a gap. It's set up for the Core and Blazor projects, on .NET 10. From `packages/blazor`:

```
dotnet tool restore
cd specs/tests/DHCW.DesignSystem.Core.Tests
dotnet stryker
```

For the Blazor project, use `specs/tests/DHCW.DesignSystem.Blazor.Tests` instead. Stryker only changes its `.cs` files, not
the `.razor` files, so the score doesn't cover most of the component code.

It takes a few minutes, and the report goes in `StrykerOutput`, which Git ignores. Don't aim for 100%: some changes make no
difference to how the code behaves, so no test can catch them.

On Windows, a "testhost.exe - System Error" message can appear while it runs. One of Stryker's changes has crashed the
tests, which counts as caught. Choose OK to carry on.
