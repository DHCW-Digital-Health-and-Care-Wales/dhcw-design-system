import { NhswButton, NhswErrorSummary, NhswForm, type AnyField } from '@dhcw/design-system-react';
import { useState, type ReactNode } from 'react';

export interface TryProps {
  /** Checked when the user selects Continue. */
  field: AnyField;
  /** What to say about an answer without errors. */
  answer?: (value: any) => string;
  summary?: boolean;
  children: ReactNode;
}

/** A small form around one field, for trying it out. */
export function Try({ field, answer = (value) => `You chose: ${value}.`, summary, children }: TryProps) {
  const [message, setMessage] = useState('');
  return (
    <>
      <NhswForm fields={[field]} onValidSubmit={() => setMessage(`No errors. ${answer(field.value)}`)} onInvalidSubmit={() => setMessage('')}>
        {summary && <NhswErrorSummary />}
        {children}
        <NhswButton type="submit" variant="primary">Continue</NhswButton>
      </NhswForm>
      <p className="nhsw-body" role="status">{message}</p>
    </>
  );
}
