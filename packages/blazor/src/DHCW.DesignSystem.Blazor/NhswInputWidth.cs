namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// How wide a text input is. These map to the design system's nhsw-input-- width classes.
/// </summary>
public enum NhswInputWidth
{
    /// <summary>Fills its container (the design system's default).</summary>
    Default,

    // Fluid widths: a share of the container, resizing with the screen.
    Full,
    ThreeQuarters,
    TwoThirds,
    Half,
    Third,
    Quarter,

    // Fixed widths: roughly this many characters, for things with a known length such as a postcode.
    Characters2,
    Characters3,
    Characters4,
    Characters5,
    Characters10,
    Characters20,
}
