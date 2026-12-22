using Bunit;
using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Blazor.Tests;

public class NhswSelectTests : BunitContext
{
    private static SelectField Reason() => new("reason", "Reason for visit",
    [
        new FieldOption("", "Select a reason"),
        new FieldOption("check-up", "Check-up"),
        new FieldOption("injury", "Injury"),
    ])
    { Hint = "Choose the main reason" };

    [Fact]
    public void Renders_the_design_system_markup()
    {
        var select = Render<NhswSelect>(p => p.Add(x => x.Field, Reason()));

        select.MarkupMatches("""
            <div class="nhsw-form-group">
              <label class="nhsw-label" for="reason">Reason for visit</label>
              <div class="nhsw-hint" id="reason-hint">Choose the main reason</div>
              <select class="nhsw-select" id="reason" name="reason" aria-describedby="reason-hint" value="">
                <option value="" selected>Select a reason</option>
                <option value="check-up">Check-up</option>
                <option value="injury">Injury</option>
              </select>
            </div>
            """);
    }

    [Fact]
    public void Shows_the_error_and_marks_the_select_invalid()
    {
        var field = Reason();
        field.Require("Select a reason for your visit");
        field.Validate();

        var select = Render<NhswSelect>(p => p.Add(x => x.Field, field).Add(x => x.Width, NhswInputWidth.Half));

        select.MarkupMatches("""
            <div class="nhsw-form-group nhsw-form-group--error">
              <label class="nhsw-label" for="reason">Reason for visit</label>
              <div class="nhsw-hint" id="reason-hint">Choose the main reason</div>
              <p class="nhsw-error-message" id="reason-error"><span class="nhsw-visually-hidden">Error: </span>Select a reason for your visit</p>
              <select class="nhsw-select nhsw-is-invalid nhsw-select--half" id="reason" name="reason"
                      aria-describedby="reason-hint reason-error" aria-invalid="true" value="">
                <option value="" selected>Select a reason</option>
                <option value="check-up">Check-up</option>
                <option value="injury">Injury</option>
              </select>
            </div>
            """);
    }

    [Fact]
    public void Choosing_an_option_updates_the_field_and_marks_it_selected()
    {
        var field = Reason();
        var select = Render<NhswSelect>(p => p.Add(x => x.Field, field));

        select.Find("select").Change("injury");

        Assert.Equal("injury", field.Value);
        Assert.True(select.Find("option[value=injury]").HasAttribute("selected"));
    }

    [Fact]
    public void A_value_that_is_not_an_option_is_ignored()
    {
        var field = Reason();
        field.Value = "check-up";
        var select = Render<NhswSelect>(p => p.Add(x => x.Field, field));

        select.Find("select").Change("made-up");

        Assert.Equal("check-up", field.Value);
    }

    [Fact]
    public void Two_way_binding_sends_the_choice_back()
    {
        string? bound = null;
        var select = Render<NhswSelect>(p => p
            .Add(x => x.Field, Reason())
            .Add(x => x.Value, bound)
            .Add(x => x.ValueChanged, (string? value) => bound = value));

        select.Find("select").Change("check-up");

        Assert.Equal("check-up", bound);
    }

    [Fact]
    public void A_read_only_select_is_shown_disabled_and_cannot_be_changed()
    {
        // HTML has no read-only select, so a read-only field is shown disabled.
        var field = Reason();
        field.Value = "injury";
        field.IsReadOnly = true;
        var select = Render<NhswSelect>(p => p.Add(x => x.Field, field));

        Assert.True(select.Find("select").HasAttribute("disabled"));

        select.Find("select").Change("check-up");

        Assert.Equal("injury", field.Value);
    }
}
