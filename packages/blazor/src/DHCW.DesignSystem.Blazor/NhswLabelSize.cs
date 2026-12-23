namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// How a field's label looks. These map to the design system's nhsw-label-- classes.
/// </summary>
public enum NhswLabelSize
{
    /// <summary>The normal label size.</summary>
    Default,

    /// <summary>The normal size, but not bold.</summary>
    Regular,
    Small,
    Medium,
    Large,

    /// <summary>For a page that asks a single question, where the label stands in for the page heading.</summary>
    ExtraLarge,
}
