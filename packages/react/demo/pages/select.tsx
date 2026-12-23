import { NhswSelect, SelectField, useFields } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

export default function SelectPage() {
  const { region } = useFields(() => ({
    region: new SelectField('region', 'Region', [
      { value: '', text: 'Select a region' }, { value: 'north', text: 'North Wales' }, { value: 'south', text: 'South Wales' },
    ], { value: '', required: 'Select a region' }),
  }));
  return <Try field={region}><NhswSelect field={region} /></Try>;
}
