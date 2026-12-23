import { NhswLabel } from '@dhcw/design-system-react';

export default function LabelPage() {
  // The field components draw their own, so you only need this for a control of your own.
  return (
    <>
      <NhswLabel htmlFor="volume" size="m">Volume</NhswLabel>
      <input id="volume" type="range" />
    </>
  );
}
