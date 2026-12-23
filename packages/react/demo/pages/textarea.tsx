import { MaxLengthRule, NhswTextArea, TextAreaField, useFields } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

export default function TextAreaPage() {
  const { reason } = useFields(() => ({
    reason: new TextAreaField('reason', 'Why do you need an appointment?', {
      hint: 'Do not include personal details',
      nameInErrors: 'Reason',
      required: 'Enter why you need an appointment',
      rules: [new MaxLengthRule(100)],
    }),
  }));
  return (
    <Try field={reason} answer={() => 'Thank you.'}>
      <NhswTextArea field={reason} showCharacterCount />
    </Try>
  );
}
