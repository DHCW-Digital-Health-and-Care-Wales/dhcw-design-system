namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// One choice in a select list or group of checkboxes.
/// </summary>
/// <param name="Value">What's stored and sent with the form, for example "email".</param>
/// <param name="Text">What the user sees, for example "Email".</param>
public sealed record FieldOption(string Value, string Text)
{
    /// <summary>Extra help shown under this option (checkboxes only).</summary>
    public string? Hint { get; init; }

    /// <summary>The option is shown but can't be chosen.</summary>
    public bool IsDisabled { get; init; }

    /// <summary>
    /// For checkboxes: choosing this option clears all the others, and choosing any other
    /// clears this one. Use it for answers like "None of these".
    /// </summary>
    public bool IsExclusive { get; init; }
}
