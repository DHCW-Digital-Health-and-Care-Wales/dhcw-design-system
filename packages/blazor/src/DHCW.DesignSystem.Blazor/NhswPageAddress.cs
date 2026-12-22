using Microsoft.AspNetCore.Components;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// Links to the page the user is on. Blazor apps set <c>&lt;base href="/"&gt;</c>, so a bare
/// "#maincontent" or "?page=2" would go to the home page. These include the current page's address.
/// They start with "./" so that an address with a colon in it is always read as a page on this
/// site, never as another kind of link such as "javascript:".
/// </summary>
internal static class NhswPageAddress
{
    /// <summary>Completes an address that starts with "#" or "?", or is empty. Leaves any other address alone.</summary>
    public static string Resolve(NavigationManager navigation, string address)
    {
        if (address.Length > 0 && address[0] is not ('#' or '?'))
        {
            return address;
        }

        var current = navigation.ToBaseRelativePath(navigation.Uri).Split('#')[0];

        // A new query replaces the current one. A link within the page, or to the page itself, keeps it.
        var page = address.StartsWith('?') ? current.Split('?')[0] : current;
        return $"./{page}{address}";
    }
}
