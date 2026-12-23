namespace DHCW.DesignSystem.Blazor;

/// <summary>Maps the component options to the design system's CSS classes.</summary>
internal static class NhswCss
{
    /// <summary>Joins the classes that apply with spaces, leaving out any that are null or blank.</summary>
    public static string Join(params string?[] classes) =>
        string.Join(" ", classes.Where(c => !string.IsNullOrWhiteSpace(c)));

    public static string Label(NhswLabelSize size) => size switch
    {
        NhswLabelSize.Regular => "nhsw-label nhsw-label--regular",
        NhswLabelSize.Small => "nhsw-label nhsw-label--s",
        NhswLabelSize.Medium => "nhsw-label nhsw-label--m",
        NhswLabelSize.Large => "nhsw-label nhsw-label--l",
        NhswLabelSize.ExtraLarge => "nhsw-label nhsw-label--xl",
        _ => "nhsw-label",
    };

    /// <summary>The width modifier, for example "nhsw-input--half" or "nhsw-select--width-10".</summary>
    public static string? Width(string block, NhswInputWidth width)
    {
        var modifier = width switch
        {
            NhswInputWidth.Full => "full",
            NhswInputWidth.ThreeQuarters => "three-quarters",
            NhswInputWidth.TwoThirds => "two-thirds",
            NhswInputWidth.Half => "half",
            NhswInputWidth.Third => "third",
            NhswInputWidth.Quarter => "quarter",
            NhswInputWidth.Characters2 => "width-2",
            NhswInputWidth.Characters3 => "width-3",
            NhswInputWidth.Characters4 => "width-4",
            NhswInputWidth.Characters5 => "width-5",
            NhswInputWidth.Characters10 => "width-10",
            NhswInputWidth.Characters20 => "width-20",
            _ => null,
        };

        return modifier is null ? null : $"{block}--{modifier}";
    }

    /// <summary>A container and its width modifier, for example "nhsw-site-footer__container--wide".</summary>
    public static string Container(string container, NhswContainerWidth width) => width switch
    {
        NhswContainerWidth.Page => $"{container} {container}--width",
        NhswContainerWidth.Wide => $"{container} {container}--wide",
        _ => container,
    };

    /// <summary>The header's and hero's container, which can also fill the screen.</summary>
    public static string HeaderContainer(NhswContainerWidth width, bool fullWidth) => fullWidth
        ? "nhsw-site-header__container nhsw-site-header__container--fluid"
        : Container("nhsw-site-header__container", width);

    /// <summary>The legend's heading style. The design system styles legends as nhsw-h2 unless told otherwise.</summary>
    public static string Legend(NhswLegendStyle style) => style switch
    {
        NhswLegendStyle.Heading1 => "nhsw-fieldset__legend nhsw-h1",
        NhswLegendStyle.Heading3 => "nhsw-fieldset__legend nhsw-h3",
        NhswLegendStyle.Label => "nhsw-fieldset__legend nhsw-label",
        NhswLegendStyle.Body => "nhsw-fieldset__legend",
        _ => "nhsw-fieldset__legend nhsw-h2",
    };
}
