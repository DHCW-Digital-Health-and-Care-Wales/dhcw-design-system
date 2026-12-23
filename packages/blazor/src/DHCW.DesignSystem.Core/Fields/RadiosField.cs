namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// A choice of one option, drawn as radio buttons so the user can see every option at once.
/// </summary>
public class RadiosField : SingleChoiceField
{
    /// <param name="id">The group's name, and the start of each radio's id. Must be unique on the page.</param>
    /// <param name="label">The question, shown above the radios.</param>
    /// <param name="options">The choices, in order. Nothing is chosen until the user picks one.</param>
    public RadiosField(string id, string label, IEnumerable<FieldOption> options)
        : base(id, label, options)
    {
    }
}
