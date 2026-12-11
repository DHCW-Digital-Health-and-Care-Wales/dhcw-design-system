import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { configure } from '../../../packages/web/src/nunjucks.config.js';

let env;
beforeAll(() => {
  env = configure({ noCache: true });
});

function render(params) {
  const html = env.renderString('{% from "header/macro.njk" import nhswHeader %}{{ nhswHeader(params) }}', { params: { serviceName: 'Service', ...params } });
  return { html, doc: new JSDOM(`<body>${html}</body>`).window.document };
}

describe('nhswHeader containerClasses', () => {
  it('leaves the container as it was when it is not set', () => {
    const { doc } = render({});
    expect(doc.querySelector('.nhsw-site-header__container').className).toBe('nhsw-site-header__container');
  });

  it('adds the classes to the top container, for a full width header', () => {
    const { doc } = render({ containerClasses: 'nhsw-site-header__container--fluid' });
    expect(doc.querySelector('.nhsw-site-header__container').className).toBe('nhsw-site-header__container nhsw-site-header__container--fluid');
  });

  it('adds the classes to the hero container as well, so the hero lines up with the header', () => {
    const { doc } = render({
      containerClasses: 'nhsw-site-header__container--wide',
      hero: { title: 'Title', centered: true },
    });
    const containers = [...doc.querySelectorAll('.nhsw-site-header__container')];
    expect(containers).toHaveLength(2);
    for (const container of containers) expect(container.classList.contains('nhsw-site-header__container--wide')).toBe(true);
    expect(containers[1].classList.contains('nhsw-site-header__container--centered')).toBe(true);
  });

  it('does not change the navigation container', () => {
    const { doc } = render({ containerClasses: 'nhsw-site-header__container--fluid', nav: { items: [{ text: 'One', href: '/' }] } });
    expect(doc.querySelector('.nhsw-site-header__nav-container').className).toBe('nhsw-site-header__nav-container');
  });
});
