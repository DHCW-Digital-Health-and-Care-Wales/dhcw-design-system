namespace DHCW.DesignSystem.Core.Fields;

/// <summary>Helpers for working with all the fields on a page together.</summary>
public static class FormFields
{
    /// <summary>
    /// Validates every field, not stopping at the first error, so the user sees every problem
    /// at once (as the error summary pattern expects). Follow-up questions are checked only while
    /// their option is chosen; any error left on one that's no longer asked is cleared.
    /// </summary>
    /// <returns>True when every field is valid.</returns>
    public static bool ValidateAll(IEnumerable<IFormField> fields)
    {
        ArgumentNullException.ThrowIfNull(fields);

        var allValid = true;
        foreach (var field in fields)
        {
            allValid &= field.Validate();

            var active = field.ActiveFollowUps.ToHashSet();
            allValid &= ValidateAll(field.FollowUps.Where(active.Contains));

            foreach (var hidden in Everything(field.FollowUps.Where(f => !active.Contains(f))))
            {
                hidden.ClearError();
            }
        }

        return allValid;
    }

    /// <summary>
    /// The fields that currently have an error, in the order given. A follow-up question comes
    /// straight after the field it belongs to.
    /// </summary>
    public static IReadOnlyList<IFormField> WithErrors(IEnumerable<IFormField> fields)
    {
        ArgumentNullException.ThrowIfNull(fields);
        return Asked(fields).Where(f => !f.IsValid).ToList();
    }

    /// <summary>The fields and the follow-up questions being asked now.</summary>
    public static IEnumerable<IFormField> Asked(IEnumerable<IFormField> fields)
    {
        ArgumentNullException.ThrowIfNull(fields);
        return fields.SelectMany(f => Asked(f.ActiveFollowUps).Prepend(f));
    }

    /// <summary>The fields and all their follow-up questions, asked or not.</summary>
    public static IEnumerable<IFormField> Everything(IEnumerable<IFormField> fields)
    {
        ArgumentNullException.ThrowIfNull(fields);
        return fields.SelectMany(f => Everything(f.FollowUps).Prepend(f));
    }
}
