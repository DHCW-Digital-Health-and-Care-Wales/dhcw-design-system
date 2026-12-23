import { Fragment, isValidElement, type ReactNode } from 'react';
import { css } from '../internal/css.js';
import { Body, Heading } from '../internal/content.js';
import { ActionItem, Link } from '../internal/link.js';
import { useScripts } from '../internal/scripts.js';
import type { HeadingLevel, LinkItem, WithAttributes, WithAttributesNoRef } from '../types.js';

export type NhswDetailsProps = WithAttributes<'details', { summary: ReactNode }>;

/** A link that shows more text when it's selected. */
export function NhswDetails({ summary, className, children, ...rest }: NhswDetailsProps) {
  return (
    <details {...rest} className={css('nhsw-details', className)}>
      <summary className="nhsw-details__summary">
        <span className="nhsw-details__summary-text">{summary}</span>
      </summary>
      <div className="nhsw-details__text"><Body>{children}</Body></div>
    </details>
  );
}

export type NhswExpanderProps = WithAttributesNoRef<
  'div',
  {
    heading: string;
    /** The id of the content. Default: made from the heading. */
    id?: string;
    open?: boolean;
    reverse?: boolean;
    fullWidth?: boolean;
  }
>;

/** A heading that opens to show more. */
export function NhswExpander({ heading, id, open = false, reverse, fullWidth, className, children, ...rest }: NhswExpanderProps) {
  const root = useScripts<HTMLDivElement>();
  const contentId = id ?? `expander-${heading.toLowerCase().replaceAll(' ', '-')}`;
  return (
    <div {...rest} ref={root} className={css('nhsw-expander', reverse && 'nhsw-expander--reverse', fullWidth && 'nhsw-expander--full', className)}>
      <button type="button" className="nhsw-expander__button" aria-expanded={open} aria-controls={contentId}>
        <span className="nhsw-expander__heading">
          <span className="nhsw-expander__icon" aria-hidden="true" />
          <span className="nhsw-expander__link-text">{heading}</span>
        </span>
      </button>
      <div className="nhsw-expander__content" id={contentId} hidden={!open}><Body>{children}</Body></div>
    </div>
  );
}

export type NhswCardProps = WithAttributes<
  'div',
  {
    title?: ReactNode;
    /** Makes the whole card a link. */
    href?: string;
    headingLevel?: HeadingLevel;
    titleSize?: 'l' | 'm' | 's';
    description?: string;
    /** A big number. The card needs an href too. */
    stat?: string;
    icon?: ReactNode;
    imageSrc?: string;
    imageAlt?: string;
    previewSrc?: string;
    previewAlt?: string;
    actions?: readonly LinkItem[];
    variant?: 'flat' | 'secondary' | 'top-task';
    chevron?: boolean;
  }
>;

/** A box for one item, often a link to somewhere else. */
export function NhswCard(props: NhswCardProps) {
  const {
    title, href, headingLevel = 3, titleSize, description, stat, icon, imageSrc, imageAlt = '', previewSrc,
    previewAlt = '', actions = [], variant, chevron, className, children, ...rest
  } = props;
  if (stat !== undefined && href === undefined) throw new Error('An NhswCard with a stat needs an href.');

  const titleLink = href === undefined ? title : <Link className="nhsw-card__title-link" href={href}>{title}</Link>;
  const heading = (
    <Heading level={headingLevel} className={css('nhsw-card__title', titleSize && `nhsw-card__title--${titleSize}`)}>
      {icon && <span className="nhsw-card__icon" aria-hidden="true">{icon}</span>}
      {titleLink}
    </Heading>
  );
  const actionList = actions.length > 0 && (
    <ul className="nhsw-card__actions">
      {actions.map((action, i) => <li key={i}><ActionItem {...action} /></li>)}
    </ul>
  );

  return (
    <div {...rest} className={css('nhsw-card', variant && `nhsw-card--${variant}`, chevron && 'nhsw-card--chevron', className)}>
      {previewSrc !== undefined ? (
        <div className="nhsw-card__preview"><img className="nhsw-card__preview-image" src={previewSrc} alt={previewAlt} /></div>
      ) : (
        imageSrc !== undefined && <img className="nhsw-card__image" src={imageSrc} alt={imageAlt} />
      )}
      {stat !== undefined ? (
        <>
          {actionList}
          <span className="nhsw-card__stat">{stat}</span>
          {titleLink}
        </>
      ) : actionList ? (
        <div className="nhsw-card__header">{heading}{actionList}</div>
      ) : (
        heading
      )}
      {children ?? (description && <p className="nhsw-card__description">{description}</p>)}
    </div>
  );
}

