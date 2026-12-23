using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class CheckboxesFieldTests
{
    private static CheckboxesField Contact() => new("contact", "How would you like to be contacted?",
    [
        new FieldOption("email", "Email"),
        new FieldOption("phone", "Phone"),
        new FieldOption("post", "Post") { IsDisabled = true },
        new FieldOption("none", "Do not contact me") { IsExclusive = true },
    ]);

    [Fact]
    public void Starts_with_nothing_ticked()
    {
        var field = Contact();

        Assert.Empty(field.Value!);
        Assert.False(field.IsChecked("email"));
    }

    [Fact]
    public void Ticking_options_keeps_them_in_the_listed_order()
    {
        var field = Contact();

        field.SetChecked("phone", true);
        field.SetChecked("email", true);

        Assert.Equal(["email", "phone"], field.Value);
    }

    [Fact]
    public void Unticking_removes_an_option()
    {
        var field = Contact();
        field.SetChecked("email", true);
        field.SetChecked("phone", true);

        field.SetChecked("email", false);

        Assert.Equal(["phone"], field.Value);
    }

    [Fact]
    public void Ticking_an_exclusive_option_unticks_the_others()
    {
        var field = Contact();
        field.SetChecked("email", true);
        field.SetChecked("phone", true);

        field.SetChecked("none", true);

        Assert.Equal(["none"], field.Value);
    }

    [Fact]
    public void Ticking_another_option_unticks_the_exclusive_one()
    {
        var field = Contact();
        field.SetChecked("none", true);

        field.SetChecked("email", true);

        Assert.Equal(["email"], field.Value);
    }

    [Theory]
    [InlineData("post")]
    [InlineData("made-up")]
    public void Disabled_or_unknown_options_are_ignored(string value)
    {
        var field = Contact();

        field.SetChecked(value, true);

        Assert.Empty(field.Value!);
    }

    [Fact]
    public void A_required_group_with_nothing_ticked_fails()
    {
        var field = Contact();
        field.Require("Select how you would like to be contacted");

        Assert.False(field.Validate());
        Assert.Equal("Select how you would like to be contacted", field.ErrorMessage);
    }

    [Fact]
    public void A_required_group_with_something_ticked_passes()
    {
        var field = Contact();
        field.Require("Select how you would like to be contacted");
        field.SetChecked("phone", true);

        Assert.True(field.Validate());
    }

    [Fact]
    public void Rules_can_check_the_ticked_options()
    {
        var field = Contact();
        field.AddRule(new CustomRule<IReadOnlyList<string>>(
            chosen => chosen.Count <= 1,
            "Select only one way to be contacted"));
        field.SetChecked("email", true);
        field.SetChecked("phone", true);

        Assert.False(field.Validate());
        Assert.Equal("Select only one way to be contacted", field.ErrorMessage);
    }

    [Fact]
    public void Values_that_are_not_options_are_dropped_and_the_rest_kept_in_order_once_each()
    {
        var field = Contact();

        field.Value = ["phone", "hacked", "email", "phone"];

        Assert.Equal(["email", "phone"], field.Value);
        Assert.True(field.Validate());
    }

    [Fact]
    public void A_required_group_holding_only_values_that_are_not_options_fails()
    {
        var field = Contact();
        field.Require("Select how you would like to be contacted");

        field.Value = ["hacked"];

        Assert.Empty(field.Value!);
        Assert.False(field.Validate());
        Assert.Equal("Select how you would like to be contacted", field.ErrorMessage);
    }

    [Fact]
    public void Ticking_an_option_works_after_the_value_is_cleared()
    {
        var field = new CheckboxesField("contact", "Contact", [new("email", "Email"), new("phone", "Phone")]);

        field.Value = null;
        field.SetChecked("phone", true);

        Assert.Equal(["phone"], field.Value!);
    }
}
