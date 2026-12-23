using Bunit;
using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Blazor.Tests;

public class NhswDateInputTests : BunitContext
{
    private static DateField DateOfBirth()
    {
        var field = new DateField("dob", "What is your date of birth?") { Hint = "For example, 15 3 1984", NameInErrors = "Date of birth" };
        field.Require("Enter your date of birth");
        return field;
    }

    [Fact]
    public void Renders_the_design_system_markup()
    {
        var date = Render<NhswDateInput>(p => p.Add(x => x.Field, DateOfBirth()));

        date.MarkupMatches("""
            <div class="nhsw-form-group">
              <fieldset class="nhsw-fieldset" role="group" aria-describedby="dob-hint">
                <legend class="nhsw-fieldset__legend nhsw-h2">What is your date of birth?</legend>
                <div class="nhsw-hint" id="dob-hint">For example, 15 3 1984</div>
                <div class="nhsw-date-input">
                  <div class="nhsw-date-input__item">
                    <label class="nhsw-label nhsw-date-input__label" for="dob-day">Day</label>
                    <input id="dob-day" name="dob-day" class="nhsw-input nhsw-date-input__input nhsw-date-input__input--day"
                           type="text" inputmode="numeric" maxlength="2" autocomplete="bday-day">
                  </div>
                  <div class="nhsw-date-input__item">
                    <label class="nhsw-label nhsw-date-input__label" for="dob-month">Month</label>
                    <input id="dob-month" name="dob-month" class="nhsw-input nhsw-date-input__input nhsw-date-input__input--month"
                           type="text" inputmode="numeric" maxlength="2" autocomplete="bday-month">
                  </div>
                  <div class="nhsw-date-input__item">
                    <label class="nhsw-label nhsw-date-input__label" for="dob-year">Year</label>
                    <input id="dob-year" name="dob-year" class="nhsw-input nhsw-date-input__input nhsw-date-input__input--year"
                           type="text" inputmode="numeric" maxlength="4" autocomplete="bday-year">
                  </div>
                </div>
              </fieldset>
            </div>
            """);
    }

    [Fact]
    public void A_missing_month_marks_only_the_month_box()
    {
        var field = DateOfBirth();
        field.SetParts("7", null, "1990");
        field.Validate();

        var date = Render<NhswDateInput>(p => p.Add(x => x.Field, field));

        Assert.Equal("Error: Date of birth must include a month", date.Find("#dob-error").TextContent);
        Assert.Equal("dob-hint dob-error", date.Find("fieldset").GetAttribute("aria-describedby"));
        Assert.Contains("nhsw-is-invalid", date.Find("#dob-month").ClassList);
        Assert.Equal("true", date.Find("#dob-month").GetAttribute("aria-invalid"));
        Assert.DoesNotContain("nhsw-is-invalid", date.Find("#dob-day").ClassList);
        Assert.Null(date.Find("#dob-year").GetAttribute("aria-invalid"));
    }

    [Fact]
    public void An_empty_required_date_marks_every_box()
    {
        var field = DateOfBirth();
        field.Validate();

        var date = Render<NhswDateInput>(p => p.Add(x => x.Field, field));

        Assert.All(date.FindAll("input"), input => Assert.Contains("nhsw-is-invalid", input.ClassList));
    }

    [Fact]
    public void Typing_in_the_boxes_builds_the_date_and_keeps_what_was_typed()
    {
        var field = DateOfBirth();
        DateOnly? bound = null;
        var date = Render<NhswDateInput>(p => p
            .Add(x => x.Field, field)
            .Add(x => x.Value, bound)
            .Add(x => x.ValueChanged, (DateOnly? value) => bound = value));

        date.Find("#dob-day").Input("7");
        date.Find("#dob-month").Input("03");

        // Half-finished: nothing bound yet, but what was typed is kept.
        Assert.Null(bound);
        Assert.Equal("03", date.Find("#dob-month").GetAttribute("value"));

        date.Find("#dob-year").Input("1990");

        Assert.Equal(new DateOnly(1990, 3, 7), bound);
        Assert.Equal(new DateOnly(1990, 3, 7), field.Value);
    }

    [Fact]
    public void A_starting_value_fills_the_boxes()
    {
        var field = DateOfBirth();
        field.Value = new DateOnly(2001, 12, 25);

        var date = Render<NhswDateInput>(p => p.Add(x => x.Field, field));

        Assert.Equal("25", date.Find("#dob-day").GetAttribute("value"));
        Assert.Equal("12", date.Find("#dob-month").GetAttribute("value"));
        Assert.Equal("2001", date.Find("#dob-year").GetAttribute("value"));
    }

    [Fact]
    public void Welsh_labels_and_autocomplete_off()
    {
        var field = new DateField("appointment", "Dyddiad apwyntiad") { AutoComplete = DateAutoComplete.Off };

        var date = Render<NhswDateInput>(p => p
            .Add(x => x.Field, field)
            .Add(x => x.DayLabel, "Diwrnod")
            .Add(x => x.MonthLabel, "Mis")
            .Add(x => x.YearLabel, "Blwyddyn"));

        Assert.Equal(["Diwrnod", "Mis", "Blwyddyn"], date.FindAll("label").Select(l => l.TextContent));
        Assert.All(date.FindAll("input"), input => Assert.Equal("off", input.GetAttribute("autocomplete")));
    }

    [Theory]
    [InlineData(NhswLegendStyle.Heading1, "nhsw-fieldset__legend nhsw-h1")]
    [InlineData(NhswLegendStyle.Heading3, "nhsw-fieldset__legend nhsw-h3")]
    public void Legend_style_adds_the_design_system_heading_class(NhswLegendStyle style, string expectedClass)
    {
        var date = Render<NhswDateInput>(p => p.Add(x => x.Field, DateOfBirth()).Add(x => x.LegendStyle, style));

        Assert.Equal(expectedClass, date.Find("legend").ClassName);
    }
}
