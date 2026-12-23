using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class DateFieldTests
{
    private static DateField DateOfBirth()
    {
        var field = new DateField("dob", "Date of birth");
        field.Require("Enter your date of birth");
        return field;
    }

    [Fact]
    public void Three_real_parts_make_a_date()
    {
        var field = DateOfBirth();

        field.SetParts("7", "03", "1990");

        Assert.Equal(new DateOnly(1990, 3, 7), field.Value);
        Assert.True(field.Validate());
        Assert.Equal(DateParts.None, field.InvalidParts);
    }

    [Fact]
    public void Typing_one_box_at_a_time_builds_the_date()
    {
        var field = DateOfBirth();

        field.SetPart(DateParts.Day, "7");
        field.SetPart(DateParts.Month, "3");
        Assert.Null(field.Value);

        field.SetPart(DateParts.Year, "1990");
        Assert.Equal(new DateOnly(1990, 3, 7), field.Value);
    }

    [Fact]
    public void Spaces_around_each_part_are_ignored()
    {
        var field = DateOfBirth();

        field.SetParts(" 7 ", " 3", "1990 ");

        Assert.Equal(new DateOnly(1990, 3, 7), field.Value);
    }

    [Fact]
    public void Setting_the_value_fills_the_three_boxes()
    {
        var field = DateOfBirth();

        field.Value = new DateOnly(2001, 12, 25);

        Assert.Equal(("25", "12", "2001"), (field.Day, field.Month, field.Year));
    }

    [Fact]
    public void All_boxes_empty_uses_the_required_message_and_marks_every_box()
    {
        var field = DateOfBirth();

        Assert.False(field.Validate());
        Assert.Equal("Enter your date of birth", field.ErrorMessage);
        Assert.Equal(DateParts.All, field.InvalidParts);
    }

    [Fact]
    public void All_boxes_empty_is_fine_when_optional()
    {
        var field = new DateField("dob", "Date of birth");

        Assert.True(field.Validate());
    }

    [Theory]
    [InlineData(null, "3", "1990", "Date of birth must include a day", DateParts.Day)]
    [InlineData("7", null, "1990", "Date of birth must include a month", DateParts.Month)]
    [InlineData("7", "3", null, "Date of birth must include a year", DateParts.Year)]
    [InlineData(null, null, "1990", "Date of birth must include a day and month", DateParts.Day | DateParts.Month)]
    [InlineData(null, "3", null, "Date of birth must include a day and year", DateParts.Day | DateParts.Year)]
    [InlineData("7", null, null, "Date of birth must include a month and year", DateParts.Month | DateParts.Year)]
    public void A_partly_entered_date_says_what_is_missing(
        string? day, string? month, string? year, string expectedMessage, DateParts expectedParts)
    {
        var field = DateOfBirth();
        field.SetParts(day, month, year);

        Assert.False(field.Validate());
        Assert.Equal(expectedMessage, field.ErrorMessage);
        Assert.Equal(expectedParts, field.InvalidParts);
    }

    [Theory]
    [InlineData("32", "3", "1990", DateParts.Day)]
    [InlineData("7", "13", "1990", DateParts.Month)]
    [InlineData("seven", "3", "1990", DateParts.Day)]
    [InlineData("0", "0", "1990", DateParts.Day | DateParts.Month)]
    [InlineData("7", "3", "199o", DateParts.Year)]
    public void Impossible_parts_are_not_a_real_date(string day, string month, string year, DateParts expectedParts)
    {
        var field = DateOfBirth();
        field.SetParts(day, month, year);

        Assert.False(field.Validate());
        Assert.Equal("Date of birth must be a real date", field.ErrorMessage);
        Assert.Equal(expectedParts, field.InvalidParts);
        Assert.Null(field.Value);
    }

    [Fact]
    public void A_day_that_does_not_exist_in_that_month_is_not_a_real_date()
    {
        var field = DateOfBirth();
        field.SetParts("30", "2", "2024");

        Assert.False(field.Validate());
        Assert.Equal("Date of birth must be a real date", field.ErrorMessage);
        Assert.Equal(DateParts.Day, field.InvalidParts);
    }

    [Fact]
    public void Year_0000_is_not_a_real_date_and_marks_the_year()
    {
        var field = DateOfBirth();
        field.SetParts("15", "3", "0000");

        Assert.False(field.Validate());
        Assert.Equal("Date of birth must be a real date", field.ErrorMessage);
        Assert.Equal(DateParts.Year, field.InvalidParts);
    }

    [Fact]
    public void A_leap_day_is_a_real_date_in_a_leap_year()
    {
        var field = DateOfBirth();
        field.SetParts("29", "2", "2024");

        Assert.True(field.Validate());
    }

    [Fact]
    public void The_year_must_have_four_numbers()
    {
        var field = DateOfBirth();
        field.SetParts("7", "3", "90");

        Assert.False(field.Validate());
        Assert.Equal("Year must include 4 numbers", field.ErrorMessage);
        Assert.Equal(DateParts.Year, field.InvalidParts);
    }

    [Fact]
    public void Messages_can_be_replaced_for_another_language()
    {
        var field = new DateField("dob", "Dyddiad geni")
        {
            Messages = new DateFieldMessages { MissingMonth = "Rhaid i {label} gynnwys mis" },
        };
        field.SetParts("7", null, "1990");

        field.Validate();

        Assert.Equal("Rhaid i Dyddiad geni gynnwys mis", field.ErrorMessage);
    }

    [Fact]
    public void Rules_run_once_the_date_is_real_and_mark_every_box()
    {
        var field = DateOfBirth();
        field.AddRule(new DateRangeRule("Date of birth must be in the past", latest: new DateOnly(2026, 12, 20)));
        field.SetParts("1", "1", "2030");

        Assert.False(field.Validate());
        Assert.Equal("Date of birth must be in the past", field.ErrorMessage);
        Assert.Equal(DateParts.All, field.InvalidParts);
    }

    [Fact]
    public void An_error_set_from_elsewhere_marks_every_box()
    {
        var field = DateOfBirth();
        field.SetParts("7", null, "1990");
        field.Validate();

        field.SetError("Date of birth does not match our records");

        Assert.Equal(DateParts.All, field.InvalidParts);
    }

    [Fact]
    public void Only_one_part_can_be_set_at_a_time()
    {
        Assert.Throws<ArgumentException>(() => DateOfBirth().SetPart(DateParts.All, "1"));
    }

    [Theory]
    [InlineData("31", "12", "2026")]
    [InlineData("1", "1", "0001")]
    public void The_highest_day_and_month_and_the_first_year_are_allowed(string day, string month, string year)
    {
        var field = DateOfBirth();
        field.SetParts(day, month, year);

        Assert.True(field.Validate());
        Assert.Equal(new DateOnly(int.Parse(year), int.Parse(month), int.Parse(day)), field.Value);
    }

    [Theory]
    [InlineData("1a", "3", DateParts.Day)]
    [InlineData("7", "1a", DateParts.Month)]
    [InlineData("12345678901", "3", DateParts.Day)]
    public void A_day_or_month_with_letters_or_too_many_numbers_is_not_a_real_date(
        string day, string month, DateParts expectedParts)
    {
        var field = DateOfBirth();
        field.SetParts(day, month, "1990");

        Assert.False(field.Validate());
        Assert.Equal("Date of birth must be a real date", field.ErrorMessage);
        Assert.Equal(expectedParts, field.InvalidParts);
    }

    [Fact]
    public void Setting_the_value_replaces_what_was_typed()
    {
        var field = DateOfBirth();
        field.SetParts("7", "3", "1990");

        field.Value = new DateOnly(987, 12, 25);

        Assert.Equal(("25", "12", "0987"), (field.Day, field.Month, field.Year));
    }

    [Fact]
    public void Clearing_the_error_unmarks_every_box()
    {
        var field = DateOfBirth();
        field.SetParts("7", null, "1990");
        field.Validate();

        field.ClearError();

        Assert.Equal(DateParts.None, field.InvalidParts);
    }
}
