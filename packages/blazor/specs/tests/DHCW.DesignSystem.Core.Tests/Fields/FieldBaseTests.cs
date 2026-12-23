using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;

namespace DHCW.DesignSystem.Core.Tests.Fields;

/// <summary>
/// Shows that FieldBase works for types other than text, which is the point of making it generic.
/// </summary>
public class FieldBaseTests
{
    /// A pretend number field, only for these tests.
    private sealed class NumberField(string id, string label) : FieldBase<int?>(id, label);

    [Fact]
    public void A_missing_number_fails_a_required_check()
    {
        var age = new NumberField("age", "Age");
        age.Require("Enter your age");

        Assert.False(age.Validate());
        Assert.Equal("Enter your age", age.ErrorMessage);
    }

    [Fact]
    public void Zero_is_a_value_not_an_empty_field()
    {
        var age = new NumberField("age", "Age") { Value = 0 };
        age.Require("Enter your age");

        Assert.True(age.Validate());
    }

    [Fact]
    public void Rules_work_with_any_value_type()
    {
        var age = new NumberField("age", "Age") { Value = 130 };
        age.AddRule(new CustomRule<int?>(value => value <= 120, "Age must be 120 or less"));

        Assert.False(age.Validate());
        Assert.Equal("Age must be 120 or less", age.ErrorMessage);
    }
}
