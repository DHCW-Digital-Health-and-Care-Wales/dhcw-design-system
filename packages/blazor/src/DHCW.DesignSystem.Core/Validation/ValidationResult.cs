namespace DHCW.DesignSystem.Core.Validation;

/// <summary>
/// The outcome of checking a value against one validation rule.
/// </summary>
public sealed class ValidationResult
{
    private static readonly ValidationResult SuccessResult = new(null);

    private ValidationResult(string? errorMessage)
    {
        ErrorMessage = errorMessage;
    }

    /// <summary>The message to show the user, or null when the value passed.</summary>
    public string? ErrorMessage { get; }

    public bool IsValid => ErrorMessage is null;

    public static ValidationResult Success() => SuccessResult;

    public static ValidationResult Fail(string errorMessage)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(errorMessage);
        return new ValidationResult(errorMessage);
    }
}
