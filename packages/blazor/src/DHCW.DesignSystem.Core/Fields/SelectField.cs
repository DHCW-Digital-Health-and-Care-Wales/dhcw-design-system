namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// A choice of one option from a list, drawn as a select (drop-down) list.
/// </summary>
public class SelectField : SingleChoiceField
{
    /// <param name="id">The select's id and name. Must be unique on the page.</param>
    /// <param name="label">The question shown above the select.</param>
    /// <param name="options">
    /// The choices, in order. Start with an option whose value is "" (for example
    /// "Select a reason") if the user must make a choice, so nothing is picked by accident.
    /// </param>
    public SelectField(string id, string label, IEnumerable<FieldOption> options)
        : base(id, label, options)
    {
    }
}
