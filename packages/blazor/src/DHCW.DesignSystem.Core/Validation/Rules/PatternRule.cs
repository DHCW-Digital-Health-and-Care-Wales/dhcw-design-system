using System.Text.RegularExpressions;

namespace DHCW.DesignSystem.Core.Validation.Rules;

/// <summary>
/// Fails when text does not match a regular expression, for example a postcode format.
/// The whole value must match.
/// </summary>
public sealed class PatternRule : IValidationRule<string>
{
    private readonly Regex _regex;
    private readonly string _errorMessage;

    /// <param name="pattern">The regular expression the whole value must match.</param>
    /// <param name="errorMessage">
    /// Required, because only you know what the format is, for example
    /// "Enter a postcode, like CF10 1AA".
    /// </param>
    public PatternRule(string pattern, string errorMessage)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(pattern);
        ArgumentException.ThrowIfNullOrWhiteSpace(errorMessage);
        _regex = new Regex($"^(?:{pattern})$", RegexOptions.CultureInvariant, TimeSpan.FromSeconds(1));
        _errorMessage = errorMessage;
    }

    public ValidationResult Validate(string value, ValidationContext context)
    {
        return _regex.IsMatch(value)
            ? ValidationResult.Success()
            : ValidationResult.Fail(_errorMessage);
    }
}
