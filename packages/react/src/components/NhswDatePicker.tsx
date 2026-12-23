import { useRef } from 'react';
import { ENGLISH_SHORT_MONTHS, type DatePickerField } from '../core/dateFields.js';
import { css } from '../internal/css.js';
import { startScripts, useBrowserLayoutEffect, useLatest } from '../internal/scripts.js';
import type { LabelSize, LegendStyle, WithAttributesNoRef } from '../types.js';
import { useFieldParts, type FieldProps } from './fieldParts.js';
import { NhswFieldset, NhswLabel } from './formParts.js';

export type NhswDatePickerProps = Omit<
  WithAttributesNoRef<
    'div',
    FieldProps<DatePickerField> & {
      /** For a single box. */
      labelSize?: LabelSize;
      /** For separate boxes. */
      legendStyle?: LegendStyle;
    }
  >,
  'id' | 'children'
>;

/**
 * A date that's easier to choose from a calendar, drawn from a DatePickerField. For a date the user knows, such as
 * their date of birth, use NhswDateInput.
 *
 * The design system's own script draws the boxes and the calendar. On Welsh pages, set its words as attributes, such
 * as data-nhsw-date-month-names, data-nhsw-date-ok and data-nhsw-date-cancel. The full list is in nhsw-date-picker.js.
 */
export function NhswDatePicker(props: NhswDatePickerProps) {
  const { field, name } = props;
  // The script reads these once, so when one changes the component is drawn afresh.
  const key = JSON.stringify([field.id, field.label, name, field.separateBoxes, field.shortMonthNames]);
  return <DatePicker key={key} {...props} />;
}

const contentsOf = (field: DatePickerField) => JSON.stringify([field.text, field.day, field.month, field.year]);

const boxOf = (picker: Element, name: string) => picker.querySelector<HTMLInputElement>(`.nhsw-date-picker__${name}`);

function setAttribute(element: Element, name: string, value: string | undefined) {
  if (value) element.setAttribute(name, value);
  else element.removeAttribute(name);
}

function DatePicker(props: NhswDatePickerProps) {
  const { field, onValueChange, name, errorPrefix, labelSize, legendStyle = 'body', className, ...rest } = props;
  const parts = useFieldParts(props);
  const root = useRef<HTMLDivElement>(null);
  const latest = useLatest({ field, onValueChange });
  // What's in the boxes, as far as we know, so they're only changed when the app changes the date.
  const inBoxes = useRef<string>(null);

  useBrowserLayoutEffect(() => {
    const picker = root.current!;
    const stop = startScripts(picker);
    inBoxes.current = null;

    // The script draws its own boxes, so React can't see them.
    const onChange = (event: Event) => {
      const { field, onValueChange } = latest.current;
      if (!(event.target as Element).closest('.nhsw-date-picker__input-group') || field.cannotChange) return;
      const before = field.value;
      const input = boxOf(picker, 'input');
      if (input) {
        field.setText(input.value);
      } else {
        const [day, month, year] = ['day', 'month', 'year'].map((part) => boxOf(picker, `part--${part}`)?.value);
        field.setParts(day, month, year);
      }
      inBoxes.current = contentsOf(field);
      if (field.value !== before) onValueChange?.(field.value);
    };
    picker.addEventListener('input', onChange);
    picker.addEventListener('change', onChange);
    return () => {
      picker.removeEventListener('input', onChange);
      picker.removeEventListener('change', onChange);
      stop();
    };
  }, []);

  // Brings the script's boxes up to date without redrawing them, so the user keeps their place.
  useBrowserLayoutEffect(() => {
    const picker = root.current!;
    const changedByApp = inBoxes.current !== contentsOf(field);
    inBoxes.current = contentsOf(field);
    const boxes = { input: field.text, 'part--day': field.day, 'part--month': field.month, 'part--year': field.year };

    for (const [name, value] of Object.entries(boxes)) {
      const box = boxOf(picker, name);
      if (!box) continue;
      if (changedByApp && box.value !== (value ?? '')) box.value = value ?? '';
      box.disabled = field.cannotChange;
      box.classList.toggle('nhsw-is-invalid', !field.isValid);
      setAttribute(box, 'aria-invalid', field.isValid ? undefined : 'true');
      if (name === 'input') setAttribute(box, 'aria-describedby', parts.describedBy);
    }
    const toggle = picker.querySelector<HTMLButtonElement>('.nhsw-date-picker__toggle');
    if (toggle) toggle.disabled = field.cannotChange;
  });

  const isEnglish = field.shortMonthNames.join() === ENGLISH_SHORT_MONTHS.join();
  // The script draws everything inside this, so React must leave it empty.
  const hook = (
    <div
      {...rest}
      ref={root}
      className={css('nhsw-date-picker', className)}
      data-module="nhsw-date-picker"
      data-input-id={field.id}
      data-input-name={parts.name}
      data-variant={field.separateBoxes ? 'separated' : undefined}
      data-describedby={field.separateBoxes ? undefined : parts.describedBy}
      data-value={field.text ?? undefined}
      data-disabled={field.cannotChange ? '' : undefined}
      data-invalid={parts.invalid && ''}
      data-nhsw-date-short-month-names={isEnglish ? undefined : field.shortMonthNames.join()}
    />
  );

  return (
    <div className={parts.groupCss}>
      {field.separateBoxes ? (
        <NhswFieldset legend={field.label} legendStyle={legendStyle} role="group" aria-describedby={parts.describedBy}>
          {parts.hintAndError}
          {hook}
        </NhswFieldset>
      ) : (
        <>
          <NhswLabel htmlFor={field.id} size={labelSize}>{field.label}</NhswLabel>
          {parts.hintAndError}
          {hook}
        </>
      )}
    </div>
  );
}
