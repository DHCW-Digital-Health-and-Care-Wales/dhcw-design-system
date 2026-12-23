using Bunit;
using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;

namespace DHCW.DesignSystem.Blazor.Tests;

public class FilterTests : BunitContext
{
    private readonly SelectField _status = new("status", "Status", [new("", "Any"), new("final", "Final"), new("draft", "Draft")]) { Value = "" };
    private readonly CheckboxesField _test = new("test", "Test", [new("ecg", "ECG"), new("blood", "Blood")]);

    public FilterTests()
    {
        JSInterop.Mode = JSRuntimeMode.Loose;
        Services.GetRequiredService<NavigationManager>().NavigateTo("results/list?status=final&page=2#top");
    }

    private IRenderedComponent<NhswFilter> Draw(
        Action<ComponentParameterCollectionBuilder<NhswFilter>>? more = null, IReadOnlyList<NhswFilterGroup>? groups = null) =>
        Render<NhswFilter>(p =>
        {
            p.Add(x => x.Id, "filter").Add(x => x.Groups, groups ?? [new(_status), new(_test)]);
            more?.Invoke(p);
        });

    [Fact]
    public void Links_and_the_form_stay_on_the_page_and_come_back_to_the_filter()
    {
        var filter = Draw(p => p.Add(x => x.Applied, [new("Final", "?test=ecg")]));

        Assert.Equal("./results/list?test=ecg#filter", filter.Find(".nhsw-filter__chip").GetAttribute("href"));
        Assert.Equal("./results/list#filter", filter.Find(".nhsw-filter__clear").GetAttribute("href"));
        Assert.Equal("./results/list?status=final&page=2#filter", filter.Find("form").GetAttribute("action"));
    }

    [Fact]
    public void Closing_without_applying_puts_the_answers_back()
    {
        _test.Value = ["ecg"];
        var filter = Draw();
        filter.Find("select").Change("draft");
        filter.Find("#test-2").Change(true);

        filter.InvokeAsync(filter.Instance.PutBackFields);

        Assert.Equal("", _status.Value);
        Assert.Equal(["ecg"], _test.Value!);
        Assert.False(filter.Find("#test-2").HasAttribute("checked"));
    }

    [Fact]
    public void After_applying_closing_keeps_the_new_answers()
    {
        var applied = 0;
        var filter = Draw(p => p.Add(x => x.OnApply, () => applied++));
        filter.Find("select").Change("draft");

        filter.Find("form").Submit();
        filter.InvokeAsync(filter.Instance.PutBackFields);

        Assert.Equal(1, applied);
        Assert.Equal("draft", _status.Value);
    }

    [Fact]
    public void Moves_focus_to_the_button_only_after_the_filters_change()
    {
        var module = JSInterop.SetupModule("./_content/DHCW.DesignSystem.Blazor/nhsw-blazor.js");
        module.Mode = JSRuntimeMode.Loose;
        var filter = Draw(p => p.Add(x => x.Applied, [new("Final", "?")]));
        Assert.DoesNotContain(module.Invocations, i => i.Identifier == "focusFilterToggle");

        filter.Render(p => p.Add(x => x.Applied, [new("Final", "?")]));
        Assert.DoesNotContain(module.Invocations, i => i.Identifier == "focusFilterToggle");

        filter.Render(p => p.Add(x => x.Applied, []));
        Assert.Single(module.Invocations, i => i.Identifier == "focusFilterToggle");
        Assert.Equal(2, module.Invocations.Count(i => i.Identifier == "start"));
    }

    [Fact]
    public void Stays_open_when_applying_finds_an_error()
    {
        var module = JSInterop.SetupModule("./_content/DHCW.DesignSystem.Blazor/nhsw-blazor.js");
        module.Mode = JSRuntimeMode.Loose;
        var filter = Draw(p => p.Add(x => x.OnApply, () => _status.SetError("Select a different status")));

        filter.Find("form").Submit();
        Assert.Single(module.Invocations, i => i.Identifier == "start");

        _status.ClearError();
        var second = Draw(p => p.Add(x => x.OnApply, () => { }));
        second.Find("form").Submit();
        Assert.Contains(module.Invocations, i => i.Identifier == "focusFilterToggle");
    }

