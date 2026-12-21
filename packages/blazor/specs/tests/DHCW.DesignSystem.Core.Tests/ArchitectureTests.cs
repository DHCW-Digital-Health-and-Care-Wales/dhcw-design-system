using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Core.Tests;

public class ArchitectureTests
{
    /// <summary>
    /// The brief's rule: the core library must not depend on Blazor (or any other UI framework).
    /// If someone adds a Blazor reference to Core, this test fails.
    /// </summary>
    [Fact]
    public void Core_does_not_depend_on_Blazor()
    {
        var references = typeof(FieldBase<>).Assembly
            .GetReferencedAssemblies()
            .Select(reference => reference.Name ?? string.Empty);

        Assert.DoesNotContain(references, name => name.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal));
    }
}
