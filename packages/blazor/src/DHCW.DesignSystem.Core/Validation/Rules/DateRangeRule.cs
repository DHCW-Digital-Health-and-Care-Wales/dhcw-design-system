namespace DHCW.DesignSystem.Core.Validation.Rules;

/// <summary>
/// Fails when a date is before the earliest or after the latest date allowed.
/// Both limits are included, and either can be left out.
/// </summary>
/// <example>
/// A date of birth that must be in the past:
/// <code>
/// new DateRangeRule(latest: DateOnly.FromDateTime(DateTime.Today).AddDays(-1),
///                   errorMessage: "Date of birth must be in the past")
/// </code>
/// </example>
public sealed class DateRangeRule : IValidationRule<DateOnly?>
{
    private readonly string _errorMessage;

    /// <param name="errorMessage">
    /// Required, because a good message depends on the question, for example
    /// "Date of birth must be in the past" or "Appointment date must be within the next 3 months".
    /// </param>
    /// <param name="earliest">The earliest date allowed, or null for no lower limit. The date itself is allowed.</param>
    /// <param name="latest">The latest date allowed, or null for no upper limit. The date itself is allowed.</param>
    public DateRangeRule(string errorMessage, DateOnly? earliest = null, DateOnly? latest = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(errorMessage);

        if (earliest is null && latest is null)
        {
            throw new ArgumentException("Give an earliest date, a latest date, or both.");
        }

        if (earliest > latest)
        {
            throw new ArgumentException("The earliest date must be on or before the latest date.");
        }

        _errorMessage = errorMessage;
        Earliest = earliest;
        Latest = latest;
    }

    public DateOnly? Earliest { get; }

    public DateOnly? Latest { get; }

    public ValidationResult Validate(DateOnly? value, ValidationContext context)
    {
        if (value is null)
        {
            return ValidationResult.Success();
        }

        var tooEarly = Earliest is not null && value < Earliest;
        var tooLate = Latest is not null && value > Latest;

        return tooEarly || tooLate ? ValidationResult.Fail(_errorMessage) : ValidationResult.Success();
    }
}
