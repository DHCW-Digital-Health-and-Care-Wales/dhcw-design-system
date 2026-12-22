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

// The DHCW styles, scripts and font come straight from the design system in this same repository.
// preview/dist is the copy that's committed, which can be behind the source. If the package has
// been built (packages/web/dist, which isn't committed), use that: it's what the live site shows.
var designSystemPreview = Path.GetFullPath(
    Path.Combine(builder.Environment.ContentRootPath, "..", "..", "..", "..", "preview"));

var builtPackage = Path.GetFullPath(Path.Combine(designSystemPreview, "..", "packages", "web", "dist"));
var designSystemDist = File.Exists(Path.Combine(builtPackage, "nhsw.css"))
    ? builtPackage
    : Path.Combine(designSystemPreview, "dist");

if (!File.Exists(Path.Combine(designSystemDist, "nhsw.css")))
{
    throw new FileNotFoundException(
        $"Couldn't find the design system styles at {designSystemDist}. " +
        "Run the demo from its own folder inside the dhcw-design-system repository.");
}

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(designSystemDist),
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
