namespace DHCW.DesignSystem.Blazor;

/// <summary>A link: its text and the address it goes to.</summary>
public sealed record NhswLink(string Text, string Href)
{
    /// <summary>
    /// Extra words read out after the text by screen readers, so that links with the same text make
    /// sense on their own. For example, "name" after "Change". Used by summary lists and cards.
    /// </summary>
    public string? VisuallyHiddenText { get; init; }
}
