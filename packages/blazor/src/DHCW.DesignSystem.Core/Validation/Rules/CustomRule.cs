namespace DHCW.DesignSystem.Core.Validation.Rules;

/// <summary>
/// A one-off rule written as a function, for checks the built-in rules don't cover.
/// </summary>
/// <example>
/// <code>
/// new CustomRule&lt;string&gt;(
///     value => value.All(char.IsDigit) &amp;&amp; value.Length == 10,
///     "NHS number must be 10 digits")
/// </code>
/// </example>
/// <typeparam name="TValue">The type of value the rule checks.</typeparam>
public sealed class CustomRule<TValue> : IValidationRule<TValue>
{
    private readonly Func<TValue, bool> _isValid;
    private readonly string _errorMessage;

    /// <param name="isValid">Returns true when the value is acceptable.</param>
    /// <param name="errorMessage">The message to show when <paramref name="isValid"/> returns false.</param>
    public CustomRule(Func<TValue, bool> isValid, string errorMessage)
    {
        ArgumentNullException.ThrowIfNull(isValid);
        ArgumentException.ThrowIfNullOrWhiteSpace(errorMessage);
        _isValid = isValid;
        _errorMessage = errorMessage;
    }

    public ValidationResult Validate(TValue value, ValidationContext context)
    {
        return _isValid(value)
            ? ValidationResult.Success()
            : ValidationResult.Fail(_errorMessage);
    }
}
