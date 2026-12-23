import { NhswBreadcrumb } from '@dhcw/design-system-react';

export default function BreadcrumbsPage() {
  return (
    <NhswBreadcrumb
      aria-label="Example breadcrumb"
      items={[{ text: 'Home', href: '/' }, { text: 'Appointments', href: '/error-summary' }]}
    />
  );
}
