namespace DHCW.DesignSystem.Core.Validation;

/// <summary>
/// One check a field's value must pass, such as a maximum length.
/// Rules are only run when the field has a value: whether an empty field is allowed
/// is decided by the field's <c>IsRequired</c> setting, not by a rule.
/// </summary>
/// <typeparam name="TValue">The type of value the rule checks, for example <see cref="string"/>.</typeparam>
public interface IValidationRule<in TValue>
{
    ValidationResult Validate(TValue value, ValidationContext context);
}
