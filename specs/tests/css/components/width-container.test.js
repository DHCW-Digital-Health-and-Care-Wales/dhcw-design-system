import { describe, it, expect } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';
import { configure } from '../../../../packages/web/src/nunjucks.config.js';

describe('header, navigation, phase banner and footer can line up with the 960px width container', () => {
  it.each([
    ['components/site/header', 'nhsw-site-header__container--width'],
    ['components/site/header', 'nhsw-site-header__nav-container--width'],
    ['components/site/footer', 'nhsw-site-footer__container--width'],
    ['components/site/phase-banner', 'nhsw-phase-banner__container--width'],
  ])('%s: %s is 960px wide with the same side spacing, centred on wide screens', (module, name) => {
    const css = compileProbe(`@use "${module}";`);
    const rule = block(css, `\\.${name}`);
    expect(rule).toMatch(/max-width:\s*960px/);
    expect(rule).toMatch(/margin-left:\s*16px/);
    expect(css).toMatch(new RegExp(`@media \\(min-width: 1024px\\)\\s*\\{\\s*\\.${name}\\s*\\{\\s*margin-left:\\s*auto`));
  });
});

describe('the phase banner and footer macros take classes for their inner container', () => {
  const env = configure({ noCache: true });

  it.each([
    ['phase-banner', 'nhswPhaseBanner', 'nhsw-phase-banner__container', '{ text: "Text" }'],
    ['footer', 'nhswFooter', 'nhsw-site-footer__container', '{ links: [{ text: "Home", href: "/" }] }'],
  ])('%s', (folder, macro, container, base) => {
    const render = (params) => env.renderString(`{% from "${folder}/macro.njk" import ${macro} %}{{ ${macro}(${params}) }}`);
    expect(render(base)).toContain(`class="${container}"`);
    expect(render(base.replace('{ ', `{ containerClasses: "${container}--width", `))).toContain(`class="${container} ${container}--width"`);
  });
});
