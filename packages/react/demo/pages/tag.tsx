import { NhswTag, NhswTagGroup } from '@dhcw/design-system-react';

export default function TagPage() {
  return (
    <>
      <p className="nhsw-body"><NhswTag>Active</NhswTag> <NhswTag colour="green">Complete</NhswTag> <NhswTag colour="red">Urgent</NhswTag></p>
      <p className="nhsw-body"><NhswTagGroup category="Flu" status="Due vaccination" statusColour="orange" /></p>
    </>
  );
}
