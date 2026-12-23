import { NhswHeader, NhswHero } from '@dhcw/design-system-react';
import { useState } from 'react';

export default function HeaderPage() {
  const [searched, setSearched] = useState('');
  return (
    <>
      <div className="nhsw-example-preview">
        <NhswHeader
          serviceName="Example service" serviceHref="/" logoSrc="/nhsw-logo.svg"
          userName="Example user" logOutHref="/" onSearch={setSearched}
        />
        <NhswHero title="Manage your appointments">Book, change or cancel an appointment.</NhswHero>
      </div>
      <p className="nhsw-body" role="status">{searched && `You searched for "${searched}".`}</p>
    </>
  );
}
