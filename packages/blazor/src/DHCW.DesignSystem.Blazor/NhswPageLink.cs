namespace DHCW.DesignSystem.Blazor;

/// <summary>The previous or next page in a <see cref="NhswPagination"/>.</summary>
public sealed record NhswPageLink(string Href)
{
    /// <summary>The page's name, shown under "Previous" or "Next". Not used with page numbers.</summary>
    public string? Label { get; init; }
}

/// <summary>One page number in a <see cref="NhswPagination"/>.</summary>
public sealed record NhswPageNumber(int Number, string Href)
{
    /// <summary>A gap in the numbers, shown as three dots.</summary>
    public static NhswPageNumber Gap { get; } = new(0, "");

    /// <summary>Whether it's the page the user is on.</summary>
    public bool IsCurrent { get; init; }
}