export type TagColour =
  | 'white' | 'grey' | 'green' | 'aqua-green' | 'blue' | 'purple' | 'pink' | 'red' | 'orange' | 'yellow' | 'dhcw-blue'
  | 'no-colour';

export type NhswTagProps = WithAttributes<'strong', { colour?: TagColour; border?: boolean }>;

/** A short status, such as "Due". */
export function NhswTag({ colour, border = true, className, ...rest }: NhswTagProps) {
  return <strong {...rest} className={css('nhsw-tag', colour && `nhsw-tag--${colour}`, !border && 'nhsw-tag--no-border', className)} />;
}

export type NhswTagGroupProps = Omit<
  WithAttributes<
    'span',
    {
      category: string;
      categoryColour?: TagColour;
      status: string;
      statusColour?: TagColour;
      /** Read out first by screen readers. Default "Tag". */
      hiddenPrefix?: string;
    }
  >,
  'children'
>;

/** A tag in 2 parts, such as a vaccine and its status. Screen readers hear one phrase, "Tag: Flu: Due vaccination". */
export function NhswTagGroup(props: NhswTagGroupProps) {
  const { category, categoryColour = 'white', status, statusColour, hiddenPrefix = 'Tag', className, ...rest } = props;
  return (
    <span {...rest} className={css('nhsw-tag-group', className)}>
      {hiddenPrefix && <span className="nhsw-visually-hidden">{`${hiddenPrefix}: `}</span>}
      <NhswTag colour={categoryColour}>{category}</NhswTag>
      <span className="nhsw-visually-hidden">: </span>
      <NhswTag colour={statusColour}>{status}</NhswTag>
    </span>
  );
}

export interface SessionBadge {
  label: string;
  value: string;
  /** Default: blue for the first badge, and white for the rest. */
  colour?: TagColour;
}

export type NhswSessionRowProps = Omit<
  WithAttributes<
    'div',
    {
      title: string;
      href: string;
      time?: string;
      recurringHref?: string;
      recurringText?: string;
      detail?: string;
      location?: LinkItem;
      badges?: readonly SessionBadge[];
    }
  >,
  'children'
>;

/** A clinic session in a list of sessions. */
export function NhswSessionRow(props: NhswSessionRowProps) {
  const {
    title, href, time, recurringHref, recurringText = 'Recurring session', detail, location, badges = [], className, ...rest
  } = props;
  return (
    <div {...rest} className={css('nhsw-session-row', className)}>
      <div className="nhsw-session-row__main">
        <Link className="nhsw-session-row__title" href={href}>{title}</Link>
        {(time || recurringHref) && (
          <div className="nhsw-session-row__meta">
            {time && <span className="nhsw-session-row__time">{time}</span>}
            {time && recurringHref && <span className="nhsw-session-row__divider" aria-hidden="true" />}
            {recurringHref && (
              <Link className="nhsw-link nhsw-session-row__recurring" href={recurringHref}>
                <svg className="nhsw-session-row__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
                  <path d="M17 2l4 4-4 4" />
                  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                  <path d="M7 22l-4-4 4-4" />
                  <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                </svg>
                {` ${recurringText}`}
              </Link>
            )}
          </div>
        )}
      </div>
      {detail && <div className="nhsw-session-row__detail">{detail}</div>}
      {location && <div className="nhsw-session-row__location"><Link className="nhsw-link" href={location.href}>{location.text}</Link></div>}
      {badges.length > 0 && (
        <div className="nhsw-session-row__badges">
          {badges.map(({ label, value, colour }, i) => (
            <NhswTag key={i} colour={colour ?? (i === 0 ? 'blue' : 'white')}>{label}<br />{value}</NhswTag>
          ))}
        </div>
      )}
      <svg className="nhsw-session-row__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" focusable="false" aria-hidden="true">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </div>
  );
}

export interface SummaryRow {
  key: ReactNode;
  value: ReactNode;
  actions?: readonly LinkItem[];
}

