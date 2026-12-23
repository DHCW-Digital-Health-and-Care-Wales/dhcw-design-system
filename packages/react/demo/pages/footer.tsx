import { NhswFooter } from '@dhcw/design-system-react';

export default function FooterPage() {
  return (
    <div className="nhsw-example-preview">
      <NhswFooter
        links={[{ text: 'Accessibility statement', href: '/' }, { text: 'Privacy policy', href: '/' }]}
      />
    </div>
  );
}
