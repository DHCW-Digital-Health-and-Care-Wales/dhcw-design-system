import { CustomRule, NhswTextInput, PatternRule, TextField, useFields } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

const answer = (value: string) => `The value is "${value}".`;

export default function TextInputPage() {
  const { fullName, email, nhsNumber, weight, country } = useFields(() => ({
    fullName: new TextField('full-name', 'What is your full name?', { autoComplete: 'name', required: 'Enter your full name' }),
    email: new TextField('email', 'Email address', {
      hint: "We'll only use this to send you a confirmation",
      autoComplete: 'email',
      required: 'Enter your email address',
      rules: [new PatternRule(/[^@\s]+@[^@\s]+\.[^@\s]+/, 'Enter an email address in the correct format, like name@example.com')],
    }),
    nhsNumber: new TextField('nhs-number', 'NHS number', {
      hint: 'This is a 10 digit number, like 485 777 3456',
      required: 'Enter your NHS number',
      rules: [new CustomRule((value) => /^\d{10}$/.test(value.replaceAll(' ', '')), 'NHS number must be 10 digits')],
    }),
    weight: new TextField('weight', 'Weight in kilograms', {
      required: 'Enter your weight in kilograms',
      rules: [new PatternRule(/\s*[0-9]+(\.[0-9]+)?\s*(kg)?\s*/i, 'Weight in kilograms must be a number, like 72.5')],
    }),
    country: new TextField('country', 'Country', { value: 'Wales', disabled: true }),
  }));
  return (
    <>
      <Try field={fullName} answer={answer}><NhswTextInput field={fullName} width="two-thirds" /></Try>
      <Try field={email} answer={answer}><NhswTextInput field={email} type="email" width="two-thirds" /></Try>
      <Try field={nhsNumber} answer={answer}><NhswTextInput field={nhsNumber} width={10} inputMode="numeric" /></Try>
      <Try field={weight} answer={answer}><NhswTextInput field={weight} width={5} suffix="kg" inputMode="decimal" /></Try>
      <NhswTextInput field={country} width="half" />
    </>
  );
}
