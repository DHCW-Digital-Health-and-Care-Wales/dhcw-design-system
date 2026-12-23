using Bunit;
using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;
using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor.Tests;

/// <summary>
/// Checks NhswTextInput produces the same HTML as the design system's nhswInput macro,
/// and that it reads from and writes to the core TextField.
/// </summary>
public class NhswTextInputTests : BunitContext
{
    private static TextField FullName(string? hint = null) =>
        new("full-name", "What is your full name?") { Hint = hint };

    private IRenderedComponent<NhswTextInput> RenderInput(
        TextField field,
        Action<ComponentParameterCollectionBuilder<NhswTextInput>>? more = null)
    {
        return Render<NhswTextInput>(parameters =>
        {
            parameters.Add(p => p.Field, field);
            more?.Invoke(parameters);
        });
    }

    [Fact]
    public void Renders_the_design_system_markup_for_a_label_only_field()
    {
        var input = RenderInput(FullName());

        input.MarkupMatches("""
            <div class="nhsw-form-group">
              <label class="nhsw-label" for="full-name">What is your full name?</label>
              <input class="nhsw-input" id="full-name" name="full-name" type="text">
            </div>
            """);
    }

    [Fact]
    public void Shows_the_hint_and_links_it_to_the_input()
    {
        var input = RenderInput(FullName(hint: "As shown on your passport"));

        input.MarkupMatches("""
            <div class="nhsw-form-group">
              <label class="nhsw-label" for="full-name">What is your full name?</label>
              <div class="nhsw-hint" id="full-name-hint">As shown on your passport</div>
              <input class="nhsw-input" id="full-name" name="full-name" type="text"
                     aria-describedby="full-name-hint">
            </div>
            """);
    }

    [Fact]
    public void Shows_the_error_from_the_core_field_after_validation()
    {
        var field = FullName(hint: "As shown on your passport");
        field.Require("Enter your full name");
        field.Validate();

        var input = RenderInput(field);

        input.MarkupMatches("""
            <div class="nhsw-form-group nhsw-form-group--error">
              <label class="nhsw-label" for="full-name">What is your full name?</label>
              <div class="nhsw-hint" id="full-name-hint">As shown on your passport</div>
              <p class="nhsw-error-message" id="full-name-error"><span class="nhsw-visually-hidden">Error: </span>Enter your full name</p>
              <input class="nhsw-input nhsw-is-invalid" id="full-name" name="full-name" type="text"
                     aria-describedby="full-name-hint full-name-error" aria-invalid="true">
            </div>
            """);
    }

    [Fact]
    public void Shows_no_error_before_the_field_is_validated()
    {
        var field = FullName();
        field.Require("Enter your full name");

        var input = RenderInput(field);

        Assert.Empty(input.FindAll(".nhsw-error-message"));
    }

    [Fact]
    public void Shows_and_then_clears_the_error_through_a_submit_and_fix_cycle()
    {
        var field = FullName();
        field.Require("Enter your full name");
        var input = RenderInput(field);

        // The user submits an empty form.
        field.Validate();
        input.Render();
        Assert.Equal("Error: Enter your full name", input.Find(".nhsw-error-message").TextContent);

        // They fill it in and submit again.
        input.Find("input").Input("Example Person");
        field.Validate();
        input.Render();
        Assert.Empty(input.FindAll(".nhsw-error-message"));
        Assert.Null(input.Find("input").GetAttribute("aria-invalid"));
    }

    [Fact]
    public void Shows_an_error_from_a_custom_rule()
    {
        var field = new TextField("nhs-number", "NHS number");
        field.AddRule(new CustomRule<string>(
            value => value.Length == 10 && value.All(char.IsDigit),
            "NHS number must be 10 digits"));
        field.Value = "12345";
        field.Validate();

        var input = RenderInput(field);

        Assert.Equal("Error: NHS number must be 10 digits", input.Find(".nhsw-error-message").TextContent);
    }

    [Fact]
    public void Shows_an_error_set_from_elsewhere()
    {
        var field = FullName();
        field.SetError("This name is already registered");

        var input = RenderInput(field);

        Assert.Equal("Error: This name is already registered", input.Find(".nhsw-error-message").TextContent);
    }

    [Fact]
    public void Can_translate_the_hidden_error_prefix()
    {
        var field = FullName();
        field.SetError("Rhowch eich enw llawn");

        var input = RenderInput(field, p => p.Add(x => x.ErrorPrefix, "Gwall"));

        Assert.Equal("Gwall: ", input.Find(".nhsw-visually-hidden").TextContent);
    }

    [Fact]
    public void Typing_updates_the_core_field()
    {
        var field = FullName();
        var input = RenderInput(field);

        input.Find("input").Input("Example Person");

        Assert.Equal("Example Person", field.Value);
    }

