using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class FormFieldsTests
{
    [Fact]
    public void ValidateAll_checks_every_field_even_after_one_fails()
    {
        var name = new TextField("name", "Full name");
        name.Require("Enter your full name");
        var dob = new DateField("dob", "Date of birth");
        dob.Require("Enter your date of birth");

        var allValid = FormFields.ValidateAll([name, dob]);

        Assert.False(allValid);
        Assert.Equal("Enter your full name", name.ErrorMessage);
        Assert.Equal("Enter your date of birth", dob.ErrorMessage);
        Assert.Equal(["name", "dob"], FormFields.WithErrors([name, dob]).Select(f => f.Id));
    }

    [Fact]
    public void ValidateAll_is_true_when_every_field_passes()
    {
        var name = new TextField("name", "Full name") { Value = "Example" };
        var reason = new SelectField("reason", "Reason", [new FieldOption("a", "A")]);

        Assert.True(FormFields.ValidateAll([name, reason]));
        Assert.Empty(FormFields.WithErrors([name, reason]));
    }

    [Fact]
    public void Automatic_messages_use_the_name_in_errors_when_the_label_is_a_question()
    {
        var name = new TextField("name", "What is your full name?") { NameInErrors = "Full name", Value = "A very long name" };
        name.AddRule(new MaxLengthRule(5));
        var dob = new DateField("dob", "What is your date of birth?") { NameInErrors = "Date of birth" };
        dob.SetParts("7", null, "1990");

        FormFields.ValidateAll([name, dob]);

        Assert.Equal("Full name must be 5 characters or less", name.ErrorMessage);
        Assert.Equal("Date of birth must include a month", dob.ErrorMessage);
    }

    [Fact]
    public void DateRangeRule_includes_both_limits()
    {
        var rule = new DateRangeRule("Choose a date in January",
            earliest: new DateOnly(2027, 1, 1), latest: new DateOnly(2027, 1, 31));
        var context = new DHCW.DesignSystem.Core.Validation.ValidationContext("d", "Date");

        Assert.True(rule.Validate(new DateOnly(2027, 1, 1), context).IsValid);
        Assert.True(rule.Validate(new DateOnly(2027, 1, 31), context).IsValid);
        Assert.False(rule.Validate(new DateOnly(2027, 2, 1), context).IsValid);
        Assert.False(rule.Validate(new DateOnly(2026, 12, 31), context).IsValid);
    }

    [Fact]
    public void DateRangeRule_needs_at_least_one_limit()
    {
        Assert.Throws<ArgumentException>(() => new DateRangeRule("Message"));
    }

    [Fact]
    public void DateRangeRule_can_allow_a_single_day()
    {
        var day = new DateOnly(2027, 1, 1);
        var rule = new DateRangeRule("Choose 1 January", earliest: day, latest: day);
        var context = new DHCW.DesignSystem.Core.Validation.ValidationContext("d", "Date");

        Assert.True(rule.Validate(day, context).IsValid);
        Assert.False(rule.Validate(day.AddDays(1), context).IsValid);
    }

    [Fact]
    public void DateRangeRule_rejects_limits_the_wrong_way_round()
    {
        Assert.Throws<ArgumentException>(() => new DateRangeRule("Message",
            earliest: new DateOnly(2027, 1, 2), latest: new DateOnly(2027, 1, 1)));
    }
}
