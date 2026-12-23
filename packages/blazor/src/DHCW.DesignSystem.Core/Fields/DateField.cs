namespace DHCW.DesignSystem.Core.Fields;

/// <summary>The three boxes of a date input. Flags, so several can be marked at once.</summary>
[Flags]
public enum DateParts
{
    None = 0,
    Day = 1,
    Month = 2,
    Year = 4,
    All = Day | Month | Year,
}

/// <summary>What the browser should suggest in the three boxes.</summary>
public enum DateAutoComplete
{
    /// <summary>The user's own date of birth (bday-day, bday-month, bday-year). The design system's default.</summary>
    BirthDate,

    /// <summary>Any other date, such as an appointment.</summary>
    Off,
}

/// <summary>
/// The messages a date field shows when what's typed isn't a whole, real date.
/// "{label}" is replaced with the field's NameInErrors, or its label. Each one is a complete sentence,
/// so it can be translated as a whole (for example into Welsh).
/// </summary>
public sealed record DateFieldMessages
{
    public string MissingDay { get; init; } = "{label} must include a day";
    public string MissingMonth { get; init; } = "{label} must include a month";
    public string MissingYear { get; init; } = "{label} must include a year";
    public string MissingDayAndMonth { get; init; } = "{label} must include a day and month";
    public string MissingDayAndYear { get; init; } = "{label} must include a day and year";
    public string MissingMonthAndYear { get; init; } = "{label} must include a month and year";
    public string NotARealDate { get; init; } = "{label} must be a real date";
    public string YearNeedsFourNumbers { get; init; } = "Year must include 4 numbers";
}

/// <summary>
/// A date entered as day, month and year in three boxes, as the design system's date input does.
/// <para>
/// What the user types is kept as text in <see cref="Day"/>, <see cref="Month"/> and
/// <see cref="Year"/>, so a half-finished date isn't lost. <see cref="FieldBase{TValue}.Value"/>
/// is only set when the three parts make a real date.
/// </para>
/// </summary>
public class DateField : FieldBase<DateOnly?>
{
    private bool _settingFromParts;
    private string? _formatErrorMessage;
    private DateParts _formatErrorParts;

    public DateField(string id, string label)
        : base(id, label)
    {
    }

    /// <summary>The text typed in the day box.</summary>
    public string? Day { get; private set; }

    /// <summary>The text typed in the month box.</summary>
    public string? Month { get; private set; }

    /// <summary>The text typed in the year box.</summary>
    public string? Year { get; private set; }

    public DateFieldMessages Messages { get; init; } = new();

    public DateAutoComplete AutoComplete { get; init; } = DateAutoComplete.BirthDate;

    /// <summary>
    /// Which boxes to mark as wrong while there's an error. A missing month marks only the
    /// month box; an error from a rule or from <see cref="FieldBase{TValue}.SetError"/> marks all three.
    /// </summary>
    public DateParts InvalidParts =>
        IsValid ? DateParts.None
        : ErrorMessage == _formatErrorMessage ? _formatErrorParts
        : DateParts.All;

    /// <summary>Updates one box with what the user typed.</summary>
    public void SetPart(DateParts part, string? text)
    {
        switch (part)
        {
            case DateParts.Day: SetParts(text, Month, Year); break;
            case DateParts.Month: SetParts(Day, text, Year); break;
            case DateParts.Year: SetParts(Day, Month, text); break;
            default: throw new ArgumentException("Choose one part: Day, Month or Year.", nameof(part));
        }
    }

    /// <summary>Updates all three boxes. The value is set if they make a real date, and cleared if not.</summary>
    public void SetParts(string? day, string? month, string? year)
    {
        Day = Clean(day);
        Month = Clean(month);
        Year = Clean(year);

        _settingFromParts = true;
        try
        {
            Value = TryMakeDate(out var date) ? date : null;
        }
        finally
        {
            _settingFromParts = false;
        }
    }

    /// <inheritdoc />
    public override Action Remember()
    {
        var restoreError = base.Remember();
        var (day, month, year) = (Day, Month, Year);
        var (formatErrorMessage, formatErrorParts) = (_formatErrorMessage, _formatErrorParts);
        return () =>
        {
            restoreError();
            SetParts(day, month, year);
            (_formatErrorMessage, _formatErrorParts) = (formatErrorMessage, formatErrorParts);
        };
    }

    /// <summary>Setting the value directly (for example a starting value) fills the three boxes.</summary>
    protected override void OnValueChanged()
    {
        if (_settingFromParts)
        {
            return;
        }

        Day = Value?.Day.ToString();
        Month = Value?.Month.ToString();
        Year = Value?.Year.ToString("0000");
    }

    /// <summary>The field is empty only when all three boxes are.</summary>
    protected override bool IsEmpty(DateOnly? value) => Day is null && Month is null && Year is null;

    protected override string? CheckFormat()
    {
        var (message, parts) = FindFormatProblem();
        _formatErrorMessage = message is null ? null : message.Replace("{label}", ErrorName, StringComparison.Ordinal);
        _formatErrorParts = parts;
        return _formatErrorMessage;
    }

    private (string? Message, DateParts Parts) FindFormatProblem()
    {
        var missing = DateParts.None;
        if (Day is null) missing |= DateParts.Day;
        if (Month is null) missing |= DateParts.Month;
        if (Year is null) missing |= DateParts.Year;

        switch (missing)
        {
            case DateParts.Day: return (Messages.MissingDay, missing);
            case DateParts.Month: return (Messages.MissingMonth, missing);
            case DateParts.Year: return (Messages.MissingYear, missing);
            case DateParts.Day | DateParts.Month: return (Messages.MissingDayAndMonth, missing);
            case DateParts.Day | DateParts.Year: return (Messages.MissingDayAndYear, missing);
            case DateParts.Month | DateParts.Year: return (Messages.MissingMonthAndYear, missing);
        }

        var wrong = DateParts.None;
        if (!IsNumberBetween(Day, 1, 31)) wrong |= DateParts.Day;
        if (!IsNumberBetween(Month, 1, 12)) wrong |= DateParts.Month;
        if (!Year!.All(char.IsAsciiDigit)) wrong |= DateParts.Year;

        if (wrong != DateParts.None)
        {
            return (Messages.NotARealDate, wrong);
        }

        if (Year!.Length != 4)
        {
            return (Messages.YearNeedsFourNumbers, DateParts.Year);
        }

        // There's no year 0000, so the year is the part to fix.
        if (int.Parse(Year) < 1)
        {
            return (Messages.NotARealDate, DateParts.Year);
        }

        // Each part is in range, but the date might still not exist, such as 31 February.
        return TryMakeDate(out _) ? (null, DateParts.None) : (Messages.NotARealDate, DateParts.Day);
    }

    private bool TryMakeDate(out DateOnly date)
    {
        date = default;

        var yearText = Year;
        if (!IsNumberBetween(Day, 1, 31) || !IsNumberBetween(Month, 1, 12)
            || yearText is not { Length: 4 } || !yearText.All(char.IsAsciiDigit))
        {
            return false;
        }

        var year = int.Parse(yearText);
        var month = int.Parse(Month!);
        var day = int.Parse(Day!);

        if (year < 1 || day > DateTime.DaysInMonth(year, month))
        {
            return false;
        }

        date = new DateOnly(year, month, day);
        return true;
    }

    private static bool IsNumberBetween(string? text, int lowest, int highest) =>
        text is { Length: > 0 and <= 2 }
        && text.All(char.IsAsciiDigit)
        && int.Parse(text) is var number
        && number >= lowest && number <= highest;

    private static string? Clean(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
