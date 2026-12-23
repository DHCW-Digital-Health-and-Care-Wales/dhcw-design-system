using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// Draws any core field with the component made for it: a <see cref="TextField"/> as a text input,
/// a <see cref="RadiosField"/> as radios, and so on. Useful for a form built from a list of fields.
/// Anything else you set is passed on to that component.
/// </summary>
public sealed class NhswField : ComponentBase
{
    [Parameter, EditorRequired]
    public IFormField Field { get; set; } = default!;

    /// <summary>The style of the question, for fields with more than one input (radios, checkboxes and dates).</summary>
    [Parameter]
    public NhswLegendStyle? LegendStyle { get; set; }

    [Parameter(CaptureUnmatchedValues = true)]
    public IReadOnlyDictionary<string, object>? AdditionalAttributes { get; set; }

    protected override void BuildRenderTree(RenderTreeBuilder builder)
    {
        // The more specific types come first: a TextAreaField is also a TextField.
        var (component, hasLegend) = Field switch
        {
            RadiosField => (typeof(NhswRadios), true),
            CheckboxesField => (typeof(NhswCheckboxes), true),
            SelectField => (typeof(NhswSelect), false),
            AutocompleteField => (typeof(NhswAutocomplete), false),
            FileUploadField => (typeof(NhswFileUpload), false),
            DatePickerField => (typeof(NhswDatePicker), true),
            DateField => (typeof(NhswDateInput), true),
            TextAreaField => (typeof(NhswTextArea), false),
            TextField => (typeof(NhswTextInput), false),
            null => throw new InvalidOperationException($"{nameof(NhswField)} needs a {nameof(Field)}."),
            _ => throw new InvalidOperationException(
                $"{nameof(NhswField)} doesn't know how to draw a {Field.GetType().Name}. Use your own component for it."),
        };

        builder.OpenComponent(0, component);
        builder.AddComponentParameter(1, nameof(Field), Field);

        if (hasLegend && LegendStyle is { } style)
        {
            builder.AddComponentParameter(2, nameof(LegendStyle), style);
        }

        builder.AddMultipleAttributes(3, AdditionalAttributes);
        builder.CloseComponent();
    }
}
