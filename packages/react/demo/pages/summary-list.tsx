import { NhswSummaryList } from '@dhcw/design-system-react';

export default function SummaryListPage() {
  return (
    <NhswSummaryList
      rows={[
        { key: 'Name', value: 'Example Person', actions: [{ text: 'Change', href: '/text-input', visuallyHiddenText: 'name' }] },
        { key: 'Address', value: <>1 Example Street<br />Example Town</> },
      ]}
    />
  );
}
