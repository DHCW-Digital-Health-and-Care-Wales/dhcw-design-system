namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// Text that can run to several lines, such as notes. It works exactly like a
/// <see cref="TextField"/>; the separate type says it should be drawn as a textarea.
/// </summary>
public class TextAreaField : TextField
{
    public TextAreaField(string id, string label)
        : base(id, label)
    {
    }
}
