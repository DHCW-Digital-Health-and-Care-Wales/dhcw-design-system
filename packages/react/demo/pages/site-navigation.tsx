import { NhswSiteNavigation } from '@dhcw/design-system-react';

export default function SiteNavigationPage() {
  return (
    <div className="nhsw-example-preview">
      <NhswSiteNavigation
        items={[
          { text: 'Home', href: '/', current: true }, { text: 'Appointments', href: '/error-summary', badge: '2' },
          { text: 'Results', href: '/filter' },
        ]}
      />
    </div>
  );
}
