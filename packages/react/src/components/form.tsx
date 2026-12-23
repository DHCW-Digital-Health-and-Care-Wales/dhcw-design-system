import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { AnyField } from '../core/field.js';
import { fieldsWithErrors, validateAll } from '../core/form.js';
import { css } from '../internal/css.js';
import { focusField, focusTargetId } from '../internal/focus.js';
import type { WithAttributes, WithAttributesNoRef } from '../types.js';
import { useFieldChanges } from '../useFields.js';

interface FormState {
  fields: readonly AnyField[];
  submits: number;
}

const FormContext = createContext<FormState | null>(null);

export type NhswFormProps = Omit<
  WithAttributes<
    'form',
    {
      /** Checked when the form is submitted. Put them in page order, for the error summary. */
      fields: readonly AnyField[];
      onValidSubmit?: (event: FormEvent<HTMLFormElement>) => void;
      onInvalidSubmit?: (event: FormEvent<HTMLFormElement>) => void;
    }
  >,
  'onSubmit' | 'noValidate'
>;

/**
 * A form that checks its fields when it's submitted. An NhswErrorSummary inside it lists the errors and takes focus.
 * The browser's own pop-up errors are off, so users see the DHCW ones.
 */
export function NhswForm({ fields, onValidSubmit, onInvalidSubmit, children, ...rest }: NhswFormProps) {
  const [submits, setSubmits] = useState(0);
  return (
    <form
      {...rest}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const isValid = validateAll(fields);
        setSubmits((n) => n + 1);
        (isValid ? onValidSubmit : onInvalidSubmit)?.(event);
      }}
    >
      <FormContext value={{ fields, submits }}>{children}</FormContext>
    </form>
  );
}

export type NhswErrorSummaryProps = WithAttributesNoRef<
  'div',
  {
    /** In page order. Default: the fields of the NhswForm it's in. */
    fields?: readonly AnyField[];
    titleText?: string;
    titleId?: string;
    description?: ReactNode;
    /** Whether it takes focus when there are errors. Default true. */
    autoFocus?: boolean;
  }
>;

/**
 * Lists every field with an error, and links to each one. It shows nothing while there are none. In an NhswForm it
 * takes focus after each submit with errors. Anywhere else, it takes focus when errors first appear.
 */
export function NhswErrorSummary(props: NhswErrorSummaryProps) {
  const form = useContext(FormContext);
  const {
    fields = form?.fields, titleText = 'There is a problem', titleId = 'error-summary-title', description,
    autoFocus = true, className, ...rest
  } = props;
  if (!fields) throw new Error('NhswErrorSummary needs fields, or to be inside an NhswForm.');

  useFieldChanges(fields);
  const errors = fieldsWithErrors(fields);
  const summary = useRef<HTMLDivElement>(null);
  const focusWhen = form ? form.submits : Number(errors.length > 0);
  useEffect(() => {
    if (focusWhen > 0 && autoFocus) summary.current?.focus();
    // Only when focusWhen changes, so focus never moves while the user is typing.
  }, [focusWhen]);

  if (errors.length === 0) return null;
  return (
    <div {...rest} ref={summary} className={css('nhsw-error-summary', className)} aria-labelledby={titleId} role="alert" tabIndex={-1}>
      <h2 className="nhsw-h3 nhsw-error-summary__title" id={titleId}>{titleText}</h2>
      {description && <p className="nhsw-body">{description}</p>}
      <ul className="nhsw-error-summary__list">
        {errors.map((field) => {
          const target = focusTargetId(field);
          return (
            <li key={field.id}>
              <a
                className="nhsw-link nhsw-error-summary__link"
                href={`#${target}`}
                onClick={(event) => {
                  event.preventDefault();
                  focusField(target);
                }}
              >
                {field.error}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
