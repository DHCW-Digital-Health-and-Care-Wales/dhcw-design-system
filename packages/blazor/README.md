# DHCW design system for Blazor

Blazor components that implement the [DHCW design system](../../README.md). They use the
same HTML, classes and accessibility patterns as the Nunjucks macros in
[`packages/web`](../web), so a Blazor app looks and behaves like every other DHCW service.

> **Status:** early foundations. There is one component so far, `NhswTextInput`.

## How it's organised

The library separates **what a field is** from **how it's drawn**, following the approach
of FieldKit.

| Project | What it's for |
|---|---|
| `src/DHCW.DesignSystem.Core` | Form fields and their validation: id, label, hint, value, required, disabled, read-only, rules and errors. **It has no Blazor dependency**, so the same fields could sit behind another UI or be tested on their own. |
| `src/DHCW.DesignSystem.Blazor` | Razor components that draw core fields in DHCW markup. The components never validate anything themselves. |
| `src/DHCW.DesignSystem.Demo` | A small Blazor Server app showing the components in use. |
| `specs/tests/DHCW.DesignSystem.Core.Tests` | xUnit tests for fields and rules. One test also checks that Core never references Blazor. |
| `specs/tests/DHCW.DesignSystem.Blazor.Tests` | bUnit tests that render each component and check its HTML and behaviour. |

```
packages/blazor/
├── DHCW.DesignSystem.sln
├── src/
│   ├── DHCW.DesignSystem.Core/
│   │   ├── Fields/          FieldBase<TValue>, TextField
│   │   └── Validation/      IValidationRule<T>, ValidationResult, Rules/
│   ├── DHCW.DesignSystem.Blazor/
│   │   └── NhswTextInput.razor, NhswInputWidth, NhswLabelSize
│   └── DHCW.DesignSystem.Demo/
└── specs/tests/
    ├── DHCW.DesignSystem.Core.Tests/
    └── DHCW.DesignSystem.Blazor.Tests/
```

### The core field

`FieldBase<TValue>` is the abstract base for every field type. Its generic type is the
type of value the field holds, so `TextField` is a `FieldBase<string>`, and a future
date field could be a `FieldBase<DateOnly?>`.

The base class holds:

- the field's details: `Id`, `Label` and `Hint`
- its value: `Value`
- its state: `IsDisabled`, `IsReadOnly` and `IsRequired`
- its validation: `Rules`, `ErrorMessage` and `IsValid`

You call `Validate()` to check it:

1. A disabled field is always valid.
2. An empty field fails only if it's required, with the message you gave `Require(...)`.
3. Otherwise each rule runs in order, and the first one that fails sets the error.

Ready-made rules are in `Validation/Rules`: `MaxLengthRule`, `MinLengthRule`, `PatternRule`
and `CustomRule<T>`. To write your own, implement `IValidationRule<TValue>`.

## Using the text input

```razor
@using DHCW.DesignSystem.Blazor
@using DHCW.DesignSystem.Core.Fields
@using DHCW.DesignSystem.Core.Validation.Rules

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

### Parameters

The **field** provides the label, hint, value, disabled, read-only, error and autocomplete.
The component's own parameters only change how it looks:

| Parameter | Default | What it does |
|---|---|---|
| `Field` | (required) | The `TextField` to draw. |
| `Value` / `ValueChanged` | | Optional two-way binding, with `@bind-Value`. |
| `Width` | `Default` | `Full`, `ThreeQuarters`, `TwoThirds`, `Half`, `Third` or `Quarter`, or `Characters2` up to `Characters20` for values with a known length. |
| `LabelSize` | `Default` | `Small`, `Medium`, `Large` or `ExtraLarge` (use `ExtraLarge` when the label is the page's only question). |
| `Type` | `"text"` | The HTML input type, such as `email` or `tel`. |
| `InputMode` | | Which on-screen keyboard to show, such as `numeric`. |
| `Name` | the field's `Id` | The name the value is posted under. |
| `ErrorPrefix` | `"Error"` | Hidden text read out before the error by screen readers. Use `"Gwall"` on Welsh pages. |
| `InputClass` | | Extra classes, added after `nhsw-input`. |
| anything else | | Passed through to the `<input>`, for example `data-testid`. |

### Following the design system

- **There's no `placeholder` parameter.** DHCW guidance says not to use placeholder text in place of a label or hint.
- **There's no HTML `required` attribute.** That would show the browser's own pop-up error instead of the DHCW error message.
- **Errors appear only after you call `Validate()`,** usually when the form is submitted, not while the user is typing.
- **Set `AutoComplete` on fields that ask for the user's own details,** such as `name` or `email` (WCAG 1.3.5).

## Running it

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download). From `packages/blazor`:

```
dotnet build
dotnet test
dotnet run --project src/DHCW.DesignSystem.Demo
```

Then open <http://localhost:5116>.

The demo uses the design system's built CSS and font straight from this repository
(`preview/dist/nhsw.css` and `preview/assets`), so it always shows the current styles. If
you change the SCSS in `packages/web`, run `npm run build` at the repository root and
refresh the demo.

The .NET projects sit outside the npm workspace. `packages/blazor` has no `package.json`,
so `npm install` and the npm release scripts ignore it.

## Adding a new component

Take a checkbox as an example.

1. **Add the field to Core,** if it needs a new value type. For example,
   `CheckboxField : FieldBase<bool>`. Override `IsEmpty` if "empty" means something other
   than `null`; for a checkbox, `false` counts as not answered. Keep it free of anything
   from Blazor.
2. **Test the field** in `Core.Tests`: required, rules, disabled and so on.
3. **Find the markup** in the design system's macro, at
   `packages/web/src/components/<name>/macro.njk`, and its classes in
   `.agent/component-registry.md`.
4. **Write `Nhsw<Name>.razor`** in the Blazor project:
   - take a `[Parameter, EditorRequired]` field
   - output the macro's HTML exactly, including the ids, `aria-describedby` and error classes
   - write user input back to `Field.Value`
   - leave validation to the field
5. **Test the component** in `Blazor.Tests` with bUnit. Compare the full HTML with
   `MarkupMatches`, then test the interactions.
6. **Add an example** to the demo app.

## Not built yet

- More field types: checkboxes, radios, select and date input.
- Character count, prefix and suffix on the text input.
- An error summary for the top of the page.
- `EditForm` and `EditContext` integration.
- NuGet packages.
- Automated accessibility tests, such as axe.
