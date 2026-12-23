using Bunit;
using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;
using Microsoft.AspNetCore.Components.Forms;

namespace DHCW.DesignSystem.Blazor.Tests;

/// <summary>The textarea, file upload, autocomplete and date picker, and NhswField, which picks the right one.</summary>
public class FieldComponentTests : BunitContext
{
    public FieldComponentTests() => JSInterop.Mode = JSRuntimeMode.Loose;

    public static TheoryData<IFormField, Type> EveryKindOfField => new()
    {
        { new TextField("f", "Field"), typeof(NhswTextInput) },
        { new TextAreaField("f", "Field"), typeof(NhswTextArea) },
        { new SelectField("f", "Field", [new("a", "A")]), typeof(NhswSelect) },
        { new RadiosField("f", "Field", [new("a", "A")]), typeof(NhswRadios) },
        { new CheckboxesField("f", "Field", [new("a", "A")]), typeof(NhswCheckboxes) },
        { new DateField("f", "Field"), typeof(NhswDateInput) },
        { new DatePickerField("f", "Field"), typeof(NhswDatePicker) },
        { new AutocompleteField("f", "Field", [new("a", "A")]), typeof(NhswAutocomplete) },
        { new FileUploadField("f", "Field"), typeof(NhswFileUpload) },
    };

    [Theory]
    [MemberData(nameof(EveryKindOfField))]
    public void NhswField_draws_each_field_with_its_own_component(IFormField field, Type component)
    {
        var drawn = Render<NhswField>(p => p.Add(x => x.Field, field));

        var child = drawn.FindComponents<Microsoft.AspNetCore.Components.IComponent>()
            .Select(c => c.Instance.GetType()).First(t => t != typeof(NhswField));
        Assert.Equal(component, child);
    }

    [Theory]
    [MemberData(nameof(EveryKindOfField))]
    public void Every_field_shows_its_error_and_passes_on_the_prefix(IFormField field, Type component)
    {
        field.SetError("Something is wrong");

        var drawn = Render<NhswField>(p => p.Add(x => x.Field, field).AddUnmatched("ErrorPrefix", "Prefix"));

        Assert.Equal("Prefix: Something is wrong", drawn.Find("#f-error").TextContent);
        Assert.NotNull(drawn.Find(".nhsw-form-group--error"));
        Assert.NotNull(component);
    }

    [Fact]
    public void Typing_in_a_textarea_updates_the_field()
    {
        var field = new TextAreaField("reason", "Reason");
        var area = Render<NhswTextArea>(p => p.Add(x => x.Field, field).Add(x => x.Size, NhswTextAreaSize.Large).Add(x => x.Resizable, false));

        area.Find("textarea").Input("Because");

        Assert.Equal("Because", field.Value);
        Assert.Equal("nhsw-textarea nhsw-textarea--large nhsw-textarea--fixed", area.Find("textarea").ClassName);
    }

    [Fact]
    public void A_character_count_needs_a_limit()
    {
        var error = Assert.Throws<InvalidOperationException>(() => Render<NhswTextArea>(p => p
            .Add(x => x.Field, new TextAreaField("reason", "Reason")).Add(x => x.ShowCharacterCount, true)));

        Assert.Contains(nameof(MaxLengthRule), error.Message);
    }

    [Fact]
    public void A_character_count_is_read_after_the_hint_and_error()
    {
        var field = new TextField("name", "Name") { Hint = "Hint" };
        field.AddRule(new MaxLengthRule(20, "Too long"));
        field.SetError("Wrong");

        var input = Render<NhswTextInput>(p => p.Add(x => x.Field, field).Add(x => x.ShowCharacterCount, true)
            .Add(x => x.CharacterCountText, "20 left"));

        Assert.Equal("name-hint name-error name-count", input.Find("input").GetAttribute("aria-describedby"));
        Assert.Equal("20 left", input.Find("#name-count").TextContent);
    }

