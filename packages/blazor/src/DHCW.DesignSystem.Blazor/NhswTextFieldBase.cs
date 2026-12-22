using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;

namespace DHCW.DesignSystem.Blazor;

/// <summary>What the text input and the textarea share, including the count of characters left.</summary>
/// <typeparam name="TField">The core field type the component draws.</typeparam>
public abstract class NhswTextFieldBase<TField> : NhswFieldBase<TField, string>, IAsyncDisposable
    where TField : TextField
{
    private NhswScript? _script;

    [Inject]
    private IJSRuntime JS { get; set; } = default!;

    [Parameter]
    public NhswLabelSize LabelSize { get; set; } = NhswLabelSize.Default;

    /// <summary>
    /// Shows how many characters are left, from the field's <see cref="MaxLengthRule"/>. Users can go
    /// over the limit and then edit; the rule catches it when the form is submitted.
    /// </summary>
    [Parameter]
    public bool ShowCharacterCount { get; set; }

    /// <summary>
    /// The count before the user types, "You have 50 characters remaining" unless you change it. For the
    /// count while they type, set data-nhsw-count-remaining-one, data-nhsw-count-remaining-other,
    /// data-nhsw-count-over-one and data-nhsw-count-over-other on the component, with "{count}" where the
    /// number goes.
    /// </summary>
    [Parameter]
    public string? CharacterCountText { get; set; }

    /// <summary>The element the count's script runs on.</summary>
    protected ElementReference Root { get; set; }

    /// <summary>
    /// The key for that element. The script reads the limit once and adds the count to the page itself, so
    /// draw the element afresh when the limit changes or the count is switched on or off.
    /// </summary>
    protected object RootKey => (Field.Id, CountedLength);

    protected string CountId => $"{Field.Id}-count";

    protected string CountText => CharacterCountText ?? $"You have {CountedLength} characters remaining";

    /// <summary>The most characters allowed when there's a count, otherwise null.</summary>
    protected int? CountedLength => ShowCharacterCount
        ? Field.Rules.OfType<MaxLengthRule>().FirstOrDefault()?.MaxLength
            ?? throw new InvalidOperationException(
                $"To show a character count, add a {nameof(MaxLengthRule)} to the field \"{Field.Id}\".")
        : null;

    protected override string? DescribedBy =>
        ShowCharacterCount ? NhswCss.Join(base.DescribedBy, CountId) : base.DescribedBy;

    protected async Task SetValueAsync(string? value)
    {
        if (CannotChange)
        {
            return;
        }

        Field.Value = value;
        await NotifyValueChangedAsync();
    }

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (ShowCharacterCount)
        {
            await (_script ??= new(JS)).StartAsync(Root);
        }
        else if (_script is not null)
        {
            await _script.StopAsync();
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_script is not null)
        {
            await _script.DisposeAsync();
        }

        GC.SuppressFinalize(this);
    }
}
