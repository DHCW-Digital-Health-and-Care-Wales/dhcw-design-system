import { useRef } from 'react';
import type { FileUploadField } from '../core/fields.js';
import { FileTypeRule, type ChosenFile } from '../core/validation.js';
import { css } from '../internal/css.js';
import { useBrowserLayoutEffect } from '../internal/scripts.js';
import type { LabelSize, WithAttributes } from '../types.js';
import { NhswButton } from './actions.js';
import { useFieldParts, type FieldProps } from './fieldParts.js';
import { NhswLabel } from './formParts.js';

export type NhswFileUploadProps = Omit<
  WithAttributes<
    'div',
    FieldProps<FileUploadField> & {
      /** Called with the browser's own files, to read or send them. */
      onFilesChosen?: (files: File[]) => void;
      labelSize?: LabelSize;
      /** File types to offer. Default: the ones in the field's FileTypeRule. */
      accept?: string;
      statusText?: string;
      chooseFileText?: string;
      dropHintText?: string;
      reverse?: boolean;
      fullWidth?: boolean;
    }
  >,
  'id' | 'children'
>;

/**
 * Chooses files, drawn from a FileUploadField. Never trust a file's name, type or contents: check them on the server
 * before you store or open it.
 */
export function NhswFileUpload(props: NhswFileUploadProps) {
  const {
    field, onValueChange, name, errorPrefix, onFilesChosen, labelSize, accept,
    statusText = 'No file chosen', chooseFileText = 'Choose file', dropHintText = 'or drop file',
    reverse, fullWidth, className, ...rest
  } = props;
  const parts = useFieldParts(props);
  const input = useRef<HTMLInputElement>(null);
  const inBrowser = useRef<readonly ChosenFile[]>(null);
  // Only the first name is shown, as in the design system's script.
  const firstFile = field.value?.[0];
  const status = firstFile?.name ?? statusText;
  const allowed = field.rules.find((rule) => rule instanceof FileTypeRule)?.extensions.join();

  // When the app clears or changes the files, empty the browser's box too. Otherwise it still holds the old ones,
  // and wouldn't tell us if the user chose the same file again.
  useBrowserLayoutEffect(() => {
    if (inBrowser.current && inBrowser.current !== field.value) {
      inBrowser.current = null;
      input.current!.value = '';
    }
  });

  return (
    <div className={parts.groupCss}>
      <NhswLabel htmlFor={field.id} size={labelSize}>{field.label}</NhswLabel>
      {parts.hintAndError}
      <div
        {...rest}
        className={css(
          'nhsw-file-upload',
          firstFile && 'nhsw-file-upload--has-file',
          reverse && 'nhsw-file-upload--reverse',
          fullWidth && 'nhsw-file-upload--full',
          className,
        )}
      >
        {/* Inside tabs, the design system's script changes this text too. The key makes React draw it afresh, so ours wins. */}
        <span key={status} className={css('nhsw-file-upload__status', firstFile && 'nhsw-file-upload__status--filled')}>
          {status}
        </span>
        <div className="nhsw-file-upload__actions">
          <input
            ref={input}
            className={css('nhsw-file-upload__input', parts.invalid && 'nhsw-is-invalid')}
            id={field.id}
            name={parts.name}
            type="file"
            multiple={field.multiple}
            accept={accept ?? allowed}
            disabled={field.cannotChange}
            aria-describedby={parts.describedBy}
            aria-invalid={parts.invalid}
            onChange={(event) => {
              if (field.cannotChange) return;
              const files = [...(event.target.files ?? [])];
              const chosen = files.map(({ name, size, type }) => ({ name, size, type }));
              inBrowser.current = chosen;
              field.value = chosen;
              onValueChange?.(field.value);
              onFilesChosen?.(files);
            }}
          />
          <NhswButton htmlFor={field.id} variant="secondary" inline className="nhsw-file-upload__button">{chooseFileText}</NhswButton>
          {dropHintText && <span className="nhsw-file-upload__hint">{dropHintText}</span>}
        </div>
      </div>
    </div>
  );
}
