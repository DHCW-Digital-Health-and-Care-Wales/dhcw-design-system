import type { DateField, DatePart } from '../core/dateFields.js';
import { css } from '../internal/css.js';
import type { LegendStyle, WithAttributes } from '../types.js';
import { useFieldParts, type FieldProps } from './fieldParts.js';
import { NhswFieldset } from './formParts.js';

export type NhswDateInputProps = Omit<
  WithAttributes<
    'div',
    FieldProps<DateField> & {
      legendStyle?: LegendStyle;
      dayLabel?: string;
      monthLabel?: string;
      yearLabel?: string;
    }
  >,
  'id' | 'children'
>;

/** Day, month and year boxes, for a date the user knows, drawn from a DateField. Only the wrong boxes are marked. */
export function NhswDateInput(props: NhswDateInputProps) {
  const {
    field, onValueChange, name, errorPrefix, legendStyle,
    dayLabel = 'Day', monthLabel = 'Month', yearLabel = 'Year', className, ...rest
  } = props;
  const parts = useFieldParts(props);

  const box = (part: DatePart, label: string, maxLength: number) => {
    const id = `${field.id}-${part}`;
    const invalid = field.invalidParts.includes(part);
    return (
      <div className="nhsw-date-input__item">
        <label className="nhsw-label nhsw-date-input__label" htmlFor={id}>{label}</label>
        <input
          id={id}
          name={`${parts.name}-${part}`}
          className={css('nhsw-input nhsw-date-input__input', `nhsw-date-input__input--${part}`, invalid && 'nhsw-is-invalid')}
          type="text"
          inputMode="numeric"
          maxLength={maxLength}
          autoComplete={field.autoComplete === 'bday' ? `bday-${part}` : 'off'}
          value={field[part] ?? ''}
          onChange={(event) => {
            if (field.cannotChange) return;
            const before = field.value;
            field.setPart(part, event.target.value);
            // The value only changes when the boxes start or stop making a real date.
            if (field.value !== before) onValueChange?.(field.value);
          }}
          aria-invalid={invalid || undefined}
          disabled={field.disabled}
          readOnly={field.readOnly}
        />
      </div>
    );
  };

  return (
    <div className={parts.groupCss}>
      <NhswFieldset legend={field.label} legendStyle={legendStyle} role="group" aria-describedby={parts.describedBy}>
        {parts.hintAndError}
        <div {...rest} className={css('nhsw-date-input', className)}>
          {box('day', dayLabel, 2)}
          {box('month', monthLabel, 2)}
          {box('year', yearLabel, 4)}
        </div>
      </NhswFieldset>
    </div>
  );
}
