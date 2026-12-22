using System.Reflection;
using System.Text.RegularExpressions;
using Bunit;
using DHCW.DesignSystem.Core.Fields;
using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor.Tests;

/// <summary>Checks made on every component at once, including any added later.</summary>
public partial class SafetyTests : BunitContext
{
    private const string Nasty = "<img src=x onerror=alert(1)>\"'";

    public SafetyTests() => JSInterop.Mode = JSRuntimeMode.Loose;

    public static IEnumerable<object[]> Components => typeof(NhswButton).Assembly.GetExportedTypes()
        .Where(t => t.IsAssignableTo(typeof(IComponent)) && !t.IsAbstract)
        .Select(t => new object[] { t });

    [Theory]
    [MemberData(nameof(Components))]
    public void Text_never_becomes_html(Type component)
    {
        var drawn = Render(Draw(component, text: Nasty));

        Assert.Empty(drawn.FindAll("img[src=x]"));
        Assert.Empty(drawn.FindAll("[onerror]"));
    }

    [Theory]
    [MemberData(nameof(Components))]
    public void Extra_attributes_and_classes_are_added_not_replaced(Type component)
    {
        if (component.GetProperties().All(p => p.GetCustomAttribute<ParameterAttribute>()?.CaptureUnmatchedValues != true))
        {
            return;
        }

        var drawn = Render(Draw(component, text: "Text", new() { ["class"] = "app-extra", ["data-testid"] = "here" }));

        var element = Assert.Single(drawn.FindAll("[data-testid=here]"));
        Assert.Contains("app-extra", element.ClassList);
        Assert.Contains(element.ClassList, c => c.StartsWith("nhsw-"));
    }

    [Theory]
    [MemberData(nameof(Components))]
    public void Every_class_exists_in_the_design_system(Type component)
    {
        using var file = typeof(SafetyTests).Assembly.GetManifestResourceStream("nhsw.css")!;
        var css = new StreamReader(file).ReadToEnd();
        var known = ClassName().Matches(css).Select(m => m.Groups[1].Value).ToHashSet();

        // The macros write some classes that have no styles, for scripts or for apps to use.
        known.UnionWith(DesignSystemExample.All.SelectMany(e => ClassInHtml().Matches(e.Html)).Select(m => m.Value));

        // Each option on its own, so every class an option can add is tried.
        var options = component.GetProperties()
            .Where(p => p.GetCustomAttribute<ParameterAttribute>() is not null)
            .SelectMany(p => (Nullable.GetUnderlyingType(p.PropertyType) ?? p.PropertyType) switch
            {
                { IsEnum: true } type => Enum.GetValues(type).Cast<object>().Select(v => (p.Name, Value: v)),
                var type when type == typeof(bool) => [(p.Name, Value: (object)true), (p.Name, Value: false)],
                _ => [],
            })
            .Where(o => o.Name != "ShowCharacterCount")
            .Prepend((Name: "", Value: ""));

        var missing = new SortedSet<string>();
        foreach (var (name, value) in options)
        {
            var drawn = Render(Draw(component, text: "Text", name == "" ? [] : new() { [name] = value }));
            missing.UnionWith(drawn.FindAll("[class]").SelectMany(e => e.ClassList).Where(c => c.StartsWith("nhsw-") && !known.Contains(c)));
        }

        Assert.Empty(missing);
    }

    // Fills in every setting a component has, with the text wherever text can go.
    private static RenderFragment Draw(Type component, string text, Dictionary<string, object>? extra = null)
    {
        var parameters = new Dictionary<string, object>();
        foreach (var property in component.GetProperties().Where(p => p.GetCustomAttribute<ParameterAttribute>() is { CaptureUnmatchedValues: false }))
        {
            if (Value(property, text) is { } value)
            {
                parameters[property.Name] = value;
            }
        }

        foreach (var (name, value) in extra ?? [])
        {
            parameters[name] = value;
        }

        // An EditForm is needed by the validator, and does the other components no harm.
        return builder =>
        {
            builder.OpenComponent<Microsoft.AspNetCore.Components.Forms.EditForm>(0);
            builder.AddComponentParameter(1, "Model", new object());
            builder.AddComponentParameter(2, "ChildContent", (RenderFragment<Microsoft.AspNetCore.Components.Forms.EditContext>)(_ => inner =>
            {
                inner.OpenComponent(0, component);
                inner.AddMultipleAttributes(1, parameters);
                inner.CloseComponent();
            }));
            builder.CloseComponent();
        };
    }

    private static object? Value(PropertyInfo property, string text)
    {
        var type = property.PropertyType;
        var name = property.Name;
        FieldOption[] options = [new("a", text) { Hint = text, DividerBefore = text }, new("b", text) { FollowUpFields = [new TextField("more", text)] }];
        var link = new NhswLink(text, "/link") { VisuallyHiddenText = text };
        var row = new NhswSummaryRow(text, text) { Actions = [link] };

