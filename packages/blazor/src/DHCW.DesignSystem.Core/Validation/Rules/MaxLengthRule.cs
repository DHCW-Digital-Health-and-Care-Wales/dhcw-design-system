namespace DHCW.DesignSystem.Core.Validation.Rules;

/// <summary>
/// Fails when text is longer than a maximum number of characters.
/// </summary>
public sealed class MaxLengthRule : IValidationRule<string>
{
    private readonly string? _errorMessage;

    /// <param name="maxLength">The most characters allowed.</param>
    /// <param name="errorMessage">
    /// The message to show. Leave it out to use "{Label} must be {maxLength} characters or fewer".
    /// Give your own when the label is a question, such as "What is your full name?".
    /// </param>
    public MaxLengthRule(int maxLength, string? errorMessage = null)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(maxLength);
        MaxLength = maxLength;
        _errorMessage = errorMessage;
    }

    public int MaxLength { get; }

    public ValidationResult Validate(string value, ValidationContext context)
    {
        return value.Length > MaxLength
            ? ValidationResult.Fail(_errorMessage ?? $"{context.Label} must be {MaxLength} characters or fewer")
            : ValidationResult.Success();
    }
}