export type NhswSummaryListProps = Omit<
  WithAttributes<'dl', { rows: readonly SummaryRow[]; border?: boolean; fullWidth?: boolean }>,
  'children'
>;

/** A list of facts and their values, for example to check answers. */
export function NhswSummaryList({ rows, border = true, fullWidth, className, ...rest }: NhswSummaryListProps) {
  return (
    <dl {...rest} className={css('nhsw-summary-list', !border && 'nhsw-summary-list--no-border', fullWidth && 'nhsw-summary-list--full', className)}>
      {rows.map(({ key, value, actions = [] }, i) => (
        <div className="nhsw-summary-list__row" key={i}>
          <dt className="nhsw-summary-list__key">{key}</dt>
          <dd className="nhsw-summary-list__value">{value}</dd>
          {actions.length > 0 && (
            <dd className="nhsw-summary-list__actions">{actions.map((action, j) => <ActionItem key={j} {...action} />)}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

export interface SummarySection {
  subheading: string;
  rows: readonly SummaryRow[];
}

export type NhswSummaryCardProps = Omit<
  WithAttributes<
    'div',
    {
      title?: string;
      headingLevel?: HeadingLevel;
      actions?: readonly LinkItem[];
      rows?: readonly SummaryRow[];
      /** Several lists, each with its own subheading, instead of rows. */
      sections?: readonly SummarySection[];
      fullWidth?: boolean;
    }
  >,
  'children'
>;

/** A summary list in a box with a title. */
export function NhswSummaryCard(props: NhswSummaryCardProps) {
  const { title, headingLevel = 2, actions = [], rows = [], sections = [], fullWidth, className, ...rest } = props;
  const list = (listRows: readonly SummaryRow[]) => (
    <div className="nhsw-summary-card__body"><NhswSummaryList rows={listRows} /></div>
  );
  return (
    <div {...rest} className={css('nhsw-summary-card', fullWidth && 'nhsw-summary-card--full', className)}>
      {title && (
        <div className="nhsw-summary-card__header">
          <Heading level={headingLevel} className="nhsw-h3 nhsw-summary-card__title">{title}</Heading>
          {actions.length > 0 && (
            <ul className="nhsw-summary-card__actions">{actions.map((action, i) => <li key={i}><ActionItem {...action} /></li>)}</ul>
          )}
        </div>
      )}
      {sections.length === 0 && list(rows)}
      {sections.map((section, i) => (
        <Fragment key={i}>
          <p className="nhsw-summary-card__subheader nhsw-body"><strong>{section.subheading}</strong></p>
          {list(section.rows)}
        </Fragment>
      ))}
    </div>
  );
}

/** Settings for one cell. A cell without any can be just its content. */
export interface TableCell {
  content: ReactNode;
  numeric?: boolean;
  className?: string;
}

export type TableCellContent = ReactNode | TableCell;

export type NhswTableProps = Omit<
  WithAttributes<
    'table',
    {
      caption?: ReactNode;
      captionSize?: 's' | 'm' | 'l' | 'xl';
      head: readonly TableCellContent[];
      rows: readonly (readonly TableCellContent[])[];
      firstCellIsHeader?: boolean;
      /** On phones, shows each row as a list, with its column names. */
      responsive?: boolean;
      fullWidth?: boolean;
    }
  >,
  'children'
>;

const toCell = (cell: TableCellContent): TableCell =>
  typeof cell === 'object' && cell !== null && 'content' in cell && !isValidElement(cell) ? cell : { content: cell as ReactNode };

/** A table with a caption. */
export function NhswTable(props: NhswTableProps) {
  const { caption, captionSize = 'm', head, rows, firstCellIsHeader, responsive, fullWidth, className, ...rest } = props;
  const block = responsive ? 'nhsw-table-responsive' : 'nhsw-table';
  // The responsive style changes how the parts are displayed, which makes some browsers stop treating them as a
  // table. The roles put that back.
  const role = (name: string) => (responsive ? name : undefined);
  const columns = head.map(toCell);
  const columnName = (i: number) =>
    responsive && <span className="nhsw-table-responsive__heading" aria-hidden="true">{columns[i]?.content} </span>;

  return (
    <table role={role('table')} {...rest} className={css(block, fullWidth && `${block}--full`, className)}>
      {caption && (
        <caption className={`nhsw-table__caption nhsw-table__caption--${captionSize} nhsw-caption-${captionSize}`}>{caption}</caption>
      )}
      <thead className="nhsw-table__head" role={role('rowgroup')}>
        <tr className="nhsw-table__row" role={role('row')}>
          {columns.map((cell, i) => (
            <th key={i} scope="col" className={css('nhsw-table__header', cell.numeric && 'nhsw-table__header--numeric', cell.className)} role={role('columnheader')}>
              {cell.content}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="nhsw-table__body" role={role('rowgroup')}>
        {rows.map((row, r) => (
          <tr key={r} className="nhsw-table__row" role={role('row')}>
            {row.map(toCell).map((cell, i) =>
              i === 0 && (firstCellIsHeader || responsive) ? (
                <th key={i} scope="row" className={css('nhsw-table__header', cell.className)} role={role('rowheader')}>
                  {columnName(i)}{cell.content}
                </th>
              ) : (
                <td key={i} className={css('nhsw-table__cell', cell.numeric && 'nhsw-table__cell--numeric', cell.className)} role={role('cell')}>
                  {columnName(i)}{cell.content}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export interface TabItem {
  label: string;
  content: ReactNode;
  id?: string;
  /** A number shown after the label, if it's above 0. */
  count?: number;
}

export type NhswTabsProps = Omit<
  WithAttributesNoRef<'div', { items: readonly TabItem[]; idPrefix?: string; fullWidth?: boolean }>,
  'children'
>;

const tabKey = (item: TabItem, index: number) => item.id ?? String(index + 1);

/** Tabs for switching between related content. */
export function NhswTabs(props: NhswTabsProps) {
  // Adding or removing a tab draws them all again, because the script is keeping track of which one is selected.
  return <Tabs key={props.items.map(tabKey).join('|')} {...props} />;
}

function Tabs({ items, idPrefix = 'tabs', fullWidth, className, ...rest }: NhswTabsProps) {
  const root = useScripts<HTMLDivElement>();
  const tabId = (item: TabItem, i: number) => `${idPrefix}-tab-${tabKey(item, i)}`;
  const panelId = (item: TabItem, i: number) => `${idPrefix}-panel-${tabKey(item, i)}`;
  return (
    <div {...rest} ref={root} className={css('nhsw-tabs', fullWidth && 'nhsw-tabs--full', className)}>
      <ul className="nhsw-tabs__list" role="tablist">
        {items.map((item, i) => (
          <li role="presentation" key={tabKey(item, i)}>
            {/* type="button", so a tab in a form doesn't send it. */}
            <button
              type="button"
              className={css('nhsw-tabs__tab', i === 0 && 'nhsw-tabs__tab--selected')}
              role="tab"
              aria-selected={i === 0}
              aria-controls={panelId(item, i)}
              id={tabId(item, i)}
            >
              <span className="nhsw-tabs__tab-text">{item.label}</span>
              {Boolean(item.count) && <> <strong className="nhsw-tag nhsw-tag--blue">{item.count}</strong></>}
            </button>
          </li>
        ))}
      </ul>
      {items.map((item, i) => (
        <div
          key={tabKey(item, i)}
          className={css('nhsw-tabs__panel', i > 0 && 'nhsw-tabs__panel--hidden')}
          id={panelId(item, i)}
          role="tabpanel"
          aria-labelledby={tabId(item, i)}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}

export type NhswStepListProps = Omit<WithAttributes<'ol', { steps: readonly ReactNode[]; tight?: boolean }>, 'children'>;

/** A numbered list of steps. */
export function NhswStepList({ steps, tight, className, ...rest }: NhswStepListProps) {
  return (
    <ol role="list" {...rest} className={css('nhsw-step-list', tight && 'nhsw-step-list--tight', className)}>
      {steps.map((step, i) => <li className="nhsw-step-list__item" key={i}>{step}</li>)}
    </ol>
  );
}

export type NhswKbdProps = WithAttributes<'kbd', object>;

/** A key or keyboard shortcut. */
export function NhswKbd({ className, ...rest }: NhswKbdProps) {
  return <kbd {...rest} className={css('nhsw-kbd', className)} />;
}
