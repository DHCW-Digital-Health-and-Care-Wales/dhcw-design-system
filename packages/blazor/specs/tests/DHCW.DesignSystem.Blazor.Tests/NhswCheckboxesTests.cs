using Bunit;
using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Blazor.Tests;

public class NhswCheckboxesTests : BunitContext
{
    private static CheckboxesField Contact() => new("contact", "How would you like to be contacted?",
    [
        new FieldOption("email", "Email") { Hint = "We will not share your email" },
        new FieldOption("phone", "Phone"),
        new FieldOption("none", "Do not contact me") { IsExclusive = true },
    ])
    { Hint = "Select all that apply" };

    [Fact]
    public void Renders_the_design_system_markup()
    {
        var checkboxes = Render<NhswCheckboxes>(p => p.Add(x => x.Field, Contact()));

        checkboxes.MarkupMatches("""
            <div class="nhsw-form-group">
              <fieldset class="nhsw-fieldset" aria-describedby="contact-hint">
                <legend class="nhsw-fieldset__legend nhsw-h2">How would you like to be contacted?</legend>
                <div class="nhsw-hint" id="contact-hint">Select all that apply</div>
                <div class="nhsw-checkboxes">
                  <div class="nhsw-checkboxes__item">
                    <input class="nhsw-checkboxes__input" id="contact-1" name="contact" type="checkbox" value="email"
                           aria-describedby="contact-1-hint">
                    <label class="nhsw-label nhsw-checkboxes__label" for="contact-1">Email</label>
                    <div class="nhsw-hint nhsw-checkboxes__hint" id="contact-1-hint">We will not share your email</div>
                  </div>
                  <div class="nhsw-checkboxes__item">
                    <input class="nhsw-checkboxes__input" id="contact-2" name="contact" type="checkbox" value="phone">
                    <label class="nhsw-label nhsw-checkboxes__label" for="contact-2">Phone</label>
                  </div>
                  <div class="nhsw-checkboxes__divider">or</div>
                  <div class="nhsw-checkboxes__item">
                    <input class="nhsw-checkboxes__input" id="contact-3" name="contact" type="checkbox" value="none" data-checkbox-exclusive>
                    <label class="nhsw-label nhsw-checkboxes__label" for="contact-3">Do not contact me</label>
                  </div>
                </div>
              </fieldset>
            </div>
            """);
    }

    [Fact]
    public void Shows_the_error_on_the_fieldset_and_every_checkbox()
    {
        var field = Contact();
        field.Require("Select how you would like to be contacted");
        field.Validate();

        var checkboxes = Render<NhswCheckboxes>(p => p.Add(x => x.Field, field));

        Assert.Contains("nhsw-form-group--error", checkboxes.Find(".nhsw-form-group").ClassList);
        Assert.Equal("contact-hint contact-error", checkboxes.Find("fieldset").GetAttribute("aria-describedby"));
        Assert.Equal("Error: Select how you would like to be contacted", checkboxes.Find("#contact-error").TextContent);
        Assert.All(checkboxes.FindAll("input"), input => Assert.Equal("true", input.GetAttribute("aria-invalid")));
    }

    [Fact]
    public void Ticking_updates_the_field()
    {
        var field = Contact();
        var checkboxes = Render<NhswCheckboxes>(p => p.Add(x => x.Field, field));

        checkboxes.Find("#contact-2").Change(true);
        checkboxes.Find("#contact-1").Change(true);

        Assert.Equal(["email", "phone"], field.Value);
        Assert.True(checkboxes.Find("#contact-1").HasAttribute("checked"));
    }

    [Fact]
    public void Ticking_the_exclusive_option_unticks_the_others_on_screen()
    {
        var field = Contact();
        var checkboxes = Render<NhswCheckboxes>(p => p.Add(x => x.Field, field));
        checkboxes.Find("#contact-1").Change(true);

        checkboxes.Find("#contact-3").Change(true);

        Assert.Equal(["none"], field.Value);
        Assert.False(checkboxes.Find("#contact-1").HasAttribute("checked"));
        Assert.True(checkboxes.Find("#contact-3").HasAttribute("checked"));
    }

    [Fact]
    public void Small_inline_and_legend_options_add_the_design_system_classes()
    {
        var checkboxes = Render<NhswCheckboxes>(p => p
            .Add(x => x.Field, Contact())
            .Add(x => x.Small, true)
            .Add(x => x.Inline, true)
            .Add(x => x.LegendStyle, NhswLegendStyle.Body)
            .Add(x => x.DividerText, "neu"));

        Assert.Equal("nhsw-checkboxes nhsw-checkboxes--small nhsw-checkboxes--inline", checkboxes.Find(".nhsw-checkboxes").ClassName);
        Assert.Equal("nhsw-fieldset__legend", checkboxes.Find("legend").ClassName);
        Assert.Equal("neu", checkboxes.Find(".nhsw-checkboxes__divider").TextContent);
    }

    [Fact]
    public void Read_only_checkboxes_are_shown_disabled_and_cannot_be_changed()
    {
        // HTML has no read-only checkbox, so a read-only field is shown disabled.
        var field = Contact();
        field.SetChecked("email", true);
        field.IsReadOnly = true;
        var checkboxes = Render<NhswCheckboxes>(p => p.Add(x => x.Field, field));

        Assert.All(checkboxes.FindAll("input"), input => Assert.True(input.HasAttribute("disabled")));

        checkboxes.Find("#contact-2").Change(true);
        checkboxes.Find("#contact-1").Change(false);

        Assert.Equal(["email"], field.Value);
    }
}
