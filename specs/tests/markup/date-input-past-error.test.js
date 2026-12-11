import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { configure } from '../../../packages/web/src/nunjucks.config.js';
import { projectRoot, extractExamples, importLinesFor } from '../support/doc-code-samples.js';

const read = (rel) => fs.readFileSync(path.join(projectRoot, rel), 'utf8');
const page = read('preview/components/date-input.html');
const example = extractExamples(page).find((item) => item.id === 'di-error-1');
const env = configure({ noCache: true });

const year = (html) => {
  const el = document.createElement('div');
  el.innerHTML = html;
  return el.querySelector('.nhsw-date-input__input--year').getAttribute('value');
};

describe('the "date of birth must be in the past" example shows a year in the future everywhere', () => {
  it.each([
    ['the preview', () => example.exampleHtml],
    ['the HTML tab', () => example.htmlSample],
    ['the Nunjucks tab', () => env.renderString(`${importLinesFor(page).join('\n')}\n${example.njkSample}`)],
    ['the new tab page', () => read('preview/examples/date-input-error-1.html')],
  ])('%s', (_name, html) => {
    expect(year(html())).toBe('2090');
  });
});
