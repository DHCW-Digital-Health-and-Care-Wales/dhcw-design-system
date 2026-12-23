import { useRef, useState, type FormEvent } from 'react';
import type { AnyField } from '../core/field.js';
import { CheckboxesField, RadiosField, TextAreaField, TextField } from '../core/fields.js';
import { everyField, fieldsWithErrors } from '../core/form.js';
import { css } from '../internal/css.js';
import { Link } from '../internal/link.js';
import { startScripts, useBrowserLayoutEffect, useLatest } from '../internal/scripts.js';
import type { WithAttributesNoRef } from '../types.js';
import { NhswButton } from './actions.js';
import { NhswFieldset } from './formParts.js';
import { NhswField } from './NhswField.js';

export interface FilterGroup {
  fields: readonly AnyField[];
  /** A question over all the group's fields. */
  legend?: string;
  /** The name a single field's answer is sent with. */
  name?: string;
  /** 1, 2 or 3. Default: the groups take turns. */
  column?: number;
  /** Small radios and checkboxes. Default true. */
  small?: boolean;
  /** Other props for the group's fields, such as a Welsh dayLabel. */
  props?: Record<string, unknown>;
}

export interface AppliedFilter {
  text: string;
  /** The page without this filter. */
  removeHref: string;
  removeText?: string;
}

export type NhswFilterProps = Omit<
  WithAttributesNoRef<
    'div',
    {
      id: string;
      groups: readonly FilterGroup[];
      applied?: readonly AppliedFilter[];
      /** Updates the results without reloading the page. Check the fields, then go to the new address. */
      onApply?: () => void | Promise<void>;
      /** Where the form is sent if there's no onApply. Default: this page. */
      action?: string;
      /** The page with no filters. Default: this page without a query. */
      clearHref?: string;
      appliedState?: string;
      open?: boolean;
      /** 1, 2 or 3. Default 3. */
      maxColumns?: number;
      toggleText?: string;
      countText?: (count: number) => string;
      appliedLabelText?: string;
      removeText?: string;
      clearText?: string;
      clearUnavailableText?: string;
      applyText?: string;
      errorPrefix?: string;
    }
  >,
  'children'
>;

const isColumn = (n: number) => [1, 2, 3].includes(n);

function fieldProps(field: AnyField, group: FilterGroup) {
  return {
    ...(group.name && group.fields.length === 1 && { name: group.name }),
    ...((field instanceof RadiosField || field instanceof CheckboxesField) && { small: group.small ?? true }),
    ...(field instanceof TextField &&
      !(field instanceof TextAreaField) && { width: 'full', spellCheck: true, autoComplete: 'off' }),
    ...group.props,
  };
}

// Screen reader users then hear what's applied now. An error summary keeps focus, and focus is never taken from
// somewhere else on the page. Same rules as the design system's script.
function focusToggle(filter: Element) {
  const active = document.activeElement;
  const elsewhere = active && active !== document.body && !filter.contains(active);
  if (!elsewhere && !document.querySelector('.nhsw-error-summary')) {
    filter.querySelector<HTMLElement>('.nhsw-filter__toggle')?.focus();
  }
}

/**
 * Narrows down a long list of results. Nothing is applied until the user chooses "Apply filters".
 *
 * What's applied belongs in the page's address, such as "?status=final", so it can be saved, shared and undone with
 * the Back button. Your page reads the address, sets the fields' values and `applied` to match, and finds the results.
 */
