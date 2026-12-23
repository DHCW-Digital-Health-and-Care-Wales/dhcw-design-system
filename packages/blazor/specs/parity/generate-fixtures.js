'use strict';

// Writes design-system-examples.json: every example in the design system's component YAML files,
// with the HTML its Nunjucks macro produces. The Blazor tests (DesignSystemParityTests) draw the same example
// with the matching Blazor component and check the HTML is the same.
//
// Run from the repo root after changing a macro or its examples:
//   node packages/blazor/specs/parity/generate-fixtures.js
// Check the file is up to date without changing it (exits with 1 if it isn't):
//   node packages/blazor/specs/parity/generate-fixtures.js --check

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { configure, COMPONENTS_ROOT } = require('../../../web/src/nunjucks.config');

const OUTPUT = path.join(__dirname, 'design-system-examples.json');

function render(env, name, macro, example) {
  // The same two templates as scripts/render-njk-examples.js.
  const template = example.call
    ? `{% from "${name}/macro.njk" import ${macro} %}\n{% call ${macro}(data) %}${example.content || ''}{% endcall %}`
    : `{% from "${name}/macro.njk" import ${macro} %}\n{{ ${macro}(data) }}`;
  return env.renderString(template, { data: example.data || {} }).trim();
}

function collect() {
  const env = configure({ noCache: true });
  const examples = [];

  for (const entry of fs.readdirSync(COMPONENTS_ROOT, { withFileTypes: true })) {
    const yamlPath = path.join(COMPONENTS_ROOT, entry.name, `${entry.name}.yaml`);
    if (!entry.isDirectory() || !fs.existsSync(yamlPath)) continue;

    const spec = yaml.load(fs.readFileSync(yamlPath, 'utf8'));
    for (const example of spec.examples || []) {
      examples.push({
        component: entry.name,
        name: example.name,
        data: example.data || {},
        ...(example.call ? { content: example.content || '' } : {}),
        html: render(env, entry.name, spec.macro, example),
      });
    }
  }

  return examples;
}

const json = `${JSON.stringify(collect(), null, 1)}\n`;

if (process.argv.includes('--check')) {
  const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, 'utf8').replace(/\r\n/g, '\n') : '';
  if (current !== json) {
    console.error('design-system-examples.json is out of date. Run: node packages/blazor/specs/parity/generate-fixtures.js');
    process.exit(1);
  }
  console.log('design-system-examples.json is up to date.');
} else {
  fs.writeFileSync(OUTPUT, json);
  console.log(`Wrote ${JSON.parse(json).length} examples.`);
}
