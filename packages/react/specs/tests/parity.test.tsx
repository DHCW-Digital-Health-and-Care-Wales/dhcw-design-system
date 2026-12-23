import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { designSystemExamples, track, unread, type Example } from './examples.js';
import { fillIn, fromExample } from './fromExample.js';

const examples = designSystemExamples();

// Draws every one of the design system's own examples with the React components, and checks the HTML is the same as
// the Nunjucks macros make. If this fails after the design system changes, change the component to match.
// It also shows that every component can be drawn on a server.
describe('matches the design system', () => {
  test.each(examples.map((example) => [example.component, example.name, example] as const))('%s: %s', (_, __, example) => {
    const element = fromExample(example, track(example.data), example.content);
    const expected = parse(example.html);
    const actual = parse(fillIn(renderToStaticMarkup(element)));
    allowForKnownDifferences(expected, actual, example);

    expect(describeNodes(actual)).toEqual(describeNodes(expected));
    expect(unread(example.data), 'settings this test ignores').toEqual([]);
  });

  test('covers every component that has a template', () => {
    // The number in packages/web/src/components with a macro and examples. Goes up when the design system adds one.
    expect(new Set(examples.map((e) => e.component)).size).toBe(44);
  });
});

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html').body;

function heard(element: Element) {
  const copy = element.cloneNode(true) as Element;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove());
  return copy.textContent!.replace(/\s+/g, ' ').trim();
}

/** One line for each element and piece of text, so a difference is easy to see. */
function describeNodes(node: Node, depth = 0): string[] {
  return [...node.childNodes].flatMap((child): string[] => {
    const indent = '  '.repeat(depth);
    if (child instanceof Text) {
      const text = child.data.replace(/\s+/g, ' ').trim();
      return text ? [`${indent}"${text}"`] : [];
    }
    if (!(child instanceof Element)) return [];
    const attributes = [...child.attributes]
      .map(({ name, value }) => `${name}="${name === 'class' ? value.split(/\s+/).filter(Boolean).sort().join(' ') : value}"`)
      .sort();
    // What a screen reader hears, for elements that are read out as one phrase, so a missing space can't hide.
    const phrase = child.matches('a, button, label, legend, p, strong, h1, h2, h3')
      ? ` reads "${heard(child)}"` : '';
    return [`${indent}<${[child.localName, ...attributes].join(' ')}>${phrase}`, ...describeNodes(child, depth + 1)];
  });
}

// Each of these is deliberate. Everything else must be the same.
function allowForKnownDifferences(expected: Element, actual: Element, { component, name }: Example) {
  const remove = (page: Element, selector: string, attribute: string) =>
    page.querySelectorAll(selector).forEach((element) => element.removeAttribute(attribute));

  // Follow-up questions are hidden until they're needed. The macro leaves that to the script.
  remove(actual, 'input[data-aria-controls]', 'aria-controls');
  actual.querySelectorAll('[id^="conditional-"]').forEach((followUp) => {
    followUp.classList.remove('nhsw-radios__conditional--hidden', 'nhsw-checkboxes__conditional--hidden');
  });

  // React always sets a box's value, even when it's empty.
  remove(actual, 'input:not([type="hidden"])[value=""]', 'value');
  remove(expected, 'input:not([type="hidden"])[value=""]', 'value');

  // An option without a value gets an empty one. The browser starts with it chosen either way.
  remove(actual, 'option[value=""]', 'selected');
  remove(actual, 'option[value=""]', 'value');
  remove(expected, 'option[value=""]', 'value');

  // A tab inside a form mustn't send it.
  remove(actual, '.nhsw-tabs__tab', 'type');

  // The error summary moves focus itself, so the design system's script mustn't do it too.
  remove(expected, '.nhsw-error-summary', 'data-module');

  // A search is handled by React instead of being stopped.
  remove(expected, '.nhsw-site-header__search', 'onsubmit');

  // The autocomplete's script adds the instructions to the description. React includes them from the start.
  actual.querySelectorAll('.nhsw-autocomplete__input').forEach((input) => {
    const others = input.getAttribute('aria-describedby')!.split(' ').filter((id) => !id.endsWith('-instructions'));
    if (others.length > 0) input.setAttribute('aria-describedby', others.join(' '));
    else input.removeAttribute('aria-describedby');
  });

  // The same data, whatever the spacing.
  for (const options of [...expected.querySelectorAll('script'), ...actual.querySelectorAll('script')]) {
    options.textContent = JSON.stringify(JSON.parse(options.textContent!));
  }

  // In React a card's picture is always the app's own.
  if (component === 'card' && name === 'icon') {
    expected.querySelector('.nhsw-card__icon')!.innerHTML = '<svg></svg>';
  }

  // In React a file upload always has a label. This example has none.
  if (component === 'file-upload' && name === 'reverse-mobile') {
    actual.querySelector('label.nhsw-label')!.remove();
  }
}
