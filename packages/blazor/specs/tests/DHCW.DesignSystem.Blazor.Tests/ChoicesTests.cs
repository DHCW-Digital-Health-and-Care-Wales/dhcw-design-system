using Bunit;
using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor.Tests;

/// <summary>Radios and checkboxes: choosing, and follow-up questions.</summary>
public class ChoicesTests : BunitContext
{
    private static FieldOption[] ContactOptions() =>
    [
        new("email", "Email") { FollowUpFields = [new TextField("email-address", "Email address")] },
        new("phone", "Phone"),
        new("fax", "Fax") { IsDisabled = true },
    ];

    [Fact]
    public void Choosing_a_radio_updates_the_field_and_shows_its_follow_up()
    {
        var field = new RadiosField("contact", "Contact", ContactOptions());
        var radios = Render<NhswRadios>(p => p.Add(x => x.Field, field));
        Assert.Contains("nhsw-radios__conditional--hidden", radios.Find("#conditional-contact-1").ClassList);

        radios.Find("#contact-1").Change("email");

        Assert.Equal("email", field.Value);
        Assert.DoesNotContain("nhsw-radios__conditional--hidden", radios.Find("#conditional-contact-1").ClassList);
        Assert.NotNull(radios.Find("#conditional-contact-1 input#email-address"));

        radios.Find("#contact-2").Change("phone");
        Assert.Contains("nhsw-radios__conditional--hidden", radios.Find("#conditional-contact-1").ClassList);
    }

    [Fact]
    public void Ticking_a_checkbox_shows_its_follow_up()
    {
        var field = new CheckboxesField("contact", "Contact", ContactOptions());
        var boxes = Render<NhswCheckboxes>(p => p.Add(x => x.Field, field));

        boxes.Find("#contact-1").Change(true);
        Assert.Equal("nhsw-checkboxes__conditional", boxes.Find("#conditional-contact-1").ClassName);

        boxes.Find("#contact-1").Change(false);
        Assert.Contains("nhsw-checkboxes__conditional--hidden", boxes.Find("#conditional-contact-1").ClassList);
    }

    [Fact]
    public void Your_own_markup_can_replace_the_standard_follow_up()
    {
        var field = new RadiosField("contact", "Contact", ContactOptions());
        RenderFragment markup = b => b.AddMarkupContent(0, "<p>Mine</p>");
        var radios = Render<NhswRadios>(p => p.Add(x => x.Field, field)
            .Add(x => x.FollowUpContent, new Dictionary<string, RenderFragment> { ["email"] = markup }));

        radios.Find("#conditional-contact-1").InnerHtml.MarkupMatches("<p>Mine</p>");
    }

    [Theory]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public void Disabled_and_read_only_choices_cannot_be_changed_even_from_a_tampered_page(bool disabled, bool readOnly)
    {
        var radios = new RadiosField("radio", "Radio", ContactOptions()) { IsDisabled = disabled, IsReadOnly = readOnly };
        var boxes = new CheckboxesField("box", "Box", ContactOptions()) { IsDisabled = disabled, IsReadOnly = readOnly };
        var select = new SelectField("select", "Select", ContactOptions()) { IsDisabled = disabled, IsReadOnly = readOnly };
        var drawnRadios = Render<NhswRadios>(p => p.Add(x => x.Field, radios));
        var drawnBoxes = Render<NhswCheckboxes>(p => p.Add(x => x.Field, boxes));
        var drawnSelect = Render<NhswSelect>(p => p.Add(x => x.Field, select));

        Assert.All(drawnRadios.FindAll("input[type=radio]"), i => Assert.True(i.HasAttribute("disabled")));
        Assert.All(drawnBoxes.FindAll("input[type=checkbox]"), i => Assert.True(i.HasAttribute("disabled")));

        drawnRadios.Find("#radio-2").Change("phone");
        drawnBoxes.Find("#box-2").Change(true);
        drawnSelect.Find("select").Change("phone");

        Assert.Null(radios.Value);
        Assert.Empty(boxes.Value!);
        Assert.Null(select.Value);
    }

    [Fact]
    public void A_disabled_option_cannot_be_chosen()
    {
        var field = new RadiosField("contact", "Contact", ContactOptions());
        var radios = Render<NhswRadios>(p => p.Add(x => x.Field, field));

        radios.Find("#contact-3").Change("fax");

        Assert.Null(field.Value);
    }

    [Fact]
    public void The_error_summary_lists_follow_ups_and_links_to_the_right_input()
    {
        var email = new TextField("email-address", "Email address");
        email.Require("Enter your email address");
        var contact = new RadiosField("contact", "Contact", [new("email", "Email") { FollowUpFields = [email] }, new("post", "Post")]);
        contact.Require("Select how we should contact you");

        FormFields.ValidateAll([contact]);
        var summary = Render<NhswErrorSummary>(p => p.Add(x => x.Fields, [contact]));
        Assert.Equal("./#contact-1", summary.Find("a").GetAttribute("href"));

        contact.Value = "email";
        FormFields.ValidateAll([contact]);
        summary = Render<NhswErrorSummary>(p => p.Add(x => x.Fields, [contact]));
        Assert.Equal("Enter your email address", Assert.Single(summary.FindAll("a")).TextContent);
        Assert.Equal("./#email-address", summary.Find("a").GetAttribute("href"));
    }

    [Fact]
    public void A_follow_up_uses_the_translated_error_prefix_and_a_normal_size_question()
    {
        var date = new DateField("date", "Dyddiad");
        date.SetError("Rhowch ddyddiad");
        var field = new RadiosField("known", "Known", [new("yes", "Yes") { FollowUpFields = [date] }, new("no", "No")]) { Value = "yes" };

        var radios = Render<NhswRadios>(p => p.Add(x => x.Field, field).Add(x => x.ErrorPrefix, "Gwall"));

        Assert.Equal("Gwall: Rhowch ddyddiad", radios.Find("#date-error").TextContent);
        Assert.Equal("nhsw-fieldset__legend nhsw-label", radios.Find("#conditional-known-1 legend").ClassName);
    }
}
