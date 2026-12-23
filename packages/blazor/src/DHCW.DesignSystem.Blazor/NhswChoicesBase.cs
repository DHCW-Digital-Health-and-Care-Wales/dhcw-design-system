using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor;

/// <summary>What radios and checkboxes share: their layout, and follow-up questions under an option.</summary>
/// <typeparam name="TField">The core field type the component draws.</typeparam>
/// <typeparam name="TValue">The type of value that field holds.</typeparam>
public abstract class NhswChoicesBase<TField, TValue> : NhswFieldBase<TField, TValue>
    where TField : FieldBase<TValue>
{
    [Parameter]
    public NhswLegendStyle LegendStyle { get; set; } = NhswLegendStyle.Heading2;

    /// <summary>Smaller options, for example in a filter.</summary>
    [Parameter]
    public bool Small { get; set; }

    /// <summary>Options side by side, for 2 short options.</summary>
    [Parameter]
    public bool Inline { get; set; }

    /// <summary>
    /// Your own markup for what appears under an option when it's chosen, by the option's value. Without
    /// it, each of the option's <see cref="FieldOption.FollowUpFields"/> is drawn in the standard way. Use it
    /// to set a follow-up's own parameters, such as a date's DayLabel, MonthLabel and YearLabel in Welsh.
    /// </summary>
    [Parameter]
    public IReadOnlyDictionary<string, RenderFragment>? FollowUpContent { get; set; }

    /// <summary>The id of each option: the field's id, then its position from 1, as the macros do.</summary>
    protected static string OptionId(string fieldId, int index) => $"{fieldId}-{index + 1}";

    protected bool HasFollowUp(FieldOption option) =>
        option.FollowUpFields.Count > 0 || FollowUpContent?.ContainsKey(option.Value) == true;

    protected static string FollowUpId(string optionId) => $"conditional-{optionId}";

    protected RenderFragment FollowUp(FieldOption option) => builder =>
    {
        if (FollowUpContent is not null && FollowUpContent.TryGetValue(option.Value, out var content))
        {
            builder.AddContent(0, content);
            return;
        }

        foreach (var field in option.FollowUpFields)
        {
            builder.OpenComponent<NhswField>(1);
            builder.SetKey(field.Id);
            builder.AddComponentParameter(2, nameof(NhswField.Field), field);
            builder.AddComponentParameter(3, nameof(NhswField.LegendStyle), (NhswLegendStyle?)NhswLegendStyle.Label);
            builder.AddComponentParameter(4, nameof(ErrorPrefix), ErrorPrefix);
            builder.CloseComponent();
        }
    };
}
