import { CheckboxesField, NhswCheckboxes, TextField, useFields } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

export default function CheckboxesPage() {
  const { contact } = useFields(() => ({
    contact: new CheckboxesField('contact', 'How would you like to be contacted?', [
      { value: 'email', text: 'Email' },
      {
        value: 'phone',
        text: 'Phone',
        hint: 'We may call from a withheld number',
        followUps: [new TextField('phone-number', 'Phone number', { required: 'Enter your phone number', autoComplete: 'tel' })],
      },
      { value: 'none', text: 'Do not contact me', exclusive: true },
    ], { hint: 'Select all that apply', required: 'Select how you would like to be contacted' }),
  }));
  return (
    <Try field={contact} answer={(value) => `You chose: ${value.join(', ')}.`}>
      <NhswCheckboxes field={contact} />
    </Try>
  );
}
