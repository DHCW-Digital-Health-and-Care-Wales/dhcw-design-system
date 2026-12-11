import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { configure } from '../../../packages/web/src/nunjucks.config.js';

describe('nhswSiteNavigation: secondary variant', () => {
  let env;
  beforeAll(() => {
    env = configure({ noCache: true });
  });

  const items = [
    { text: 'Incoming deliveries', href: '/1', current: true },
    { text: 'Transfers', href: '/2', badge: 3 },
  ];

  function render(params = {}) {
    const html = env.renderString(
      '{% from "site-navigation/macro.njk" import nhswSiteNavigation %}{{ nhswSiteNavigation(params) }}',
      { params: { items, ...params } },
    );
    return new JSDOM(`<body>${html}</body>`).window.document;
  }

  it('adds the secondary modifier alongside the base class', () => {
    const nav = render({ variant: 'secondary' }).querySelector('nav');
    expect(nav.classList.contains('nhsw-site-header__nav')).toBe(true);
    expect(nav.classList.contains('nhsw-site-header__nav--secondary')).toBe(true);
  });

  it('defaults the label to "Secondary navigation" so it is distinct from the main navigation', () => {
    expect(render({ variant: 'secondary' }).querySelector('nav').getAttribute('aria-label')).toBe('Secondary navigation');
  });

  it('lets services pass a translated label', () => {
    expect(render({ variant: 'secondary', ariaLabel: 'Llywio eilaidd' }).querySelector('nav').getAttribute('aria-label')).toBe('Llywio eilaidd');
  });

  it('keeps the current page marking and badges', () => {
    const doc = render({ variant: 'secondary' });
    expect(doc.querySelector('a[aria-current="page"]').textContent).toBe('Incoming deliveries');
    expect(doc.querySelector('.nhsw-site-header__nav-badge').textContent).toBe('3');
  });

  it('does not add the modifier without the variant', () => {
    const nav = render().querySelector('nav');
    expect(nav.classList.contains('nhsw-site-header__nav--secondary')).toBe(false);
    expect(nav.getAttribute('aria-label')).toBe('Primary navigation');
  });
});
