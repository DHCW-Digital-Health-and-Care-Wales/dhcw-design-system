import { NhswHint } from '@dhcw/design-system-react';

export default function HintPage() {
  // The field components draw their own, so you only need this for a control of your own.
  return <NhswHint id="example-hint">This is a 10 digit number, like 485 777 3456</NhswHint>;
}
