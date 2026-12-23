using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// Connects core fields to Blazor's <see cref="EditForm"/>, in the same way
/// <see cref="DataAnnotationsValidator"/> connects data annotations.
/// <para>
/// When the form is submitted, it validates every field with the core rules and copies the
/// errors into the form's <see cref="EditContext"/>. So <c>OnValidSubmit</c>, <c>OnInvalidSubmit</c>
/// and Blazor's own validation components all work, while the rules stay in one place.
/// </para>
/// </summary>
/// <example>
/// <code>
/// &lt;EditForm Model="this" OnValidSubmit="Save"&gt;
///     &lt;NhswFormValidator Fields="fields" /&gt;
///     &lt;NhswErrorSummary Fields="fields" /&gt;
///     &lt;NhswTextInput Field="fullName" /&gt;
///     &lt;button type="submit" class="nhsw-button nhsw-button--primary"&gt;Continue&lt;/button&gt;
/// &lt;/EditForm&gt;
/// </code>
/// </example>
public sealed class NhswFormValidator : ComponentBase, IDisposable
{
    private ValidationMessageStore? _messages;
    private EditContext? _subscribedTo;

    [CascadingParameter]
    public EditContext? CurrentEditContext { get; set; }

    /// <summary>The fields to validate when the form is submitted. Required.</summary>
    [Parameter, EditorRequired]
    public IEnumerable<IFormField> Fields { get; set; } = default!;

    protected override void OnParametersSet()
    {
        if (CurrentEditContext is null)
        {
            throw new InvalidOperationException(
                $"{nameof(NhswFormValidator)} must be inside an EditForm, so it has an EditContext to report to.");
        }

        if (Fields is null)
        {
            throw new InvalidOperationException($"{nameof(NhswFormValidator)} needs {nameof(Fields)}.");
        }

        if (!ReferenceEquals(CurrentEditContext, _subscribedTo))
        {
            Unsubscribe();
            _messages = new ValidationMessageStore(CurrentEditContext);
            CurrentEditContext.OnValidationRequested += OnValidationRequested;
            _subscribedTo = CurrentEditContext;
        }
    }

    /// <summary>How an <see cref="EditContext"/> refers to a field. Matches the field components.</summary>
    public static FieldIdentifier IdentifierFor(IFormField field) => new(field, "Value");

    private void OnValidationRequested(object? sender, ValidationRequestedEventArgs e)
    {
        _messages!.Clear();

        FormFields.ValidateAll(Fields);

        foreach (var field in FormFields.WithErrors(Fields))
        {
            _messages.Add(IdentifierFor(field), field.ErrorMessage!);
        }

        _subscribedTo!.NotifyValidationStateChanged();
    }

    private void Unsubscribe()
    {
        if (_subscribedTo is not null)
        {
            _subscribedTo.OnValidationRequested -= OnValidationRequested;
            _messages?.Clear();
            _subscribedTo = null;
        }
    }

    public void Dispose() => Unsubscribe();
}
