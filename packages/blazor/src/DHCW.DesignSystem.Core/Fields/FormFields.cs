namespace DHCW.DesignSystem.Core.Fields;

/// <summary>Helpers for working with all the fields on a page together.</summary>
public static class FormFields
{
    /// <summary>
    /// Validates every field, not stopping at the first error, so the user sees every problem
    /// at once (as the error summary pattern expects).
    /// </summary>
    /// <returns>True when every field is valid.</returns>
    public static bool ValidateAll(IEnumerable<IFormField> fields)
    {
        ArgumentNullException.ThrowIfNull(fields);

        var allValid = true;
        foreach (var field in fields)
        {
            allValid &= field.Validate();
        }

        return allValid;
    }

    /// <summary>The fields that currently have an error, in the order given.</summary>
    public static IReadOnlyList<IFormField> WithErrors(IEnumerable<IFormField> fields)
    {
        ArgumentNullException.ThrowIfNull(fields);
        return fields.Where(f => !f.IsValid).ToList();
    }
}
