using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Core.Validation.Rules;

/// <summary>Fails when any chosen file is bigger than a maximum size.</summary>
public sealed class MaxFileSizeRule : IValidationRule<IReadOnlyList<ChosenFile>>
{
    private readonly string _errorMessage;

    /// <param name="maxBytes">The biggest size allowed, in bytes. 10MB is 10 * 1024 * 1024.</param>
    /// <param name="errorMessage">The message to show, such as "The selected file must be smaller than 10MB".</param>
    public MaxFileSizeRule(long maxBytes, string errorMessage)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(maxBytes);
        ArgumentException.ThrowIfNullOrWhiteSpace(errorMessage);
        MaxBytes = maxBytes;
        _errorMessage = errorMessage;
    }

    public long MaxBytes { get; }

    public ValidationResult Validate(IReadOnlyList<ChosenFile> value, ValidationContext context) =>
        value.All(file => file.Size <= MaxBytes) ? ValidationResult.Success() : ValidationResult.Fail(_errorMessage);
}
