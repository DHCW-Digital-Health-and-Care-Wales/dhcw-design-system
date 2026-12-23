namespace DHCW.DesignSystem.Blazor;

/// <summary>A column of links in a <see cref="NhswFooter"/>, under a heading.</summary>
public sealed record NhswFooterColumn(string Heading, IReadOnlyList<NhswLink> Links);

/// <summary>The licence line in a <see cref="NhswFooter"/>.</summary>
/// <param name="Text">The licence's name, such as "Open Government Licence v3.0".</param>
/// <param name="Href">Where the licence can be read.</param>
public sealed record NhswFooterLicence(string Text, string Href)
{
    /// <summary>The words before the licence's name. Set it to the Welsh wording on Welsh pages.</summary>
    public string StartText { get; init; } = "All content is available under the";

    /// <summary>The words straight after the licence's name. Set it to the Welsh wording on Welsh pages.</summary>
    public string EndText { get; init; } = ", except where otherwise stated.";

    /// <summary>A picture to use instead of the Open Government Licence logo.</summary>
    public string? BadgeSrc { get; init; }
}
