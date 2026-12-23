import type { ReactNode } from 'react';
import { DateField, DatePickerField } from '../core/dateFields.js';
import type { AnyField } from '../core/field.js';
import {
  AutocompleteField, CheckboxesField, FileUploadField, RadiosField, SelectField, TextAreaField, TextField,
} from '../core/fields.js';
import type { LegendStyle } from '../types.js';
import { NhswCheckboxes, NhswRadios } from './choices.js';
import type { FieldProps } from './fieldParts.js';
import { NhswAutocomplete } from './NhswAutocomplete.js';
import { NhswDateInput } from './NhswDateInput.js';
import { NhswDatePicker } from './NhswDatePicker.js';
import { NhswFileUpload } from './NhswFileUpload.js';
import { NhswSelect } from './NhswSelect.js';
import { NhswTextArea, NhswTextInput } from './textFields.js';

export interface NhswFieldProps extends FieldProps<AnyField> {
  /** For fields whose question is a legend. */
  legendStyle?: LegendStyle;
  /** Any other props for the field's own component. */
  [prop: string]: unknown;
}

/** Draws any field with the right component. */
export function NhswField({ field, legendStyle, ...rest }: NhswFieldProps): ReactNode {
  const legend = legendStyle && { legendStyle };
  // The more specific types come first: a TextAreaField is also a TextField.
  if (field instanceof RadiosField) return <NhswRadios field={field} {...legend} {...rest} />;
  if (field instanceof CheckboxesField) return <NhswCheckboxes field={field} {...legend} {...rest} />;
  if (field instanceof SelectField) return <NhswSelect field={field} {...rest} />;
  if (field instanceof AutocompleteField) return <NhswAutocomplete field={field} {...rest} />;
  if (field instanceof FileUploadField) return <NhswFileUpload field={field} {...rest} />;
  if (field instanceof DatePickerField) return <NhswDatePicker field={field} {...legend} {...rest} />;
  if (field instanceof DateField) return <NhswDateInput field={field} {...legend} {...rest} />;
  if (field instanceof TextAreaField) return <NhswTextArea field={field} {...rest} />;
  if (field instanceof TextField) return <NhswTextInput field={field} {...rest} />;
  throw new Error(`NhswField doesn't know how to draw the field "${field.id}". Use your own component for it.`);
}
