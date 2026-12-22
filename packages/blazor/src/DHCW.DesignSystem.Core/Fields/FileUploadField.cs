namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// What the browser says about a file the user chose. Treat it as a claim, not a fact: anyone can
/// rename a file, so check the contents on the server before you store or open it.
/// </summary>
/// <param name="Name">The file's name, such as "letter.pdf".</param>
/// <param name="Size">Its size in bytes.</param>
/// <param name="ContentType">Its type, such as "application/pdf". Can be empty.</param>
public sealed record ChosenFile(string Name, long Size, string ContentType = "");

/// <summary>
/// A question answered by choosing one or more files. The value is the files' details;
/// reading their contents is up to the app.
/// </summary>
public class FileUploadField : FieldBase<IReadOnlyList<ChosenFile>>
{
    public FileUploadField(string id, string label)
        : base(id, label)
    {
    }

    /// <summary>Let the user choose more than one file at once.</summary>
    public bool AllowMultiple { get; init; }

    /// <summary>No file has been chosen.</summary>
    protected override bool IsEmpty(IReadOnlyList<ChosenFile>? value) => value is null || value.Count == 0;
}
