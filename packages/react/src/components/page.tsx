import type { ReactNode } from 'react';
import { containerCss, css, headerContainerCss } from '../internal/css.js';
import { Link } from '../internal/link.js';
import type { ContainerWidth, LinkItem, WithAttributes } from '../types.js';

export type NhswPhaseBannerProps = WithAttributes<
  'div',
  {
    /** Default "Beta". */
    tag?: string;
    reverse?: boolean;
    width?: ContainerWidth;
  }
>;

/** Shows that a service is still being worked on. */
export function NhswPhaseBanner({ tag = 'Beta', reverse, width, className, children, ...rest }: NhswPhaseBannerProps) {
  return (
    <div {...rest} className={css('nhsw-phase-banner', reverse && 'nhsw-phase-banner--reverse', className)}>
      <div className={containerCss('nhsw-phase-banner__container', width)}>
        <p className="nhsw-phase-banner__content">
          <strong className="nhsw-phase-banner__tag">{tag}</strong>{' '}
          <span className="nhsw-phase-banner__text">{children}</span>
        </p>
      </div>
    </div>
  );
}

export type NhswHeaderProps = Omit<
  WithAttributes<
    'header',
    {
      serviceName: string;
      serviceHref?: string;
      logoSrc?: string;
      logoAlt?: string;
      /** Where a search is sent. Shows the search box. */
      searchHref?: string;
      searchName?: string;
      /** Handles a search in your app instead. Shows the search box. */
      onSearch?: (query: string) => void;
      searchInputId?: string;
      searchText?: string;
      userName?: string;
      logOutHref?: string;
      logOutText?: string;
      /** The text of the phase banner. Without it, there's no banner. */
      phase?: ReactNode;
      phaseTag?: string;
      light?: boolean;
      width?: ContainerWidth;
      fullWidth?: boolean;
    }
  >,
  'children'
>;

/** The header at the top of every page. Put an NhswSiteNavigation after it, and then an NhswHero if you need one. */
export function NhswHeader(props: NhswHeaderProps) {
  const {
    serviceName, serviceHref = '/', logoSrc = '/assets/nhsw-logo.svg', logoAlt = 'Digital Health and Care Wales',
    searchHref, searchName = 'q', onSearch, searchInputId = 'site-search', searchText = 'Search', userName, logOutHref,
    logOutText = 'Log out', phase, phaseTag, light, width, fullWidth, className, ...rest
  } = props;
  return (
    <header {...rest} className={css('nhsw-site-header', light && 'nhsw-site-header--light', className)}>
      <div className={headerContainerCss(width, fullWidth)}>
        {phase && <NhswPhaseBanner tag={phaseTag} reverse>{phase}</NhswPhaseBanner>}
        <div className="nhsw-site-header__top">
          <Link className="nhsw-site-header__brand" href={serviceHref}>
            <span className="nhsw-site-header__logo"><img src={logoSrc} alt={logoAlt} /></span>{' '}
            <span className="nhsw-site-header__title">{serviceName}</span>
          </Link>
          {userName && (
            <div className="nhsw-site-header__account">
              <div className="nhsw-site-header__account-info">
                <span className="nhsw-site-header__user">
                  <span className="nhsw-site-header__user-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path fill="currentColor" d="M12 3a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 11c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z" />
                    </svg>
                  </span>
                  <span className="nhsw-site-header__user-name">{userName}</span>
                </span>
              </div>
              {logOutHref && <Link className="nhsw-site-header__logout" href={logOutHref}>{logOutText}</Link>}
            </div>
          )}
          {(searchHref || onSearch) && (
            <form
              className="nhsw-site-header__search"
              role="search"
              action={searchHref}
              onSubmit={(event) => {
                if (!onSearch) return;
                event.preventDefault();
                onSearch(event.currentTarget.querySelector('input')!.value);
              }}
            >
              <label className="nhsw-visually-hidden" htmlFor={searchInputId}>{searchText}</label>
              <input
                id={searchInputId}
                className="nhsw-site-header__search-input"
                type="search"
                name={searchHref && searchName}
                placeholder={searchText}
              />
              <button className="nhsw-site-header__search-button" type="submit" aria-label={searchText} />
            </form>
          )}
        </div>
      </div>
    </header>
  );
}

export type NhswHeroProps = WithAttributes<
  'div',
  {
    title: ReactNode;
    action?: LinkItem;
    centered?: boolean;
    large?: boolean;
    width?: ContainerWidth;
    fullWidth?: boolean;
  }
>;

