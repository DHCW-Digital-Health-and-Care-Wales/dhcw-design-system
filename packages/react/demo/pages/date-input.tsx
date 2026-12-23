import { DateField, DateRangeRule, NhswDateInput, useFields } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

export default function DateInputPage() {
  const { dateOfBirth } = useFields(() => ({
    dateOfBirth: new DateField('dob', 'What is your date of birth?', {
      hint: 'For example, 15 3 1984',
      nameInErrors: 'Date of birth',
      required: 'Enter your date of birth',
      rules: [new DateRangeRule('Date of birth must be in the past', { latest: new Date().toISOString().slice(0, 10) })],
    }),
  }));
  return <Try field={dateOfBirth}><NhswDateInput field={dateOfBirth} /></Try>;
}
