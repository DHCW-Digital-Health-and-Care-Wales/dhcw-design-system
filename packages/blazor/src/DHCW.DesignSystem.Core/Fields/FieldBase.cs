using DHCW.DesignSystem.Core.Validation;

namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// Everything a form field does, apart from how it looks: its id, label, hint, value,
/// state (required, disabled, read-only) and validation.
/// This class knows nothing about Blazor or HTML; a separate component draws it.
/// </summary>
/// <typeparam name="TValue">
/// The type of value the field holds, for example <see cref="string"/> for a text input.
/// </typeparam>
public abstract class FieldBase<TValue> : IFormField
{
    private readonly List<IValidationRule<TValue>> _rules = [];
    private string? _requiredErrorMessage;
    private TValue? _value;

    /// <param name="id">
    /// A unique id for the field. It becomes the HTML input's id and name, so it can't contain spaces.
    /// </param>
    /// <param name="label">The question or label shown to the user.</param>
    protected FieldBase(string id, string label)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(id);
        ArgumentException.ThrowIfNullOrWhiteSpace(label);

        if (id.Any(char.IsWhiteSpace))
        {
            throw new ArgumentException("A field id can't contain spaces, because it's used as the HTML id.", nameof(id));
        }

        Id = id;
        Label = label;
    }

    public string Id { get; }

    public string Label { get; }

    /// <summary>Optional help text shown under the label.</summary>
    public string? Hint { get; init; }

    /// <summary>
    /// What the answer is called inside automatic error messages. Set it when the label is a
    /// question: with the label "What is your date of birth?" and the name "Date of birth",
    /// messages read "Date of birth must include a month". Defaults to the label.
    /// </summary>
    public string? NameInErrors { get; init; }

    /// <summary>The name automatic error messages use: <see cref="NameInErrors"/>, or the label.</summary>
    protected string ErrorName => NameInErrors ?? Label;

    /// <summary>The value the user has entered, or the starting value.</summary>
    public TValue? Value
    {
        get => _value;
        set
        {
            _value = value;
            OnValueChanged();
        }
    }

    /// <summary>
    /// Disabled fields can't be changed, aren't sent with the form, and are never validated.
    /// </summary>
    public bool IsDisabled { get; set; }

    /// <summary>
    /// Read-only fields can't be changed but are still sent with the form, so they are still validated.
    /// </summary>
    public bool IsReadOnly { get; set; }

    /// <summary>True when the field must have a value. Set it with <see cref="Require"/>.</summary>
    public bool IsRequired => _requiredErrorMessage is not null;

    /// <summary>The message shown when a required field is left empty.</summary>
    public string? RequiredErrorMessage => _requiredErrorMessage;

    /// <summary>The extra rules the value must pass, in the order they're checked.</summary>
    public IReadOnlyList<IValidationRule<TValue>> Rules => _rules;

    /// <summary>
    /// The error from the last <see cref="Validate"/>, or one set with <see cref="SetError"/>.
    /// Null when there's no error. A field shows one error at a time, as the DHCW design system does.
    /// </summary>
    public string? ErrorMessage { get; private set; }

    /// <summary>True when the field currently has no error.</summary>
    public bool IsValid => ErrorMessage is null;

    /// <inheritdoc />
    public virtual IEnumerable<IFormField> FollowUps => [];

    /// <inheritdoc />
    public virtual IEnumerable<IFormField> ActiveFollowUps => [];

    /// <summary>
    /// Makes the field required.
    /// </summary>
    /// <param name="errorMessage">
    /// The message to show when the field is empty. It must say what to do,
    /// for example "Enter your full name", so there is no default.
    /// </param>
    public void Require(string errorMessage)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(errorMessage);
        _requiredErrorMessage = errorMessage;
    }

    /// <summary>Makes the field optional again.</summary>
    public void MakeOptional() => _requiredErrorMessage = null;

    /// <summary>Adds a rule the value must pass. Rules are checked in the order they're added.</summary>
    public void AddRule(IValidationRule<TValue> rule)
    {
        ArgumentNullException.ThrowIfNull(rule);
        _rules.Add(rule);
    }

    /// <summary>
    /// Checks the current value and updates <see cref="ErrorMessage"/>.
    /// The first problem found wins:
    /// an empty required field fails, an empty optional field passes,
    /// and otherwise each rule is checked in order.
    /// </summary>
    /// <returns>True when the value is acceptable.</returns>
    public bool Validate()
    {
        ErrorMessage = FindError();
        return IsValid;
    }

    /// <summary>
    /// Shows an error that came from somewhere else, such as a server check
    /// ("This NHS number is already registered").
    /// </summary>
    public void SetError(string errorMessage)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(errorMessage);
        ErrorMessage = errorMessage;
    }

    /// <summary>Removes any error, for example when the form is reset.</summary>
    public void ClearError() => ErrorMessage = null;

    /// <inheritdoc />
    public virtual Action Remember()
    {
        var (value, error) = (Value, ErrorMessage);
        return () =>
        {
            Value = value;
            ErrorMessage = error;
        };
    }

    /// <summary>
    /// Decides whether a value counts as "nothing entered".
    /// By default only null is empty; field types override this, for example
    /// a text field treats "   " as empty too.
    /// </summary>
    protected virtual bool IsEmpty(TValue? value) => value is null;

    /// <summary>
    /// Checks that what was entered can be understood at all, before any rules run.
    /// For example, a date field checks the day, month and year make a real date.
    /// Return an error message, or null when the format is fine.
    /// Only called when the field isn't empty.
    /// </summary>
    protected virtual string? CheckFormat() => null;

    /// <summary>Called whenever <see cref="Value"/> is set, so field types can keep related state in step.</summary>
    protected virtual void OnValueChanged()
    {
    }

    private string? FindError()
    {
        if (IsDisabled)
        {
            return null;
        }

        if (IsEmpty(Value))
        {
            return _requiredErrorMessage;
        }

        var formatError = CheckFormat();
        if (formatError is not null)
        {
            return formatError;
        }

        var context = new ValidationContext(Id, ErrorName);

        foreach (var rule in _rules)
        {
            // Value can't be null here: IsEmpty(null) is always true.
            var result = rule.Validate(Value!, context);
            if (!result.IsValid)
            {
                return result.ErrorMessage;
            }
        }

        return null;
    }
}
