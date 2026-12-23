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

    /// <summary>Every question that depends on this answer, whether or not it's being asked.</summary>
    IEnumerable<IFormField> FollowUps => [];

    /// <summary>The follow-up questions being asked now, because their option is chosen.</summary>
    IEnumerable<IFormField> ActiveFollowUps => [];

    /// <summary>Checks the current value. Returns true when it's acceptable.</summary>
    bool Validate();

    void SetError(string errorMessage);

    void ClearError();

    /// <summary>
    /// Remembers the answer and error as they are now. Call the action it returns to put them
    /// back, for example when the user closes a filter panel without applying it.
    /// </summary>
    Action Remember();
}
