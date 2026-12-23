using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class TextFieldTests
{
    private static TextField FullName() => new("full-name", "Full name");

    [Fact]
    public void Keeps_the_id_label_and_hint()
    {
        var field = new TextField("full-name", "What is your full name?") { Hint = "As shown on your passport" };

        Assert.Equal("full-name", field.Id);
        Assert.Equal("What is your full name?", field.Label);
        Assert.Equal("As shown on your passport", field.Hint);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Needs_an_id(string id)
    {
        Assert.Throws<ArgumentException>(() => new TextField(id, "Full name"));
    }

    [Fact]
    public void Rejects_an_id_with_spaces()
    {
        Assert.Throws<ArgumentException>(() => new TextField("full name", "Full name"));
    }

    [Fact]
    public void Needs_a_label()
    {
        Assert.Throws<ArgumentException>(() => new TextField("full-name", " "));
    }

    [Fact]
    public void Starts_with_no_error()
    {
        var field = FullName();

        Assert.True(field.IsValid);
        Assert.Null(field.ErrorMessage);
    }

    [Fact]
    public void An_empty_optional_field_is_valid()
    {
        var field = FullName();

        Assert.True(field.Validate());
        Assert.Null(field.ErrorMessage);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void An_empty_required_field_shows_the_required_message(string? value)
    {
        var field = FullName();
        field.Require("Enter your full name");
        field.Value = value;

        Assert.False(field.Validate());
        Assert.Equal("Enter your full name", field.ErrorMessage);
        Assert.False(field.IsValid);
    }

    [Fact]
    public void A_filled_in_required_field_is_valid()
    {
        var field = FullName();
        field.Require("Enter your full name");
        field.Value = "Example Person";

        Assert.True(field.Validate());
    }

    [Fact]
    public void Require_needs_a_message()
    {
        var field = FullName();

        Assert.Throws<ArgumentException>(() => field.Require(""));
        Assert.False(field.IsRequired);
    }

    [Fact]
    public void Can_be_made_optional_again()
    {
        var field = FullName();
        field.Require("Enter your full name");

        field.MakeOptional();

        Assert.False(field.IsRequired);
        Assert.True(field.Validate());
    }

    [Fact]
    public void Fixing_the_value_clears_the_error_on_the_next_check()
    {
        var field = FullName();
        field.Require("Enter your full name");
        field.Validate();

        field.Value = "Example Person";

        Assert.True(field.Validate());
        Assert.Null(field.ErrorMessage);
    }

    [Fact]
    public void Rules_are_not_checked_when_an_optional_field_is_empty()
    {
        var field = FullName();
        field.AddRule(new MinLengthRule(2));

        Assert.True(field.Validate());
    }

    [Fact]
    public void Shows_the_first_failing_rule_only()
    {
        var field = FullName();
        field.AddRule(new MinLengthRule(5, "Full name must be 5 characters or more"));
        field.AddRule(new PatternRule("[A-Za-z ]+", "Full name must only include letters and spaces"));
        field.Value = "A1";

        field.Validate();

        Assert.Equal("Full name must be 5 characters or more", field.ErrorMessage);
    }

    [Fact]
    public void A_disabled_field_is_never_invalid()
    {
        var field = FullName();
        field.Require("Enter your full name");
        field.IsDisabled = true;

        Assert.True(field.Validate());
    }

    [Fact]
    public void A_read_only_field_is_still_checked()
    {
        var field = FullName();
        field.Require("Enter your full name");
        field.IsReadOnly = true;

        Assert.False(field.Validate());
    }

    [Fact]
    public void Can_show_an_error_from_elsewhere()
    {
        var field = FullName();

        field.SetError("This name is already registered");

        Assert.False(field.IsValid);
        Assert.Equal("This name is already registered", field.ErrorMessage);
    }

    [Fact]
    public void ClearError_removes_the_error()
    {
        var field = FullName();
        field.SetError("This name is already registered");

        field.ClearError();

        Assert.True(field.IsValid);
    }
}
