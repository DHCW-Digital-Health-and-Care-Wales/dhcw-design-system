using Bunit;
using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;

namespace DHCW.DesignSystem.Blazor.Tests;

/// <summary>Navigation and page components, beyond what the comparison with the design system covers.</summary>
public class PageComponentTests : BunitContext
{
    public PageComponentTests() => JSInterop.Mode = JSRuntimeMode.Loose;

    [Theory]
    [InlineData("?page=2", "./javascript:list?page=2")]
    [InlineData("/other", "/other")]
    public void Pagination_can_use_just_a_query(string href, string expected)
    {
        // An address with a colon must stay an address on this site.
        Services.GetRequiredService<NavigationManager>().NavigateTo("javascript:list?page=1&sort=name#x".Insert(0, "http://localhost/"));

        var pages = Render<NhswPagination>(p => p.Add(x => x.Pages, [new(2, href)]));

        Assert.Equal(expected, pages.Find("a").GetAttribute("href"));
    }

    [Fact]
    public void The_header_only_shows_a_search_box_that_does_something()
    {
        Assert.Empty(Render<NhswHeader>(p => p.Add(x => x.ServiceName, "Service")).FindAll("form"));

        var searched = "";
        var header = Render<NhswHeader>(p => p.Add(x => x.ServiceName, "Service").Add(x => x.OnSearch, text => searched = text));
        header.Find("input").Input("blood test");
        header.Find("form").Submit();
        Assert.Equal("blood test", searched);

        header = Render<NhswHeader>(p => p.Add(x => x.ServiceName, "Service").Add(x => x.SearchHref, "/search"));
        Assert.Equal(("/search", "q"), (header.Find("form").GetAttribute("action"), header.Find("input").GetAttribute("name")));
    }

    [Fact]
    public void The_header_has_no_log_out_link_without_an_address()
    {
        var header = Render<NhswHeader>(p => p.Add(x => x.ServiceName, "Service").Add(x => x.UserName, "Jane Doe"));

        Assert.Equal("Jane Doe", header.Find(".nhsw-site-header__user-name").TextContent);
        Assert.Empty(header.FindAll(".nhsw-site-header__logout"));
    }

    [Fact]
    public void Changing_which_link_is_current_does_not_redraw_the_navigation()
    {
        var module = JSInterop.SetupModule("./_content/DHCW.DesignSystem.Blazor/nhsw-blazor.js");
        module.Mode = JSRuntimeMode.Loose;
        int Starts() => module.Invocations.Count(i => i.Identifier == "start");
        var nav = Render<NhswSiteNavigation>(p => p.Add(x => x.Items, [new("A", "/a") { IsCurrent = true }, new("B", "/b")]));
        Assert.Equal(1, Starts());

        nav.Render(p => p.Add(x => x.Items, [new("A", "/a"), new("B", "/b") { IsCurrent = true }]));
        Assert.Equal("B", nav.Find("[aria-current=page]").TextContent);
        Assert.Equal(1, Starts());

        nav.Render(p => p.Add(x => x.Items, [new("A", "/a"), new("C", "/c")]));
        Assert.Equal(2, Starts());
    }

    [Fact]
    public void A_disabled_dashboard_link_cannot_be_followed()
    {
        var dashboard = Render<NhswDashboard>(p => p.Add(x => x.ServiceName, "Service")
            .Add(x => x.Navigation, [new(new NhswDashboardLink("Off", "/off") { IsDisabled = true })]));

        var link = dashboard.Find(".nhsw-dashboard__nav-link");
        Assert.False(link.HasAttribute("href"));
        Assert.Equal("true", link.GetAttribute("aria-disabled"));
        Assert.Contains("© Digital Health and Care Wales", dashboard.Find("footer").TextContent);
    }

    [Fact]
    public void A_disabled_link_button_cannot_be_followed()
    {
        var button = Render<NhswButton>(p => p.Add(x => x.Text, "Start").Add(x => x.Href, "/start").Add(x => x.Disabled, true));

        Assert.False(button.Find("a").HasAttribute("href"));
        Assert.Equal("true", button.Find("a").GetAttribute("aria-disabled"));
    }

