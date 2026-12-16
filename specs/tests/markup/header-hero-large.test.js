import { describe, it, expect } from 'vitest';
import { configure } from '../../../packages/web/src/nunjucks.config.js';

describe('the large hero is part of the header component', () => {
  const env = configure({ noCache: true });
  const render = (hero) => env.renderString('{% from "header/macro.njk" import nhswHeader %}{{ nhswHeader({ serviceName: "Service", hero: hero }) }}', { hero });

  it('adds the large modifier only when asked', () => {
    expect(render({ title: 'Title', large: true })).toContain('class="nhsw-site-header__hero nhsw-site-header__hero--large"');
    expect(render({ title: 'Title' })).toContain('class="nhsw-site-header__hero"');
  });
});
