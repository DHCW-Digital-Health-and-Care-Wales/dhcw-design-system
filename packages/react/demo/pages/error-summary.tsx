import {
  CheckboxesField, DateField, DateRangeRule, MaxLengthRule, NhswButton, NhswCheckboxes, NhswDateInput, NhswErrorSummary,
  NhswForm, NhswPanel, NhswSelect, NhswTextInput, SelectField, TextField, useFields,
} from '@dhcw/design-system-react';
import { useEffect, useState } from 'react';

const TITLE = 'Error summary: DHCW design system for React';

export default function FormPage() {
  const [sent, setSent] = useState(false);
  const { fullName, dateOfBirth, reason, contact } = useFields(() => ({
    fullName: new TextField('full-name', 'Full name', {
      autoComplete: 'name', required: 'Enter your full name', rules: [new MaxLengthRule(70)],
    }),
    dateOfBirth: new DateField('dob', 'Date of birth', {
      hint: 'For example, 15 3 1984',
      required: 'Enter your date of birth',
      rules: [new DateRangeRule('Date of birth must be in the past', { latest: new Date().toISOString().slice(0, 10) })],
    }),
    reason: new SelectField('reason', 'Reason for your visit', [
      { value: '', text: 'Select a reason' }, { value: 'check-up', text: 'Check-up' }, { value: 'injury', text: 'Injury' },
    ], { required: 'Select a reason for your visit', value: '' }),
    contact: new CheckboxesField('contact', 'How would you like to be contacted?', [
      { value: 'email', text: 'Email' }, { value: 'phone', text: 'Phone' },
      { value: 'none', text: 'Do not contact me', exclusive: true },
    ], { required: 'Select how you would like to be contacted' }),
  }));
  const fields = [fullName, dateOfBirth, reason, contact];

  // The design system advises starting the page's title with "Error: " while there are errors.
  useEffect(() => {
    document.title = sent ? 'Details sent' : TITLE;
  }, [sent]);

  if (sent) {
    return <NhswPanel title="Details sent">This is the end of the example. No details were sent anywhere.</NhswPanel>;
  }

  return (
    <NhswForm fields={fields} onValidSubmit={() => setSent(true)} onInvalidSubmit={() => (document.title = `Error: ${TITLE}`)}>
      <NhswErrorSummary />
      <NhswTextInput field={fullName} width="two-thirds" />
      <NhswDateInput field={dateOfBirth} legendStyle="body" />
      <NhswSelect field={reason} />
      <NhswCheckboxes field={contact} legendStyle="body" />
      <NhswButton type="submit" variant="primary">Continue</NhswButton>
    </NhswForm>
  );
}
