namespace DHCW.DesignSystem.Demo.Components;

/// <summary>The catalogue's pages, for the navigation and the overview.</summary>
public static class Catalogue
{
    public sealed record Page(string Path, string Title, string Description);

    public sealed record Group(string Title, string Note, params Page[] Pages);

    public static Page Overview { get; } = new("/", "All components", "");

    public static IReadOnlyList<Group> Groups { get; } =
    [
        // The same names and order as the menu on the design system's site (preview/_data/side_nav.yml).
        // A browser test compares them.
        new("Components", "These have the same names and order as the menu on the design system's site.",
            new("/action-link", "Action link", "a link to the main thing to do next"),
            new("/back-link", "Back link", "a link to the page before, in a form"),
            new("/breadcrumbs", "Breadcrumbs", "where the user is in a service"),
            new("/buttons", "Buttons", "save, continue and other things to do"),
            new("/cards", "Cards", "a group of things to choose from"),
            new("/checkboxes", "Checkboxes", "choose any number of options"),
            new("/date-input", "Date input", "a date the user knows, entered as day, month and year"),
            new("/details", "Details", "a short explanation the user can choose to open"),
            new("/error-summary", "Error summary", "everything that needs fixing, in a whole form"),
            new("/expander", "Expander", "questions and answers the user can choose to open"),
            new("/file-upload", "File upload", "choose or drop a file"),
            new("/footer", "Footer", "the bottom of every page"),
            new("/header", "Header", "the top of every page, and the large introduction under it"),
            new("/inset-text", "Inset text", "text that stands out from what's around it"),
            new("/notification-banner", "Notification banner", "news about the service, or that something worked"),
            new("/pagination", "Pagination", "forwards and backwards through a series of pages"),
            new("/panel", "Panel", "tells the user they've finished"),
            new("/radios", "Radios", "choose one option, with follow-up questions"),
            new("/select", "Select", "choose one option from a drop-down list"),
            new("/site-navigation", "Site navigation", "the main parts of a service"),
            new("/skip-link", "Skip link", "straight to the main content, for keyboard users"),
            new("/summary-list", "Summary list", "a person's answers or details, with links to change them"),
            new("/table", "Table", "information to compare in rows and columns"),
            new("/tabs", "Tabs", "sections of content, one at a time"),
            new("/tag", "Tag", "the status of something"),
            new("/textarea", "Textarea", "more than one line of text, with a character count"),
            new("/text-input", "Text input", "a single line of text, such as a name or NHS number"),
            new("/warning-callout", "Warning callouts", "something the user must see")),
        new("Not in the live menu", "The design system has templates for these too, but the menu on its site doesn't list them yet.",
            new("/autocomplete", "Autocomplete", "type to search a long list"),
            new("/bottom-nav", "Bottom navigation", "the main parts of a service, on phones"),
            new("/dashboard", "Dashboard", "the layout of a staff service"),
            new("/date-picker", "Date picker", "a date chosen from a calendar, or typed"),
            new("/error-message", "Error message", "what's wrong with an answer"),
            new("/fieldset", "Fieldset", "related fields, grouped under one question"),
            new("/filter", "Filter", "narrow down a list of results"),
            new("/hint", "Hint", "help with a question"),
            new("/kbd", "Keyboard key", "a key to press, in instructions"),
            new("/label", "Label", "the question or name for a box"),
            new("/phase-banner", "Phase banner", "says that a service is still being worked on"),
            new("/session-row", "Session row", "one session in a list, such as a clinic"),
            new("/step-list", "Step list", "things to do in order"),
            new("/summary-card", "Summary card", "a summary list in a card with a title"),
            new("/timeout", "Timeout", "warns the user they're about to be logged out"),
            new("/warning-text", "Warning text", "a short warning in bold")),
        new("Whole pages", "Examples of the components working together.",
            new("/examples/service", "A public service", "header, navigation, hero, bottom navigation and footer"),
            new("/examples/dashboard", "A staff service", "the dashboard layout")),
    ];
}
