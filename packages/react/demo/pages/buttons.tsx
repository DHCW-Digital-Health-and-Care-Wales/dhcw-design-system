import { NhswButton, NhswButtonGroup } from '@dhcw/design-system-react';
import { useState } from 'react';

export default function ButtonsPage() {
  const [saves, setSaves] = useState(0);
  return (
    <>
      <NhswButtonGroup>
        <NhswButton variant="primary" onClick={() => setSaves(saves + 1)}>Save</NhswButton>
        <NhswButton variant="secondary" href="/">Cancel</NhswButton>
        <NhswButton variant="warning">Delete</NhswButton>
        <NhswButton disabled>Not available</NhswButton>
      </NhswButtonGroup>
      <p className="nhsw-body" role="status">{`Saved ${saves} times.`}</p>
    </>
  );
}
