import { NhswButton, NhswTimeout } from '@dhcw/design-system-react';
import { useState } from 'react';

export default function TimeoutPage() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <NhswButton onClick={() => setShown(true)}>Show the timeout warning</NhswButton>
      {shown && (
        <NhswTimeout
          title="You're about to be logged out" countdownSeconds={62} countdownText="1 minute"
          onDismiss={() => setShown(false)}
        />
      )}
    </>
  );
}
