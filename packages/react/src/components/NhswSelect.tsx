import { useRef } from 'react';
import type { SelectField } from '../core/fields.js';
import { css, widthCss } from '../internal/css.js';
import { useBrowserLayoutEffect } from '../internal/scripts.js';
import type { InputWidth, LabelSize, WithAttributesNoRef } from '../types.js';
import { useFieldParts, type FieldProps } from './fieldParts.js';
import { NhswLabel } from './formParts.js';

export type NhswSelectProps = Omit<
  WithAttributesNoRef<'select', FieldProps<SelectField> & { width?: InputWidth; labelSize?: LabelSize }>,
  'value' | 'defaultValue' | 'onChange' | 'id' | 'disabled' | 'multiple'
>;

/** A drop-down list, drawn from a SelectField. Use it only as a last resort: radios are easier for a few options. */
export function NhswSelect(props: NhswSelectProps) {
  const { field, onValueChange, name, errorPrefix, width, labelSize, className, ...rest } = props;
  const parts = useFieldParts(props);
  const select = useRef<HTMLSelectElement>(null);

  // React shows the first option when none is chosen, which would look like an answer the field doesn't have.
  useBrowserLayoutEffect(() => {
    if (field.value === null && !field.options.some((o) => o.value === '')) select.current!.selectedIndex = -1;
  });

  return (
    <div className={parts.groupCss}>
      <NhswLabel htmlFor={field.id} size={labelSize}>{field.label}</NhswLabel>
      {parts.hintAndError}
      <select
        {...rest}
        ref={select}
        className={css('nhsw-select', parts.invalid && 'nhsw-is-invalid', widthCss('nhsw-select', width), className)}
        id={field.id}
        name={parts.name}
        aria-describedby={parts.describedBy}
        aria-invalid={parts.invalid}
        disabled={field.cannotChange}
        value={field.value ?? ''}
        onChange={(event) => {
          if (field.cannotChange || !field.isAllowed(event.target.value)) return;
          field.value = event.target.value;
          onValueChange?.(field.value);
        }}
      >
        {field.options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>{option.text}</option>
        ))}
      </select>
    </div>
  );
}
