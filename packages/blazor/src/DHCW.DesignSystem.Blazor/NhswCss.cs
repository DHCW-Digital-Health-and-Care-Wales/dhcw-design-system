namespace DHCW.DesignSystem.Blazor;

/// <summary>Maps the component options to the design system's CSS classes.</summary>
internal static class NhswCss
{
    public static string Label(NhswLabelSize size) => size switch
    {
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

    /// <summary>The legend's heading style. The design system styles legends as nhsw-h2 unless told otherwise.</summary>
    public static string Legend(NhswLegendStyle style) => style switch
    {
        NhswLegendStyle.Heading1 => "nhsw-fieldset__legend nhsw-h1",
        NhswLegendStyle.Heading3 => "nhsw-fieldset__legend nhsw-h3",
        NhswLegendStyle.Body => "nhsw-fieldset__legend",
        _ => "nhsw-fieldset__legend nhsw-h2",
    };
}
