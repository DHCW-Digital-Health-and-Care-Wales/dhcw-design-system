using DHCW.DesignSystem.Core.Fields;
using DHCW.DesignSystem.Core.Validation.Rules;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class FileUploadFieldTests
{
    private static FileUploadField Letter()
    {
        var field = new FileUploadField("letter", "Upload your letter");
        field.Require("Select a file to upload");
        field.AddRule(new FileTypeRule("The selected file must be a PDF or JPG", ".pdf", ".jpg"));
        field.AddRule(new MaxFileSizeRule(1000, "The selected file must be smaller than 1KB"));
        return field;
    }

    [Theory]
    [InlineData("letter.pdf", 1000, null)]
    [InlineData("LETTER.PDF", 10, null)]
    [InlineData("letter.exe", 10, "The selected file must be a PDF or JPG")]
    [InlineData("pdf", 10, "The selected file must be a PDF or JPG")]
    [InlineData("letter.pdf.exe", 10, "The selected file must be a PDF or JPG")]
    [InlineData("letter.jpg", 1001, "The selected file must be smaller than 1KB")]
    public void Checks_the_type_and_size(string name, long size, string? error)
    {
        var field = Letter();
        field.Value = [new(name, size)];

        field.Validate();

        Assert.Equal(error, field.ErrorMessage);
    }

    [Fact]
    public void Checks_every_file_and_treats_none_as_empty()
    {
        var field = Letter();
        field.Value = [];
        Assert.False(field.Validate());
        Assert.Equal("Select a file to upload", field.ErrorMessage);

        field.Value = [new("a.pdf", 1), new("b.exe", 1)];
        Assert.False(field.Validate());
    }

    [Fact]
    public void Rules_reject_settings_that_make_no_sense()
    {
        Assert.Throws<ArgumentException>(() => new FileTypeRule("Message"));
        Assert.Throws<ArgumentException>(() => new FileTypeRule("Message", "pdf"));
        Assert.Throws<ArgumentOutOfRangeException>(() => new MaxFileSizeRule(0, "Message"));
    }

    [Theory]
    [InlineData(1, 1001)]
    [InlineData(1001, 1)]
    public void One_file_that_is_too_big_is_an_error_even_with_others_that_are_not(long first, long second)
    {
        var field = Letter();
        field.Value = [new("a.pdf", first), new("b.pdf", second)];

        Assert.False(field.Validate());
        Assert.Equal("The selected file must be smaller than 1KB", field.ErrorMessage);
    }

    [Fact]
    public void Every_file_extension_must_start_with_a_dot()
    {
        Assert.Throws<ArgumentException>(() => new FileTypeRule("Message", ".pdf", "jpg"));
    }
}
