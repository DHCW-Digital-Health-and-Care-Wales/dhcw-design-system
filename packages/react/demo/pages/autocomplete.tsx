import { AutocompleteField, NhswAutocomplete, useFields } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

const TOWNS = ['Bangor', 'Barry', 'Cardiff', 'Cardigan', 'Newport', 'Swansea', 'Wrexham'];
const SCHOOLS = [
  { value: 'S1', text: 'Example High School', secondaryText: 'Example Town' },
  { value: 'S2', text: 'Example Park Primary School', secondaryText: 'Example Town' },
];

// This would normally ask your server.
const findSchools = async (query: string) => SCHOOLS.filter((s) => s.text.toLowerCase().includes(query.toLowerCase()));

export default function AutocompletePage() {
  const { town, school } = useFields(() => ({
    town: new AutocompleteField('town', 'Nearest town', {
      options: TOWNS.map((text) => ({ value: text, text })),
      required: 'Enter your nearest town',
      notChosenMessage: 'Select a town from the list',
    }),
    school: new AutocompleteField('school', 'School', { hint: 'Try "example"' }),
  }));
  return (
    <>
      <Try field={town} answer={(value) => `You chose ${value}.`}><NhswAutocomplete field={town} width="two-thirds" /></Try>
      <h2 className="nhsw-h2">With your own search</h2>
      <NhswAutocomplete field={school} search={findSchools} minLength={2} width="two-thirds" />
      <p className="nhsw-body" role="status">{`The school's code: ${school.value ?? 'none yet'}`}</p>
    </>
  );
}
