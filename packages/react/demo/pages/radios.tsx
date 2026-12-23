import { NhswRadios, RadiosField, TextField, useFields } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

export default function RadiosPage() {
  const { contact } = useFields(() => ({
    contact: new RadiosField('contact', 'How should we contact you?', [
      {
        value: 'email',
        text: 'Email',
        followUps: [new TextField('email-address', 'Email address', { required: 'Enter your email address', autoComplete: 'email' })],
      },
      { value: 'post', text: 'Post' },
    ], { required: 'Select how we should contact you' }),
  }));
  return <Try field={contact} summary><NhswRadios field={contact} /></Try>;
}
