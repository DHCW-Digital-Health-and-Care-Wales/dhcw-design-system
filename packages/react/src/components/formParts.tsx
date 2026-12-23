import type { ReactNode } from 'react';
import { css, labelCss, legendCss } from '../internal/css.js';
import type { LabelSize, LegendStyle, WithAttributes } from '../types.js';

export type NhswLabelProps = WithAttributes<'label', { htmlFor: string; size?: LabelSize }>;

/** A label for a form field. The field components draw their own. */
export function NhswLabel({ size, className, ...rest }: NhswLabelProps) {
  return <label {...rest} className={css(labelCss(size), className)} />;
}

export type NhswHintProps = WithAttributes<'div', object>;

/** Help for answering a question. The field components draw their own. */
export function NhswHint({ className, ...rest }: NhswHintProps) {
  return <div {...rest} className={css('nhsw-hint', className)} />;
}

export type NhswErrorMessageProps = WithAttributes<
  'p',
  {
    id: string;
    /** Read out before the message by screen readers. Default "Error". */
    prefix?: string;
  }
>;

/** What's wrong with an answer. The field components draw their own. */
export function NhswErrorMessage({ prefix = 'Error', className, children, ...rest }: NhswErrorMessageProps) {
  return (
    <p {...rest} className={css('nhsw-error-message', className)}>
      {prefix && <span className="nhsw-visually-hidden">{`${prefix}: `}</span>}
      {children}
    </p>
  );
}

export type NhswFieldsetProps = WithAttributes<'fieldset', { legend?: ReactNode; legendStyle?: LegendStyle }>;

/** Groups related fields under one question, such as the parts of an address. */
export function NhswFieldset({ legend, legendStyle = 'h2', className, children, ...rest }: NhswFieldsetProps) {
  return (
    <fieldset {...rest} className={css('nhsw-fieldset', className)}>
      {legend && <legend className={legendCss(legendStyle)}>{legend}</legend>}
      {children}
    </fieldset>
  );
}
