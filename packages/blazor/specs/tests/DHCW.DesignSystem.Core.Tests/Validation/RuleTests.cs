using DHCW.DesignSystem.Core.Validation;
using DHCW.DesignSystem.Core.Validation.Rules;

namespace DHCW.DesignSystem.Core.Tests.Validation;

public class RuleTests
{
    private static readonly ValidationContext FullName = new("full-name", "Full name");

    [Theory]
    [InlineData("12345", true)]
    [InlineData("123456", false)]
    public void MaxLength_allows_up_to_the_limit(string value, bool expected)
    {
        Assert.Equal(expected, new MaxLengthRule(5).Validate(value, FullName).IsValid);
    }

    [Fact]
    public void MaxLength_builds_its_default_message_from_the_label()
    {
        var result = new MaxLengthRule(5).Validate("123456", FullName);

        Assert.Equal("Full name must be 5 characters or less", result.ErrorMessage);
    }

    [Fact]
    public void MaxLength_uses_a_message_you_give_it()
    {
        var result = new MaxLengthRule(5, "Enter 5 characters or less").Validate("123456", FullName);

        Assert.Equal("Enter 5 characters or less", result.ErrorMessage);
    }

    [Theory]
    [InlineData("12", true)]
    [InlineData("1", false)]
    public void MinLength_allows_the_limit_and_above(string value, bool expected)
    {
        Assert.Equal(expected, new MinLengthRule(2).Validate(value, FullName).IsValid);
    }

    [Fact]
    public void MinLength_builds_its_default_message_from_the_label()
    {
        var result = new MinLengthRule(2).Validate("1", FullName);

        Assert.Equal("Full name must be 2 characters or more", result.ErrorMessage);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void Length_limits_must_be_positive(int limit)
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new MaxLengthRule(limit));
        Assert.Throws<ArgumentOutOfRangeException>(() => new MinLengthRule(limit));
    }

    [Theory]
    [InlineData("CF10 1AA", true)]
    [InlineData("CF10 1AA extra", false)]
    [InlineData("hello", false)]
    public void Pattern_must_match_the_whole_value(string value, bool expected)
    {
        var rule = new PatternRule("[A-Z]{1,2}[0-9][0-9A-Z]? [0-9][A-Z]{2}", "Enter a postcode, like CF10 1AA");

        Assert.Equal(expected, rule.Validate(value, FullName).IsValid);
    }

    [Fact]
    public void Custom_rule_uses_your_check_and_message()
    {
        var nhsNumber = new CustomRule<string>(
            value => value.Length == 10 && value.All(char.IsDigit),
            "NHS number must be 10 digits");

        Assert.True(nhsNumber.Validate("4857773456", FullName).IsValid);
        Assert.Equal("NHS number must be 10 digits", nhsNumber.Validate("485777", FullName).ErrorMessage);
    }

    [Fact]
    public void A_failed_result_needs_a_message()
    {
        Assert.Throws<ArgumentException>(() => ValidationResult.Fail(" "));
    }

    [Fact]
    public void MinLength_uses_a_message_you_give_it()
    {
        var result = new MinLengthRule(2, "Enter 2 characters or more").Validate("1", FullName);

        Assert.Equal("Enter 2 characters or more", result.ErrorMessage);
    }
}
