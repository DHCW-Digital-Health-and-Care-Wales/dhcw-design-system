using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class AutocompleteFieldTests
{
    private static AutocompleteField Country() =>
        new("country", "Country", [new("cym", "Wales"), new("sco", "Scotland"), new("geo-1", "Georgia"), new("geo-2", "Georgia")])
        {
            NotChosenErrorMessage = "Select a country from the list",
        };

    [Fact]
    public void Choosing_an_item_sets_its_value_and_text()
    {
        var field = Country();

        field.Choose(field.Options![1]);

        Assert.Equal(("sco", "Scotland"), (field.Value, field.Text));
        Assert.True(field.Validate());
    }

    [Theory]
    [InlineData("Wales", "cym")]
    [InlineData(" wales ", "cym")]
    [InlineData("Wal", null)]
    [InlineData("Georgia", null)] // Two items have this name, so the user must pick one.
    public void Typing_an_items_whole_name_counts_as_choosing_it(string typed, string? value)
    {
        var field = Country();

        field.SetText(typed);

        Assert.Equal((typed, value), (field.Text, field.Value));
        Assert.Equal(value is not null, field.Validate());
    }

    [Fact]
    public void Something_typed_but_not_chosen_is_an_error_even_when_optional()
    {
        var field = Country();
        Assert.True(field.Validate());

        field.SetText("Narnia");

        Assert.False(field.Validate());
        Assert.Equal("Select a country from the list", field.ErrorMessage);
    }

    [Fact]
    public void Typing_again_forgets_the_item_chosen_before()
    {
        var field = Country();
        field.Choose(field.Options![0]);

        field.SetText("Wale");

        Assert.Null(field.Value);
    }

    [Fact]
    public void A_starting_value_fills_the_box_and_an_unknown_one_is_dropped()
    {
        var field = Country();

        field.Value = "cym";
        Assert.Equal("Wales", field.Text);

        field.Value = "made-up";
        Assert.Equal((null, null), (field.Value, field.Text));

        field.Choose(new("made-up", "Made up"));
        Assert.Null(field.Value);
    }

    [Fact]
    public void Setting_a_different_value_clears_text_that_belongs_to_another_item()
    {
        var school = new AutocompleteField("school", "School");
        school.Choose(new("S1", "Example Hill"));

        school.Value = "S1";
        Assert.Equal("Example Hill", school.Text);

        school.Value = "S2";
        Assert.Equal(("S2", null), (school.Value, school.Text));

        school.Choose(new("S2", "Example Park"));
        Assert.Equal(("S2", "Example Park"), (school.Value, school.Text));
    }

    [Fact]
    public void Setting_a_value_clears_text_typed_without_choosing()
    {
        var school = new AutocompleteField("school", "School");
        school.SetText("Exam");

        school.Value = "S1";

        Assert.Equal(("S1", null), (school.Value, school.Text));
    }

    [Fact]
    public void Something_typed_but_not_chosen_has_a_default_message()
    {
        var field = new AutocompleteField("country", "Country", [new("cym", "Wales")]);
        field.SetText("Narnia");

        Assert.False(field.Validate());
        Assert.Equal("Select an option from the list", field.ErrorMessage);
    }
}
