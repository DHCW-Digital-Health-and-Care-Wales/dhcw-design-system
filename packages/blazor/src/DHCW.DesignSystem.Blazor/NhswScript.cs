using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;

namespace DHCW.DesignSystem.Blazor;

/// <summary>
/// Runs the design system's own browser scripts (nhsw-behaviours.js and nhsw-date-picker.js) on one
/// component, and stops them when the component goes. The scripts provide start and stop functions
/// for apps like Blazor, so tabs, menus and so on behave exactly as they do on every other DHCW site.
/// The app loads the scripts once, next to the design system's CSS (see the README).
/// </summary>
internal sealed class NhswScript(IJSRuntime js) : IAsyncDisposable
{
    private Task<IJSObjectReference>? _module;
    private string? _startedOn;

    /// <summary>Identifies this component to the browser code. Unique on the page.</summary>
    public string Key { get; } = $"nhsw{Guid.NewGuid():N}";

    /// <summary>
    /// Starts the scripts on an element and everything in it. Call it after every render: it does
    /// nothing if they're already running there, and starts again if Blazor has replaced the element.
    /// </summary>
    /// <param name="element">The component's element.</param>
    /// <param name="callbacks">An object the browser code can call, for components that need to hear back.</param>
    /// <param name="restart">Start again even if the element is the same, because something the script read has changed.</param>
    /// <param name="state">What the element should show from the start, for components that send this.</param>
    /// <returns>True if the scripts started, false if they were already running.</returns>
    public async Task<bool> StartAsync(ElementReference element, object? callbacks = null, bool restart = false, object? state = null)
    {
        if (_startedOn == element.Id && !restart)
        {
            return false;
        }

        _startedOn = element.Id;
        await CallAsync("start", Key, element, callbacks, state);
        return true;
    }

    /// <summary>Stops the scripts, putting the element back as it was.</summary>
    public async Task StopAsync()
    {
        if (_startedOn is not null)
        {
            _startedOn = null;
            await CallAsync("stop", Key);
        }
    }

    /// <summary>Calls a function in nhsw-blazor.js.</summary>
    public async Task CallAsync(string function, params object?[] args)
    {
        try
        {
            _module ??= js.InvokeAsync<IJSObjectReference>("import", "./_content/DHCW.DesignSystem.Blazor/nhsw-blazor.js").AsTask();
            await (await _module).InvokeVoidAsync(function, args);
        }
        catch (JSDisconnectedException)
        {
            // The browser has gone, so there's nothing left to do on the page.
        }
    }

    public async ValueTask DisposeAsync()
    {
        await StopAsync();

        if (_module is not null)
        {
            try
            {
                await (await _module).DisposeAsync();
            }
            catch (JSDisconnectedException)
            {
                // The browser has gone, so there's nothing to clean up.
            }
        }
    }
}
