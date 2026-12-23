import { NhswSessionRow } from '@dhcw/design-system-react';

export default function SessionRowPage() {
  return (
    <NhswSessionRow
      title="Flu clinic" href="/" time="9am to 12pm" detail="Example nurse"
      location={{ text: 'Example Health Centre', href: '/' }}
      badges={[{ label: 'Booked', value: '24' }, { label: 'Free', value: '6' }]}
    />
  );
}
