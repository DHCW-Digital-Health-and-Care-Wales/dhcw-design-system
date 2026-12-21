using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// Works out which element an error summary link should move focus to for each field.
/// </summary>
public static class NhswFieldTargets
{
    /// <summary>
    /// The id to focus: the input itself for a text input or select, the first checkbox
    /// in a group, and the first wrong box of a date (so a missing month focuses the month box).
    /// </summary>
    public static string FocusTargetId(IFormField field)
    {
        ArgumentNullException.ThrowIfNull(field);

        return field switch
        {
            CheckboxesField => NhswCheckboxes.ItemIdFor(field.Id, 0),
            DateField date => NhswDateInput.PartIdFor(date.Id, FirstPart(date.InvalidParts)),
            _ => field.Id,
        };
    }

    private static DateParts FirstPart(DateParts parts) =>
        parts.HasFlag(DateParts.Day) || parts == DateParts.None ? DateParts.Day
        : parts.HasFlag(DateParts.Month) ? DateParts.Month
        : DateParts.Year;
}
