namespace DHCW.DesignSystem.Blazor;

/// <summary>How a card looks.</summary>
public enum NhswCardStyle
{
    Default,

    /// <summary>No border, shadow or padding.</summary>
    Flat,

    /// <summary>Grey, for less important content or actions.</summary>
    Secondary,

    /// <summary>
    /// A small card with only a title, for one of the few things users need most. Needs an Href. Use 3 at most,
    /// near the top of the page.
    /// </summary>
    TopTask,
}

/// <summary>How large a card's title is. It doesn't change the heading level.</summary>
public enum NhswCardTitleSize
{
    Default,
    Large,
    Medium,
    Small,
}
