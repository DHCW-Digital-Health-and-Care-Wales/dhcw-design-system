namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// A question where the user can choose any number of options, drawn as a group of checkboxes.
/// The value is the chosen options' values, in the order the options are listed.
/// </summary>
public class CheckboxesField : FieldBase<IReadOnlyList<string>>
{
    public CheckboxesField(string id, string label, IEnumerable<FieldOption> options)
        : base(id, label)
    {
        ArgumentNullException.ThrowIfNull(options);
        Options = options.ToList();

        if (Options.Count == 0)
        {
            throw new ArgumentException("A checkboxes field needs at least one option.", nameof(options));
        }

        if (Options.Select(o => o.Value).Distinct(StringComparer.Ordinal).Count() != Options.Count)
        {
            throw new ArgumentException("Each option must have a different value.", nameof(options));
        }

        Value = [];
    }

    public IReadOnlyList<FieldOption> Options { get; }

    /// <summary>True when the option with this value is ticked.</summary>
    public bool IsChecked(string value) => Value?.Contains(value) == true;

    /// <summary>
    /// Ticks or unticks one option. Unknown or disabled options are ignored.
    /// Ticking an exclusive option (such as "None of these") unticks the rest,
    /// and ticking any other option unticks the exclusive ones.
    /// </summary>
    public void SetChecked(string value, bool isChecked)
    {
        var option = Options.FirstOrDefault(o => o.Value == value);
        if (option is null || option.IsDisabled)
        {
            return;
        }

        var chosen = new HashSet<string>(Value ?? [], StringComparer.Ordinal);

        if (!isChecked)
        {
            chosen.Remove(value);
        }
        else if (option.IsExclusive)
        {
            chosen.Clear();
            chosen.Add(value);
        }
        else
        {
            chosen.RemoveWhere(v => Options.Any(o => o.IsExclusive && o.Value == v));
            chosen.Add(value);
        }

        // Keep the options' order, so the value doesn't depend on the order the user clicked.
        Value = Options.Where(o => chosen.Contains(o.Value)).Select(o => o.Value).ToList();
    }

    /// <summary>Nothing is chosen when no option is ticked.</summary>
    protected override bool IsEmpty(IReadOnlyList<string>? value) => value is null || value.Count == 0;

    /// <summary>
    /// Keeps <see cref="FieldBase{TValue}.Value"/> to the options' values, once each, in the
    /// options' order. A value that isn't any option's value, such as one from a tampered page or
    /// a web address, is dropped, so it can't pass validation or be saved.
    /// </summary>
    protected override void OnValueChanged()
    {
        if (Value is null)
        {
            return;
        }

        var known = Options.Where(o => Value.Contains(o.Value)).Select(o => o.Value).ToList();
        if (!known.SequenceEqual(Value))
        {
            Value = known;
        }
    }
}
