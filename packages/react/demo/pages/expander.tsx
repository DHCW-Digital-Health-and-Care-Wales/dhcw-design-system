import { NhswExpander } from '@dhcw/design-system-react';

export default function ExpanderPage() {
  return (
    <>
      <NhswExpander heading="Opening times">Monday to Friday, 9am to 5pm.</NhswExpander>
      <NhswExpander heading="How to get here" open>The nearest bus stop is outside the main entrance.</NhswExpander>
    </>
  );
}
