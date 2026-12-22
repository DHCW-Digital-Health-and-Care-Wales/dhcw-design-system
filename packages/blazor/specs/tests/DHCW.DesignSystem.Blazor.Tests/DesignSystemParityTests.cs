using System.Text.Json.Nodes;
using AngleSharp.Dom;
using AngleSharp.Html.Parser;
using Bunit;

namespace DHCW.DesignSystem.Blazor.Tests;

/// <summary>
/// Draws every one of the design system's own examples with the Blazor components, and checks the HTML is the
/// same as the Nunjucks macros make. If this fails after the design system changes, change the component to match.
/// </summary>
public class DesignSystemParityTests : BunitContext
{
    public DesignSystemParityTests() => JSInterop.Mode = JSRuntimeMode.Loose;

    public static IEnumerable<object[]> ExampleNames =>
        DesignSystemExample.All.Select(e => new object[] { e.Component, e.Name });

    [Theory]
    [MemberData(nameof(ExampleNames))]
    public void Matches_the_design_system(string component, string name)
    {
        var example = DesignSystemExample.All.Single(e => e.Component == component && e.Name == name);

        var expected = Parse(example.Html);
        var actual = Parse(Render(example.ToBlazor()).Markup);
        AllowForKnownDifferences(expected, actual, example);

        actual.ChildNodes.MarkupMatches(expected.ChildNodes);
    }

    [Fact]
    public void Covers_every_component_that_has_a_template()
    {
        // The number in packages/web/src/components with a macro and examples. Goes up when the design system adds one.
        Assert.Equal(44, DesignSystemExample.All.Select(e => e.Component).Distinct().Count());
    }

    private static IElement Parse(string html) => new HtmlParser().ParseDocument(html).Body!;

    // Each of these is deliberate. Everything else must be the same.
    private static void AllowForKnownDifferences(IElement expected, IElement actual, DesignSystemExample example)
    {
        // Links and forms that stay on the page include its address. Otherwise, in a Blazor app, "#main" goes to
        // the home page. The skip link also opts out of Blazor's own link handling, which doesn't move focus.
        foreach (var attribute in new[] { "href", "action" })
        {
            foreach (var element in actual.QuerySelectorAll($"[{attribute}^='./']"))
            {
                element.SetAttribute(attribute, element.GetAttribute(attribute)!["./".Length..]);
            }
        }

        Remove(actual, ".nhsw-skip-link", "data-enhance-nav");

        // Follow-up questions are hidden until they're needed. The macro leaves that to the script.
        Remove(actual, "input[data-aria-controls]", "aria-controls");
        foreach (var followUp in actual.QuerySelectorAll("[id^='conditional-']"))
        {
            followUp.ClassList.Remove("nhsw-radios__conditional--hidden", "nhsw-checkboxes__conditional--hidden");
        }

        // Blazor says which option is chosen on the select. An option without a value gets an empty one.
        Remove(actual, "select", "value");
        Remove(actual, "option", "selected");
        Remove(actual, "option[value='']", "value");
        Remove(expected, "option[value='']", "value");
        Remove(expected, "option", "selected");

        // A tab inside a form mustn't send it.
        Remove(actual, ".nhsw-tabs__tab", "type");

        // The error summary moves focus itself, so the design system's script mustn't do it too.
        Remove(expected, ".nhsw-error-summary", "data-module");

        // A search is handled by Blazor instead of being stopped.
        Remove(expected, ".nhsw-site-header__search", "onsubmit");

        // The autocomplete's script adds the instructions to the description. Blazor includes them from the start.
        foreach (var input in actual.QuerySelectorAll(".nhsw-autocomplete__input"))
        {
            var others = input.GetAttribute("aria-describedby")!.Split(' ').Where(id => !id.EndsWith("-instructions")).ToList();
            if (others.Count > 0)
            {
                input.SetAttribute("aria-describedby", string.Join(' ', others));
            }
            else
            {
                input.RemoveAttribute("aria-describedby");
            }
        }

        // The same data, whatever the spacing.
        foreach (var options in expected.QuerySelectorAll("script").Concat(actual.QuerySelectorAll("script")))
        {
            options.TextContent = JsonNode.Parse(options.TextContent)!.ToJsonString();
        }

        // In Blazor a card's picture is always the app's own.
        if (example is { Component: "card", Name: "icon" })
        {
            expected.QuerySelector(".nhsw-card__icon")!.InnerHtml = "<svg></svg>";
        }

        // In Blazor a file upload always has a label. This example has none.
        if (example is { Component: "file-upload", Name: "reverse-mobile" })
        {
            actual.QuerySelector("label.nhsw-label")!.Remove();
        }
    }

    private static void Remove(IElement page, string selector, string attribute)
    {
        foreach (var element in page.QuerySelectorAll(selector))
        {
            element.RemoveAttribute(attribute);
        }
    }
}
