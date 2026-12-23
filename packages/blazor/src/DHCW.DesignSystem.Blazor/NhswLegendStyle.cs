namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// How the question (legend) above a group of checkboxes or a date input looks.
/// </summary>
public enum NhswLegendStyle
{
    /// <summary>Styled like a level 2 heading, the design system's default.</summary>
    Heading2,

    /// <summary>For a page that asks a single question, where the legend stands in for the page heading.</summary>
    Heading1,

    Heading3,

    /// <summary>Normal text size, for a question among several on a page.</summary>
    Body,

    /// <summary>The same style as a text input's label, for questions in a filter or a follow-up question.</summary>
    Label,
}
