using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// What every DHCW field component shares: it draws a core field, supports
/// <c>@bind-Value</c>, shows the field's error, and tells an <see cref="EditForm"/> when the
/// user changes something. Each component adds only its own markup.
/// </summary>
/// <typeparam name="TField">The core field type the component draws.</typeparam>
/// <typeparam name="TValue">The type of value that field holds.</typeparam>
public abstract class NhswFieldBase<TField, TValue> : ComponentBase
    where TField : FieldBase<TValue>
{
    // True when the parent passes Value (as @bind-Value does). Listening to ValueChanged
    // alone mustn't wipe the field, so we check for Value itself, not for ValueChanged.
    private bool _valueSupplied;

    /// <summary>The core field to draw. Required.</summary>
    [Parameter, EditorRequired]
    public TField Field { get; set; } = default!;

    /// <summary>
    /// Optional two-way binding with <c>@bind-Value</c>. When you bind, your property is the
    /// source of the value and the field is kept in step with it.
    /// </summary>
    [Parameter]
    public TValue? Value { get; set; }

    /// <summary>Called with the new value each time the user changes it.</summary>
    [Parameter]
    public EventCallback<TValue?> ValueChanged { get; set; }

    /// <summary>
    /// Read out before the error message by screen readers. Defaults to "Error";
    /// set it to the Welsh word on Welsh pages.
    /// </summary>
    [Parameter]
    public string ErrorPrefix { get; set; } = "Error";

    /// <summary>Any other attributes (for example data-testid) are passed through.</summary>
    [Parameter(CaptureUnmatchedValues = true)]
    public IReadOnlyDictionary<string, object>? AdditionalAttributes { get; set; }

    /// <summary>Set automatically when the component is inside an <see cref="EditForm"/>.</summary>
    [CascadingParameter]
    public EditContext? EditContext { get; set; }

    /// <summary>How an <see cref="EditContext"/> refers to this field.</summary>
    public FieldIdentifier FieldIdentifier => new(Field, nameof(Field.Value));

    protected string HintId => $"{Field.Id}-hint";

    protected string ErrorId => $"{Field.Id}-error";

    protected bool HasHint => !string.IsNullOrWhiteSpace(Field.Hint);

    protected bool HasError => !Field.IsValid;

    /// <summary>The hint and error ids, in that order, so screen readers read them after the label.</summary>
    protected string? DescribedBy
    {
        get
        {
            var ids = new List<string>();
            if (HasHint) ids.Add(HintId);
            if (HasError) ids.Add(ErrorId);
            return ids.Count == 0 ? null : string.Join(" ", ids);
        }
    }

    protected string FormGroupCss => HasError ? "nhsw-form-group nhsw-form-group--error" : "nhsw-form-group";

    public override Task SetParametersAsync(ParameterView parameters)
    {
        _valueSupplied = parameters.TryGetValue<TValue?>(nameof(Value), out _);
        return base.SetParametersAsync(parameters);
    }

    protected override void OnParametersSet()
    {
        if (Field is null)
        {
            throw new InvalidOperationException($"{GetType().Name} needs a {nameof(Field)}.");
        }

        // With @bind-Value, the bound property is the source of the value. Only copy it when it
        // differs, so a half-typed date (whose value is still null) isn't cleared on every render.
        if (_valueSupplied && !EqualityComparer<TValue?>.Default.Equals(Value, Field.Value))
        {
            Field.Value = Value;
        }
    }

    /// <summary>Call after the user changes the field, once <see cref="FieldBase{TValue}.Value"/> is updated.</summary>
    protected async Task NotifyValueChangedAsync()
    {
        await ValueChanged.InvokeAsync(Field.Value);
        EditContext?.NotifyFieldChanged(FieldIdentifier);
    }

    protected static string JoinClasses(params string?[] classes) =>
        string.Join(" ", classes.Where(c => !string.IsNullOrWhiteSpace(c)));
}
