namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// A choice of one option from a list, drawn as a select (drop-down) list.
/// The value is the chosen option's <see cref="FieldOption.Value"/>.
/// </summary>
public class SelectField : FieldBase<string>
{
    /// <param name="id">The select's id and name. Must be unique on the page.</param>
    /// <param name="label">The question shown above the select.</param>
    /// <param name="options">
    /// The choices, in order. Start with an option whose value is "" (for example
    /// "Select a reason") if the user must make a choice, so nothing is picked by accident.
    /// </param>
    public SelectField(string id, string label, IEnumerable<FieldOption> options)
        : base(id, label)
    {
        ArgumentNullException.ThrowIfNull(options);
        Options = options.ToList();

        if (Options.Count == 0)
        {
            throw new ArgumentException("A select field needs at least one option.", nameof(options));
        }

        if (Options.Select(o => o.Value).Distinct(StringComparer.Ordinal).Count() != Options.Count)
        {
            throw new ArgumentException("Each option must have a different value.", nameof(options));
        }
    }

    public IReadOnlyList<FieldOption> Options { get; }

    /// <summary>True when <paramref name="value"/> is one of the options that can be chosen.</summary>
    public bool IsAllowed(string? value) =>
        value is not null && Options.Any(o => !o.IsDisabled && o.Value == value);

    /// <summary>
    /// Nothing is chosen when the value is blank, or is an option that can't be chosen
    /// because it's disabled.
    /// </summary>
    protected override bool IsEmpty(string? value) => string.IsNullOrEmpty(value) || !IsAllowed(value);

    /// <summary>
    /// Keeps <see cref="FieldBase{TValue}.Value"/> to one of the options. A value that isn't any
    /// option's value, such as one from a tampered page or a web address, is dropped, so it can't
    /// pass validation or be saved. The select couldn't show it as chosen anyway.
    /// </summary>
    protected override void OnValueChanged()
    {
        if (Value is not null && !Options.Any(o => o.Value == Value))
        {
            Value = null;
        }
    }
}
