import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { configure } from '../../../packages/web/src/nunjucks.config.js';

describe('nhswDashboard: plain text in the navigation', () => {
  let env;
  beforeAll(() => {
    env = configure({ noCache: true });
  });

  function render(nav) {
    const html = env.renderString(
      '{% from "dashboard/macro.njk" import nhswDashboard %}{% call nhswDashboard(params) %}<h1>Home</h1>{% endcall %}',
      { params: { serviceName: 'Welsh Immunisation System', nav } },
    );
    return new JSDOM(`<body>${html}</body>`).window.document;
  }

  const nav = [
    { items: [{ text: 'Home', href: '/', icon: 'home', current: true }] },
    { text: '19 HILLS HEALTH & WELLBEING VACCINATION TEAM' },
    { items: [{ text: 'Overview', href: '/overview', icon: 'school' }] },
  ];

  it('renders an entry with text and no items as plain text, in order, between the groups', () => {
    const children = [...render(nav).querySelector('.nhsw-dashboard__sidebar nav').children];
    expect(children.map((el) => el.className)).toEqual([
      'nhsw-dashboard__nav-group',
      'nhsw-dashboard__nav-text',
      'nhsw-dashboard__nav-group',
    ]);
  });

  it('is not a link and escapes the text', () => {
    const text = render(nav).querySelector('.nhsw-dashboard__nav-text');
    expect(text.tagName).toBe('P');
    expect(text.querySelector('a')).toBeNull();
    expect(text.textContent).toBe('19 HILLS HEALTH & WELLBEING VACCINATION TEAM');
  });

  it('leaves navigation without text entries unchanged', () => {
    const doc = render([nav[0], nav[2]]);
    expect(doc.querySelector('.nhsw-dashboard__nav-text')).toBeNull();
    expect(doc.querySelectorAll('.nhsw-dashboard__nav-group')).toHaveLength(2);
  });
});
