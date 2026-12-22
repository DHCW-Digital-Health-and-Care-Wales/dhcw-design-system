namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// A date chosen from a calendar or typed. It works like a <see cref="DateField"/>, and can also
/// be one box, where the date is written with the month as a short name: 27-Jun-2025.
/// </summary>
public class DatePickerField : DateField
{
    private static readonly string[] EnglishShortMonths =
        ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    private IReadOnlyList<string> _shortMonthNames = EnglishShortMonths;
    private string? _unreadableText;

    public DatePickerField(string id, string label)
        : base(id, label)
    {
    }

    /// <summary>Show day, month and year boxes beside the calendar button, instead of one box.</summary>
    public bool HasSeparateBoxes { get; init; }

    /// <summary>The 12 short month names used in the box, from January. Change them for Welsh pages.</summary>
    public IReadOnlyList<string> ShortMonthNames
    {
        get => _shortMonthNames;
        init => _shortMonthNames = value is { Count: 12 }
            ? value
            : throw new ArgumentException("Give all 12 short month names, from January.", nameof(value));
    }

    /// <summary>The date as it's written in the single box, or whatever the user typed if it isn't a date.</summary>
    public string? Text =>
        _unreadableText ?? (Value is { } date ? $"{date.Day:00}-{ShortMonthNames[date.Month - 1]}-{date.Year:0000}" : null);

    /// <summary>
    /// Updates the single box with what the user typed. It's a date when it reads like 27-Jun-2025;
    /// English short month names are always understood too, as in the design system's script.
    /// </summary>
    public void SetText(string? text)
    {
        var typed = string.IsNullOrWhiteSpace(text) ? null : text.Trim();
        var parts = typed?.Split('-');
        var month = parts is { Length: 3 } ? MonthNumber(parts[1]) : 0;

        if (month > 0)
        {
            SetParts(parts![0], month.ToString(), parts[2]);
        }
        else
        {
            SetParts(null, null, null);
        }

        _unreadableText = Value is null ? typed : null;
    }

    /// <inheritdoc />
    public override Action Remember()
    {
        var restoreDate = base.Remember();
        var unreadable = _unreadableText;
        return () =>
        {
            restoreDate();
            _unreadableText = unreadable;
        };
    }

    protected override void OnValueChanged()
    {
        _unreadableText = null;
        base.OnValueChanged();
    }

    protected override bool IsEmpty(DateOnly? value) => _unreadableText is null && base.IsEmpty(value);

    protected override string? CheckFormat() =>
        _unreadableText is null
            ? base.CheckFormat()
            : Messages.NotARealDate.Replace("{label}", ErrorName, StringComparison.Ordinal);

    private int MonthNumber(string name)
    {
        for (var i = 0; i < 12; i++)
        {
            if (string.Equals(ShortMonthNames[i], name, StringComparison.OrdinalIgnoreCase)
                || string.Equals(EnglishShortMonths[i], name, StringComparison.OrdinalIgnoreCase))
            {
                return i + 1;
            }
        }

        return 0;
    }
}
