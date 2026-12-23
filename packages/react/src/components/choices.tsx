import { Fragment, type ReactNode } from 'react';
import type { CheckboxesField, FieldOption, RadiosField } from '../core/fields.js';
import { css } from '../internal/css.js';
import { optionId } from '../internal/focus.js';
import type { LegendStyle, WithAttributes } from '../types.js';
import { useFieldParts, type FieldProps } from './fieldParts.js';
import { NhswFieldset } from './formParts.js';
import { NhswField } from './NhswField.js';

interface ChoicesProps<F extends RadiosField | CheckboxesField> extends FieldProps<F> {
  legendStyle?: LegendStyle;
  small?: boolean;
  inline?: boolean;
  /** Your own follow-up markup, by option value. Used instead of the option's followUps. */
  followUpContent?: Record<string, ReactNode>;
}

export type NhswRadiosProps = Omit<WithAttributes<'div', ChoicesProps<RadiosField>>, 'id' | 'children'>;

/** One answer from a few options, drawn from a RadiosField. The label is the question. */
export function NhswRadios(props: NhswRadiosProps) {
  const { field, onValueChange } = props;
  return (
    <Choices
      {...props}
      block="nhsw-radios"
      type="radio"
      isChosen={(option) => option.value === field.value}
      divider={(option) => option.dividerBefore}
      onChoose={(option) => {
        if (!field.isAllowed(option.value)) return;
        field.value = option.value;
        onValueChange?.(field.value);
      }}
    />
  );
}

export type NhswCheckboxesProps = Omit<
  WithAttributes<
    'div',
    ChoicesProps<CheckboxesField> & {
      /** Shown above the first exclusive option. Default "or". */
      dividerText?: string;
    }
  >,
  'id' | 'children'
>;

/** Any number of answers from a list, drawn from a CheckboxesField. The label is the question. */
export function NhswCheckboxes({ dividerText = 'or', ...props }: NhswCheckboxesProps) {
  const { field, onValueChange } = props;
  return (
    <Choices
      {...props}
      block="nhsw-checkboxes"
      type="checkbox"
      isChosen={(option) => field.isChecked(option.value)}
      divider={(option, before) =>
        option.dividerBefore ?? (option.exclusive && before && !before.exclusive ? dividerText : undefined)
      }
      onChoose={(option, checked) => {
        field.setChecked(option.value, checked);
        onValueChange?.(field.value);
      }}
    />
  );
}

type AnyChoicesProps = Omit<WithAttributes<'div', ChoicesProps<any>>, 'id' | 'children'> & {
  block: string;
  type: 'radio' | 'checkbox';
  isChosen: (option: FieldOption) => boolean;
  divider: (option: FieldOption, before?: FieldOption) => string | undefined;
  onChoose: (option: FieldOption, checked: boolean) => void;
};

function Choices(props: AnyChoicesProps) {
  const {
    field, onValueChange, name, errorPrefix, legendStyle, small, inline, followUpContent,
    block, type, isChosen, divider, onChoose, className, ...rest
  } = props;
  const choices = field as RadiosField | CheckboxesField;
  const parts = useFieldParts(props);

  return (
    <div className={parts.groupCss}>
      <NhswFieldset legend={choices.label} legendStyle={legendStyle} aria-describedby={parts.describedBy}>
        {parts.hintAndError}
        <div {...rest} className={css(block, small && `${block}--small`, inline && `${block}--inline`, className)}>
          {choices.options.map((option, i) => {
            const id = optionId(choices.id, i);
            const hintId = option.hint && `${id}-hint`;
            const dividerText = divider(option, choices.options[i - 1]);
            const followUp =
              followUpContent?.[option.value] ??
              option.followUps?.map((followUpField) => (
                <NhswField key={followUpField.id} field={followUpField} legendStyle="label" errorPrefix={errorPrefix} />
              ));
            const followUpId = followUp ? `conditional-${id}` : undefined;
            const chosen = isChosen(option);

            return (
              <Fragment key={option.value}>
                {dividerText && <div className={`${block}__divider`}>{dividerText}</div>}
                <div className={`${block}__item`}>
                  <input
                    className={`${block}__input`}
                    id={id}
                    name={parts.name}
                    type={type}
                    value={option.value}
                    checked={chosen}
                    disabled={option.disabled || choices.cannotChange}
                    aria-describedby={hintId}
                    aria-invalid={parts.invalid}
                    aria-controls={followUpId}
                    data-aria-controls={followUpId}
                    data-checkbox-exclusive={option.exclusive && type === 'checkbox' ? '' : undefined}
                    onChange={(event) => {
                      if (!choices.cannotChange) onChoose(option, event.target.checked);
                    }}
                  />
                  <label className={`nhsw-label ${block}__label`} htmlFor={id}>{option.text}</label>
                  {hintId && <div className={`nhsw-hint ${block}__hint`} id={hintId}>{option.hint}</div>}
                </div>
                {followUpId && (
                  <div
                    className={css(`${block}__conditional`, !chosen && `${block}__conditional--hidden`)}
                    id={followUpId}
                    aria-live={type === 'checkbox' ? 'polite' : undefined}
                  >
                    {followUp}
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      </NhswFieldset>
    </div>
  );
}
