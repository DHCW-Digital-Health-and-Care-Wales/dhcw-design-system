namespace DHCW.DesignSystem.Blazor;

/// <summary>A cell or a column heading in a table. A string can be used for a plain one.</summary>
public sealed record NhswTableCell(string? Text = null) : NhswContent(Text)
{
    /// <summary>Lines up numbers on the right. Set it on the column's heading too.</summary>
    public bool IsNumeric { get; init; }

    /// <summary>An extra class, such as nhsw-body--secondary for "No data".</summary>
    public string? Class { get; init; }

    public static implicit operator NhswTableCell(string? text) => new(text);
}