    [Fact]
    public void Groups_go_across_the_columns_in_turn_and_fit_into_fewer()
    {
        NhswFilterGroup Group(string id, int? column = null) => new(new TextField(id, id)) { Column = column };
        NhswFilterGroup[] groups = [Group("a"), Group("b"), Group("c"), Group("d"), Group("e", column: 3)];

        string[] Columns(int most) => Draw(p => p.Add(x => x.MaxColumns, most), groups)
            .FindAll(".nhsw-filter__column").Select(c => string.Concat(c.QuerySelectorAll("input").Select(i => i.Id))).ToArray();

        Assert.Equal(["ad", "b", "ce"], Columns(3));
        Assert.Equal(["acde", "b"], Columns(2));
        Assert.Equal(["abcde"], Columns(1));
        Assert.Throws<InvalidOperationException>(() => Columns(4));
    }

    [Fact]
    public void A_date_range_is_one_group_with_its_own_question()
    {
        var (from, to) = (new DateField("from", "From") { AutoComplete = DateAutoComplete.Off }, new DateField("to", "To"));

        var filter = Draw(groups: [new(from, to) { Legend = "Date range" }]);

        Assert.Equal(["Date range", "From", "To"], filter.FindAll("legend").Select(l => l.TextContent));
        Assert.All(filter.FindAll("legend"), l => Assert.Equal("nhsw-fieldset__legend nhsw-label", l.ClassName));
    }

    [Fact]
    public void The_wording_can_be_changed()
    {
        var filter = Draw(p => p.Add(x => x.Applied, [new("A", "?"), new("B", "?")]).Add(x => x.CountText, n => $"count {n}")
            .Add(x => x.RemoveText, "minus {filter}").Add(x => x.ToggleText, "Toggle"));

        Assert.Contains("Toggle, count 2", filter.Find("button").TextContent);
        Assert.Equal(["minus A", "minus B"], filter.FindAll(".nhsw-filter__chip .nhsw-visually-hidden").Select(e => e.TextContent));
    }

    [Fact]
    public void The_wording_of_the_fields_can_be_changed()
    {
        var from = new DateField("from", "From");
        from.SetError("Wrong");
        var needed = new CheckboxesField("needed", "Needed", [new("a", "A"), new("none", "None") { IsExclusive = true }]);

        var filter = Draw(p => p.Add(x => x.ErrorPrefix, "Prefix"), groups:
        [
            new(from, new DateField("to", "To"))
            {
                Legend = "Dates",
                Parameters = new Dictionary<string, object> { ["DayLabel"] = "D", ["MonthLabel"] = "M", ["YearLabel"] = "Y" },
            },
            new(needed) { Parameters = new Dictionary<string, object> { ["DividerText"] = "divider", ["Small"] = false } },
        ]);

        Assert.Equal(["D", "M", "Y", "D", "M", "Y"], filter.FindAll(".nhsw-date-input__label").Select(l => l.TextContent));
        Assert.Equal("Prefix: Wrong", filter.Find("#from-error").TextContent);
        Assert.Equal("divider", filter.Find(".nhsw-checkboxes__divider").TextContent);
        Assert.Empty(filter.FindAll(".nhsw-checkboxes--small"));
    }

    [Fact]
    public void Checkboxes_are_small_unless_the_group_says_otherwise()
    {
        Assert.Single(Draw(groups: [new(_test)]).FindAll(".nhsw-checkboxes--small"));
        Assert.Empty(Draw(groups: [new(_test) { Small = false }]).FindAll(".nhsw-checkboxes--small"));
    }
}
