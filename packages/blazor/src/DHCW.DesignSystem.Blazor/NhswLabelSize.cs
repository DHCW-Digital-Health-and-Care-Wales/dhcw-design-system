namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// How large a field's label is. These map to the design system's nhsw-label-- size classes.
/// </summary>
public enum NhswLabelSize
{
    /// <summary>The normal label size.</summary>
    Default,
    Small,
    Medium,
    Large,

    /// <summary>For a page that asks a single question, where the label stands in for the page heading.</summary>
    ExtraLarge,
}
