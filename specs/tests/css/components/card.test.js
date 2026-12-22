import { describe, it, expect, beforeAll } from 'vitest';
import { compileProbe, block } from '../../support/compile-scss.js';

describe('card hover/focus states, chevron icon and actions header', () => {
  let css = '';

  beforeAll(() => {
    css = compileProbe(`@use "components/cards/card";`);
  });

  it('title-link hover recolours to the maroon hover colour and drops the underline, instead of just thickening it', () => {
    const hover = block(css, '\\.nhsw-card__title-link:hover');
    expect(hover).toMatch(/color:\s*#7c2855/);
    expect(hover).toMatch(/text-decoration:\s*none/);
  });

  it('card border on title-link hover uses the secondary border colour; the bottom box-shadow colour stays fixed', () => {
    const cardHover = block(css, '\\.nhsw-card:has\\(\\.nhsw-card__title-link:hover\\)');
    expect(cardHover).toMatch(/border-color:\s*#4c6272/);
    expect(cardHover).not.toMatch(/box-shadow/);
  });

  it('title-link focus highlights just the heading text with a yellow background, not the whole card', () => {
    expect(css).not.toMatch(/\.nhsw-card:focus-within/);
    const focus = block(css, '\\.nhsw-card__title-link:focus');
    expect(focus).toMatch(/outline:\s*none/);
    expect(focus).toMatch(/background-color:\s*#ffeb3b/);
    expect(focus).toMatch(/color:\s*#212b32/);
    expect(focus).toMatch(/text-decoration:\s*underline/);
    expect(focus).toMatch(/text-decoration-thickness:\s*3px/);
  });

  it('links inside a card body hover to the same maroon as the title-link', () => {
    const linkHover = block(css, '\\.nhsw-card \\.nhsw-link:hover');
    expect(linkHover).toMatch(/color:\s*#7c2855/);
  });

  it('chevron variant renders a filled circle badge (link blue) with a rounded-stroke SVG arrow, not a thin border arrow', () => {
    const chevron = block(css, '\\.nhsw-card--chevron \\.nhsw-card__title-link::before');
    expect(chevron).toMatch(/border-radius:\s*50%/);
    expect(chevron).toMatch(/background-color:\s*#005aa8/);
    expect(chevron).toMatch(/background-image:\s*url/);
    expect(chevron).not.toMatch(/border-top:/);
  });

  it('chevron badge recolours to the maroon hover colour when the card is hovered', () => {
    const chevronHover = block(css, '\\.nhsw-card:has\\(\\.nhsw-card__title-link:hover\\)\\.nhsw-card--chevron \\.nhsw-card__title-link::before');
    expect(chevronHover).toMatch(/background-color:\s*#7c2855/);
  });

  it('header wraps the title and actions list on the same row, space-between', () => {
    const header = block(css, '\\.nhsw-card__header');
    expect(header).toMatch(/display:\s*flex/);
    expect(header).toMatch(/justify-content:\s*space-between/);
  });

  it('header has a 24px bottom margin, matching the NHS.UK card heading spacing', () => {
    const header = block(css, '\\.nhsw-card__header');
    expect(header).toMatch(/margin:\s*0 0 1\.5rem/);
  });

  it('description (the first p tag in a card body) has a 24px bottom margin', () => {
    const description = block(css, '\\.nhsw-card__description\\b');
    expect(description).toMatch(/margin:\s*0 0 1\.5rem/);
  });

  it('a title-only card (no description) centres the heading vertically', () => {
    const onlyChild = block(css, '\\.nhsw-card:has\\(> \\.nhsw-card__title:only-child\\)');
    expect(onlyChild).toMatch(/display:\s*flex/);
    expect(onlyChild).toMatch(/align-items:\s*center/);
    const onlyChildTitle = block(css, '\\.nhsw-card:has\\(> \\.nhsw-card__title:only-child\\) \\.nhsw-card__title');
    expect(onlyChildTitle).toMatch(/margin:\s*0\b/);
  });

  it('base card has a grey 1px border; the drop shadow only applies to clickable cards', () => {
    const base = block(css, '\\.nhsw-card');
    expect(base).toMatch(/border:\s*1px solid #d8dde0/);
    expect(base).not.toMatch(/box-shadow/);

    const clickable = block(css, '\\.nhsw-card:has\\(\\.nhsw-card__title-link\\)');
    expect(clickable).toMatch(/box-shadow:\s*0 4px 0 #d8dde0/);
  });

  it('preview panel has a grey 1px border', () => {
    const preview = block(css, '\\.nhsw-card__preview\\b');
    expect(preview).toMatch(/border:\s*1px solid #d8dde0/);
  });

  it('card group list drops the default list padding, bullets and vertical margin so a ul/li grid lays out like the old div grid', () => {
    const group = block(css, '\\.nhsw-card-group\\b');
    expect(group).toMatch(/padding:\s*0/);
    expect(group).toMatch(/list-style:\s*none/);
    expect(group).toMatch(/margin-top:\s*0/);
    expect(group).toMatch(/margin-bottom:\s*0/);
    expect(group).not.toMatch(/margin-left|margin-right/);
  });

  it('card group item has no list marker', () => {
    expect(block(css, '\\.nhsw-card-group__item')).toMatch(/list-style:\s*none/);
  });

  it('long unbroken text such as an email address wraps inside the card, so it never pushes out of it', () => {
    expect(block(css, '\\.nhsw-card\\b')).toMatch(/overflow-wrap:\s*anywhere/);
  });
});

describe('preview card (All components page)', () => {
  it('has a flush, full-width preview image that fills its frame, and a padded content area', () => {
    const css = compileProbe(`@use "components/cards/card";`);
    expect(block(css, '\\.nhsw-card--preview')).toMatch(/padding:\s*0/);
    const preview = block(css, '\\.nhsw-card--preview \\.nhsw-card__preview');
    expect(preview).toMatch(/border:\s*0/);
    expect(preview).toMatch(/padding:\s*0/);
    expect(preview).toMatch(/aspect-ratio:\s*320\s*\/\s*234/);
    expect(block(css, '\\.nhsw-card--preview \\.nhsw-card__preview-image')).toMatch(/object-fit:\s*contain/);
    expect(block(css, '\\.nhsw-card--preview \\.nhsw-card__content')).toMatch(/padding:\s*16px/);
  });
});

describe('card height', () => {
  const css = compileProbe(`@use "components/cards/card";`);

  it('a card is only as tall as its content, so it does not push out the content around it', () => {
    expect(block(css, '\\.nhsw-card')).not.toMatch(/(^|[\s;])height:/);
  });

  it('cards that sit side by side still share the height of their row', () => {
    expect(css).toMatch(/\.nhsw-grid-row > \[class\*=nhsw-grid-column-\]:not\(\.nhsw-card-group__item\) > \.nhsw-card:only-child\s*\{\s*height:\s*calc\(100% - 2rem\)/);
    expect(css).toMatch(/\.nhsw-card-group > \.nhsw-card-group__item > \.nhsw-card\s*\{\s*height:\s*calc\(100% - 20px\)/);
  });
});

describe('card minimum height', () => {
  const css = compileProbe(`@use "components/cards/card";`);

  it('bordered cards are at least 120px tall; flat and preview cards size to their content', () => {
    expect(block(css, '\\.nhsw-card:where\\(:not\\(\\.nhsw-card--preview\\):not\\(\\.nhsw-card--flat\\)\\)')).toMatch(/min-height:\s*120px/);
    expect(block(css, '\\.nhsw-card')).not.toMatch(/min-height/);
  });
});

describe('last paragraph in a card', () => {
  const css = compileProbe(`@use "components/cards/card";`);

  it('adds no space under the last body paragraph, so the card padding is even', () => {
    expect(block(css, '\\.nhsw-card > \\.nhsw-body:last-child')).toMatch(/margin-bottom:\s*0/);
  });
});

describe('secondary card', () => {
  const css = compileProbe(`@use "components/cards/card";`);
  const selector = '\\.nhsw-card\\.nhsw-card--secondary:not\\(\\.nhsw-card--preview\\):not\\(\\.nhsw-card--flat\\)';
  const secondary = block(css, selector);

  it('is transparent with only a bottom border and shadow as a divider, and only 16px of padding, at the bottom', () => {
    expect(secondary).toMatch(/background-color:\s*transparent/);
    expect(secondary).toMatch(/border-width:\s*0 0 1px/);
    expect(secondary).toMatch(/box-shadow:\s*0 4px 0 #d8dde0/);
    expect(secondary).toMatch(/padding:\s*0 0 16px/);
  });

  it('on title-link hover, the border and shadow both turn #aeb7bd so the bottom line is one colour', () => {
    const hover = block(css, selector + ':has\\(\\.nhsw-card__title-link:hover\\)');
    expect(hover).toMatch(/border-color:\s*#aeb7bd/);
    expect(hover).toMatch(/box-shadow:\s*0 4px 0 #aeb7bd/);
  });
});

describe('secondary card title-link focus', () => {
  let css = '';

  beforeAll(() => {
    css = compileProbe(`@use "components/cards/card";`);
  });

  it('uses the standard DHCW link focus: yellow background with a 4px dark bottom border and no underline', () => {
    const focus = block(css, '\\.nhsw-card--secondary \\.nhsw-card__title-link:focus');
    expect(focus).toMatch(/background-color:\s*#ffeb3b/);
    expect(focus).toMatch(/border-bottom:\s*max\(4px, 0\.25rem\) solid #212b32/);
    expect(focus).toMatch(/color:\s*#212b32/);
    expect(focus).toMatch(/text-decoration:\s*none/);
  });
});
