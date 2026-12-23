import type { AnyField } from '../core/field.js';
import { CheckboxesField, RadiosField, type FieldOption } from '../core/fields.js';
import { DateField, DatePickerField } from '../core/dateFields.js';

export const optionId = (fieldId: string, index: number) => `${fieldId}-${index + 1}`;

const firstEnabled = (options: readonly FieldOption[]) => Math.max(options.findIndex((o) => !o.disabled), 0);

/** The id of the control to move to from an error: the first option, or the first wrong part of a date. */
export function focusTargetId(field: AnyField): string {
  if (field instanceof RadiosField || field instanceof CheckboxesField) {
    return optionId(field.id, firstEnabled(field.options));
  }
  if (field instanceof DateField && !(field instanceof DatePickerField && !field.separateBoxes)) {
    return `${field.id}-${field.invalidParts[0] ?? 'day'}`;
  }
  return field.id;
}

// The question to scroll into view: the legend or the label. This is the same rule as legendOrLabelFor in the design
// system's own script (nhsw-behaviours.js). Outside radios and checkboxes, the legend is used only when it's
// close enough for both to fit on the screen.
function legendOrLabelFor(input: HTMLElement): Element | null {
  const legend = input.closest('fieldset')?.querySelector('legend');
  if (legend) {
    if (input instanceof HTMLInputElement && (input.type === 'checkbox' || input.type === 'radio')) return legend;
    const box = input.getBoundingClientRect();
    if (box.height && box.bottom - legend.getBoundingClientRect().top < window.innerHeight / 2) return legend;
  }
  return document.querySelector(`label[for="${CSS.escape(input.id)}"]`) ?? input.closest('label');
}

/** Moves focus to a field and scrolls its question into view, as the design system's error summary does. */
export function focusField(id: string) {
  const field = document.getElementById(id);
  const question = field && legendOrLabelFor(field);
  question?.scrollIntoView();
  field?.focus({ preventScroll: Boolean(question) });
}

/** Moves focus to the main content. */
export function focusMain(id: string) {
  const main = document.getElementById(id);
  if (main && !main.hasAttribute('tabindex')) {
    // Focusable only for now, so clicking in the page later doesn't put a focus outline round it.
    main.setAttribute('tabindex', '-1');
    main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
  }
  main?.focus();
}
