namespace DHCW.DesignSystem.Blazor;

/// <summary>How wide the contents of a header, footer or banner are, so they line up with the page's content.</summary>
public enum NhswContainerWidth
{
    /// <summary>The component's own width.</summary>
    Default,

    /// <summary>Lines up with content in an nhsw-width-container.</summary>
    Page,

    /// <summary>Lines up with content in an nhsw-wide-container.</summary>
    Wide,
}
