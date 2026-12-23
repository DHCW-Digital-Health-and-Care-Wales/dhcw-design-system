using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class SelectFieldTests
{
    private static SelectField Reason() => new("reason", "Reason for visit",
    [
        new FieldOption("", "Select a reason"),
        new FieldOption("check-up", "Check-up"),
        new FieldOption("injury", "Injury"),
        new FieldOption("retired", "No longer offered") { IsDisabled = true },
    ]);

    [Fact]
    public void A_chosen_option_is_valid()
    {
        var field = Reason();
        field.Require("Select a reason for your visit");
        field.Value = "injury";

        Assert.True(field.Validate());
    }

    [Fact]
    public void The_blank_first_option_counts_as_no_answer()
    {
        var field = Reason();
        field.Require("Select a reason for your visit");
        field.Value = "";

        Assert.False(field.Validate());
        Assert.Equal("Select a reason for your visit", field.ErrorMessage);
    }

    [Theory]
    [InlineData("made-up")]
    [InlineData("retired")]
    public void A_value_that_is_not_an_allowed_option_counts_as_no_answer(string value)
    {
        var field = Reason();
        field.Require("Select a reason for your visit");
        field.Value = value;

        Assert.False(field.IsAllowed(value));
        Assert.False(field.Validate());
    }

    [Fact]
    public void Needs_at_least_one_option()
    {
        Assert.Throws<ArgumentException>(() => new SelectField("reason", "Reason", []));
    }

    [Fact]
    public void Option_values_must_be_different()
    {
        Assert.Throws<ArgumentException>(() => new SelectField("reason", "Reason",
            [new FieldOption("a", "A"), new FieldOption("a", "Also A")]));
    }

    [Fact]
    public void A_value_that_is_not_any_option_is_dropped_so_an_optional_field_cannot_save_it()
    {
        var field = Reason();

        field.Value = "admin";

        Assert.Null(field.Value);
        Assert.True(field.Validate());
    }
}
