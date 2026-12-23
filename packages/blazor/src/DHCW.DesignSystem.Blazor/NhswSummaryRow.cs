namespace DHCW.DesignSystem.Blazor;

/// <summary>One row of a summary list, such as "Name" and "Karen Francis". Each part can be a string.</summary>
public sealed record NhswSummaryRow(NhswContent Key, NhswContent Value)
{
    /// <summary>
    /// Links at the end of the row, such as "Change". Set <see cref="NhswLink.VisuallyHiddenText"/> so
    /// screen reader users can tell them apart.
    /// </summary>
    public IReadOnlyList<NhswLink> Actions { get; init; } = [];
}

/// <summary>A group of rows in a summary card, with its own heading.</summary>
public sealed record NhswSummarySection(string Subheading, IReadOnlyList<NhswSummaryRow> Rows);
