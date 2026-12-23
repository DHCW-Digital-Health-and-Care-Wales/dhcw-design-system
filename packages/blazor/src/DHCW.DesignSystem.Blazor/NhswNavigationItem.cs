using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor;

/// <summary>A link in a <see cref="NhswSiteNavigation"/> or <see cref="NhswBottomNav"/>.</summary>
public sealed record NhswNavigationItem(string Text, string Href)
{
    /// <summary>Whether it's the page, or the part of the site, that the user is in.</summary>
    public bool IsCurrent { get; init; }

    /// <summary>A number or short word after the text, such as how many things are waiting. Only in a <see cref="NhswSiteNavigation"/>.</summary>
    public string? Badge { get; init; }

    /// <summary>An svg picture above the text, hidden from screen readers. Only in a <see cref="NhswBottomNav"/>.</summary>
    public RenderFragment? Icon { get; init; }
}
