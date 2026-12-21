namespace DHCW.DesignSystem.Core.Validation;

/// <summary>
/// Information about the field being checked, passed to every rule so it can
/// build a helpful default message (for example "Full name must be 35 characters or fewer").
/// </summary>
public sealed class ValidationContext
{
    public ValidationContext(string fieldId, string label)
    {
        FieldId = fieldId;
        Label = label;
    }

    /// <summary>The field's id, as used on the HTML input.</summary>
    public string FieldId { get; }

    /// <summary>The field's label, as shown to the user.</summary>
    public string Label { get; }
}