export function NhswFilter(props: NhswFilterProps) {
  const {
    id, groups, applied = [], onApply, action = '', clearHref = '?', appliedState, open = false, maxColumns = 3,
    toggleText = 'Filters', countText = (count) => (count === 1 ? '1 filter applied' : `${count} filters applied`),
    appliedLabelText = 'Applied filters', removeText = 'Remove filter: {filter}', clearText = 'Clear filters',
    clearUnavailableText = 'No filters to clear', applyText = 'Apply filters', errorPrefix, className, ...rest
  } = props;
  if (!isColumn(maxColumns) || groups.some((g) => g.column !== undefined && !isColumn(g.column))) {
    throw new Error("A filter's maxColumns, and each group's column, must be 1, 2 or 3.");
  }

  const root = useRef<HTMLDivElement>(null);
  const [applies, setApplies] = useState(0);
  const fields = useLatest(groups.flatMap((g) => g.fields));
  const restore = useRef<(() => void)[]>([]);
  const rememberFields = () => {
    restore.current = everyField(fields.current).map((field) => field.remember());
  };

  // When the results change, the panel closes and focus goes to the button. The script does that when it starts again.
  const results = JSON.stringify([applies, applied]);
  const shownResults = useRef(results);
  useBrowserLayoutEffect(() => {
    const filter = root.current!;
    const stop = startScripts(filter);
    rememberFields();
    if (shownResults.current !== results) {
      shownResults.current = results;
      focusToggle(filter);
    }

    // Closing the panel puts the answers back to what they were when it opened. The script does that by resetting the
    // form, which would only change the page and not the fields, so stop it and put the fields back instead.
    let closing = false;
    const onToggle = (event: Event) => {
      const toggle = (event.target as Element).closest('.nhsw-filter__toggle');
      if (toggle?.getAttribute('aria-expanded') === 'false') rememberFields();
    };
    const onReset = (event: Event) => {
      event.preventDefault();
      closing = true;
      queueMicrotask(() => {
        closing = false;
      });
      restore.current.forEach((putBack) => putBack());
    };
    // Straight after the reset, the script says that every option with a follow-up question has changed. Keep that
    // from React, which would take it to mean the user had chosen them.
    const keepFromReact = (event: Event) => {
      if (closing && filter.contains(event.target as Node)) event.stopImmediatePropagation();
    };
    filter.addEventListener('click', onToggle, true);
    filter.addEventListener('reset', onReset);
    window.addEventListener('change', keepFromReact, true);
    return () => {
      filter.removeEventListener('click', onToggle, true);
      filter.removeEventListener('reset', onReset);
      window.removeEventListener('change', keepFromReact, true);
      stop();
    };
  }, [results]);

  const apply = async (event: FormEvent) => {
    if (!onApply) return;
    event.preventDefault();
    await onApply();
    rememberFields();
    if (fieldsWithErrors(fields.current).length === 0) setApplies((n) => n + 1);
  };

  // Links and the form come back to the filter, not to the top of the page.
  const addressOf = (address: string) => `${address.split('#')[0]}#${id}`;

  const columns: FilterGroup[][] = Array.from({ length: maxColumns }, () => []);
  groups.forEach((group, i) => columns[((group.column ?? (i % 3) + 1) - 1) % maxColumns]!.push(group));

  const label = (
    <>
      <svg className="nhsw-filter__icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M1 3h18v2.5H1zM4.5 8.75h11v2.5h-11zM8 14.5h4V17H8z" />
      </svg>
      {applied.length > 0 ? (
        // The number shown is hidden from screen readers, which get it in words instead.
        <>
          <span className="nhsw-filter__label" aria-hidden="true">
            <span className="nhsw-filter__toggle-text">{toggleText}</span>{` (${applied.length})`}
          </span>
          <span className="nhsw-visually-hidden">{`${toggleText}, ${countText(applied.length)}`}</span>
        </>
      ) : (
        <span className="nhsw-filter__label"><span className="nhsw-filter__toggle-text">{toggleText}</span></span>
      )}
    </>
  );

  return (
    <div {...rest} ref={root} className={css('nhsw-filter', className)} id={id} data-module="nhsw-filter" data-open={open}>
      <div className="nhsw-filter__bar">
        <button
          type="button"
          className="nhsw-filter__toggle nhsw-button nhsw-button--link"
          id={`${id}-toggle`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          hidden
        >
          {label}
        </button>
        <p className="nhsw-filter__title">{label}</p>
        {applied.length > 0 ? (
          <>
            <p id={`${id}-applied-label`} hidden>{appliedLabelText}</p>
            <ul className="nhsw-filter__chips" aria-labelledby={`${id}-applied-label`}>
              {applied.map((filter) => (
                <li className="nhsw-filter__chips-item" key={`${filter.text} ${filter.removeHref}`}>
                  <Link className="nhsw-filter__chip" href={addressOf(filter.removeHref)}>
                    <span className="nhsw-visually-hidden">
                      {(filter.removeText ?? removeText).replace('{filter}', () => filter.text)}
                    </span>
                    <span className="nhsw-filter__chip-text" aria-hidden="true">{filter.text}</span>
                    <svg className="nhsw-filter__chip-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
                      <path d="M3 3 13 13M13 3 3 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="nhsw-link nhsw-filter__clear" href={addressOf(clearHref)}>{clearText}</Link>
          </>
        ) : (
          <>
            <a
              className="nhsw-filter__clear nhsw-filter__clear--unavailable"
              role="link"
              aria-disabled="true"
              aria-describedby={`${id}-clear-reason`}
            >
              {clearText}
            </a>
            <span className="nhsw-visually-hidden" id={`${id}-clear-reason`}>{clearUnavailableText}</span>
          </>
        )}
      </div>
      <div className="nhsw-filter__panel" id={`${id}-panel`}>
        <form className="nhsw-filter__form" method="get" action={addressOf(action)} noValidate onSubmit={apply}>
          {appliedState !== undefined && <input type="hidden" name={`${id}-applied`} value={appliedState} />}
          <div className={css('nhsw-filter__columns', maxColumns < 3 && `nhsw-filter__columns--max-${maxColumns}`)}>
            {columns.map((column, i) => column.length > 0 && (
              <div className="nhsw-filter__column" key={i}>
                {column.map((group) => {
                  const drawn = group.fields.map((field) => (
                    <NhswField key={field.id} field={field} legendStyle="label" errorPrefix={errorPrefix} {...fieldProps(field, group)} />
                  ));
                  return group.legend ? (
                    <div className="nhsw-form-group" key={group.legend}>
                      <NhswFieldset legend={group.legend} legendStyle="label">{drawn}</NhswFieldset>
                    </div>
                  ) : (
                    drawn
                  );
                })}
              </div>
            ))}
          </div>
          <div className="nhsw-filter__actions">
            <NhswButton type="submit" variant="secondary" data-prevent-double-click="true">{applyText}</NhswButton>
          </div>
        </form>
      </div>
    </div>
  );
}
