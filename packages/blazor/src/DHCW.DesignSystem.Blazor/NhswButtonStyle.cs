namespace DHCW.DesignSystem.Blazor;

/// <summary>How a button looks. These map to the design system's nhsw-button-- classes.</summary>
public enum NhswButtonStyle
{
    /// <summary>No colour of its own, so it hardly looks like a button. Choose one of the others.</summary>
    Default,

    /// <summary>The main action on a page. Use only one.</summary>
    Primary,
    Secondary,
    Exceptional,

    /// <summary>For actions that are hard to undo, such as deleting.</summary>
    Warning,
    Outline,
    WarningOutline,

    /// <summary>Looks like a link, but still does something on the page.</summary>
    Link,
}
