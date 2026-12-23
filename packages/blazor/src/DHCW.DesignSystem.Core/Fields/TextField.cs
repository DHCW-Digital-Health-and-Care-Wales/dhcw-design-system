namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// A single line of text, such as a name or NHS number.
/// </summary>
public class TextField : FieldBase<string>
{
    public TextField(string id, string label)
        : base(id, label)
    {
    }

    /// <summary>
    /// A hint to the browser about what the field is for, so it can autofill it,
    /// for example "name", "email" or "postal-code". This supports WCAG 1.3.5 Identify Input Purpose.
    /// </summary>
    public string? AutoComplete { get; init; }

    /// <summary>
    /// Text made only of spaces counts as empty, so "   " fails a required check.
    /// </summary>
    protected override bool IsEmpty(string? value) => string.IsNullOrWhiteSpace(value);
}
