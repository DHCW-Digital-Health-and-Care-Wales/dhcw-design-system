using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// Something to show in a list, table or summary: plain text, or markup when text isn't enough.
/// A string can be used anywhere one of these is needed. For markup, write
/// <c>new() { Markup = @&lt;strong&gt;Bold&lt;/strong&gt; }</c>.
/// </summary>
/// <param name="Text">The text. It's always made safe, so it can't add HTML to the page.</param>
public record NhswContent(string? Text = null)
{
    /// <summary>Markup to show instead of the text.</summary>
    public RenderFragment? Markup { get; init; }

    public static implicit operator NhswContent(string? text) => new(text);

    internal RenderFragment Show => Markup ?? (builder => builder.AddContent(0, Text));
}
