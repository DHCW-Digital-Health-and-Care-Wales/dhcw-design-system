using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// Works out which element an error summary link should move focus to for each field.
/// </summary>
public static class NhswFieldTargets
{
    /// <summary>
    /// The id to focus: the input itself when there's only one, the first radio or checkbox that isn't
    /// disabled in a group, and the first wrong box of a date (so a missing month focuses the month box).
    /// </summary>
    public static string FocusTargetId(IFormField field)
    {
        ArgumentNullException.ThrowIfNull(field);

        return field switch
        {
            RadiosField radios => NhswRadios.ItemIdFor(field.Id, FirstEnabled(radios.Options)),
            CheckboxesField checkboxes => NhswCheckboxes.ItemIdFor(field.Id, FirstEnabled(checkboxes.Options)),
            DatePickerField { HasSeparateBoxes: false } => field.Id,
            DateField date => NhswDateInput.PartIdFor(date.Id, FirstPart(date.InvalidParts)),
            _ => field.Id,
        };
    }

    private static int FirstEnabled(IReadOnlyList<FieldOption> options)
    {
        for (var i = 0; i < options.Count; i++)
        {
            if (!options[i].IsDisabled)
            {
                return i;
            }
        }

        return 0;
    }

    private static DateParts FirstPart(DateParts parts) =>
        parts.HasFlag(DateParts.Day) || parts == DateParts.None ? DateParts.Day
        : parts.HasFlag(DateParts.Month) ? DateParts.Month
        : DateParts.Year;
}
