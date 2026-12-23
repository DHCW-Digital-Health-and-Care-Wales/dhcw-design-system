namespace DHCW.DesignSystem.Blazor;

/// <summary>A number at the end of a session row, such as "To do" and "21 of 87".</summary>
public sealed record NhswSessionBadge(string Label, string Value)
{
    /// <summary>If you don't set it, the first badge is blue and the rest are white.</summary>
    public NhswTagColour? Colour { get; init; }
}
