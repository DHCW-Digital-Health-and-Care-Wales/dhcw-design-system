import { NhswFieldset, NhswTextInput, TextField, useFields } from '@dhcw/design-system-react';

export default function FieldsetPage() {
  const { street, town } = useFields(() => ({
    street: new TextField('street', 'Address line 1', { autoComplete: 'address-line1' }),
    town: new TextField('town', 'Town or city', { autoComplete: 'address-level2' }),
  }));
  return (
    <NhswFieldset legend="What is your address?">
      <NhswTextInput field={street} />
      <NhswTextInput field={town} width="two-thirds" />
    </NhswFieldset>
  );
}