    [Fact]
    public void Choosing_files_updates_the_field_and_shows_the_name()
    {
        var field = new FileUploadField("photo", "Photo") { AllowMultiple = true };
        field.AddRule(new FileTypeRule("Must be a PNG", ".png", ".jpg"));
        IReadOnlyList<IBrowserFile>? chosen = null;
        var upload = Render<NhswFileUpload>(p => p.Add(x => x.Field, field).Add(x => x.OnFilesChosen, files => chosen = files));
        Assert.Equal(".png,.jpg", upload.Find("input").GetAttribute("accept"));

        upload.FindComponent<InputFile>().UploadFiles(
            InputFileContent.CreateFromText("12345", "a.png", contentType: "image/png"), InputFileContent.CreateFromText("1", "b.png"));

        Assert.Equal(["a.png", "b.png"], field.Value!.Select(f => f.Name));
        Assert.Equal((5, "image/png"), (field.Value![0].Size, field.Value[0].ContentType));
        Assert.Equal(2, chosen!.Count);
        Assert.Equal("a.png", upload.Find(".nhsw-file-upload__status--filled").TextContent);
        Assert.Contains("nhsw-file-upload--has-file", upload.Find(".nhsw-file-upload").ClassList);
    }

    [Fact]
    public async Task Autocomplete_only_accepts_items_it_offered()
    {
        var field = new AutocompleteField("place", "Place", [new("cdf", "Cardiff"), new("swa", "Swansea")]);
        var auto = Render<NhswAutocomplete>(p => p.Add(x => x.Field, field));

        await auto.InvokeAsync(() => auto.Instance.ChooseFromBrowserAsync("made-up", "Cardiff"));
        Assert.Null(field.Value);

        // The text comes from the list, not from the browser.
        await auto.InvokeAsync(() => auto.Instance.ChooseFromBrowserAsync("swa", "<b>Something else</b>"));
        Assert.Equal(("swa", "Swansea"), (field.Value, field.Text));
        Assert.Equal("Swansea", auto.Find("input").GetAttribute("value"));
    }

    [Fact]
    public async Task Autocomplete_only_accepts_items_your_search_returned()
    {
#if NET9_0_OR_GREATER
        SetRendererInfo(new("Server", isInteractive: true));
#endif
        var field = new AutocompleteField("school", "School");
        var auto = Render<NhswAutocomplete>(p => p.Add(x => x.Field, field)
            .Add(x => x.Search, query => Task.FromResult<IReadOnlyList<AutocompleteOption>>([new("1", $"{query} Primary")])));
        Assert.NotNull(auto.Find("[data-source]"));

        await auto.InvokeAsync(() => auto.Instance.ChooseFromBrowserAsync("1", "Early"));
        Assert.Null(field.Value);

        await auto.InvokeAsync(() => auto.Instance.SearchFromBrowserAsync("Abergele"));
        await auto.InvokeAsync(() => auto.Instance.ChooseFromBrowserAsync("1", "Changed"));
        Assert.Equal(("1", "Abergele Primary"), (field.Value, field.Text));
    }

    [Fact]
    public void Autocomplete_starts_its_script_once_after_naming_your_search()
    {
#if NET9_0_OR_GREATER
        SetRendererInfo(new("Server", isInteractive: true));
#endif
        var module = Scripts();

        var auto = Render<NhswAutocomplete>(p => p.Add(x => x.Field, new AutocompleteField("school", "School"))
            .Add(x => x.Search, _ => Task.FromResult<IReadOnlyList<AutocompleteOption>>([])));
        auto.Render();

        var start = Assert.Single(module.Invocations, i => i.Identifier == "start");
        Assert.Equal(start.Arguments[0], auto.Find(".nhsw-autocomplete").GetAttribute("data-source"));
    }

