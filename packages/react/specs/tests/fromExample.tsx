import { createElement, type ReactNode } from 'react';
import { expect } from 'vitest';
import * as Dhcw from '../../src/index.js';
import type { Example } from './examples.js';

// Markup from an example. The test swaps each of these for its HTML once React has drawn the component.
const markup: string[] = [];
const raw = (html?: string): ReactNode =>
  html === undefined ? undefined : createElement('x-html', { n: String(markup.push(html) - 1) });
export const fillIn = (html: string) => html.replace(/<x-html n="(\d+)"><\/x-html>/g, (_, n) => markup[Number(n)]!);

const content = (data: any) => data?.text ?? raw(data?.html);

/** Which of these classes the example has, without the start they share. Any other class is a mistake. */
function modifiers(data: any, block: string, ...known: string[]): Record<string, boolean> {
  const classes: string[] = (data.classes ?? '').split(' ').filter(Boolean);
  const names = classes.map((c) => (c.startsWith(`${block}--`) ? c.slice(block.length + 2) : c));
  expect(names.filter((n) => !known.includes(n)), `unknown classes on ${block}`).toEqual([]);
  return Object.fromEntries(names.map((n) => [n, true]));
}

const oneOf = (has: Record<string, boolean>, ...names: string[]): any => names.find((n) => has[n]);

const links = (items: any[] = []): Dhcw.LinkItem[] =>
  items.map(({ text, href, visuallyHiddenText }) => ({ text, href, visuallyHiddenText }));
const link = (data: any) => data && links([data])[0];
const navigation = (items: any[]): Dhcw.NavigationItem[] =>
  items.map(({ text, href, current, badge, icon }) => ({ text, href, current, badge, icon: raw(icon) }));
const rows = (items: any[] = []): Dhcw.SummaryRow[] =>
  items.map((row) => ({ key: content(row.key), value: content(row.value), actions: links(row.actions?.items) }));

const legend = (data: any): string => data.fieldset.legend.text;
const withError = <F extends Dhcw.AnyField>(field: F, data: any): F => {
  if (data.errorMessage) field.setError(data.errorMessage.text);
  return field;
};
const chosen = (data: any): string[] => data.items.filter((i: any) => i.checked || i.selected).map((i: any) => i.value);

function options(data: any) {
  const all: Dhcw.FieldOption[] = [];
  const followUpContent: Record<string, ReactNode> = {};
  let dividerBefore: string | undefined;
  for (const item of data.items) {
    if (item.divider) {
      dividerBefore = item.divider;
      continue;
    }
    const { value, text, hint, behaviour, conditional } = item;
    all.push({ value, text, hint: hint?.text, dividerBefore, exclusive: behaviour === 'exclusive' });
    dividerBefore = undefined;
    if (conditional) followUpContent[value] = raw(conditional.html);
  }
  return { all, followUpContent };
}

const select = (data: any) =>
  withError(
    new Dhcw.SelectField(
      data.id, data.label.text, data.items.map(({ value = '', text }: any) => ({ value, text })),
      { hint: data.hint?.text, value: chosen(data)[0] },
    ),
    data,
  );

function filterGroup({ type, params, column }: any): Dhcw.FilterGroup {
  const { id, idPrefix, name, classes } = params;
  const field =
    type === 'search' ? new Dhcw.TextField(id, params.label.text, { value: params.value })
    : type === 'select' ? select(params)
    : type === 'radios' ? new Dhcw.RadiosField(idPrefix, legend(params), options(params).all, { value: chosen(params)[0] })
    : new Dhcw.CheckboxesField(idPrefix, legend(params), options(params).all, { hint: params.hint?.text, value: chosen(params) });
  return { fields: [field], name, column, small: classes !== '' };
}

function text(data: any, Field: typeof Dhcw.TextField) {
  const { id, label, hint, maxlength } = data;
  return withError(
    new Field(id, label.text, { hint: hint?.text, rules: maxlength ? [new Dhcw.MaxLengthRule(Number(maxlength))] : [] }),
    data,
  );
}

