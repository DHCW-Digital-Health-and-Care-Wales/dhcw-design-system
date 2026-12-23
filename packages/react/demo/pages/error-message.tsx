import { NhswErrorMessage } from '@dhcw/design-system-react';

export default function ErrorMessagePage() {
  // The field components draw their own, so you only need this for a control of your own.
  return <NhswErrorMessage id="example-error">Enter your full name</NhswErrorMessage>;
}
