using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Core.Validation.Rules;

/// <summary>
/// Fails when a chosen file's name doesn't end in one of the allowed extensions. This helps users
/// pick the right file; it isn't a security check, because a file can be renamed.
/// </summary>
public sealed class FileTypeRule : IValidationRule<IReadOnlyList<ChosenFile>>
{
    private readonly string _errorMessage;

    /// <param name="errorMessage">The message to show, such as "The selected file must be a JPG, PNG or PDF".</param>
    /// <param name="extensions">The allowed extensions, such as ".jpg".</param>
    public FileTypeRule(string errorMessage, params string[] extensions)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(errorMessage);
        ArgumentNullException.ThrowIfNull(extensions);

        if (extensions.Length == 0 || extensions.Any(e => e is not ['.', _, ..]))
        {
            throw new ArgumentException("Give at least one extension, each starting with a dot, such as \".pdf\".", nameof(extensions));
        }

        _errorMessage = errorMessage;
        Extensions = extensions;
    }

    public IReadOnlyList<string> Extensions { get; }

    public ValidationResult Validate(IReadOnlyList<ChosenFile> value, ValidationContext context) =>
        value.All(file => Extensions.Any(e => file.Name.EndsWith(e, StringComparison.OrdinalIgnoreCase)))
            ? ValidationResult.Success()
            : ValidationResult.Fail(_errorMessage);
}