    [Fact]
    public void Autocomplete_options_cannot_add_html_to_the_page()
    {
        var field = new AutocompleteField("place", "Place", [new("x", "</script><img src=x onerror=alert(1)>")]);

        var auto = Render<NhswAutocomplete>(p => p.Add(x => x.Field, field));

        Assert.Empty(auto.FindAll("img"));
        Assert.Contains("\\u003C/script\\u003E", auto.Find("script").InnerHtml);
    }

    [Fact]
    public void Autocomplete_needs_somewhere_to_get_items()
    {
        Assert.Throws<InvalidOperationException>(() => Render<NhswAutocomplete>(p => p.Add(x => x.Field, new AutocompleteField("a", "A"))));
    }

    [Fact]
    public async Task A_date_from_the_calendar_updates_the_field_and_the_form()
    {
        var field = new DatePickerField("date", "Date");
        DateOnly? bound = null;
        var picker = Render<NhswDatePicker>(p => p.Add(x => x.Field, field).Add(x => x.Value, bound).Add(x => x.ValueChanged, v => bound = v));

        await picker.InvokeAsync(() => picker.Instance.TextChangedAsync("27-Jun-2025"));
        Assert.Equal(new DateOnly(2025, 6, 27), bound);

        var separate = new DatePickerField("date", "Date") { HasSeparateBoxes = true };
        picker = Render<NhswDatePicker>(p => p.Add(x => x.Field, separate));
        await picker.InvokeAsync(() => picker.Instance.PartsChangedAsync("27", "6", "2025"));
        Assert.Equal(new DateOnly(2025, 6, 27), separate.Value);

        separate.IsDisabled = true;
        await picker.InvokeAsync(() => picker.Instance.PartsChangedAsync("1", "1", "2020"));
        Assert.Equal(new DateOnly(2025, 6, 27), separate.Value);
    }

    [Theory]
    [InlineData(false, "date")]
    [InlineData(true, "date-day")]
    public void The_error_summary_links_to_the_date_pickers_first_box(bool separate, string target)
    {
        var field = new DatePickerField("date", "Date") { HasSeparateBoxes = separate };
        field.SetError("Enter a date");

        var summary = Render<NhswErrorSummary>(p => p.Add(x => x.Fields, [field]));

        Assert.Equal($"./#{target}", summary.Find("a").GetAttribute("href"));
    }

    // The browser doesn't let users change these, so a change can only come from a page that's been tampered with.
    [Theory]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task Fields_that_cannot_be_changed_ignore_changes(bool disabled, bool readOnly)
    {
        var text = new TextField("text", "Text") { Value = "before", IsDisabled = disabled, IsReadOnly = readOnly };
        var area = new TextAreaField("area", "Area") { Value = "before", IsDisabled = disabled, IsReadOnly = readOnly };
        var date = new DateField("date", "Date") { Value = new(2026, 1, 2), IsDisabled = disabled, IsReadOnly = readOnly };
        var picker = new DatePickerField("picker", "Picker") { Value = new(2026, 1, 2), IsDisabled = disabled, IsReadOnly = readOnly };
        var place = new AutocompleteField("place", "Place", [new("cdf", "Cardiff"), new("swa", "Swansea")])
        {
            Value = "cdf", IsDisabled = disabled, IsReadOnly = readOnly,
        };

        Render<NhswTextInput>(p => p.Add(x => x.Field, text)).Find("input").Input("after");
        Render<NhswTextArea>(p => p.Add(x => x.Field, area)).Find("textarea").Input("after");
        Render<NhswDateInput>(p => p.Add(x => x.Field, date)).Find("#date-day").Input("9");
        var drawnPicker = Render<NhswDatePicker>(p => p.Add(x => x.Field, picker));
        await drawnPicker.InvokeAsync(() => drawnPicker.Instance.TextChangedAsync("9-Jan-2026"));
        var drawnPlace = Render<NhswAutocomplete>(p => p.Add(x => x.Field, place));
        drawnPlace.Find("input").Input("Swansea");
        await drawnPlace.InvokeAsync(() => drawnPlace.Instance.ChooseFromBrowserAsync("swa", "Swansea"));

        Assert.Equal(("before", "before"), (text.Value, area.Value));
        Assert.Equal((new DateOnly(2026, 1, 2), new DateOnly(2026, 1, 2)), (date.Value!.Value, picker.Value!.Value));
        Assert.Equal(("cdf", "Cardiff"), (place.Value, place.Text));
    }