        T Wrong<T>(T field) where T : IFormField
        {
            field.SetError(text);
            return field;
        }

        return true switch
        {
            _ when type == typeof(string) => name switch
            {
                "Id" or "For" or "IdPrefix" or "TitleId" or "TargetId" or "SearchInputId" or "DescribedBy" => "an-id",
                "Role" => "group",
                "Type" => "text",
                "Name" => "a-name",
                _ when name.EndsWith("Href") || name.EndsWith("Src") || name is "Action" or "SourceUrl" => "/address",
                _ => text,
            },
            _ when type == typeof(TextField) => Wrong(new TextField("field", text) { Hint = text, Value = text }),
            _ when type == typeof(TextAreaField) => Wrong(new TextAreaField("field", text) { Hint = text, Value = text }),
            _ when type == typeof(SelectField) => Wrong(new SelectField("field", text, options) { Hint = text }),
            _ when type == typeof(RadiosField) => Wrong(new RadiosField("field", text, options) { Hint = text }),
            _ when type == typeof(CheckboxesField) => Wrong(new CheckboxesField("field", text, options) { Hint = text }),
            _ when type == typeof(DateField) => Wrong(new DateField("field", text) { Hint = text }),
            _ when type == typeof(DatePickerField) => Wrong(new DatePickerField("field", text) { Hint = text }),
            _ when type == typeof(FileUploadField) => Wrong(new FileUploadField("field", text) { Hint = text, Value = [new(text, 1)] }),
            _ when type == typeof(AutocompleteField) => Wrong(new AutocompleteField("field", text, [new("a", text) { SecondaryText = text }]) { Hint = text }),
            _ when type == typeof(IFormField) => Wrong(new TextField("field", text)),
            _ when type == typeof(IEnumerable<IFormField>) => new IFormField[] { Wrong(new TextField("field", text)) },
            _ when type == typeof(NhswLink) => link,
            _ when type == typeof(IReadOnlyList<NhswLink>) => new[] { link },
            _ when type == typeof(IReadOnlyList<NhswSummaryRow>) => new[] { row },
            _ when type == typeof(IReadOnlyList<NhswSummarySection>) => new[] { new NhswSummarySection(text, [row]) },
            _ when type == typeof(IReadOnlyList<NhswContent>) => new NhswContent[] { text },
            _ when type == typeof(IReadOnlyList<NhswTab>) => new[] { new NhswTab(text) { Text = text, Count = 2 }, new NhswTab(text) },
            _ when type == typeof(IReadOnlyList<NhswTableCell>) => new NhswTableCell[] { text },
            _ when type == typeof(IReadOnlyList<IReadOnlyList<NhswTableCell>>) => new IReadOnlyList<NhswTableCell>[] { [text, new(text) { IsNumeric = true }] },
            _ when type == typeof(IReadOnlyList<NhswSessionBadge>) => new[] { new NhswSessionBadge(text, text) },
            _ when type == typeof(IReadOnlyList<NhswNavigationItem>) => new[] { new NhswNavigationItem(text, "/link") { IsCurrent = true, Badge = text } },
            _ when type == typeof(IReadOnlyList<NhswFooterColumn>) => new[] { new NhswFooterColumn(text, [link]) },
            _ when type == typeof(NhswFooterLicence) => null, // It replaces the columns, which are checked instead.
            _ when type == typeof(IReadOnlyList<NhswDashboardGroup>) => new NhswDashboardGroup[] { new(text), new(new NhswDashboardLink(text, "/link") { Icon = NhswDashboardIcon.Home, IsCurrent = true }) },
            _ when type == typeof(IReadOnlyList<NhswDashboardChip>) => new[] { new NhswDashboardChip(text, NhswDashboardIcon.Pin) },
            _ when type == typeof(IReadOnlyList<NhswFilterGroup>) => new NhswFilterGroup[] { new(new RadiosField("r", text, options)), new(new TextField("t", text)) },
            _ when type == typeof(IReadOnlyList<NhswAppliedFilter>) => new[] { new NhswAppliedFilter(text, "/link") },
            _ when type == typeof(NhswPageLink) => new NhswPageLink("/link") { Label = text },
            _ when type == typeof(int) && name is "HeadingLevel" or "TitleHeadingLevel" => 2,
            _ when type == typeof(int) && name is "CountdownSeconds" => 60,
            _ => null,
        };
    }

    [GeneratedRegex(@"\.(nhsw-[A-Za-z0-9_-]+)")]
    private static partial Regex ClassName();

    [GeneratedRegex(@"(?<=class=""[^""]*)\bnhsw-[A-Za-z0-9_-]+")]
    private static partial Regex ClassInHtml();
}
