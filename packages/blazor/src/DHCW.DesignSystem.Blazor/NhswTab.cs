using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor;

/// <summary>One tab and what it shows.</summary>
/// <param name="Label">The text on the tab.</param>
/// <param name="Text">What the tab shows, if it's only text.</param>
public sealed record NhswTab(string Label, string? Text = null)
{
    /// <summary>What the tab shows, instead of <see cref="Text"/>.</summary>
    public RenderFragment? Content { get; init; }

    /// <summary>The end of the tab's id. Defaults to its position, starting from 1.</summary>
    public string? Id { get; init; }

    /// <summary>A number shown next to the label, such as how many items the tab has. 0 isn't shown.</summary>
    public int Count { get; init; }
}
