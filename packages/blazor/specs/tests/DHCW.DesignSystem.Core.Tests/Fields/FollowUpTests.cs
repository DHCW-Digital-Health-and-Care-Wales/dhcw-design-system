using DHCW.DesignSystem.Core.Fields;

namespace DHCW.DesignSystem.Core.Tests.Fields;

public class FollowUpTests
{
    private static TextField Required(string id)
    {
        var field = new TextField(id, id);
        field.Require($"Enter {id}");
        return field;
    }

    private static (RadiosField Contact, TextField Email, TextField Phone) Contact()
    {
        var (email, phone) = (Required("email"), Required("phone"));
        return (new RadiosField("contact", "How should we contact you?",
        [
            new("by-email", "Email") { FollowUpFields = [email] },
            new("by-phone", "Phone") { FollowUpFields = [phone] },
            new("post", "Post"),
        ]), email, phone);
    }

    [Fact]
    public void Only_the_chosen_options_follow_up_is_checked()
    {
        var (contact, email, phone) = Contact();
        contact.Value = "by-email";

        Assert.False(FormFields.ValidateAll([contact]));
        Assert.Equal("Enter email", email.ErrorMessage);
        Assert.True(phone.IsValid);
        Assert.Equal([email], FormFields.WithErrors([contact]));
    }

    [Fact]
    public void An_error_on_a_question_no_longer_asked_is_cleared()
    {
        var (contact, email, _) = Contact();
        contact.Value = "by-email";
        FormFields.ValidateAll([contact]);

        contact.Value = "post";

        Assert.True(FormFields.ValidateAll([contact]));
        Assert.True(email.IsValid);
        Assert.Empty(FormFields.WithErrors([contact]));
    }

    [Fact]
    public void Checkboxes_ask_the_follow_ups_of_every_ticked_option()
    {
        var (email, phone) = (Required("email"), Required("phone"));
        var contact = new CheckboxesField("contact", "Contact",
        [
            new("by-email", "Email") { FollowUpFields = [email] },
            new("by-phone", "Phone") { FollowUpFields = [phone] },
        ]) { Value = ["by-email", "by-phone"] };

        FormFields.ValidateAll([contact]);

        Assert.Equal([email, phone], FormFields.WithErrors([contact]));
    }

    [Fact]
    public void A_follow_up_can_have_its_own_follow_up()
    {
        var reason = Required("reason");
        var inner = new RadiosField("inner", "Inner", [new("other", "Other") { FollowUpFields = [reason] }]) { Value = "other" };
        var outer = new RadiosField("outer", "Outer", [new("yes", "Yes") { FollowUpFields = [inner] }, new("no", "No")]) { Value = "yes" };

        FormFields.ValidateAll([outer]);
        Assert.Equal([reason], FormFields.WithErrors([outer]));

        outer.Value = "no";
        Assert.True(FormFields.ValidateAll([outer]));
        Assert.True(reason.IsValid);
        Assert.Equal([outer, inner, reason], FormFields.Everything([outer]));
        Assert.Equal([outer], FormFields.Asked([outer]));
    }

    [Fact]
    public void Remember_puts_back_every_kind_of_answer_and_its_error()
    {
        var text = new TextField("text", "Text") { Value = "before" };
        var boxes = new CheckboxesField("boxes", "Boxes", [new("a", "A"), new("b", "B")]) { Value = ["a"] };
        var date = new DateField("date", "Date");
        date.SetParts("31", "2", "2026");
        var picker = new DatePickerField("picker", "Picker");
        picker.SetText("not a date");
        var place = new AutocompleteField("place", "Place", [new("cdf", "Cardiff")]);
        place.SetText("Car");
        IFormField[] fields = [text, boxes, date, picker, place];
        FormFields.ValidateAll(fields);
        var errors = fields.Select(f => f.ErrorMessage).ToList();

        var putBack = fields.Select(f => f.Remember()).ToList();
        text.Value = "after";
        boxes.Value = ["b"];
        date.SetParts("1", "2", "2026");
        picker.SetText("01-Feb-2026");
        place.SetText("Cardiff");
        FormFields.ValidateAll(fields);
        putBack.ForEach(p => p());

        Assert.Equal("before", text.Value);
        Assert.Equal(["a"], boxes.Value!);
        Assert.Equal(("31", "2", "2026"), (date.Day, date.Month, date.Year));
        Assert.Equal("not a date", picker.Text);
        Assert.Equal(("Car", null), (place.Text, place.Value));
        Assert.Equal(errors, fields.Select(f => f.ErrorMessage));
    }

    [Fact]
    public void Remember_puts_back_which_part_of_a_date_was_wrong()
    {
        var date = new DateField("date", "Date");
        date.SetParts("1", null, "2026");
        date.Validate();
        Assert.Equal(DateParts.Month, date.InvalidParts);

        var putBack = date.Remember();
        date.SetParts("1", "2", "26");
        date.Validate();
        Assert.Equal(DateParts.Year, date.InvalidParts);
        putBack();

        Assert.Equal(DateParts.Month, date.InvalidParts);
    }

    [Fact]
    public void A_question_comes_before_its_follow_ups()
    {
        var (contact, email, _) = Contact();
        contact.Value = "by-email";
        FormFields.ValidateAll([contact]);
        contact.SetError("Choose another way to contact you");

        Assert.Equal([contact, email], FormFields.Asked([contact]));
        Assert.Equal([contact, email], FormFields.WithErrors([contact]));
    }
}
