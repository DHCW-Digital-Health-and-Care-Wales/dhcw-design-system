import { NhswCard, NhswTag } from '@dhcw/design-system-react';

export default function CardsPage() {
  return (
    <>
      <NhswCard title="Book an appointment" href="/error-summary" headingLevel={2} description="Choose a time that suits you." chevron />
      <NhswCard title="Flu vaccination" headingLevel={2} actions={[{ text: 'Change', href: '/', visuallyHiddenText: 'flu vaccination' }]}>
        <p className="nhsw-body">Due in October <NhswTag colour="green">Booked</NhswTag></p>
      </NhswCard>
      <NhswCard title="New results" href="/filter" stat="3" />
    </>
  );
}