    [Fact]
    public void Typing_does_not_validate_by_itself()
    {
        var field = FullName();
        field.AddRule(new MinLengthRule(5));
        var input = RenderInput(field);

        input.Find("input").Input("ab");

        Assert.True(field.IsValid);
        Assert.Empty(input.FindAll(".nhsw-error-message"));
    }

    [Fact]
    public void Two_way_binding_sends_the_new_value_back()
    {
        string? bound = "Example";
        var field = FullName();
        var input = RenderInput(field, p => p
            .Add(x => x.Value, bound)
            .Add(x => x.ValueChanged, (string? value) => bound = value));

        input.Find("input").Input("Example Person");

        Assert.Equal("Example Person", bound);
    }

    [Fact]
    public void A_bound_value_is_shown_and_copied_to_the_field()
    {
        var field = FullName();
        var input = RenderInput(field, p => p
            .Add(x => x.Value, "Example")
            .Add(x => x.ValueChanged, (string? _) => { }));

        Assert.Equal("Example", input.Find("input").GetAttribute("value"));
        Assert.Equal("Example", field.Value);
    }

    [Fact]
    public void Listening_for_changes_without_binding_keeps_the_field_value()
    {
        var field = FullName();
        field.Value = "Example";
        string? heard = null;

        var input = RenderInput(field, p => p.Add(x => x.ValueChanged, (string? value) => heard = value));

        Assert.Equal("Example", field.Value);
        Assert.Equal("Example", input.Find("input").GetAttribute("value"));

        input.Find("input").Input("Example Person");

        Assert.Equal("Example Person", heard);
        Assert.Equal("Example Person", field.Value);
    }

    [Fact]
    public void Without_binding_the_field_value_is_shown()
    {
        var field = FullName();
        field.Value = "Example";

        var input = RenderInput(field);

        Assert.Equal("Example", input.Find("input").GetAttribute("value"));
    }

    [Fact]
    public void A_disabled_field_disables_the_input()
    {
        var field = FullName();
        field.IsDisabled = true;

        var input = RenderInput(field);

        Assert.True(input.Find("input").HasAttribute("disabled"));
    }

    [Fact]
    public void A_read_only_field_makes_the_input_read_only()
    {
        var field = FullName();
        field.IsReadOnly = true;

        var input = RenderInput(field);

        Assert.True(input.Find("input").HasAttribute("readonly"));
        Assert.False(input.Find("input").HasAttribute("disabled"));
    }

    [Fact]
    public void Passes_the_autocomplete_purpose_to_the_browser()
    {
        var field = new TextField("full-name", "Full name") { AutoComplete = "name" };

        var input = RenderInput(field);

        Assert.Equal("name", input.Find("input").GetAttribute("autocomplete"));
    }

    [Theory]
    [InlineData(NhswInputWidth.Characters10, "nhsw-input--width-10")]
    [InlineData(NhswInputWidth.TwoThirds, "nhsw-input--two-thirds")]
    public void Width_adds_the_design_system_width_class(NhswInputWidth width, string expectedClass)
    {
        var input = RenderInput(FullName(), p => p.Add(x => x.Width, width));

        Assert.Contains(expectedClass, input.Find("input").ClassList);
    }

    [Fact]
    public void Label_size_adds_the_design_system_label_class()
    {
        var input = RenderInput(FullName(), p => p.Add(x => x.LabelSize, NhswLabelSize.ExtraLarge));

        Assert.Equal("nhsw-label nhsw-label--xl", input.Find("label").ClassName);
    }

    [Fact]
    public void Extra_attributes_and_classes_reach_the_input()
    {
        var input = RenderInput(FullName(), p => p
            .AddUnmatched("class", "app-extra")
            .Add(x => x.InputMode, "numeric")
            .AddUnmatched("data-testid", "name-input"));

        var element = input.Find("input");
        Assert.Equal("nhsw-input app-extra", element.ClassName);
        Assert.Equal("numeric", element.GetAttribute("inputmode"));
        Assert.Equal("name-input", element.GetAttribute("data-testid"));
    }

    [Fact]
    public void Name_defaults_to_the_id_but_can_be_changed()
    {
        var input = RenderInput(FullName(), p => p.Add(x => x.Name, "applicant-name"));

        Assert.Equal("applicant-name", input.Find("input").GetAttribute("name"));
    }

    [Fact]
    public void Needs_a_field()
    {
        Assert.Throws<InvalidOperationException>(() => Render<NhswTextInput>());
    }

    [Theory]
    [InlineData(NhswLabelSize.Small, "nhsw-label nhsw-label--s")]
    [InlineData(NhswLabelSize.Medium, "nhsw-label nhsw-label--m")]
    [InlineData(NhswLabelSize.Large, "nhsw-label nhsw-label--l")]
    public void Every_label_size_has_its_own_class(NhswLabelSize size, string expectedClass)
    {
        var input = RenderInput(FullName(), p => p.Add(x => x.LabelSize, size));

        Assert.Equal(expectedClass, input.Find("label").ClassName);
    }
}
