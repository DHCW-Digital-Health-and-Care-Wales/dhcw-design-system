import { NhswButton, NhswTabs } from '@dhcw/design-system-react';
import { useState } from 'react';

export default function TabsPage() {
  const [unread, setUnread] = useState(2);
  return (
    <>
      <NhswTabs
        items={[
          { label: 'New', count: unread, content: <p className="nhsw-body">{`You have ${unread} new results.`}</p> },
          { label: 'Read', content: <p className="nhsw-body">{`You've read ${2 - unread} results.`}</p> },
        ]}
      />
      <NhswButton onClick={() => setUnread(Math.max(unread - 1, 0))}>Mark one as read</NhswButton>
    </>
  );
}
