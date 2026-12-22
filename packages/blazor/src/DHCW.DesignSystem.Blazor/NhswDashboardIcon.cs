namespace DHCW.DesignSystem.Blazor;

/// <summary>The icons for a <see cref="NhswDashboard"/>'s navigation and top bar.</summary>
public enum NhswDashboardIcon
{
    Home,
    School,
    Building,
    People,
    Search,
    Calendar,
    Envelope,
    User,
    Pin,
}

/// <summary>A link in a <see cref="NhswDashboard"/>'s navigation.</summary>
public sealed record NhswDashboardLink(string Text, string Href)
{
    public NhswDashboardIcon? Icon { get; init; }

    /// <summary>Whether it's the page, or the part of the service, that the user is in.</summary>
    public bool IsCurrent { get; init; }

    /// <summary>Shows it as unavailable, and it can't be followed.</summary>
    public bool IsDisabled { get; init; }
}

/// <summary>Part of a <see cref="NhswDashboard"/>'s navigation: a group of links, or plain text between groups.</summary>
public sealed class NhswDashboardGroup
{
    public NhswDashboardGroup(params NhswDashboardLink[] links) => Links = links;

    /// <summary>Plain text, not a link, such as the name of the user's team.</summary>
    public NhswDashboardGroup(string text) => (Text, Links) = (text, []);

    public string? Text { get; }

    public IReadOnlyList<NhswDashboardLink> Links { get; }
}

/// <summary>Something about the user in a <see cref="NhswDashboard"/>'s top bar, such as their name or organisation.</summary>
public sealed record NhswDashboardChip(string Text, NhswDashboardIcon Icon);
