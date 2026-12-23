using System.Text.Json;
using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;
using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor.Tests;

/// <summary>
/// One of the design system's own examples, from its components' .yaml files: the data, and the HTML its
/// Nunjucks macro makes from it. packages/blazor/specs/parity/generate-fixtures.js collects them.
/// </summary>
public sealed record DesignSystemExample(string Component, string Name, JsonElement Data, string? Content, string Html)
{
    private static readonly Lazy<IReadOnlyList<DesignSystemExample>> Examples = new(() =>
    {
        using var file = typeof(DesignSystemExample).Assembly.GetManifestResourceStream("design-system-examples.json")!;
        return JsonSerializer.Deserialize<List<DesignSystemExample>>(file, new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
    });

    public static IReadOnlyList<DesignSystemExample> All => Examples.Value;

    /// <summary>
    /// The Blazor components for the same data. A setting or class with no match in Blazor throws, so a new
    /// option in the design system can't be missed.
    /// </summary>
    public RenderFragment ToBlazor()
    {
        var data = new Settings(Data);
        var fragment = Component switch
        {
            "action-link" => Draw<NhswActionLink>(new()
            {
                ["Text"] = data.Text(), ["Href"] = data.Text("href"),
                ["Style"] = data.Class("nhsw-action-link--reverse") ? NhswActionLinkStyle.Reverse : NhswActionLinkStyle.Default,
            }),
            "autocomplete" => Draw<NhswAutocomplete>(new()
            {
                ["Field"] = Autocomplete(data), ["SourceUrl"] = data.Text("sourceUrl"),
            }),
            "back-link" => Draw<NhswBackLink>(new()
            {
                ["Text"] = data.Text(), ["Href"] = data.Text("href"), ["Reverse"] = data.Class("nhsw-back-link--reverse"),
                ["class"] = data.Class("nhsw-back-link--flush") ? "nhsw-back-link--flush" : null,
            }),
            "bottom-nav" => Draw<NhswBottomNav>(new() { ["Items"] = NavigationItems(data) }),
            "breadcrumb" => Draw<NhswBreadcrumb>(new()
            {
                ["Items"] = Links(data.List("items")), ["MobileBackText"] = data.Text("mobileBackText"),
                ["Reverse"] = data.Class("nhsw-breadcrumb--reverse"), ["Flush"] = data.Class("nhsw-breadcrumb--flush"),
            }),
            "button" => Button(data),
            "card" => Card(data),
            "checkboxes" => Checkboxes(data),
            "dashboard" => Dashboard(data, Content),
            "date-input" => DateInput(data),
            "date-picker" => DatePicker(data),
            "details" => Draw<NhswDetails>(new()
            {
                ["Summary"] = data.Text("summaryText"), ["SummaryContent"] = data.Html("summaryHtml"), ["Text"] = data.Text(), ["ChildContent"] = data.Html(), ["Open"] = data.Flag("open"),
            }),
            "error-message" => Draw<NhswErrorMessage>(new() { ["Id"] = data.Text("id"), ["Text"] = data.Text() }),
            "error-summary" => Draw<NhswErrorSummary>(new()
            {
                ["TitleText"] = data.Text("titleText"), ["Description"] = data.Text("descriptionText"), ["DescriptionContent"] = data.Html("descriptionHtml"),
                ["Fields"] = data.List("errorList").Select(FieldWithError).ToList(),
            }),
            "expander" => Draw<NhswExpander>(new()
            {
                ["Heading"] = data.Text("linkText"), ["Id"] = data.Text("id"), ["Text"] = data.Text(), ["ChildContent"] = data.Html(),
                ["Open"] = data.Flag("open"),
            }),
            "fieldset" => Draw<NhswFieldset>(new() { ["Legend"] = data.Child("legend")!.Text(), ["ChildContent"] = Raw(Content) }),
            "file-upload" => FileUpload(data),
            "filter" => Filter(data),
            "footer" => Footer(data),
            "header" => Header(data),
            "hint" => Draw<NhswHint>(new() { ["Id"] = data.Text("id"), ["Text"] = data.Text() }),
            "input" => Input(data),
            "inset-text" => Draw<NhswInsetText>(new() { ["Text"] = data.Text(), ["ChildContent"] = data.Html() }),
            "kbd" => Draw<NhswKbd>(new() { ["Text"] = data.Text() }),
            "label" => Draw<NhswLabel>(new() { ["For"] = data.Text("for"), ["Text"] = data.Text(), ["Size"] = LabelSize(data) }),
            "notification-banner" => Draw<NhswNotificationBanner>(new()
            {
                ["Success"] = data.Text("type") == "success", ["Title"] = data.Text("titleText"),
                ["TitleHeadingLevel"] = int.Parse(data.Text("titleHeadingLevel") ?? "2"),
                ["Text"] = data.Text(), ["ChildContent"] = data.Html(), ["ContentIsHeading"] = data.Flag("contentIsHeading"),
                ["BodyContent"] = data.Html("bodyHtml"),
            }),
            "pagination" => Pagination(data),
            "panel" => Draw<NhswPanel>(new()
            {
                ["Title"] = data.Text("titleText"), ["ChildContent"] = data.Html(), ["Navy"] = data.Class("nhsw-panel--navy"),
                ["TitleSize"] = data.Text("titleSize") == "l" ? NhswPanelTitleSize.Large : NhswPanelTitleSize.ExtraLarge,
            }),
            "phase-banner" => Draw<NhswPhaseBanner>(new()
            {
                ["Tag"] = data.Text("tag") ?? "Beta", ["Text"] = data.Text(), ["ChildContent"] = data.Html(),
                ["Reverse"] = data.Class("nhsw-phase-banner--reverse"),
            }),
            "radios" => Radios(data),
            "select" => Draw<NhswSelect>(new() { ["Field"] = Select(data) }),
            "session-row" => SessionRow(data),
            "site-navigation" => SiteNavigation(data),
            "skip-link" => Draw<NhswSkipLink>(new() { ["TargetId"] = data.Text("href")!.TrimStart('#'), ["Text"] = data.Text() }),
            "step-list" => Draw<NhswStepList>(new()
            {
                ["Steps"] = data.List("items").Select(ToContent).ToList(), ["Tight"] = data.Class("nhsw-step-list--tight"),
            }),
            "summary-card" => Draw<NhswSummaryCard>(new()
            {
                ["Title"] = data.Text("title"), ["Actions"] = Links(data.List("actions")), ["Rows"] = SummaryRows(data),
                ["Sections"] = data.List("sections").Select(s => new NhswSummarySection(s.Text("subheading")!, SummaryRows(s))).ToList(),
            }),
            "summary-list" => Draw<NhswSummaryList>(new()
            {
                ["Rows"] = SummaryRows(data), ["Border"] = !data.Class("nhsw-summary-list--no-border"),
            }),
            "table" => Table(data),
            "tabs" => Tabs(data),
            "tag" => Tag(data),
            "textarea" => TextArea(data),
            "timeout" => Timeout(data),
            "warning-callout" => Draw<NhswWarningCallout>(new()
            {
                ["Heading"] = data.Text("heading"), ["HeadingContent"] = data.Html("headingHtml"), ["ChildContent"] = data.Html(),
                ["Important"] = data.Class("nhsw-warning-callout--important"),
            }),
            "warning-text" => Draw<NhswWarningText>(new()
            {
                ["Text"] = data.Text(), ["HiddenPrefix"] = data.Text("iconFallbackText"),
                ["Reverse"] = data.Class("nhsw-warning-text--reverse"),
            }),
            _ => throw new NotSupportedException($"There's no Blazor component for \"{Component}\" yet."),
        };

        data.CheckAllUsed();
        return fragment;
    }

    private static RenderFragment Button(Settings data)
    {
        var parameters = new Dictionary<string, object?>
        {
            ["Text"] = data.Text(), ["Disabled"] = data.Flag("disabled"), ["For"] = data.Text("for"),
            ["Small"] = data.Class("nhsw-button--small"), ["Inline"] = data.Class("nhsw-button--inline"),
            ["Reverse"] = data.Class("nhsw-button--reverse"),
            ["Style"] = data.Class("nhsw-button--primary") ? NhswButtonStyle.Primary
                : data.Class("nhsw-button--secondary") ? NhswButtonStyle.Secondary
                : data.Class("nhsw-button--outline") ? NhswButtonStyle.Outline
                : data.Class("nhsw-button--exceptional") ? NhswButtonStyle.Exceptional
                : data.Class("nhsw-button--warning") ? NhswButtonStyle.Warning
                : data.Class("nhsw-button--warning-outline") ? NhswButtonStyle.WarningOutline
                : data.Class("nhsw-button--link") ? NhswButtonStyle.Link
                : NhswButtonStyle.Default,
        };

        // Setting For is what makes it a label.
        Assert.Equal(data.Text("as") == "label", parameters["For"] is not null);
        return Draw<NhswButton>(parameters);
    }

    private static RenderFragment Card(Settings data) => Draw<NhswCard>(new()
    {
        ["Title"] = data.Text("title"), ["TitleContent"] = data.Html("titleHtml"), ["Href"] = data.Text("titleHref"),
        ["HeadingLevel"] = data.Number("headingLevel") ?? 3, ["Description"] = data.Text("description"), ["ChildContent"] = data.Html(),
        ["Stat"] = data.Text("stat"), ["ImageSrc"] = data.Text("imageSrc"), ["PreviewSrc"] = data.Text("previewSrc"),
        ["PreviewAlt"] = data.Text("previewAlt") ?? "", ["Actions"] = Links(data.List("actions")),
        ["Style"] = data.Class("nhsw-card--secondary") ? NhswCardStyle.Secondary : NhswCardStyle.Default,
        ["Chevron"] = data.Class("nhsw-card--chevron"),

        // The macro has one built-in picture. In Blazor you bring your own, so the test does too.
        ["Icon"] = data.Flag("icon") ? Raw("<svg></svg>") : null,
    });

    private static RenderFragment Checkboxes(Settings data, bool small = false)
    {
        var (options, followUps) = Options(data);
        return Draw<NhswCheckboxes>(new()
        {
            ["Field"] = Prepare(new CheckboxesField(data.Text("name")!, Legend(data), options) { Hint = Hint(data) }, data),
            ["FollowUpContent"] = followUps, ["Inline"] = data.Class("nhsw-checkboxes--inline"),
            ["Small"] = data.Class("nhsw-checkboxes--small") || small,
        });
    }

    private static RenderFragment Radios(Settings data)
    {
        var (options, followUps) = Options(data);
        return Draw<NhswRadios>(new()
        {
            ["Field"] = Prepare(new RadiosField(data.Text("name")!, Legend(data), options) { Hint = Hint(data) }, data),
            ["FollowUpContent"] = followUps, ["Inline"] = data.Class("nhsw-radios--inline"),
        });
    }

    private static RenderFragment Dashboard(Settings data, string? content)
    {
        var topBar = data.Child("topbar");
        var exit = topBar?.Child("exit");
        return Draw<NhswDashboard>(new()
        {
            ["ServiceName"] = data.Text("serviceName"), ["ChildContent"] = Raw(content),
            ["Navigation"] = data.List("nav").Select(group => group.Text() is { } text
                ? new NhswDashboardGroup(text)
                : new NhswDashboardGroup(group.List("items").Select(item => new NhswDashboardLink(item.Text()!, item.Text("href")!)
                {
                    Icon = Icon(item), IsCurrent = item.Flag("current"),
                }).ToArray())).ToList(),
            ["Chips"] = topBar?.List("chips").Select(c => new NhswDashboardChip(c.Text()!, Icon(c))).ToList() ?? [],
            ["ExitText"] = exit?.Text() ?? "Exit", ["ExitHref"] = exit?.Text("href"),

            // The macro's own default. It has example links, so in Blazor each service sets its own footer.
            ["Footer"] = Draw<NhswFooter>(new()
            {
                ["Links"] = new[] { "Accessibility statement", "Cookie policy", "Privacy policy", "Terms of use", "Site map" }
                    .Select(text => new NhswLink(text, "#")).ToList(),
                ["Licence"] = new NhswFooterLicence("Open Government Licence v3.0", "#"),
            }),
        });
    }

    private static RenderFragment DateInput(Settings data)
    {
        var field = new DateField(data.Text("id")!, Legend(data))
        {
            Hint = Hint(data), NameInErrors = "Date of birth",
            AutoComplete = data.Text("autocomplete") == "off" ? DateAutoComplete.Off : DateAutoComplete.BirthDate,
        };
        var values = data.Child("values");
        field.SetParts(values?.Text("day"), values?.Text("month"), values?.Text("year"));

        var wrongBoxes = data.List("errorFields").Select(f => f.AsText()).ToList();
        if (wrongBoxes.Count > 0)
        {
            // The field works out for itself which boxes are wrong, and the message.
            field.Validate();
            Assert.Equal(data.Child("errorMessage")!.Text(), field.ErrorMessage);
            Assert.Equal(string.Join(", ", wrongBoxes), field.InvalidParts.ToString().ToLowerInvariant());
        }
        else
        {
            Prepare(field, data);
        }

        return Draw<NhswDateInput>(new() { ["Field"] = field });
    }

    private static RenderFragment DatePicker(Settings data)
    {
        var field = new DatePickerField(data.Text("id")!, data.Child("label")!.Text()!)
        {
            Hint = Hint(data), HasSeparateBoxes = data.Text("variant") == "separated", IsDisabled = data.Flag("disabled"),
        };
        field.SetText(data.Text("value"));
        return Draw<NhswDatePicker>(new() { ["Field"] = Prepare(field, data) });
    }

    private static RenderFragment FileUpload(Settings data)
    {
        // The Blazor component always has a label. One example has none, which the comparison allows for.
        var field = new FileUploadField(data.Text("id")!, data.Child("label")?.Text() ?? "(no label)") { Hint = Hint(data) };
        if (data.Text("accept") is { } accept)
        {
            field.AddRule(new FileTypeRule("The selected file must be a JPG, PNG or PDF", accept.Split(',')));
        }

        return Draw<NhswFileUpload>(new()
        {
            ["Field"] = Prepare(field, data), ["Name"] = data.Text("name"), ["Reverse"] = data.Class("nhsw-file-upload--reverse"),
        });
    }

    private static RenderFragment Filter(Settings data) => Draw<NhswFilter>(new()
    {
        ["Id"] = data.Text("id"), ["Action"] = data.Text("action"), ["ClearHref"] = data.Text("clearHref"), ["Open"] = data.Flag("open"),
        ["Applied"] = data.List("applied")
            .Select(a => new NhswAppliedFilter(a.Text()!, a.Text("removeHref")!) { RemoveText = a.Text("removeText") }).ToList(),
        ["Groups"] = data.List("groups").Select(FilterGroup).ToList(),
        ["data-focus-toggle"] = data.Flag("focusToggle") ? "true" : null,
    });

    private static NhswFilterGroup FilterGroup(Settings group)
    {
        var settings = group.Child("params")!;
        IFormField field = group.Text("type") switch
        {
            "search" => new TextField(settings.Text("id")!, settings.Child("label")!.Text()!) { Value = settings.Text("value") },
            "select" => Select(settings),
            "radios" => new RadiosField(settings.Text("idPrefix")!, Legend(settings), Options(settings).Options) { Value = Checked(settings).FirstOrDefault() },
            "checkboxes" => new CheckboxesField(settings.Text("idPrefix")!, Legend(settings), Options(settings).Options)
            {
                Hint = Hint(settings), Value = Checked(settings),
            },
            var type => throw new NotSupportedException($"No filter group of the type \"{type}\"."),
        };

        return new NhswFilterGroup(field)
        {
            Name = settings.Text("name"), Column = group.Number("column"), Small = settings.Text("classes") != "",
        };
    }

    private static RenderFragment Footer(Settings data) => Draw<NhswFooter>(new()
    {
        ["Links"] = Links(data.List("links")), ["Organisation"] = data.Text("organisation"), ["VersionText"] = data.Text("versionText"),
        ["Navigation"] = data.List("navigation") is { Count: > 0 } columns
            ? columns.Select(c => new NhswFooterColumn(c.Text("heading")!, Links(c.List("items")))).ToList() : null,
        ["Licence"] = data.Child("licence") is { } licence ? new NhswFooterLicence(licence.Text()!, licence.Text("href")!) : null,
    });

    // In Blazor the header, its navigation and its hero are 3 components, one after the other.
    private static RenderFragment Header(Settings data)
    {
        var (phase, user, nav, hero) = (data.Child("phaseBanner"), data.Child("user"), data.Child("nav"), data.Child("hero"));
        var header = new Dictionary<string, object?>
        {
            ["ServiceName"] = data.Text("serviceName"), ["ServiceHref"] = data.Text("serviceUrl") ?? "/",
            ["PhaseTag"] = phase?.Text("tag") ?? "Beta", ["PhaseText"] = phase?.Text(),
            ["UserName"] = user?.Text("name"), ["LogOutHref"] = user?.Text("logoutHref"),
        };
        if (data.Flag("search", ifMissing: true))
        {
            header["OnSearch"] = EventCallback.Factory.Create<string>(data, _ => { });
        }

        var parts = new List<RenderFragment> { Draw<NhswHeader>(header) };
        if (nav is not null)
        {
            parts.Add(SiteNavigation(nav));
        }

        if (hero is not null)
        {
            parts.Add(Draw<NhswHero>(new()
            {
                ["Title"] = hero.Text("title"), ["Text"] = hero.Text(), ["Centered"] = hero.Flag("centered"),
                ["Action"] = hero.Child("action") is { } action ? new NhswLink(action.Text()!, action.Text("href")!) : null,
            }));
        }

        return builder => parts.ForEach(part => builder.AddContent(0, part));
    }

    private static RenderFragment Input(Settings data)
    {
        var field = new TextField(data.Text("id")!, data.Child("label")!.Text()!) { Hint = Hint(data) };
        var most = data.Number("maxlength");
        if (most is not null)
        {
            field.AddRule(new MaxLengthRule(most.Value, "Too long"));
        }

        return Draw<NhswTextInput>(new()
        {
            ["Field"] = Prepare(field, data), ["LabelSize"] = LabelSize(data.Child("label")!), ["InputMode"] = data.Text("inputmode"),
            ["ShowCharacterCount"] = most is not null, ["Prefix"] = data.Child("prefix")?.Text(), ["Suffix"] = data.Child("suffix")?.Text(),
            ["Width"] = data.Class("nhsw-input--width-10") ? NhswInputWidth.Characters10
                : data.Class("nhsw-input--width-5") ? NhswInputWidth.Characters5
                : data.Class("nhsw-input--two-thirds") ? NhswInputWidth.TwoThirds
                : NhswInputWidth.Default,
            ["spellcheck"] = data.Flag("spellcheck", ifMissing: true) ? null : "false",
        });
    }

    private static RenderFragment TextArea(Settings data)
    {
        var field = new TextAreaField(data.Text("id")!, data.Child("label")!.Text()!) { Hint = Hint(data) };
        var most = data.Number("maxlength");
        if (most is not null)
        {
            field.AddRule(new MaxLengthRule(most.Value, "Too long"));
        }

        return Draw<NhswTextArea>(new()
        {
            ["Field"] = Prepare(field, data), ["Name"] = data.Text("name"), ["Rows"] = data.Number("rows") ?? 5,
            ["ShowCharacterCount"] = most is not null,
        });
    }

    private static RenderFragment Pagination(Settings data)
    {
        static NhswPageLink? Link(Settings? page) => page is null ? null : new(page.Text("href")!) { Label = page.Text("label") };

        var (previous, next) = (data.Child("previous"), data.Child("next"));
        return Draw<NhswPagination>(new()
        {
            ["Previous"] = Link(previous), ["Next"] = Link(next),
            ["PreviousText"] = previous?.Text("title") ?? "Previous", ["NextText"] = next?.Text("title") ?? "Next",
            ["Pages"] = data.Text("variant") == "numbered"
                ? data.List("items").Select(item => item.Flag("ellipsis")
                    ? NhswPageNumber.Gap
                    : new NhswPageNumber(item.Number("number")!.Value, item.Text("href")!) { IsCurrent = item.Flag("current") }).ToList()
                : null,
        });
    }

    private static RenderFragment SessionRow(Settings data) => Draw<NhswSessionRow>(new()
    {
        ["Title"] = data.Text("title"), ["Href"] = data.Text("href"), ["Time"] = data.Text("meta"), ["Detail"] = data.Text("detail"),
        ["Location"] = data.Child("location") is { } place ? new NhswLink(place.Text()!, place.Text("href")!) : null,
        ["Badges"] = data.List("badges").Select(b => new NhswSessionBadge(b.Text("label")!, b.Text("value")!)).ToList(),
    });

    private static RenderFragment SiteNavigation(Settings data) => Draw<NhswSiteNavigation>(new()
    {
        ["Items"] = NavigationItems(data), ["Secondary"] = data.Text("variant") == "secondary",
        ["OverflowMenu"] = data.Flag("overflowMenu", ifMissing: true), ["Reverse"] = data.Class("nhsw-site-header__nav--reverse"),
    });

    private static RenderFragment Table(Settings data)
    {
        static NhswTableCell Cell(Settings cell) => new(cell.AsText() ?? cell.Text())
        {
            IsNumeric = cell.Text("format") == "numeric", Class = cell.Text("classes"),
        };

        var caption = data.Child("caption")!;
        return Draw<NhswTable>(new()
        {
            ["Caption"] = caption.AsText() ?? caption.Text(),
            ["CaptionSize"] = (data.Text("captionSize") ?? caption.Text("size")) switch
            {
                "l" => NhswTableCaptionSize.Large,
                "m" or null => NhswTableCaptionSize.Medium,
                var size => throw new NotSupportedException(size),
            },
            ["FirstCellIsHeader"] = data.Flag("firstCellIsHeader"), ["Responsive"] = data.Flag("responsive"),
            ["Head"] = data.List("head").Select(Cell).ToList(),
            ["Rows"] = data.List("rows").Select(IReadOnlyList<NhswTableCell> (row) => row.Items().Select(Cell).ToList()).ToList(),
        });
    }

    private static RenderFragment Tabs(Settings data) => Draw<NhswTabs>(new()
    {
        ["IdPrefix"] = data.Text("idPrefix") ?? "tabs",
        ["Items"] = data.List("items").Select(tab => new NhswTab(tab.Text("label")!)
        {
            Id = tab.Text("id"), Text = tab.Text(), Content = tab.Html(), Count = int.Parse(tab.Text("count") ?? "0"),
        }).ToList(),
    });

    private static RenderFragment Tag(Settings data)
    {
        var name = data.Text("colour") ?? (data.Flag("colour", ifMissing: true) ? null : "none");
        name ??= data.Class("nhsw-tag--green") ? "green" : data.Class("nhsw-tag--red") ? "red" : data.Class("nhsw-tag--grey") ? "grey"
            : data.Class("nhsw-tag--dhcw-blue") ? "dhcwblue" : "default";
        return Draw<NhswTag>(new()
        {
            ["Text"] = data.Text(), ["ChildContent"] = data.Html(), ["Border"] = data.Flag("border", ifMissing: true),
            ["Colour"] = Enum.Parse<NhswTagColour>(name, ignoreCase: true), ["id"] = data.Text("id"),
        });
    }

    private static RenderFragment Timeout(Settings data) => Draw<NhswTimeout>(new()
    {
        ["Id"] = data.Text("id") ?? "timeout", ["Title"] = data.Text("titleText"),
        ["CountdownSeconds"] = data.Number("countdownSeconds"), ["CountdownText"] = data.Text("countdownText"),
    });

    private static AutocompleteField Autocomplete(Settings data)
    {
        var (id, label, hint) = (data.Text("id")!, data.Child("label")!.Text()!, Hint(data));
        var options = data.List("options")
            .Select(o => new AutocompleteOption(o.Text("value")!, o.Text()!) { SecondaryText = o.Text("secondaryText") }).ToList();
        var field = options.Count > 0
            ? new AutocompleteField(id, label, options) { Hint = hint }
            : new AutocompleteField(id, label) { Hint = hint };
        field.SetText(data.Text("value"));
        return Prepare(field, data);
    }

    private static SelectField Select(Settings data)
    {
        var options = data.List("items").Select(o => new FieldOption(o.Text("value") ?? "", o.Text()!)).ToList();
        return Prepare(new SelectField(data.Text("id")!, data.Child("label")!.Text()!, options) { Hint = Hint(data), Value = Checked(data).FirstOrDefault() }, data);
    }

    private static IFormField FieldWithError(Settings error)
    {
        var field = new TextField(error.Text("href")!.TrimStart('#'), "Question");
        field.SetError(error.Text()!);
        return field;
    }

    private static T Prepare<T>(T field, Settings data) where T : IFormField
    {
        if (data.Child("errorMessage") is { } error)
        {
            field.SetError(error.Text()!);
        }

        return field;
    }

    private static string? Hint(Settings data) => data.Child("hint")?.Text();

    private static string Legend(Settings data) => data.Child("fieldset")!.Child("legend")!.Text()!;

    private static NhswLabelSize LabelSize(Settings label)
    {
        label.Ignore("isPageHeading"); // It doesn't change the macro's HTML.
        return label.Class("nhsw-label--xl") ? NhswLabelSize.ExtraLarge : NhswLabelSize.Default;
    }

    private static (List<FieldOption> Options, Dictionary<string, RenderFragment> FollowUps) Options(Settings data)
    {
        var options = new List<FieldOption>();
        var followUps = new Dictionary<string, RenderFragment>();
        string? divider = null;
        foreach (var item in data.List("items"))
        {
            item.Ignore("checked"); // See Checked.
            if (item.Text("divider") is { } text)
            {
                divider = text;
                continue;
            }

            var value = item.Text("value")!;
            options.Add(new(value, item.Text()!)
            {
                Hint = Hint(item), DividerBefore = divider, IsExclusive = item.Text("behaviour") == "exclusive",
            });
            divider = null;

            if (item.Child("conditional") is { } followUp)
            {
                followUps[value] = followUp.Html()!;
            }
        }

        return (options, followUps);
    }

    private static List<string> Checked(Settings data) =>
        data.List("items").Where(i => i.Flag("checked") || i.Flag("selected")).Select(i => i.Text("value")!).ToList();

    private static List<NhswLink> Links(IEnumerable<Settings> links) =>
        links.Select(l => new NhswLink(l.Text()!, l.Text("href")!) { VisuallyHiddenText = l.Text("visuallyHiddenText") }).ToList();

    private static List<NhswNavigationItem> NavigationItems(Settings data) => data.List("items")
        .Select(i => new NhswNavigationItem(i.Text()!, i.Text("href")!)
        {
            IsCurrent = i.Flag("current"), Badge = i.Text("badge"), Icon = i.Html("icon"),
        }).ToList();

    private static List<NhswSummaryRow> SummaryRows(Settings data) => data.List("rows")
        .Select(r => new NhswSummaryRow(ToContent(r.Child("key")!), ToContent(r.Child("value")!))
        {
            Actions = Links(r.Child("actions")?.List("items") ?? []),
        }).ToList();

    private static NhswContent ToContent(Settings data) => new(data.Text()) { Markup = data.Html() };

    private static NhswDashboardIcon Icon(Settings item) => Enum.Parse<NhswDashboardIcon>(item.Text("icon")!, ignoreCase: true);

    private static RenderFragment? Raw(string? html) => html is null ? null : builder => builder.AddMarkupContent(0, html);

    private static RenderFragment Draw<T>(Dictionary<string, object?> parameters) where T : IComponent => builder =>
    {
        builder.OpenComponent<T>(0);
        builder.AddMultipleAttributes(1, parameters.Where(p => p.Value is not null).ToDictionary(p => p.Key, p => p.Value!));
        builder.CloseComponent();
    };

    /// <summary>Part of an example's data. It remembers what's been read, so nothing in an example can be missed.</summary>
    private sealed class Settings(JsonElement data)
    {
        private readonly HashSet<string> _used = [];
        private readonly HashSet<string> _usedClasses = [];
        private readonly Dictionary<string, List<Settings>> _children = [];

        private JsonElement? Get(string name)
        {
            _used.Add(name);
            return data.ValueKind == JsonValueKind.Object && data.TryGetProperty(name, out var value) ? value : null;
        }

        public string? AsText() => data.ValueKind == JsonValueKind.String ? data.GetString() : null;

        public string? Text(string name = "text") => Get(name) switch
        {
            { ValueKind: JsonValueKind.String } value => value.GetString(),
            { ValueKind: JsonValueKind.Number } value => value.GetRawText(),
            _ => null,
        };

        public int? Number(string name) => Text(name) is { } text ? int.Parse(text) : null;

        public bool Flag(string name, bool ifMissing = false) => Get(name) switch
        {
            { ValueKind: JsonValueKind.True } => true,
            { ValueKind: JsonValueKind.False } => false,
            _ => ifMissing,
        };

        public RenderFragment? Html(string name = "html") => Raw(Text(name));

        public bool Class(string name)
        {
            _usedClasses.Add(name);
            return (Text("classes") ?? "").Split(' ').Contains(name);
        }

        public Settings? Child(string name) => ChildrenOf(name, value => [value]).FirstOrDefault();

        public IReadOnlyList<Settings> List(string name) => ChildrenOf(name, value => value.EnumerateArray());

        public IReadOnlyList<Settings> Items() => _children.TryGetValue("", out var items)
            ? items
            : _children[""] = data.EnumerateArray().Select(d => new Settings(d)).ToList();

        public void Ignore(string name) => _used.Add(name);

        private List<Settings> ChildrenOf(string name, Func<JsonElement, IEnumerable<JsonElement>> read)
        {
            if (!_children.TryGetValue(name, out var children))
            {
                children = Get(name) is { } value ? read(value).Select(d => new Settings(d)).ToList() : [];
                _children[name] = children;
            }

            return children;
        }

        public void CheckAllUsed()
        {
            if (data.ValueKind == JsonValueKind.Object)
            {
                Assert.Empty(data.EnumerateObject().Select(p => p.Name).Except(_used));
            }

            if (_usedClasses.Count > 0)
            {
                Assert.Empty((Text("classes") ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries).Except(_usedClasses));
            }

            foreach (var child in _children.Values.SelectMany(c => c))
            {
                child.CheckAllUsed();
            }
        }
    }
}