const siteNavigation = (data: any) => (
  <Dhcw.NhswSiteNavigation
    items={navigation(data.items)}
    secondary={data.variant === 'secondary'}
    overflowMenu={data.overflowMenu}
    reverse={modifiers(data, 'nhsw-site-header__nav', 'reverse').reverse}
  />
);

const summary = ({ text, summaryText, summaryHtml, html, open }: any) => (
  <Dhcw.NhswDetails summary={summaryText ?? raw(summaryHtml)} open={open}>{text ?? raw(html)}</Dhcw.NhswDetails>
);

const drawings: Record<string, (data: any, content?: string) => ReactNode> = {
  'action-link': (data) => (
    <Dhcw.NhswActionLink href={data.href} variant={oneOf(modifiers(data, 'nhsw-action-link', 'reverse'), 'reverse')}>
      {data.text}
    </Dhcw.NhswActionLink>
  ),
  autocomplete: (data) => {
    const all = data.options?.map(({ value, text, secondaryText }: any) => ({ value, text, secondaryText }));
    const field = new Dhcw.AutocompleteField(data.id, data.label.text, { hint: data.hint?.text, options: all });
    field.setText(data.value ?? null);
    return <Dhcw.NhswAutocomplete field={withError(field, data)} sourceUrl={data.sourceUrl} />;
  },
  'back-link': (data) => {
    const { reverse, flush } = modifiers(data, 'nhsw-back-link', 'reverse', 'flush');
    return (
      <Dhcw.NhswBackLink href={data.href} reverse={reverse} className={flush && 'nhsw-back-link--flush' || undefined}>
        {data.text}
      </Dhcw.NhswBackLink>
    );
  },
  'bottom-nav': (data) => <Dhcw.NhswBottomNav items={navigation(data.items)} />,
  breadcrumb: (data) => (
    <Dhcw.NhswBreadcrumb
      items={links(data.items)}
      mobileBackText={data.mobileBackText}
      {...modifiers(data, 'nhsw-breadcrumb', 'reverse', 'flush')}
    />
  ),
  button: (data) => {
    const has = modifiers(
      data, 'nhsw-button', 'small', 'inline', 'reverse',
      'primary', 'secondary', 'outline', 'exceptional', 'warning', 'warning-outline', 'link',
    );
    const look = {
      small: has.small, inline: has.inline, reverse: has.reverse,
      variant: oneOf(has, 'primary', 'secondary', 'outline', 'exceptional', 'warning', 'warning-outline', 'link'),
    };
    return data.as === 'label'
      ? <Dhcw.NhswButton htmlFor={data.for} {...look}>{data.text}</Dhcw.NhswButton>
      : <Dhcw.NhswButton disabled={data.disabled} {...look}>{data.text}</Dhcw.NhswButton>;
  },
  card: (data) => {
    const { title, titleHtml, titleHref, headingLevel, description, html, stat, imageSrc, previewSrc, previewAlt } = data;
    const has = modifiers(data, 'nhsw-card', 'secondary', 'chevron');
    return (
      <Dhcw.NhswCard
        title={title ?? raw(titleHtml)} href={titleHref} headingLevel={headingLevel} description={description}
        stat={stat && String(stat)} imageSrc={imageSrc} previewSrc={previewSrc} previewAlt={previewAlt}
        actions={links(data.actions)} variant={oneOf(has, 'secondary')} chevron={has.chevron}
        // The macro has one built-in picture. In React you bring your own, so the test does too.
        icon={data.icon ? <svg /> : undefined}
      >
        {raw(html)}
      </Dhcw.NhswCard>
    );
  },
  checkboxes: (data) => {
    const { all, followUpContent } = options(data);
    const field = new Dhcw.CheckboxesField(data.name, legend(data), all, { hint: data.hint?.text, value: chosen(data) });
    return (
      <Dhcw.NhswCheckboxes
        field={withError(field, data)}
        followUpContent={followUpContent}
        {...modifiers(data, 'nhsw-checkboxes', 'inline', 'small')}
      />
    );
  },
  dashboard: ({ serviceName, nav, topbar }, html) => (
    <Dhcw.NhswDashboard
      serviceName={serviceName}
      navigation={nav.map((group: any) =>
        group.text
          ? { text: group.text }
          : { links: group.items.map(({ text, href, icon, current }: any) => ({ text, href, icon, current })) },
      )}
      chips={topbar?.chips?.map(({ text, icon }: any) => ({ text, icon }))}
      exitHref={topbar?.exit?.href}
      exitText={topbar?.exit?.text}
      // The macro's own default. It has example links, so in React each service sets its own footer.
      footer={
        <Dhcw.NhswFooter
          links={['Accessibility statement', 'Cookie policy', 'Privacy policy', 'Terms of use', 'Site map']
            .map((text) => ({ text, href: '#' }))}
          licence={{ text: 'Open Government Licence v3.0', href: '#' }}
        />
      }
    >
      {raw(html)}
    </Dhcw.NhswDashboard>
  ),
  'date-input': (data) => {
    const field = new Dhcw.DateField(data.id, legend(data), {
      hint: data.hint?.text, nameInErrors: 'Date of birth', autoComplete: data.autocomplete,
    });
    field.setParts(data.values?.day, data.values?.month, data.values?.year);
    const wrong = data.errorFields?.map(String);
    if (wrong) {
      // The field works out for itself which boxes are wrong, and the message.
      field.validate();
      expect(field.error).toBe(data.errorMessage.text);
      expect(field.invalidParts).toEqual(wrong);
    }
    return <Dhcw.NhswDateInput field={wrong ? field : withError(field, data)} />;
  },
  'date-picker': (data) => {
    const field = new Dhcw.DatePickerField(data.id, data.label.text, {
      hint: data.hint?.text, separateBoxes: data.variant === 'separated', disabled: data.disabled,
    });
    field.setText(data.value ?? null);
    return <Dhcw.NhswDatePicker field={withError(field, data)} />;
  },
  details: summary,
  'error-message': ({ id, text }) => <Dhcw.NhswErrorMessage id={id}>{text}</Dhcw.NhswErrorMessage>,
  'error-summary': ({ titleText, descriptionText, descriptionHtml, errorList }) => (
    <Dhcw.NhswErrorSummary
      titleText={titleText}
      description={descriptionText ?? raw(descriptionHtml)}
      fields={errorList.map(({ href, text }: any) => withError(new Dhcw.TextField(href.slice(1), 'Question'), { errorMessage: { text } }))}
    />
  ),
  expander: ({ linkText, id, text, html, open }) => (
    <Dhcw.NhswExpander heading={linkText} id={id} open={open}>{text ?? raw(html)}</Dhcw.NhswExpander>
  ),
  fieldset: (data, html) => <Dhcw.NhswFieldset legend={data.legend.text}>{raw(html)}</Dhcw.NhswFieldset>,
  'file-upload': (data) => {
    // The React component always has a label. One example has none, which the comparison allows for.
    const field = new Dhcw.FileUploadField(data.id, data.label?.text ?? '(no label)', {
      hint: data.hint?.text,
      rules: data.accept ? [new Dhcw.FileTypeRule('The selected file must be a JPG, PNG or PDF', data.accept.split(','))] : [],
    });
    return (
      <Dhcw.NhswFileUpload
        field={withError(field, data)}
        name={data.name}
        reverse={modifiers(data, 'nhsw-file-upload', 'reverse').reverse}
      />
    );
  },
  filter: (data) => (
    <Dhcw.NhswFilter
      id={data.id} action={data.action} clearHref={data.clearHref} open={data.open}
      applied={data.applied?.map(({ text, removeHref, removeText }: any) => ({ text, removeHref, removeText }))}
      groups={data.groups.map(filterGroup)}
      {...(data.focusToggle && { 'data-focus-toggle': 'true' })}
    />
  ),
  footer: (data) => (
    <Dhcw.NhswFooter
      links={links(data.links)} organisation={data.organisation} versionText={data.versionText}
      navigation={data.navigation?.map(({ heading, items }: any) => ({ heading, links: links(items) }))}
      licence={link(data.licence) as Dhcw.FooterLicence}
    />
  ),
  // In React the header, its navigation and its hero are 3 components, one after the other.
  header: ({ serviceName, serviceUrl, phaseBanner, user, search, nav, hero }) => (
    <>
      <Dhcw.NhswHeader
        serviceName={serviceName} serviceHref={serviceUrl} phase={phaseBanner?.text} phaseTag={phaseBanner?.tag}
        userName={user?.name} logOutHref={user?.logoutHref} onSearch={search === false ? undefined : () => {}}
      />
      {nav && siteNavigation(nav)}
      {hero && <Dhcw.NhswHero title={hero.title} centered={hero.centered} action={link(hero.action)}>{hero.text}</Dhcw.NhswHero>}
    </>
  ),
  hint: ({ id, text }) => <Dhcw.NhswHint id={id}>{text}</Dhcw.NhswHint>,
  input: (data) => {
    void data.label.isPageHeading; // It doesn't change the macro's HTML.
    const has = modifiers(data, 'nhsw-input', 'width-10', 'width-5', 'two-thirds');
    return (
      <Dhcw.NhswTextInput
        field={text(data, Dhcw.TextField)}
        labelSize={oneOf(modifiers(data.label, 'nhsw-label', 'xl'), 'xl')}
        inputMode={data.inputmode} showCharacterCount={Boolean(data.maxlength)}
        prefix={data.prefix?.text} suffix={data.suffix?.text}
        width={has['width-10'] ? 10 : has['width-5'] ? 5 : oneOf(has, 'two-thirds')}
        {...(data.spellcheck === false && { spellCheck: false })}
      />
    );
  },
  'inset-text': (data) => <Dhcw.NhswInsetText>{content(data)}</Dhcw.NhswInsetText>,
  kbd: ({ text }) => <Dhcw.NhswKbd>{text}</Dhcw.NhswKbd>,
  label: (data) => {
    void data.isPageHeading;
    return (
      <Dhcw.NhswLabel htmlFor={data.for} size={oneOf(modifiers(data, 'nhsw-label', 'xl'), 'xl')}>{data.text}</Dhcw.NhswLabel>
    );
  },
  'notification-banner': (data) => (
    <Dhcw.NhswNotificationBanner
      success={data.type === 'success'} title={data.titleText} titleHeadingLevel={data.titleHeadingLevel}
      contentIsHeading={data.contentIsHeading} body={raw(data.bodyHtml)}
    >
      {content(data)}
    </Dhcw.NhswNotificationBanner>
  ),
  pagination: ({ previous, next, variant, items }) => (
    <Dhcw.NhswPagination
      previous={previous && { href: previous.href, label: previous.label }}
      next={next && { href: next.href, label: next.label }}
      previousText={previous?.title} nextText={next?.title}
      pages={variant === 'numbered'
        ? items.map(({ ellipsis, number, href, current }: any) => (ellipsis ? 'gap' : { number, href, current }))
        : undefined}
    />
  ),
  panel: (data) => (
    <Dhcw.NhswPanel title={data.titleText} titleSize={data.titleSize} navy={modifiers(data, 'nhsw-panel', 'navy').navy}>
      {raw(data.html)}
    </Dhcw.NhswPanel>
  ),
  'phase-banner': (data) => (
    <Dhcw.NhswPhaseBanner tag={data.tag} reverse={modifiers(data, 'nhsw-phase-banner', 'reverse').reverse}>
      {content(data)}
    </Dhcw.NhswPhaseBanner>
  ),
  radios: (data) => {
    const { all, followUpContent } = options(data);
    const field = new Dhcw.RadiosField(data.name, legend(data), all, { hint: data.hint?.text, value: chosen(data)[0] });
    return (
      <Dhcw.NhswRadios
        field={withError(field, data)}
        followUpContent={followUpContent}
        {...modifiers(data, 'nhsw-radios', 'inline')}
      />
    );
  },
  select: (data) => <Dhcw.NhswSelect field={select(data)} />,
  'session-row': ({ title, href, meta, detail, location, badges }) => (
    <Dhcw.NhswSessionRow
      title={title} href={href} time={meta} detail={detail} location={link(location)}
      badges={badges?.map(({ label, value }: any) => ({ label, value }))}
    />
  ),
  'site-navigation': siteNavigation,
  'skip-link': ({ href, text }) => <Dhcw.NhswSkipLink targetId={href.slice(1)}>{text}</Dhcw.NhswSkipLink>,
  'step-list': (data) => (
    <Dhcw.NhswStepList steps={data.items.map(content)} tight={modifiers(data, 'nhsw-step-list', 'tight').tight} />
  ),
  'summary-card': (data) => (
    <Dhcw.NhswSummaryCard
      title={data.title} actions={links(data.actions)} rows={rows(data.rows)}
      sections={data.sections?.map((s: any) => ({ subheading: s.subheading, rows: rows(s.rows) }))}
    />
  ),
  'summary-list': (data) => (
    <Dhcw.NhswSummaryList rows={rows(data.rows)} border={!modifiers(data, 'nhsw-summary-list', 'no-border')['no-border']} />
  ),
  table: (data) => {
    const cell = (c: any) =>
      typeof c === 'string' ? c : { content: c.text, numeric: c.format === 'numeric', className: c.classes };
    const { caption } = data;
    return (
      <Dhcw.NhswTable
        caption={typeof caption === 'string' ? caption : caption.text}
        captionSize={data.captionSize ?? (typeof caption === 'string' ? undefined : caption.size)}
        firstCellIsHeader={data.firstCellIsHeader} responsive={data.responsive}
        head={data.head.map(cell)} rows={data.rows.map((row: any) => row.map(cell))}
      />
    );
  },
  tabs: (data) => (
    <Dhcw.NhswTabs
      idPrefix={data.idPrefix}
      items={data.items.map((tab: any) => ({
        id: tab.id, label: tab.label, count: Number(tab.count ?? 0),
        content: content(tab),
      }))}
    />
  ),
  tag: (data) => {
    const colours = ['green', 'red', 'grey', 'dhcw-blue'];
    const colour = data.colour === false ? 'no-colour' : (data.colour ?? oneOf(modifiers(data, 'nhsw-tag', ...colours), ...colours));
    return <Dhcw.NhswTag id={data.id} colour={colour} border={data.border}>{content(data)}</Dhcw.NhswTag>;
  },
  textarea: (data) => (
    <Dhcw.NhswTextArea
      field={text(data, Dhcw.TextAreaField)} name={data.name} rows={data.rows} showCharacterCount={Boolean(data.maxlength)}
    />
  ),
  timeout: ({ id, titleText, countdownSeconds, countdownText }) => (
    <Dhcw.NhswTimeout id={id} title={titleText} countdownSeconds={countdownSeconds} countdownText={countdownText} />
  ),
  'warning-callout': (data) => (
    <Dhcw.NhswWarningCallout
      heading={data.heading ?? raw(data.headingHtml)}
      important={modifiers(data, 'nhsw-warning-callout', 'important').important}
    >
      {raw(data.html)}
    </Dhcw.NhswWarningCallout>
  ),
  'warning-text': (data) => (
    <Dhcw.NhswWarningText
      hiddenPrefix={data.iconFallbackText}
      reverse={modifiers(data, 'nhsw-warning-text', 'reverse').reverse}
    >
      {data.text}
    </Dhcw.NhswWarningText>
  ),
};

/** The React components for the same data as an example. */
export function fromExample({ component }: Example, data: any, content?: string): ReactNode {
  const draw = drawings[component];
  if (!draw) throw new Error(`There's no React component for "${component}" yet.`);
  return draw(data, content);
}
