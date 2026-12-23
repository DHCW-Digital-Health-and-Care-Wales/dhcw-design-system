namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// One choice in a select list, a group of radios or a group of checkboxes.
/// </summary>
/// <param name="Value">What's stored and sent with the form, for example "email".</param>
/// <param name="Text">What the user sees, for example "Email".</param>
public sealed record FieldOption(string Value, string Text)
{
    /// <summary>Extra help shown under this option (radios and checkboxes only).</summary>
    public string? Hint { get; init; }

    /// <summary>The option is shown but can't be chosen.</summary>
    public bool IsDisabled { get; init; }

    /// <summary>
    /// For checkboxes: choosing this option clears all the others, and choosing any other
    /// clears this one. Use it for answers like "None of these".
    /// </summary>
    public bool IsExclusive { get; init; }

    /// <summary>
    /// A short word shown above this option to set it apart from the ones before,
    /// such as "or" (radios and checkboxes only).
    /// </summary>
    public string? DividerBefore { get; init; }

    /// <summary>
    /// Questions to ask only if this option is chosen, such as an email address after "Email"
    /// (radios and checkboxes only). They're checked only while the option is chosen, so a
    /// hidden question can never stop the form.
    /// </summary>
    public IReadOnlyList<IFormField> FollowUpFields { get; init; } = [];

    /// <summary>Copies the options into a list, and checks there's at least one and no two share a value.</summary>
    internal static IReadOnlyList<FieldOption> CheckList(IEnumerable<FieldOption> options)
    {
        ArgumentNullException.ThrowIfNull(options);
        var list = options.ToList();

        if (list.Count == 0)
        {
            throw new ArgumentException("A field with options needs at least one option.", nameof(options));
        }

        if (list.Select(o => o.Value).Distinct(StringComparer.Ordinal).Count() != list.Count)
        {
            throw new ArgumentException("Each option must have a different value.", nameof(options));
        }

        return list;
    }
}
