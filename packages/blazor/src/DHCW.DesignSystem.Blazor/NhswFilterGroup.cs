using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// One group in a <see cref="NhswFilter"/>: usually a single field, such as checkboxes. For a range of
/// dates, give it two date fields (with <see cref="DateAutoComplete.Off"/>) and a <see cref="Legend"/>.
/// </summary>
public sealed class NhswFilterGroup(params IFormField[] fields)
{
    public IReadOnlyList<IFormField> Fields { get; } = fields;

    /// <summary>A question for the whole group, when it has more than one field.</summary>
    public string? Legend { get; init; }

    /// <summary>The name to use in the page's address, for a group with one field. The field's id, unless you set it.</summary>
    public string? Name { get; init; }

    /// <summary>The column to put it in: 1, 2 or 3. Without it, groups go across the columns in turn.</summary>
    public int? Column { get; init; }

    /// <summary>Smaller radios and checkboxes, to fit more in. On unless you turn it off.</summary>
    public bool Small { get; init; } = true;

    /// <summary>
    /// Any other parameters for the components that draw this group's fields, by name. For example, on Welsh
    /// pages set "DayLabel", "MonthLabel" and "YearLabel" for dates, or "DividerText" for checkboxes.
    /// Every field in the group gets them.
    /// </summary>
    public IReadOnlyDictionary<string, object>? Parameters { get; init; }
}

/// <summary>A filter that's been applied, shown in a <see cref="NhswFilter"/> as a link that removes it.</summary>
/// <param name="Text">What the user chose, such as "Last 3 months".</param>
/// <param name="RemoveHref">The page without this filter, for example "?status=final".</param>
public sealed record NhswAppliedFilter(string Text, string RemoveHref)
{
    /// <summary>What screen readers say, if <see cref="NhswFilter.RemoveText"/> doesn't suit this one.</summary>
    public string? RemoveText { get; init; }
}
