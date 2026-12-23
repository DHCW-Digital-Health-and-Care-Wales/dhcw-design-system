import { NhswBreadcrumb, NhswDetails, NhswFooter, NhswHeader, NhswLinkProvider, NhswSkipLink } from '@dhcw/design-system-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { catalogue, findPage } from './catalogue.js';
import { RouterLink, useAddress } from './router.js';

export function App() {
  const { pathname } = useAddress();
  const firstPage = useRef(pathname);
  const page = findPage(pathname);
  const title = page?.title ?? (pathname === '/' ? 'All components' : 'Page not found');

  // Without a full page load, screen readers don't notice a new page. So give it a title, and focus its heading.
  useEffect(() => {
    document.title = `${title}: DHCW design system for React`;
    if (firstPage.current === pathname) return;
    firstPage.current = '';
    const heading = document.querySelector('h1');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  }, [pathname, title]);

  let content: ReactNode;
  if (pathname.startsWith('/examples/') && page) {
    content = <page.Page />;
  } else {
    content = (
      <Catalogue path={pathname}>
        <h1 className="nhsw-h1">{title}</h1>
        {page ? (
          <>
            <p className="nhsw-lede-text">{`For ${page.description}.`}</p>
            <page.Page />
            <NhswDetails summary="Show the code">
              <div className="nhsw-code-example"><pre tabIndex={0}><code>{page.source.trim()}</code></pre></div>
            </NhswDetails>
          </>
        ) : pathname === '/' ? (
          <Overview />
        ) : (
          <p className="nhsw-body">If you typed the address, check it is correct.</p>
        )}
      </Catalogue>
    );
  }

  return (
    <NhswLinkProvider component={RouterLink}>
      <NhswSkipLink />
      {/* The key starts each page afresh. */}
      <div key={pathname}>{content}</div>
    </NhswLinkProvider>
  );
}

function Catalogue({ path, children }: { path: string; children: ReactNode }) {
  const [components, ...others] = catalogue;
  const list = (pages: readonly (readonly string[])[]) => (
    <ul className="nhsw-side-nav__list">
      {pages.map(([address, title]) => (
        <li key={address}>
          <RouterLink
            className={`nhsw-side-nav__link${address === path ? ' nhsw-side-nav__link--current' : ''}`}
            href={address}
            aria-current={address === path ? 'page' : undefined}
          >
            <span>{title}</span>
          </RouterLink>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <NhswHeader serviceName="Design system for React" logoSrc="/nhsw-logo.svg" width="wide" />
      <main className="nhsw-main-wrapper" id="maincontent">
        <div className="nhsw-wide-container">
          <div className="nhsw-layout">
            <nav className="nhsw-side-nav" aria-label="Components">
              {list([['/', 'All components'], ...components!.pages])}
              {others.map((group) => (
                <div key={group.title}>
                  <p className="nhsw-side-nav__heading">{group.title}</p>
                  {list(group.pages)}
                </div>
              ))}
            </nav>
            <div className="nhsw-layout__content nhsw-layout__content--component">
              {/* The menu is hidden on phones, so this is the way back to the list of components. */}
              {path !== '/' && <NhswBreadcrumb items={[{ text: 'Components', href: '/' }]} flush />}
              {children}
            </div>
          </div>
        </div>
      </main>
      <NhswFooter width="wide" />
    </>
  );
}

function Overview() {
  return (
    <>
      <p className="nhsw-lede-text">The DHCW design system's components, for React.</p>
      {catalogue.map((group) => (
        <section key={group.title}>
          <h2 className="nhsw-h2">{group.title}</h2>
          <p className="nhsw-body">{group.note}</p>
          <ul className="nhsw-body">
            {group.pages.map(([address, title, description]) => (
              <li key={address}><RouterLink className="nhsw-link" href={address}>{title}</RouterLink>{`: ${description}`}</li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