/** A large introduction to a service, with the page's h1. Put it after the header and the site navigation. */
export function NhswHero(props: NhswHeroProps) {
  const { title, action, centered, large, width, fullWidth, className, children, ...rest } = props;
  return (
    <div {...rest} className={css('nhsw-site-header__hero-band', className)}>
      <div className={css(headerContainerCss(width, fullWidth), centered && 'nhsw-site-header__container--centered')}>
        <div className={css('nhsw-site-header__hero', large && 'nhsw-site-header__hero--large')}>
          <h1 className="nhsw-site-header__hero-title">{title}</h1>
          {children && <p className="nhsw-site-header__hero-text">{children}</p>}
          {action && <Link className="nhsw-button nhsw-button--secondary nhsw-button--inline" href={action.href}>{action.text}</Link>}
        </div>
      </div>
    </div>
  );
}

export interface FooterColumn {
  heading: string;
  links: readonly LinkItem[];
}

export interface FooterLicence {
  text: string;
  href: string;
  startText?: string;
  endText?: string;
  badgeSrc?: string;
}

export type NhswFooterProps = Omit<
  WithAttributes<
    'footer',
    {
      links?: readonly LinkItem[];
      copyrightText?: string;
      /** Columns of links above the others. */
      navigation?: readonly FooterColumn[];
      licence?: FooterLicence;
      /** With an organisation or version, the footer shows only those. */
      organisation?: string;
      versionText?: string;
      width?: ContainerWidth;
    }
  >,
  'children'
>;

/** The footer at the bottom of every page. */
export function NhswFooter(props: NhswFooterProps) {
  const {
    links = [], copyrightText = '© Digital Health and Care Wales', navigation, licence, organisation, versionText, width,
    className, ...rest
  } = props;
  // No list at all when there are no links: some screen readers announce empty lists.
  const linkList = links.length > 0 && <ul className="nhsw-site-footer__links">{links.map(footerLink)}</ul>;
  const copyright = <p className="nhsw-body-s nhsw-site-footer__copyright">{copyrightText}</p>;

  let content: ReactNode;
  if (organisation || versionText) {
    content = (
      <>
        {organisation && <p className="nhsw-body-s nhsw-site-footer__org">{organisation}</p>}
        {versionText && <p className="nhsw-body-s nhsw-site-footer__version">{versionText}</p>}
      </>
    );
  } else if (licence) {
    content = <>{linkList}<Licence {...licence} />{copyright}</>;
  } else if (navigation) {
    content = (
      <>
        <div className="nhsw-site-footer__nav">
          {navigation.map((column, i) => (
            <div className="nhsw-site-footer__nav-column" key={i}>
              <p className="nhsw-body-s nhsw-site-footer__nav-heading">{column.heading}</p>
              <ul className="nhsw-body-s nhsw-site-footer__nav-list">{column.links.map(footerLink)}</ul>
            </div>
          ))}
        </div>
        <div className="nhsw-site-footer__meta">{linkList}{copyright}</div>
      </>
    );
  } else {
    content = <>{linkList}{copyright}</>;
  }

  return (
    <footer {...rest} className={css('nhsw-site-footer', className)}>
      <div className={css(containerCss('nhsw-site-footer__container', width), licence && 'nhsw-site-footer__container--stacked')}>
        {content}
      </div>
    </footer>
  );
}

const footerLink = (link: LinkItem, i: number) => (
  <li key={i}><Link className="nhsw-link" href={link.href}>{link.text}</Link></li>
);

function Licence(props: FooterLicence) {
  const { text, href, startText = 'All content is available under the', endText = ', except where otherwise stated.', badgeSrc } = props;
  return (
    <div className="nhsw-site-footer__licence">
      {badgeSrc ? (
        <img className="nhsw-site-footer__licence-badge" src={badgeSrc} alt="" width="50" height="25" aria-hidden="true" />
      ) : (
        <svg className="nhsw-site-footer__licence-badge" width="50" height="25" viewBox="0 0 500 250" aria-hidden="true" focusable="false">
          <path
            fill="#0b0c0c"
            fillRule="evenodd"
            d="M111 39L134 39L156 45L181 61L191 72L197 82L206 69L221 55L241 44L255 40L290 40L306 45L321 53L338 68L344 76L344 80L308 103L297 91L288 86L281 84L264 84L257 86L245 93L236 104L231 118L231 132L237 148L245 157L254 163L269 167L282 166L296 160L299 157L296 151L289 145L289 143L281 136L279 132L349 132L349 209L346 209L330 190L313 202L295 209L285 211L260 211L250 209L230 201L217 192L205 180L198 168L188 182L174 195L154 206L140 210L104 210L88 205L72 196L54 179L41 156L36 135L36 115L38 104L48 80L55 70L67 58L86 46ZM407 39L408 165L462 165L462 209L363 209L363 67ZM114 84L99 90L87 102L81 117L81 133L89 151L102 162L119 167L132 166L147 159L158 147L164 130L163 115L156 100L144 89L131 84Z"
          />
        </svg>
      )}
      <p className="nhsw-body-s nhsw-site-footer__licence-text">
        {`${startText} `}<Link className="nhsw-link" href={href}>{text}</Link>{endText}
      </p>
    </div>
  );
}

