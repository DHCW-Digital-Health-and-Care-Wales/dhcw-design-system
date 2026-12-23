import { useId, useRef } from 'react';
import type { AutocompleteField, AutocompleteOption } from '../core/fields.js';
import { css, widthCss } from '../internal/css.js';
import { startScripts, useBrowserLayoutEffect, useLatest } from '../internal/scripts.js';
import type { InputWidth, LabelSize, WithAttributes } from '../types.js';
import { useFieldParts, type FieldProps } from './fieldParts.js';
import { NhswLabel } from './formParts.js';

export type NhswAutocompleteProps = Omit<
  WithAttributes<
    'input',
    FieldProps<AutocompleteField> & {
      /** Your own search, for a field without options. */
      search?: (query: string) => Promise<readonly AutocompleteOption[]> | readonly AutocompleteOption[];
      /** An address that returns matches as JSON, for a field without options. */
      sourceUrl?: string;
      /** How many characters to type before it searches. Default 1. */
      minLength?: number;
      /** How long to wait after the user stops typing, in milliseconds. Default 0. */
      searchDelay?: number;
      width?: InputWidth;
      labelSize?: LabelSize;
      instructionsText?: string;
      noResultsText?: string;
      loadingText?: string;
      failedText?: string;
      retryText?: string;
      resultsOneText?: string;
      resultsOtherText?: string;
      selectedText?: string;
    }
  >,
  'value' | 'defaultValue' | 'onChange' | 'id' | 'type' | 'disabled' | 'readOnly'
>;

/**
 * Chooses one item from a long list by typing, drawn from an AutocompleteField. The items come from the field's
 * options, `search` or `sourceUrl`. The design system's own script shows the matches and handles the keyboard and
 * screen readers. When a form is posted, the chosen item's value has the field's name, then "-value".
 */
export function NhswAutocomplete(props: NhswAutocompleteProps) {
  const { field, search, sourceUrl, minLength, searchDelay } = props;
  if (!field.options && !search && !sourceUrl) {
    throw new Error(`The autocomplete "${field.id}" has nothing to search. Give its field options, or set search or sourceUrl.`);
  }
  // The script reads these once, so when one changes the component is drawn afresh and never offers an old list.
  const key = JSON.stringify([field.id, field.options, sourceUrl, Boolean(search), minLength, searchDelay]);
  return <Autocomplete key={key} {...props} />;
}

type SearchFunction = (query: string, done: (results: unknown, error?: unknown) => void) => void;

function Autocomplete(props: NhswAutocompleteProps) {
  const {
    field, onValueChange, name, errorPrefix, search, sourceUrl, minLength = 1, searchDelay = 0, width, labelSize,
    instructionsText = 'When results are available, use the up and down arrows to review them and Enter to select. ' +
      'On a touch device, explore by touch or swipe.',
    noResultsText, loadingText, failedText, retryText, resultsOneText, resultsOtherText, selectedText,
    className, ...rest
  } = props;
  const parts = useFieldParts(props);
  const root = useRef<HTMLDivElement>(null);
  const latest = useLatest({ field, onValueChange, search });
  const searchName = `nhswSearch${useId().replace(/\W/g, '')}`;
  const instructionsId = `${field.id}-instructions`;

  useBrowserLayoutEffect(() => {
    const group = root.current!;
    const found = new Map<string, AutocompleteOption>();

    // The script finds a search by the name of a global function, so make one while this is on the page.
    const globals = window as unknown as Record<string, SearchFunction | undefined>;
    if (latest.current.search) {
      globals[searchName] = async (query, done) => {
        try {
          const results = (await latest.current.search?.(query)) ?? [];
          results.forEach((option) => found.set(option.value, option));
          done(results);
        } catch (error) {
          done(null, error);
        }
      };
    }
    const stop = startScripts(group);

    // The script sets the chosen value without raising an event, so compare it before and after each key or click.
    const input = group.querySelector<HTMLInputElement>('.nhsw-autocomplete__input')!;
    const value = group.querySelector<HTMLInputElement>('.nhsw-autocomplete__value')!;
    let before = '';
    const lookBefore = () => {
      before = value.value;
    };
    const lookAfter = () => {
      const { field, onValueChange, search } = latest.current;
      const chosen = value.value;
      if (!chosen || chosen === before || field.cannotChange) return;
      const option = field.options
        ? field.options.find((o) => o.value === chosen)
        : search
          ? found.get(chosen)
          : { value: chosen, text: input.value };
      if (!option) return;
      field.choose(option);
      onValueChange?.(field.value);
    };
    for (const type of ['keydown', 'mousedown']) {
      group.addEventListener(type, lookBefore, true);
      group.addEventListener(type, lookAfter);
    }

    return () => {
      for (const type of ['keydown', 'mousedown']) {
        group.removeEventListener(type, lookBefore, true);
        group.removeEventListener(type, lookAfter);
      }
      stop();
      delete globals[searchName];
    };
  }, []);

  return (
    <div
      ref={root}
      className={css(parts.groupCss, 'nhsw-autocomplete')}
      data-module="nhsw-autocomplete"
      data-min-length={minLength === 1 ? undefined : minLength}
      data-search-delay={searchDelay || undefined}
      data-source-url={sourceUrl}
      data-source={search && searchName}
      data-nhsw-autocomplete-no-results={noResultsText}
      data-nhsw-autocomplete-loading={loadingText}
      data-nhsw-autocomplete-failed={failedText}
      data-nhsw-autocomplete-retry={retryText}
      data-nhsw-autocomplete-results-one={resultsOneText}
      data-nhsw-autocomplete-results-other={resultsOtherText}
      data-nhsw-autocomplete-selected={selectedText}
    >
      <NhswLabel htmlFor={field.id} size={labelSize}>{field.label}</NhswLabel>
      {parts.hintAndError}
      <div className="nhsw-autocomplete__wrapper">
        <input
          {...rest}
          className={css(
            'nhsw-input nhsw-autocomplete__input',
            parts.invalid && 'nhsw-is-invalid',
            widthCss('nhsw-input', width),
            className,
          )}
          id={field.id}
          name={parts.name}
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={field.text ?? ''}
          onChange={(event) => {
            if (field.cannotChange) return;
            field.setText(event.target.value);
            onValueChange?.(field.value);
          }}
          // The script adds the instructions when it starts. They're here too, so they stay when an error comes or goes.
          aria-describedby={css(parts.describedBy, instructionsId)}
          aria-invalid={parts.invalid}
          disabled={field.disabled}
          readOnly={field.readOnly}
        />
        <ul className="nhsw-autocomplete__listbox" id={`${field.id}-listbox`} role="listbox" aria-label={field.label} hidden />
        <div className="nhsw-autocomplete__status" hidden />
      </div>
      <input className="nhsw-autocomplete__value" type="hidden" name={`${parts.name}-value`} value={field.value ?? ''} disabled />
      <span className="nhsw-autocomplete__instructions nhsw-visually-hidden" id={instructionsId} hidden>{instructionsText}</span>
      <div className="nhsw-autocomplete__live nhsw-visually-hidden" aria-live="polite" aria-atomic="true" />
      {field.options && (
        // Only data, which the script reads. "<" is written as a code, so an option's text can't end the element early.
        <script
          className="nhsw-autocomplete__options"
          type="application/json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(field.options).replace(/</g, '\\u003c') }}
        />
      )}
    </div>
  );
}
