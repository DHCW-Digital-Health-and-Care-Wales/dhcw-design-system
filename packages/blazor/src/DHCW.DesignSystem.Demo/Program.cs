using DHCW.DesignSystem.Demo.Components;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRazorComponents()
    .AddInteractiveServerComponents();

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true);
app.UseHttpsRedirection();

// The DHCW styles and font come straight from the design system in this same repository
// (preview/dist/nhsw.css and preview/assets), so the demo always shows the current design
// system rather than a copy that could go out of date. This is one benefit of the monorepo.
var designSystemPreview = Path.GetFullPath(
    Path.Combine(builder.Environment.ContentRootPath, "..", "..", "..", "..", "preview"));

if (!File.Exists(Path.Combine(designSystemPreview, "dist", "nhsw.css")))
{
    throw new FileNotFoundException(
        $"Couldn't find the design system styles at {designSystemPreview}. " +
        "Run the demo from its own folder inside the dhcw-design-system repository.");
}

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Path.Combine(designSystemPreview, "dist")),
    RequestPath = "/nhsw",
});
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Path.Combine(designSystemPreview, "assets")),
    RequestPath = "/nhsw-assets",
});

app.UseAntiforgery();

app.MapStaticAssets();
app.MapRazorComponents<App>()
    .AddInteractiveServerRenderMode();

app.Run();