    [Fact]
    public void The_error_summary_links_to_the_first_option_that_can_be_focused()
    {
        FieldOption[] options = [new("a", "A") { IsDisabled = true }, new("b", "B"), new("c", "C")];

        Assert.Equal("radio-2", NhswFieldTargets.FocusTargetId(new RadiosField("radio", "Radio", options)));
        Assert.Equal("box-2", NhswFieldTargets.FocusTargetId(new CheckboxesField("box", "Box", options)));

        FieldOption[] allDisabled = [new("a", "A") { IsDisabled = true }];
        Assert.Equal("radio-1", NhswFieldTargets.FocusTargetId(new RadiosField("radio", "Radio", allDisabled)));
    }

    // The design system's scripts read their options and settings once, when they start. bUnit gives an
    // element a new reference each time it's drawn afresh, so "start" runs again only when that happens.
    private BunitJSModuleInterop Scripts()
    {
        var module = JSInterop.SetupModule("./_content/DHCW.DesignSystem.Blazor/nhsw-blazor.js");
        module.Mode = JSRuntimeMode.Loose;
        return module;
    }

    private static int Starts(BunitJSModuleInterop module) => module.Invocations.Count(i => i.Identifier == "start");

    [Fact]
    public void Autocomplete_starts_again_when_what_it_offers_changes()
    {
        var module = Scripts();
        AutocompleteField Ward(params string[] names) => new("ward", "Ward", names.Select(n => new AutocompleteOption(n, n)));
        var auto = Render<NhswAutocomplete>(p => p.Add(x => x.Field, Ward("Red", "Blue")));

        // The same items again, as when a page makes its fields each time it's drawn: the user keeps their place.
        auto.Render(p => p.Add(x => x.Field, Ward("Red", "Blue")));
        Assert.Equal(1, Starts(module));

        auto.Render(p => p.Add(x => x.Field, Ward("Green")));
        Assert.Equal(2, Starts(module));
        Assert.Contains("Green", auto.Find("script").InnerHtml);

        auto.Render(p => p.Add(x => x.MinLength, 3));
        Assert.Equal(3, Starts(module));
    }

    [Fact]
    public void Autocomplete_starts_again_when_its_address_changes()
    {
        var module = Scripts();
        var field = new AutocompleteField("ward", "Ward");
        var auto = Render<NhswAutocomplete>(p => p.Add(x => x.Field, field).Add(x => x.SourceUrl, "/wards?hospital=1"));

        auto.Render(p => p.Add(x => x.SourceUrl, "/wards?hospital=2"));

        Assert.Equal(2, Starts(module));
    }

    [Fact]
    public void The_date_picker_starts_again_when_its_boxes_or_label_change()
    {
        var module = Scripts();
        var picker = Render<NhswDatePicker>(p => p.Add(x => x.Field, new DatePickerField("date", "Date")));

        // The first values go with "start". Sent after it, they could wipe out what the user had just typed.
        Assert.DoesNotContain(module.Invocations, i => i.Identifier == "updateDatePicker");

        picker.Render(p => p.Add(x => x.Field, new DatePickerField("date", "Date")));
        Assert.Contains(module.Invocations, i => i.Identifier == "updateDatePicker");
        Assert.Equal(1, Starts(module));

        picker.Render(p => p.Add(x => x.Field, new DatePickerField("date", "Another date")));
        Assert.Equal(2, Starts(module));

        // The boxes are new, so they need what's in the field even though the app hasn't changed it.
        var separate = new DatePickerField("date", "Another date") { HasSeparateBoxes = true };
        separate.SetParts("31", "", "2026");
        picker.Render(p => p.Add(x => x.Field, separate));
        picker.Render(p => p.Add(x => x.Name, "other"));
        Assert.Equal(4, Starts(module));
        var last = module.Invocations.Last(i => i.Identifier == "start").Arguments[3]!;
        Assert.Equal((true, "31"), (last.GetType().GetProperty("SetValue")!.GetValue(last), last.GetType().GetProperty("Day")!.GetValue(last)));
    }

