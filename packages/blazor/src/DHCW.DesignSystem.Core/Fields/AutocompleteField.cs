namespace DHCW.DesignSystem.Core.Fields;

/// <summary>One item the user can pick in an autocomplete.</summary>
/// <param name="Value">What's stored and sent with the form.</param>
/// <param name="Text">What the user sees and searches.</param>
public sealed record AutocompleteOption(string Value, string Text)
{
    /// <summary>An optional second line, such as an address, to tell similar items apart.</summary>
    public string? SecondaryText { get; init; }
}

/// <summary>
/// A choice of one item from a long list, found by typing. <see cref="Text"/> is what's in the
/// box; <see cref="FieldBase{TValue}.Value"/> is the chosen item's value, and is null until
/// the user picks one.
/// </summary>
public class AutocompleteField : FieldBase<string>
{
    private bool _settingText;

    // The value that Text goes with, so text for one item never stays in the box with another's value.
    private string? _textIsFor;

    /// <summary>A field whose items are all known in advance.</summary>
    public AutocompleteField(string id, string label, IEnumerable<AutocompleteOption> options)
        : base(id, label)
    {
        ArgumentNullException.ThrowIfNull(options);
        Options = options.ToList();
    }

    /// <summary>A field whose items come from a search, such as a database of schools.</summary>
    public AutocompleteField(string id, string label)
        : base(id, label)
    {
    }

    /// <summary>The full list of items, or null when they come from a search.</summary>
    public IReadOnlyList<AutocompleteOption>? Options { get; }

    /// <summary>What's typed in the box.</summary>
    public string? Text { get; private set; }

    /// <summary>
    /// The error when something is typed but no item is chosen. Make it specific if you can,
    /// such as "Select a country from the list".
    /// </summary>
    public string NotChosenErrorMessage { get; init; } = "Select an option from the list";

    /// <summary>
    /// Updates the box with what the user typed, and forgets any item chosen before. If it's
    /// exactly one item's text, that item counts as chosen, even if it wasn't picked from the list.
    /// </summary>
    public void SetText(string? text)
    {
        var typed = text?.Trim();
        var matches = Options?
            .Where(o => string.Equals(o.Text, typed, StringComparison.OrdinalIgnoreCase))
            .Take(2)
            .ToList();

        Set(text, matches is [var only] ? only.Value : null);
    }

    /// <summary>Chooses an item. An item that isn't in <see cref="Options"/>, when there is a list, is ignored.</summary>
    public void Choose(AutocompleteOption option)
    {
        ArgumentNullException.ThrowIfNull(option);

        if (Options is null || Options.Contains(option))
        {
            Set(option.Text, option.Value);
        }
    }

    /// <inheritdoc />
    public override Action Remember()
    {
        var restoreError = base.Remember();
        var (text, value) = (Text, Value);
        return () =>
        {
            restoreError();
            Set(text, value);
        };
    }

    /// <summary>
    /// Setting the value directly (for example a starting value) fills the box with that item's
    /// text. A value that isn't in the list is dropped, so it can't be saved. When the items come from a
    /// search, the text isn't known, so the box is emptied: use <see cref="Choose"/> to set both.
    /// </summary>
    protected override void OnValueChanged()
    {
        if (_settingText)
        {
            return;
        }

        if (Value is null)
        {
            Text = null;
        }
        else if (Options is not null)
        {
            var option = Options.FirstOrDefault(o => o.Value == Value);
            Set(option?.Text, option?.Value);
        }
        else if (Value != _textIsFor)
        {
            Set(null, Value);
        }
    }

    protected override bool IsEmpty(string? value) => string.IsNullOrWhiteSpace(Text) && string.IsNullOrEmpty(value);

    /// <summary>Something is typed, so an item must have been chosen.</summary>
    protected override string? CheckFormat() => string.IsNullOrEmpty(Value) ? NotChosenErrorMessage : null;

    private void Set(string? text, string? value)
    {
        _settingText = true;
        try
        {
            Text = text;
            Value = value;
            _textIsFor = value;
        }
        finally
        {
            _settingText = false;
        }
    }
}
