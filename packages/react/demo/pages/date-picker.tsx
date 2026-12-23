import { DatePickerField, NhswDatePicker, useFields, type IsoDate } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

const inWords = (date: IsoDate) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function DatePickerPage() {
  const { booking, followUp } = useFields(() => ({
    booking: new DatePickerField('booking', 'Booking date', { hint: 'For example, 27-Jun-2025', required: 'Enter a booking date' }),
    followUp: new DatePickerField('follow-up', 'Follow-up date', { separateBoxes: true }),
  }));
  return (
    <>
      <Try field={booking} answer={(value) => `You chose ${inWords(value)}.`}><NhswDatePicker field={booking} /></Try>
      <NhswDatePicker field={followUp} />
      <p className="nhsw-body" role="status">{`The date: ${followUp.value ? inWords(followUp.value) : 'none yet'}`}</p>
    </>
  );
}
