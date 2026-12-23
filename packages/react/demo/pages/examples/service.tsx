import {
  NhswBottomNav, NhswCard, NhswFooter, NhswHeader, NhswHero, NhswSiteNavigation, type NavigationItem,
} from '@dhcw/design-system-react';
import { useState } from 'react';

const icon = (path: string) => (
  <svg viewBox="0 0 24 24" width="24" height="24" focusable="false"><path fill="currentColor" d={path} /></svg>
);

const LINKS: NavigationItem[] = [
  { text: 'Home', href: '/examples/service', current: true, icon: icon('M12 3 2 12h3v8h5v-6h4v6h5v-8h3z') },
  { text: 'Appointments', href: '/error-summary', badge: '2' },
  { text: 'Results', href: '/filter', icon: icon('M4 4h16v3H4zm0 6h16v3H4zm0 6h10v3H4z') },
  { text: 'Your details', href: '/summary-list' },
];

export default function ServiceExample() {
  const [searched, setSearched] = useState('');
  return (
    <>
      <NhswHeader
        serviceName="Example service" serviceHref="/examples/service" logoSrc="/nhsw-logo.svg" phaseTag="Example"
        phase="This is an example page. Nothing here is real." userName="Example user" logOutHref="/"
        logOutText="Leave the example" onSearch={setSearched}
      />
      <NhswSiteNavigation items={LINKS} />
      <NhswHero title="Manage your appointments" action={{ text: 'Back to the components', href: '/' }}>
        Book, change or cancel an appointment.
      </NhswHero>
      <main className="nhsw-main-wrapper" id="maincontent">
        <div className="nhsw-width-container">
          <p className="nhsw-body" role="status">{searched && `You searched for "${searched}".`}</p>
          <h2 className="nhsw-h2">What you can do</h2>
          <NhswCard title="Book an appointment" href="/error-summary" description="Choose a time that suits you." />
          <NhswCard title="See your results" href="/filter" description="Find results from your last tests." />
        </div>
      </main>
      <NhswFooter links={[{ text: 'Accessibility statement', href: '/' }, { text: 'Privacy policy', href: '/' }]} />
      <NhswBottomNav items={LINKS.filter((link) => link.icon)} />
    </>
  );
}