const ICONS = {
  home: 'M12 3 2 12h3v8h5v-6h4v6h5v-8h3z',
  school: 'M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3 1 9l11 6 9-4.91V17h2V9L12 3z',
  building: 'M4 21V3h10v6h6v12H4zm3-3h2v-2H7v2zm0-4h2v-2H7v2zm0-4h2V8H7v2zm4 8h2v-2h-2v2zm0-4h2v-2h-2v2zm0-4h2V8h-2v2zm4 8h2v-2h-2v2zm0-4h2v-2h-2v2z',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 13c-3 0-6 1.5-6 4v2h12v-2c0-2.5-3-4-6-4zm7 0c-.4 0-.8 0-1.2.1 1.2.9 2 2.2 2 3.9v2h5v-2c0-2.5-3-4-5.8-4z',
  search: 'M10 3a7 7 0 1 0 4.2 12.6l5.1 5.1 1.4-1.4-5.1-5.1A7 7 0 0 0 10 3zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
  calendar: 'M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7zM5 10h14v10H5V10z',
  envelope: 'M3 5h18v14H3V5zm2 2v.5l7 4.5 7-4.5V7l-7 4.5L5 7z',
  user: 'M12 3a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 11c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z',
  pin: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm-1 4h2v2h2v2h-2v2h-2v-2H9V8h2z',
};

export type DashboardIcon = keyof typeof ICONS;

export interface DashboardLink {
  text: string;
  href: string;
  icon?: DashboardIcon;
  current?: boolean;
  disabled?: boolean;
}

/** A line of text, or a group of links. */
export type DashboardGroup = { text: string; links?: undefined } | { links: readonly DashboardLink[]; text?: undefined };

export interface DashboardChip {
  text: string;
  icon: DashboardIcon;
}

export type NhswDashboardProps = WithAttributes<
  'div',
  {
    serviceName: string;
    serviceHref?: string;
    logoSrc?: string;
    navigation: readonly DashboardGroup[];
    navigationLabel?: string;
    chips?: readonly DashboardChip[];
    exitHref?: string;
    exitText?: string;
    /** Default: an NhswFooter with only the copyright line. */
    footer?: ReactNode;
  }
>;

/** The page layout for services that staff use: navigation down the left, a bar along the top, the page and the footer. */
export function NhswDashboard(props: NhswDashboardProps) {
  const {
    serviceName, serviceHref = '/', logoSrc = '/assets/dhcw-icon.svg', navigation, navigationLabel = 'Service navigation',
    chips = [], exitHref, exitText = 'Exit', footer = <NhswFooter />, className, children, ...rest
  } = props;
  return (
    <div {...rest} className={css('nhsw-dashboard', className)}>
      <div className="nhsw-dashboard__sidebar">
        <Link className="nhsw-dashboard__brand" href={serviceHref}><img src={logoSrc} alt="" /> <span>{serviceName}</span></Link>
        <nav aria-label={navigationLabel}>
          {navigation.map((group, i) =>
            group.links ? (
              <ul className="nhsw-dashboard__nav-group" key={i}>
                {group.links.map((link, j) => <li key={j}><SidebarLink {...link} /></li>)}
              </ul>
            ) : (
              <p className="nhsw-dashboard__nav-text" key={i}>{group.text}</p>
            ),
          )}
        </nav>
      </div>
      <div className="nhsw-dashboard__main">
        {(chips.length > 0 || exitHref) && (
          <div className="nhsw-dashboard__topbar">
            {chips.map((chip, i) => (
              <span className="nhsw-dashboard__chip" key={i}>
                <span className="nhsw-dashboard__chip-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
                    <path fill="currentColor" fillRule="evenodd" d={ICONS[chip.icon]} />
                  </svg>
                </span>
                {chip.text}
              </span>
            ))}
            {exitHref && <Link className="nhsw-dashboard__exit nhsw-link" href={exitHref}>{exitText}</Link>}
          </div>
        )}
        <main className="nhsw-dashboard__content" id="maincontent">{children}</main>
        {footer}
      </div>
    </div>
  );
}

function SidebarLink({ text, href, icon, current, disabled }: DashboardLink) {
  const props = {
    className: css('nhsw-dashboard__nav-link', current && 'nhsw-dashboard__nav-link--current', disabled && 'nhsw-dashboard__nav-link--disabled'),
    'aria-current': current ? ('page' as const) : undefined,
    children: (
      <>
        {icon && (
          <svg className="nhsw-dashboard__nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICONS[icon]} /></svg>
        )}
        <span>{text}</span>
      </>
    ),
  };
  return disabled ? <a {...props} aria-disabled="true" /> : <Link {...props} href={href} />;
}
