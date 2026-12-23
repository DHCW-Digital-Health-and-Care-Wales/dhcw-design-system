using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// What the display components share (those that show something but don't hold an answer).
/// Field components use <see cref="NhswFieldBase{TField, TValue}"/> instead.
/// </summary>
public abstract class NhswComponentBase : ComponentBase
{
    /// <summary>
    /// Any other attributes, such as data-testid or @onclick, go on the component's main element.
    /// A class is added after the design system's own classes.
    /// </summary>
    [Parameter(CaptureUnmatchedValues = true)]
    public IReadOnlyDictionary<string, object>? AdditionalAttributes { get; set; }

    /// <summary>The extra attributes, without class (see <see cref="Css"/>).</summary>
    protected IEnumerable<KeyValuePair<string, object>>? OtherAttributes => NhswAttributes.WithoutClass(AdditionalAttributes);

    /// <summary>Joins the classes that apply, then any class the app added.</summary>
    protected string Css(params string?[] classes) =>
        NhswCss.Join([.. classes, NhswAttributes.Class(AdditionalAttributes)]);

    /// <summary>An h1 to h6, for components that let the app choose the heading level.</summary>
    protected static RenderFragment DrawHeading(int level, string css, RenderFragment content, string? id = null)
    {
        if (level is < 1 or > 6)
        {
            throw new InvalidOperationException($"A heading level must be from 1 to 6, not {level}.");
        }

        return builder =>
        {
            builder.OpenElement(0, $"h{level}");
            builder.AddAttribute(1, "class", css);
            builder.AddAttribute(2, "id", id);
            builder.AddContent(3, content);
            builder.CloseElement();
        };
    }

    /// <summary>The markup if there is any, otherwise the text. Text is always made safe.</summary>
    protected static RenderFragment Show(RenderFragment? markup, string? text) =>
        markup ?? (builder => builder.AddContent(0, text));

    /// <summary>As <see cref="Show"/>, but text goes in a paragraph.</summary>
    protected static RenderFragment ShowBody(RenderFragment? markup, string? text) =>
        markup ?? (builder =>
        {
            builder.OpenElement(0, "p");
            builder.AddAttribute(1, "class", "nhsw-body");
            builder.AddContent(2, text);
            builder.CloseElement();
        });
}
