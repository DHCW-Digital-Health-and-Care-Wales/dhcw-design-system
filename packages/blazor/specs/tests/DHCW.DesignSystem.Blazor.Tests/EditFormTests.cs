using Bunit;
using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.Extensions.DependencyInjection;

namespace DHCW.DesignSystem.Blazor.Tests;

/// <summary>
/// Checks the core fields work inside Blazor's EditForm, through NhswFormValidator,
/// and that the error summary lists and links to each error.
/// </summary>
public class EditFormTests : BunitContext
{
    public EditFormTests()
    {
        // The summary loads a small script to move focus; the tests don't need a browser for it.
        JSInterop.Mode = JSRuntimeMode.Loose;
    }

    [Fact]
    public void Submitting_an_empty_form_runs_the_core_rules_and_calls_OnInvalidSubmit()
    {
        var page = Render<TestForm>();

        page.Find("form").Submit();

        Assert.Equal(1, page.Instance.InvalidSubmits);
        Assert.Equal(0, page.Instance.ValidSubmits);
        Assert.Equal("Enter your full name", page.Instance.Name.ErrorMessage);
        Assert.Equal("Error: Enter your full name", page.Find("#name-error").TextContent);
    }

    [Fact]
    public void The_errors_reach_Blazors_own_validation_summary_too()
    {
        var page = Render<TestForm>();

        page.Find("form").Submit();

        var blazorMessages = page.FindAll(".validation-message").Select(m => m.TextContent);
        Assert.Equal(["Enter your full name", "Enter your date of birth", "Select how we should contact you"], blazorMessages);
    }

    [Fact]
    public void The_error_summary_lists_each_error_and_links_to_its_field()
    {
        var page = Render<TestForm>();
        page.Find("#dob-day").Input("7");
        page.Find("#dob-year").Input("1990");

        page.Find("form").Submit();

        var summary = page.Find(".nhsw-error-summary");
        Assert.Equal("alert", summary.GetAttribute("role"));
        Assert.Equal("There is a problem", page.Find("#error-summary-title").TextContent);

        var links = page.FindAll(".nhsw-error-summary__link")
            .Select(a => (a.GetAttribute("href"), a.TextContent))
            .ToList();

        Assert.Equal(
        [
            ("./#name", "Enter your full name"),
            ("./#dob-month", "Date of birth must include a month"),
            ("./#contact-1", "Select how we should contact you"),
        ], links);
    }

    [Fact]
    public void The_error_summary_takes_focus_after_a_submit_with_errors()
    {
        var page = Render<TestForm>();

        page.Find("form").Submit();

        // FocusAsync on an element goes through Blazor's own focus call.
        Assert.Contains(JSInterop.Invocations, i => i.Identifier.EndsWith("focus", StringComparison.OrdinalIgnoreCase));
    }

    private int SummaryFocusCalls() =>
        JSInterop.Invocations.Count(i => i.Identifier.EndsWith("focus", StringComparison.OrdinalIgnoreCase));

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void Typing_after_a_failed_submit_does_not_move_focus_to_the_summary(bool withDataAnnotations)
    {
        // DataAnnotationsValidator raises OnValidationStateChanged on every keystroke,
        // which used to send focus back to the summary while the user was typing.
        var page = Render<TestForm>(p => p.Add(x => x.WithDataAnnotations, withDataAnnotations));
        page.Find("form").Submit();
        var afterSubmit = SummaryFocusCalls();
        Assert.Equal(1, afterSubmit);

        page.Find("#name").Input("S");
        page.Find("#name").Input("St");
        page.Find("#dob-day").Input("7");

        Assert.Equal(afterSubmit, SummaryFocusCalls());
    }

    [Fact]
    public void Each_submit_with_errors_moves_focus_to_the_summary_again()
    {
        var page = Render<TestForm>(p => p.Add(x => x.WithDataAnnotations, true));

        page.Find("form").Submit();
        page.Find("#name").Input("Example");
        page.Find("form").Submit();

        Assert.Equal(2, SummaryFocusCalls());
    }

    [Fact]
    public void Selecting_a_summary_link_moves_focus_to_the_field()
    {
        var page = Render<TestForm>();
        page.Find("form").Submit();

        page.Find("a[href='./#contact-1']").Click();

        Assert.Contains(JSInterop.Invocations, i => i.Identifier == "focusField" && Equals(i.Arguments[0], "contact-1"));
    }

    [Fact]
    public void A_complete_form_calls_OnValidSubmit_and_hides_the_summary()
    {
        var page = Render<TestForm>();
        page.Find("form").Submit();

        page.Find("#name").Input("Example Person");
        page.Find("#dob-day").Input("7");
        page.Find("#dob-month").Input("3");
        page.Find("#dob-year").Input("1990");
        page.Find("#contact-2").Change(true);
        page.Find("form").Submit();

        Assert.Equal(1, page.Instance.ValidSubmits);
        Assert.Empty(page.FindAll(".nhsw-error-summary"));
        Assert.Empty(page.FindAll(".nhsw-error-message"));
    }

