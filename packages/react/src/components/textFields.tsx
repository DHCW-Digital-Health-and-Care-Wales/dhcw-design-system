import type { ReactNode } from 'react';
import type { TextAreaField, TextField } from '../core/fields.js';
import { MaxLengthRule } from '../core/validation.js';
import { css, widthCss } from '../internal/css.js';
import { useScripts } from '../internal/scripts.js';
import type { InputWidth, LabelSize, WithAttributes } from '../types.js';
import { useFieldParts, type FieldProps } from './fieldParts.js';
import { NhswHint, NhswLabel } from './formParts.js';

interface TextProps<F extends TextField> extends FieldProps<F> {
  labelSize?: LabelSize;
  /** Shows how many characters are left. The field needs a MaxLengthRule, which sets the limit. */
  showCharacterCount?: boolean;
  /** Shown until the script starts counting. */
  characterCountText?: string;
}

/** The value comes from the field, so these can't be set as attributes. */
type SetByField = 'value' | 'defaultValue' | 'onChange' | 'id' | 'disabled' | 'readOnly' | 'maxLength';

function countedLength({ field, showCharacterCount }: TextProps<TextField>) {
  if (!showCharacterCount) return undefined;
  const rule = field.rules.find((r) => r instanceof MaxLengthRule);
  if (!rule) throw new Error(`To show a character count, add a MaxLengthRule to the field "${field.id}".`);
  return rule.maxLength;
}

/** What a text input and a textarea have in common. */
function useTextParts(props: TextProps<TextField>) {
  const { field, showCharacterCount, onValueChange } = props;
  const parts = useFieldParts(props);
  const root = useScripts<HTMLDivElement>(showCharacterCount);
  const limit = countedLength(props);
  const countId = `${field.id}-count`;
  return {
    ...parts,
    root,
    countId,
    countText: props.characterCountText ?? `You have ${limit} characters remaining`,
    control: {
      id: field.id,
      name: parts.name,
      value: field.value ?? '',
      onChange: (event: { target: { value: string } }) => {
        if (field.cannotChange) return;
        field.value = event.target.value;
        onValueChange?.(field.value);
      },
      disabled: field.disabled,
      readOnly: field.readOnly,
      maxLength: limit,
      'data-max-length': limit,
      'data-max-length-target': showCharacterCount ? countId : undefined,
      'aria-describedby': css(parts.describedBy, showCharacterCount && countId) || undefined,
      'aria-invalid': parts.invalid,
    },
  };
}

// The script reads the limit once, so a different limit or field draws the component afresh.
const scriptKey = (props: TextProps<TextField>) => `${props.field.id} ${countedLength(props)}`;

export type NhswTextInputProps = Omit<
  WithAttributes<
    'input',
    TextProps<TextField> & {
      width?: InputWidth;
      /** Shown before the box, such as "£". Screen readers don't read it, so the label must say it too. */
      prefix?: string;
      /** Shown after the box, such as "kg". Screen readers don't read it, so the label must say it too. */
      suffix?: string;
    }
  >,
  SetByField
>;

/** One line of text, drawn from a TextField. */
export function NhswTextInput(props: NhswTextInputProps) {
  return <TextInput key={scriptKey(props)} {...props} />;
}

function TextInput(props: NhswTextInputProps) {
  const {
    field, onValueChange, name, errorPrefix, labelSize, showCharacterCount, characterCountText,
    width, prefix, suffix, className, ...rest
  } = props;
  const { root, groupCss, hintAndError, control, countId, countText, invalid } = useTextParts(props);
  const input: ReactNode = (
    <input
      type="text"
      autoComplete={field.autoComplete}
      {...rest}
      {...control}
      className={css('nhsw-input', invalid && 'nhsw-is-invalid', widthCss('nhsw-input', width), className)}
    />
  );

  return (
    <div className={groupCss} ref={root}>
      <NhswLabel htmlFor={field.id} size={labelSize}>{field.label}</NhswLabel>
      {hintAndError}
      {prefix || suffix ? (
        <div className="nhsw-input-wrapper">
          {prefix && <div className="nhsw-input-wrapper__prefix" aria-hidden="true">{prefix}</div>}
          {input}
          {suffix && <div className="nhsw-input-wrapper__suffix" aria-hidden="true">{suffix}</div>}
        </div>
      ) : (
        input
      )}
      {showCharacterCount && <NhswHint id={countId}>{countText}</NhswHint>}
    </div>
  );
}

export type NhswTextAreaProps = Omit<
  WithAttributes<
    'textarea',
    TextProps<TextAreaField> & {
      size?: 'small' | 'large' | 'xlarge';
      fullWidth?: boolean;
      /** Whether the user can drag it bigger. Default true. */
      resizable?: boolean;
    }
  >,
  SetByField
>;

/** For answers of more than one line, drawn from a TextAreaField. */
export function NhswTextArea(props: NhswTextAreaProps) {
  return <TextArea key={scriptKey(props)} {...props} />;
}

function TextArea(props: NhswTextAreaProps) {
  const {
    field, onValueChange, name, errorPrefix, labelSize, showCharacterCount, characterCountText,
    size, fullWidth, resizable = true, rows = 5, className, ...rest
  } = props;
  const { root, groupCss, hintAndError, control, countId, countText, invalid } = useTextParts(props);

  return (
    <div className={groupCss} ref={root}>
      <NhswLabel htmlFor={field.id} size={labelSize}>{field.label}</NhswLabel>
      {hintAndError}
      <textarea
        rows={rows}
        autoComplete={field.autoComplete}
        {...rest}
        {...control}
        className={css(
          'nhsw-textarea',
          invalid && 'nhsw-is-invalid',
          size && `nhsw-textarea--${size}`,
          fullWidth && 'nhsw-textarea--full',
          !resizable && 'nhsw-textarea--fixed',
          className,
        )}
      />
      {showCharacterCount && <NhswHint id={countId} className="nhsw-textarea__count">{countText}</NhswHint>}
    </div>
  );
}
