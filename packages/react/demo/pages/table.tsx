import { NhswTable } from '@dhcw/design-system-react';

export default function TablePage() {
  return (
    <NhswTable
      caption="Appointments this week"
      responsive
      head={['Clinic', 'Day', { content: 'Booked', numeric: true }]}
      rows={[
        ['Flu', 'Monday', { content: 24, numeric: true }],
        ['Eye tests', 'Tuesday', { content: 8, numeric: true }],
      ]}
    />
  );
}