    [Fact]
    public void Typing_tells_the_EditForm_the_field_changed()
    {
        var page = Render<TestForm>();
        var editContext = page.FindComponent<EditForm>().Instance.EditContext!;

        page.Find("#name").Input("Example");

        Assert.True(editContext.IsModified(NhswFormValidator.IdentifierFor(page.Instance.Name)));
    }

    [Fact]
    public void The_validator_must_be_inside_an_EditForm()
    {
        IFormField[] fields = [new TextField("name", "Name")];

        Assert.Throws<InvalidOperationException>(() => Render<NhswFormValidator>(p => p.Add(x => x.Fields, fields)));
    }

    [Fact]
    public void The_summary_works_without_an_EditForm_and_shows_nothing_while_valid()
    {
        var name = new TextField("name", "Full name");
        name.Require("Enter your full name");
        IFormField[] fields = [name];

        var summary = Render<NhswErrorSummary>(p => p.Add(x => x.Fields, fields).Add(x => x.TitleText, "Mae problem"));
        Assert.Empty(summary.FindAll(".nhsw-error-summary"));

        name.Validate();
        summary.Render();

        Assert.Equal("Mae problem", summary.Find("h2").TextContent);
        Assert.Equal("Enter your full name", summary.Find("a").TextContent);
    }

    [Fact]
    public void Summary_links_include_the_current_page_so_they_work_with_a_base_href()
    {
        // Blazor apps set <base href="/">, so a bare "#name" link would go to the home page.
        Services.GetRequiredService<NavigationManager>().NavigateTo("/appointments/new?step=2");
        var name = new TextField("name", "Full name");
        name.Require("Enter your full name");
        name.Validate();

        var summary = Render<NhswErrorSummary>(p => p.Add(x => x.Fields, new IFormField[] { name }));

        Assert.Equal("./appointments/new?step=2#name", summary.Find("a").GetAttribute("href"));
    }

    [Fact]
    public void Summary_links_stay_on_this_site_even_when_the_address_has_a_colon()
    {
        // Without "./", an address such as "/javascript:alert(1)" would make the link a script link.
        Services.GetRequiredService<NavigationManager>().NavigateTo("/javascript:alert(1)");
        var name = new TextField("name", "Full name");
        name.Require("Enter your full name");
        name.Validate();

        var summary = Render<NhswErrorSummary>(p => p.Add(x => x.Fields, new IFormField[] { name }));

        Assert.StartsWith("./", summary.Find("a").GetAttribute("href"));
    }

    [Fact]
    public void The_error_summary_links_to_the_year_when_only_the_year_is_wrong()
    {
        var page = Render<TestForm>();
        page.Find("#dob-day").Input("7");
        page.Find("#dob-month").Input("3");

        page.Find("form").Submit();

        var link = page.FindAll(".nhsw-error-summary__link").Single(a => a.TextContent == "Date of birth must include a year");
        Assert.Equal("./#dob-year", link.GetAttribute("href"));
    }

    private static TextField RequiredName()
    {
        var name = new TextField("name", "Full name");
        name.Require("Enter your full name");
        return name;
    }

    private static Action<ComponentParameterCollectionBuilder<CascadingValue<EditContext>>> Validator(EditContext form, IFormField field) =>
        p => p.Add(x => x.Value, form).AddChildContent<NhswFormValidator>(v => v.Add(x => x.Fields, [field]));

    [Fact]
    public async Task The_validator_stops_checking_and_clears_its_errors_when_it_is_removed()
    {
        var name = RequiredName();
        var form = new EditContext(new object());
        Render(Validator(form, name));
        Assert.False(form.Validate());
        Assert.Equal(["Enter your full name"], form.GetValidationMessages());

        await DisposeComponentsAsync();

        Assert.Empty(form.GetValidationMessages());
        name.ClearError();
        Assert.True(form.Validate());
        Assert.True(name.IsValid);
    }

    [Fact]
    public void The_validator_moves_to_the_new_form_when_the_form_changes()
    {
        var name = RequiredName();
        var (before, after) = (new EditContext(new object()), new EditContext(new object()));
        var page = Render(Validator(before, name));
        Assert.False(before.Validate());

        var validator = page.FindComponent<NhswFormValidator>().Instance;

        page.Render(Validator(after, name));

        Assert.Same(validator, page.FindComponent<NhswFormValidator>().Instance);
        Assert.True(before.Validate());
        Assert.False(after.Validate());
    }
}
