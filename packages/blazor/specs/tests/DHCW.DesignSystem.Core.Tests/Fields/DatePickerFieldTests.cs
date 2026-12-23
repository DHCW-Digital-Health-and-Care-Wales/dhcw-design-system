using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class DatePickerFieldTests
{
    [Theory]
    [InlineData("27-Jun-2025", "27-Jun-2025")]
    [InlineData(" 1-feb-2026 ", "01-Feb-2026")]
    public void Understands_a_date_with_a_short_month_name(string typed, string shown)
    {
        var field = new DatePickerField("date", "Booking date");

        field.SetText(typed);

        Assert.NotNull(field.Value);
        Assert.Equal(shown, field.Text);
        Assert.True(field.Validate());
    }

    [Theory]
    [InlineData("31-Feb-2026")]
    [InlineData("27/06/2025")]
    [InlineData("tomorrow")]
    [InlineData("27-Jun-")]
    public void Keeps_what_was_typed_when_it_is_not_a_date_and_says_so(string typed)
    {
        var field = new DatePickerField("date", "Booking date");

        field.SetText(typed);

        Assert.Null(field.Value);
        Assert.Equal(typed, field.Text);
        Assert.False(field.Validate());
        Assert.Equal("Booking date must be a real date", field.ErrorMessage);
    }

    [Fact]
    public void Empty_is_only_an_error_when_required()
    {
        var field = new DatePickerField("date", "Booking date");
        field.SetText("  ");
        Assert.True(field.Validate());

        field.Require("Enter a booking date");
        Assert.False(field.Validate());
    }

    [Fact]
    public void Uses_the_apps_month_names_and_still_understands_english_ones()
    {
        string[] months = ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11", "m12"];
        var field = new DatePickerField("date", "Date") { ShortMonthNames = months };

        field.SetText("27-m6-2025");
        Assert.Equal(new DateOnly(2025, 6, 27), field.Value);

        field.SetText("27-Jul-2025");
        Assert.Equal("27-m7-2025", field.Text);

        Assert.Throws<ArgumentException>(() => new DatePickerField("date", "Date") { ShortMonthNames = ["Jan"] });
    }

    [Theory]
    [InlineData("Jan", 1)]
    [InlineData("Feb", 2)]
    [InlineData("Mar", 3)]
    [InlineData("Apr", 4)]
    [InlineData("May", 5)]
    [InlineData("Jun", 6)]
    [InlineData("Jul", 7)]
    [InlineData("Aug", 8)]
    [InlineData("Sep", 9)]
    [InlineData("Oct", 10)]
    [InlineData("Nov", 11)]
    [InlineData("Dec", 12)]
    public void Reads_and_writes_every_short_month_name(string name, int month)
    {
        var field = new DatePickerField("date", "Booking date");

        field.SetText($"15-{name}-2026");

        Assert.Equal(new DateOnly(2026, month, 15), field.Value);
        Assert.Equal($"15-{name}-2026", field.Text);
    }

    [Theory]
    [InlineData("tomorrow")]
    [InlineData("27-Xyz-2025")]
    public void Typing_something_unreadable_forgets_the_date_before(string typed)
    {
        var field = new DatePickerField("date", "Booking date");
        field.SetText("27-Jun-2025");

        field.SetText(typed);

        Assert.Null(field.Value);
        Assert.Equal(typed, field.Text);
        Assert.Equal((null, null, null), (field.Day, field.Month, field.Year));
    }

    [Fact]
    public void Setting_the_value_fills_the_separate_boxes()
    {
        var field = new DatePickerField("date", "Booking date") { HasSeparateBoxes = true };

        field.Value = new DateOnly(2025, 6, 27);

        Assert.Equal(("27", "6", "2025"), (field.Day, field.Month, field.Year));
    }
}
