namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// Handles the extra attributes an app puts on a component. A <c>class</c> is added to the design
/// system's own classes, instead of replacing them; everything else is passed through as it is.
/// </summary>
internal static class NhswAttributes
{
    public static string? Class(IReadOnlyDictionary<string, object>? attributes) =>
        attributes is not null && attributes.TryGetValue("class", out var value) ? value?.ToString() : null;

    public static IEnumerable<KeyValuePair<string, object>>? WithoutClass(IReadOnlyDictionary<string, object>? attributes) =>
        attributes?.Where(a => !string.Equals(a.Key, "class", StringComparison.OrdinalIgnoreCase));
}
