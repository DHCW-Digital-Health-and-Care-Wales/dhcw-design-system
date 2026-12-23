import { NhswSummaryCard } from '@dhcw/design-system-react';

export default function SummaryCardPage() {
  return (
    <NhswSummaryCard
      title="Next appointment"
      actions={[{ text: 'Change', href: '/error-summary', visuallyHiddenText: 'next appointment' }]}
      rows={[{ key: 'Date', value: '12 January 2026' }, { key: 'Clinic', value: 'Example Health Centre' }]}
    />
  );
}
