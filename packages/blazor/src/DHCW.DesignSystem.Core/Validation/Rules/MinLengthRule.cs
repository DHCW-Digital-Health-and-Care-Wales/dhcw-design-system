namespace DHCW.DesignSystem.Core.Validation.Rules;

/// <summary>
/// Fails when text is shorter than a minimum number of characters.
/// </summary>
public sealed class MinLengthRule : IValidationRule<string>
{
    private readonly string? _errorMessage;

    /// <param name="minLength">The fewest characters allowed.</param>
    /// <param name="errorMessage">
    /// The message to show. Leave it out to use "{Label} must be {minLength} characters or more".
    /// Give your own when the label is a question.
    /// </param>
    public MinLengthRule(int minLength, string? errorMessage = null)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(minLength);
        MinLength = minLength;
        _errorMessage = errorMessage;
    }

    public int MinLength { get; }

    public ValidationResult Validate(string value, ValidationContext context)
    {
        return value.Length < MinLength
            ? ValidationResult.Fail(_errorMessage ?? $"{context.Label} must be {MinLength} characters or more")
            : ValidationResult.Success();
    }
}