    [Fact]
    public void A_character_count_starts_again_when_its_limit_changes()
    {
        var module = Scripts();
        TextAreaField Reason(int most)
        {
            var field = new TextAreaField("reason", "Reason");
            field.AddRule(new MaxLengthRule(most, "Too long"));
            return field;
        }
        var area = Render<NhswTextArea>(p => p.Add(x => x.Field, Reason(50)).Add(x => x.ShowCharacterCount, true));

        area.Render(p => p.Add(x => x.Field, Reason(50)));
        Assert.Equal(1, Starts(module));

        area.Render(p => p.Add(x => x.Field, Reason(200)));
        Assert.Equal(2, Starts(module));
    }

    [Fact]
    public void A_character_count_stops_when_switched_off_and_starts_when_switched_on_again()
    {
        var module = Scripts();
        var field = new TextField("name", "Name");
        field.AddRule(new MaxLengthRule(20, "Too long"));
        var input = Render<NhswTextInput>(p => p.Add(x => x.Field, field).Add(x => x.ShowCharacterCount, true));

        input.Render(p => p.Add(x => x.ShowCharacterCount, false));
        Assert.Single(module.Invocations, i => i.Identifier == "stop");
        Assert.False(input.Find("input").HasAttribute("maxlength"));

        input.Render(p => p.Add(x => x.ShowCharacterCount, true));
        Assert.Equal(2, Starts(module));
    }

    [Fact]
    public void Clearing_a_file_upload_gives_the_browser_a_new_input()
    {
        var field = new FileUploadField("photo", "Photo");
        IReadOnlyList<ChosenFile>? bound = null;
        var upload = Render<NhswFileUpload>(p => p.Add(x => x.Field, field).Add(x => x.Value, bound).Add(x => x.ValueChanged, v => bound = v));
        var before = upload.FindComponent<InputFile>().Instance;
        void Choose() => upload.FindComponent<InputFile>().UploadFiles(InputFileContent.CreateFromText("1", "a.png"));

        Choose();
        upload.Render(p => p.Add(x => x.Value, bound));
        Assert.Same(before, upload.FindComponent<InputFile>().Instance);

        // The browser's input still has the file, so choosing it again wouldn't raise an event.
        upload.Render(p => p.Add(x => x.Value, null));
        Assert.NotSame(before, upload.FindComponent<InputFile>().Instance);
        Assert.Equal("No file chosen", upload.Find(".nhsw-file-upload__status").TextContent);

        Choose();
        Assert.Equal("a.png", Assert.Single(field.Value!).Name);
    }

    [Fact]
    public void A_file_uploads_status_is_right_even_if_the_design_systems_script_changed_it()
    {
        // Tabs and expanders start the scripts on everything in them, and the file upload's puts the name in itself.
        var field = new FileUploadField("photo", "Photo");
        var upload = Render<NhswFileUpload>(p => p.Add(x => x.Field, field));
        upload.Find(".nhsw-file-upload__status").TextContent = "a.png";

        upload.FindComponent<InputFile>().UploadFiles(InputFileContent.CreateFromText("1", "a.png"));
        Assert.Equal("a.png", upload.Find(".nhsw-file-upload__status").TextContent);

        field.Value = null;
        upload.Render();
        Assert.Equal("No file chosen", upload.Find(".nhsw-file-upload__status").TextContent);
    }
}
