import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { configure } from '../../../packages/web/src/nunjucks.config.js';

let env;
beforeAll(() => {
  env = configure({ noCache: true });
});

function render(component, macro, params) {
  const html = env.renderString(`{% from "${component}/macro.njk" import ${macro} %}{{ ${macro}(params) }}`, { params });
  return new JSDOM(`<body>${html}</body>`).window.document;
}

const text = (node) => node.textContent.replace(/\s+/g, ' ').trim();

describe('built-in macro text can be replaced', () => {
  it('breadcrumb: the navigation name', () => {
    const items = [{ text: 'Home', href: '/' }];
    expect(render('breadcrumb', 'nhswBreadcrumb', { items }).querySelector('nav').getAttribute('aria-label')).toBe('breadcrumb');
    expect(render('breadcrumb', 'nhswBreadcrumb', { items, ariaLabel: 'trail' }).querySelector('nav').getAttribute('aria-label')).toBe('trail');
  });

  it('date input: the field labels, one at a time', () => {
    const labels = (params) => [...render('date-input', 'nhswDateInput', { id: 'dob', ...params }).querySelectorAll('.nhsw-date-input__label')].map(text);
    expect(labels({})).toEqual(['Day', 'Month', 'Year']);
    expect(labels({ labels: { day: 'd', year: 'y' } })).toEqual(['d', 'Month', 'y']);
  });

  it('header: the search wording', () => {
    const doc = render('header', 'nhswHeader', {
      serviceName: 'Service', searchLabelText: 'label', searchPlaceholder: 'holder', searchButtonText: 'button',
    });
    expect(text(doc.querySelector('label'))).toBe('label');
    expect(doc.querySelector('input').getAttribute('placeholder')).toBe('holder');
    expect(doc.querySelector('.nhsw-site-header__search-button').getAttribute('aria-label')).toBe('button');
  });

  it('header: the navigation menu wording is passed through', () => {
    const doc = render('header', 'nhswHeader', {
      serviceName: 'Service',
      nav: { items: [{ text: 'One', href: '/' }], toggleMenuText: 'menu', toggleMenuVisuallyHiddenText: 'hidden' },
    });
    expect(text(doc.querySelector('.nhsw-site-header__menu-toggle'))).toBe('hidden menu');
  });

  it('footer: the licence sentence', () => {
    const licence = { text: 'Licence', href: '/licence' };
    const sentence = (extra) => text(render('footer', 'nhswFooter', { licence: { ...licence, ...extra } }).querySelector('.nhsw-site-footer__licence-text'));
    expect(sentence({})).toBe('All content is available under the Licence, except where otherwise stated.');
    expect(sentence({ startText: 'before', endText: ' after' })).toBe('before Licence after');
    expect(sentence({ startText: 'before', endText: '' })).toBe('before Licence');
  });

  it('numbered pagination: previous, next and page names', () => {
    const doc = render('pagination', 'nhswPagination', {
      variant: 'numbered',
      previous: { href: '/1', title: 'back' },
      next: { href: '/3', title: 'on' },
      items: [{ number: 1, href: '/1', ariaLabel: 'first page' }, { number: 2, href: '/2' }],
    });
    expect([...doc.querySelectorAll('.nhsw-pagination__title')].map(text)).toEqual(['back', 'on']);
    expect([...doc.querySelectorAll('.nhsw-pagination__number-link')].map((a) => a.getAttribute('aria-label'))).toEqual(['first page', 'Page 2']);
  });

  it('session row: the recurring link', () => {
    const link = (extra) => text(render('session-row', 'nhswSessionRow', { title: 't', href: '/', recurring: true, ...extra }).querySelector('.nhsw-session-row__recurring'));
    expect(link({})).toBe('Recurring session');
    expect(link({ recurringText: 'repeats' })).toBe('repeats');
  });

  it('timeout: the description around the countdown', () => {
    const params = { titleText: 't', countdownSeconds: 60, countdownText: '1 minute' };
    const description = (extra) => text(render('timeout', 'nhswTimeout', { ...params, ...extra }).querySelector('.nhsw-timeout-modal__text'));
    expect(description({})).toBe('For your security, you will be logged out in 1 minute.');
    expect(description({ descriptionStartText: 'before', descriptionEndText: ' after' })).toBe('before 1 minute after');
    expect(description({ descriptionStartText: 'before', descriptionEndText: '' })).toBe('before 1 minute');
  });
});
