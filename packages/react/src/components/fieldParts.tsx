import type { ReactNode } from 'react';
import type { AnyField } from '../core/field.js';
import { css } from '../internal/css.js';
import { useFieldChanges } from '../useFields.js';
import { NhswErrorMessage, NhswHint } from './formParts.js';

/** Props every field component has. The field itself provides the label, hint, value, state and error. */
export interface FieldProps<F extends AnyField> {
  field: F;
  /** Called after the user changes the answer. */
  onValueChange?: (value: F['value']) => void;
  /** The name the answer is sent with when a form is posted. Default: the field's id. */
  name?: string;
  /** Read out before the error by screen readers. Default "Error". Set it to the Welsh word on Welsh pages. */
  errorPrefix?: string;
}

export interface FieldParts {
  name: string;
  groupCss: string;
  hintAndError: ReactNode;
  describedBy: string | undefined;
  /** True or undefined, so the attribute is left out when the answer is fine. */
  invalid: true | undefined;
}

/** Listens to a field, and works out what all the field components have in common. */
export function useFieldParts({ field, name, errorPrefix }: FieldProps<AnyField>): FieldParts {
  useFieldChanges([field]);
  const hintId = field.hint && `${field.id}-hint`;
  const errorId = !field.isValid && `${field.id}-error`;
  return {
    name: name || field.id,
    groupCss: css('nhsw-form-group', !field.isValid && 'nhsw-form-group--error'),
    hintAndError: (
      <>
        {hintId && <NhswHint id={hintId}>{field.hint}</NhswHint>}
        {errorId && (
          <NhswErrorMessage id={errorId} prefix={errorPrefix}>
            {field.error}
          </NhswErrorMessage>
        )}
      </>
    ),
    describedBy: css(hintId, errorId) || undefined,
    invalid: field.isValid ? undefined : true,
  };
}
