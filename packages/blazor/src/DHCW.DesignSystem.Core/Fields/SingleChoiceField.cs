namespace DHCW.DesignSystem.Core.Fields;

/// <summary>
/// A question where the user chooses one option. <see cref="SelectField"/> and
/// <see cref="RadiosField"/> both work this way; they only differ in how they're drawn.
/// The value is the chosen option's <see cref="FieldOption.Value"/>.
/// </summary>
public abstract class SingleChoiceField : FieldBase<string>
{
    protected SingleChoiceField(string id, string label, IEnumerable<FieldOption> options)
        : base(id, label)
    {
        Options = FieldOption.CheckList(options);
    }

    public IReadOnlyList<FieldOption> Options { get; }

    /// <inheritdoc />
    public override IEnumerable<IFormField> FollowUps => Options.SelectMany(o => o.FollowUpFields);

    /// <inheritdoc />
    public override IEnumerable<IFormField> ActiveFollowUps =>
        Options.FirstOrDefault(o => o.Value == Value && IsAllowed(Value))?.FollowUpFields ?? [];

    /// <summary>True when <paramref name="value"/> is one of the options that can be chosen.</summary>
    public bool IsAllowed(string? value) =>
        value is not null && Options.Any(o => !o.IsDisabled && o.Value == value);

    /// <summary>
    /// Nothing is chosen when the value is blank, or is an option that can't be chosen
    /// because it's disabled.
    /// </summary>
    protected override bool IsEmpty(string? value) => string.IsNullOrEmpty(value) || !IsAllowed(value);

    /// <summary>
    /// Keeps <see cref="FieldBase{TValue}.Value"/> to one of the options. A value that isn't any
    /// option's value, such as one from a tampered page or a web address, is dropped, so it can't
    /// pass validation or be saved. The page couldn't show it as chosen anyway.
    /// </summary>
    protected override void OnValueChanged()
    {
        if (Value is not null && !Options.Any(o => o.Value == Value))
        {
            Value = null;
        }
    }
}
