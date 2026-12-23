import { css, containerCss } from '../internal/css.js';
import { focusMain } from '../internal/focus.js';
import { Link } from '../internal/link.js';
import { useScripts } from '../internal/scripts.js';
import type { ContainerWidth, LinkItem, NavigationItem, WithAttributes, WithAttributesNoRef } from '../types.js';

export type NhswBreadcrumbProps = Omit<
  WithAttributes<'nav', { items: readonly LinkItem[]; mobileBackText?: string; reverse?: boolean; flush?: boolean }>,
  'children'
>;

/** Shows where a page is in the site. On phones it's a single link back to the page above. */
export function NhswBreadcrumb({ items, mobileBackText, reverse, flush, className, ...rest }: NhswBreadcrumbProps) {
  const parent = items.at(-1);
  return (
    <nav
      aria-label="breadcrumb"
      {...rest}
      className={css('nhsw-breadcrumb', reverse && 'nhsw-breadcrumb--reverse', flush && 'nhsw-breadcrumb--flush', className)}
    >
      {parent && (
        <p className="nhsw-breadcrumb__mobile-back">
          <Link className={css('nhsw-back-link', reverse && 'nhsw-back-link--reverse')} href={parent.href}>
            {mobileBackText ?? `Back to ${parent.text}`}
          </Link>
        </p>
      )}
      <ol className="nhsw-breadcrumb__list">
        {items.map((item, i) => (
          <li className="nhsw-breadcrumb__list-item" key={i}>
            <Link className="nhsw-breadcrumb__link" href={item.href}>{item.text}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export interface PageLink {
  href: string;
  /** The name of the page. */
  label?: string;
}

/** A page number, or "gap" for pages left out. */
export type PageNumber = { number: number; href: string; current?: boolean } | 'gap';

export type NhswPaginationProps = Omit<
  WithAttributes<
    'nav',
    {
      /** Shows page numbers, for a long list of results. */
      pages?: readonly PageNumber[];
      previous?: PageLink;
      next?: PageLink;
      previousText?: string;
      nextText?: string;
      /** The name of a page number's link. Default "Page {number}". */
      pageText?: string;
    }
  >,
  'children'
>;

const LEFT_ARROW =
  'M0.292893 6.65666C-0.0976314 7.04719 -0.0976315 7.68035 0.292892 8.07087L6.65685 14.4348C7.04738 14.8254 7.68054 14.8254 8.07107 14.4348C8.46159 14.0443 8.46159 13.4111 8.07107 13.0206L2.41421 7.36377L8.07107 1.70691C8.46159 1.31639 8.46159 0.683225 8.07107 0.292701C7.68054 -0.0978235 7.04738 -0.0978235 6.65686 0.292701L0.292893 6.65666ZM17 7.36377L17 6.36377L1 6.36377L1 7.36377L1 8.36377L17 8.36377L17 7.36377Z';
const RIGHT_ARROW =
  'M16.7071 8.07088C17.0976 7.68035 17.0976 7.04719 16.7071 6.65666L10.3431 0.292703C9.95262 -0.0978218 9.31946 -0.0978219 8.92893 0.292703C8.53841 0.683227 8.53841 1.31639 8.92893 1.70692L14.5858 7.36377L8.92893 13.0206C8.53841 13.4111 8.53841 14.0443 8.92893 14.4348C9.31946 14.8254 9.95262 14.8254 10.3431 14.4348L16.7071 8.07088ZM0 7.36377L-8.74224e-08 8.36377L16 8.36377L16 7.36377L16 6.36377L8.74224e-08 6.36377L0 7.36377Z';

function Arrow({ className, path }: { className: string; path: string }) {
  return <svg className={className} viewBox="0 0 17 15" focusable="false" aria-hidden="true"><path d={path} /></svg>;
}

/** Links to other pages in a series: the previous and next page, or page numbers if you set `pages`. */
export function NhswPagination(props: NhswPaginationProps) {
  const {
    pages, previous, next, previousText = 'Previous', nextText = 'Next', pageText = 'Page {number}', className, ...rest
  } = props;
  const nav = { role: 'navigation', 'aria-label': 'Pagination', ...rest };

  if (!pages) {
    return (
      <nav {...nav} className={css('nhsw-pagination', className)}>
        <ul className="nhsw-pagination__list">
          {previous && (
            <li className="nhsw-pagination-item--previous">
              <Link className="nhsw-pagination__link" href={previous.href}>
                <Arrow className="nhsw-icon" path={LEFT_ARROW} />{' '}
                <span className="nhsw-pagination__title">{previousText}</span>{' '}
                {previous.label && <span className="nhsw-pagination__page">{previous.label}</span>}
              </Link>
            </li>
          )}
          {next && (
            <li className="nhsw-pagination-item--next">
              <Link className="nhsw-pagination__link" href={next.href}>
                <span className="nhsw-pagination__title">{nextText}</span>{' '}
                {next.label && <span className="nhsw-pagination__page">{next.label}</span>}{' '}
                <Arrow className="nhsw-icon" path={RIGHT_ARROW} />
              </Link>
            </li>
          )}
        </ul>
      </nav>
    );
  }

  return (
    <nav {...nav} className={css('nhsw-pagination nhsw-pagination--numbered', className)}>
      {previous && (
        <Link href={previous.href} className="nhsw-pagination__previous" rel="prev">
          <Arrow className="nhsw-pagination__icon" path={LEFT_ARROW} />{' '}
          <span className="nhsw-pagination__title">{previousText}</span>
        </Link>
      )}
      <ul className="nhsw-pagination__list">
        {pages.map((page, i) =>
          page === 'gap' ? (
            <li className="nhsw-pagination__item nhsw-pagination__item--ellipsis" key={i}>⋯</li>
          ) : (
            <li className={css('nhsw-pagination__item', page.current && 'nhsw-pagination__item--current')} key={i}>
              <Link
                className="nhsw-pagination__number-link"
                href={page.href}
                aria-current={page.current ? 'page' : undefined}
                aria-label={pageText.replace('{number}', String(page.number))}
              >
                {page.number}
              </Link>
            </li>
          ),
        )}
      </ul>
      {next && (
        <Link href={next.href} className="nhsw-pagination__next" rel="next">
          <span className="nhsw-pagination__title">{nextText}</span>{' '}
          <Arrow className="nhsw-pagination__icon" path={RIGHT_ARROW} />
        </Link>
      )}
    </nav>
  );
}

export type NhswSiteNavigationProps = Omit<
  WithAttributesNoRef<
    'nav',
    {
      items: readonly NavigationItem[];
      /** A row of links to the parts of a section. */
      secondary?: boolean;
      /** Whether links that don't fit go in a menu. Default true. */
      overflowMenu?: boolean;
      menuText?: string;
      menuVisuallyHiddenText?: string;
      reverse?: boolean;
      fullWidth?: boolean;
      width?: ContainerWidth;
    }
  >,
  'children'
>;

/** The main navigation, under the header. Links that don't fit on the screen move into a "More" menu. */
export function NhswSiteNavigation(props: NhswSiteNavigationProps) {
  const { items, overflowMenu } = props;
  // The script moves links between the bar and the menu, so when they change they're all drawn again. Which link is
  // current isn't part of the key, so going to another page doesn't redraw them.
  const key = JSON.stringify([overflowMenu, items.map(({ text, href, badge }) => [text, href, badge])]);
  return <SiteNavigation key={key} {...props} />;
}

function SiteNavigation(props: NhswSiteNavigationProps) {
  const {
    items, secondary, overflowMenu = true, menuText = 'More', menuVisuallyHiddenText = 'Browse', reverse, fullWidth,
    width, className, ...rest
  } = props;
  const root = useScripts<HTMLElement>(overflowMenu);
  return (
    <nav
      aria-label={secondary ? 'Secondary navigation' : 'Primary navigation'}
      {...rest}
      ref={root}
      className={css(
        'nhsw-site-header__nav',
        secondary && 'nhsw-site-header__nav--secondary',
        !overflowMenu && 'nhsw-site-header__nav--no-menu',
        reverse && 'nhsw-site-header__nav--reverse',
        fullWidth && 'nhsw-site-header__nav--full',
        className,
      )}
    >
      <div className={containerCss('nhsw-site-header__nav-container', width)}>
        <ul className="nhsw-site-header__nav-list">
          {items.map((item, i) => (
            <li key={i}>
              <Link
                className={css('nhsw-site-header__nav-link', item.current && 'nhsw-site-header__nav-link--current')}
                href={item.href}
                aria-current={item.current ? 'page' : undefined}
              >
                <span>{item.text}</span>
                {item.badge && <span className="nhsw-tag nhsw-tag--blue nhsw-site-header__nav-badge">{item.badge}</span>}
              </Link>
            </li>
          ))}
          {overflowMenu && (
            <li className="nhsw-site-header__menu" hidden>
              <button type="button" className="nhsw-site-header__menu-toggle nhsw-site-header__nav-link" aria-expanded="false">
                <span><span className="nhsw-visually-hidden">{`${menuVisuallyHiddenText} `}</span>{menuText}</span>
              </button>
            </li>
          )}
        </ul>
      </div>
    </nav>
  );
}

export type NhswBottomNavProps = Omit<WithAttributes<'nav', { items: readonly NavigationItem[] }>, 'children'>;

/**
 * A navigation bar fixed to the bottom of the screen, on phones only. Add the class nhsw-has-bottom-nav to the page's
 * body, so the bar never covers the end of the content.
 */
export function NhswBottomNav({ items, className, ...rest }: NhswBottomNavProps) {
  return (
    <nav aria-label="Mobile navigation" {...rest} className={css('nhsw-bottom-nav', className)}>
      <ul className="nhsw-bottom-nav__list">
        {items.map((item, i) => (
          <li className="nhsw-bottom-nav__item" key={i}>
            <Link
              className={css('nhsw-bottom-nav__link', item.current && 'nhsw-bottom-nav__link--current')}
              href={item.href}
              aria-current={item.current ? 'page' : undefined}
            >
              {item.icon && <span className="nhsw-bottom-nav__icon" aria-hidden="true">{item.icon}</span>}
              <span className="nhsw-bottom-nav__label">{item.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type NhswSkipLinkProps = Omit<
  WithAttributes<
    'a',
    {
      /** The id of your main element. Default "maincontent". */
      targetId?: string;
    }
  >,
  'href' | 'onClick'
>;

/** Lets keyboard users skip the header and go straight to the main content. Put it first on the page. */
export function NhswSkipLink({ targetId = 'maincontent', className, children = 'Skip to main content', ...rest }: NhswSkipLinkProps) {
  return (
    <a
      {...rest}
      className={css('nhsw-skip-link', className)}
      href={`#${targetId}`}
      onClick={(event) => {
        // Moves focus itself, so the address doesn't change. Some routers would take that as another page.
        event.preventDefault();
        focusMain(targetId);
      }}
    >
      {children}
    </a>
  );
}
