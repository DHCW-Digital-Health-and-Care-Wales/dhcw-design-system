namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// What every field has in common, whatever type of value it holds.
/// Use it to keep fields of different types together, for example to validate a whole
/// form at once or list every error in an error summary.
/// </summary>
public interface IFormField
{
    string Id { get; }

    string Label { get; }

    string? Hint { get; }

    bool IsDisabled { get; }

    bool IsRequired { get; }

    /// <summary>The current error, or null when there isn't one.</summary>
    string? ErrorMessage { get; }

    bool IsValid { get; }

    /// <summary>Checks the current value. Returns true when it's acceptable.</summary>
    bool Validate();

    void SetError(string errorMessage);

    void ClearError();
}