    [Fact]
    public void The_variants_on_the_design_system_site_have_their_own_options()
    {
        Assert.Equal("nhsw-card nhsw-card--top-task",
            Render<NhswCard>(p => p.Add(x => x.Title, "Order").Add(x => x.Href, "/order").Add(x => x.Style, NhswCardStyle.TopTask)).Find("div").ClassName);
        Assert.Equal("nhsw-panel nhsw-panel--small",
            Render<NhswPanel>(p => p.Add(x => x.Title, "Sent").Add(x => x.Small, true)).Find("div").ClassName);
        Assert.Equal("nhsw-label nhsw-label--regular",
            Render<NhswLabel>(p => p.Add(x => x.Text, "Region").Add(x => x.Size, NhswLabelSize.Regular)).Find("label").ClassName);

        var header = Render<NhswHeader>(p => p.Add(x => x.ServiceName, "Service").Add(x => x.Light, true).Add(x => x.FullWidth, true));
        Assert.Equal("nhsw-site-header nhsw-site-header--light", header.Find("header").ClassName);
        Assert.Equal("nhsw-site-header__container nhsw-site-header__container--fluid", header.Find("header > div").ClassName);
    }

    [Fact]
    public void Headings_and_summaries_can_be_markup()
    {
        RenderFragment markup = b => b.AddMarkupContent(0, "<em>Read</em> this");

        Assert.Equal("<em>Read</em> this",
            Render<NhswDetails>(p => p.Add(x => x.SummaryContent, markup)).Find(".nhsw-details__summary-text").InnerHtml);
        Assert.Equal("<span class=\"nhsw-visually-hidden\">Important: </span><em>Read</em> this",
            Render<NhswWarningCallout>(p => p.Add(x => x.Heading, "Read this").Add(x => x.HeadingContent, markup))
                .Find(".nhsw-warning-callout__heading-text").InnerHtml);

        var name = new TextField("name", "Name");
        name.Require("Enter your name");
        name.Validate();
        Assert.Equal("<em>Read</em> this",
            Render<NhswErrorSummary>(p => p.Add(x => x.Fields, [name]).Add(x => x.DescriptionContent, markup)).Find("p.nhsw-body").InnerHtml);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(7)]
    public void A_heading_level_must_exist(int level)
    {
        Assert.Throws<InvalidOperationException>(() => Render<NhswCard>(p => p.Add(x => x.Title, "Card").Add(x => x.HeadingLevel, level)));
    }

    [Fact]
    public async Task The_timeout_warning_tells_the_app_when_it_is_dismissed()
    {
        var dismissed = false;
        var timeout = Render<NhswTimeout>(p => p.Add(x => x.Title, "Soon").Add(x => x.CountdownSeconds, 60)
            .Add(x => x.CountdownText, "1 minute").Add(x => x.OnDismiss, () => dismissed = true));

        await timeout.Find("button").ClickAsync(new());

        Assert.True(dismissed);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(6)]
    public void The_highest_and_lowest_heading_levels_are_allowed(int level)
    {
        var card = Render<NhswCard>(p => p.Add(x => x.Title, "Card").Add(x => x.HeadingLevel, level));

        Assert.Equal("Card", card.Find($"h{level}").TextContent.Trim());
    }

    [Theory]
    [InlineData(NhswContainerWidth.Page, "nhsw-phase-banner__container nhsw-phase-banner__container--width")]
    [InlineData(NhswContainerWidth.Wide, "nhsw-phase-banner__container nhsw-phase-banner__container--wide")]
    public void Container_width_adds_the_design_system_width_class(NhswContainerWidth width, string expectedClass)
    {
        var banner = Render<NhswPhaseBanner>(p => p.Add(x => x.Text, "This is a new service").Add(x => x.Width, width));

        Assert.Equal(expectedClass, banner.Find(".nhsw-phase-banner__container").ClassName);
    }
}
