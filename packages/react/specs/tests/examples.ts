import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const yaml = require('js-yaml');
const { configure, COMPONENTS_ROOT } = require('../../../web/src/nunjucks.config');

/** One of the design system's own examples: the data, and the HTML its Nunjucks macro makes from it. */
export interface Example {
  component: string;
  name: string;
  data: any;
  content?: string;
  html: string;
}

/** Every example in the design system's component YAML files. */
export function designSystemExamples(): Example[] {
  const env = configure({ noCache: true });
  return fs.readdirSync(COMPONENTS_ROOT).flatMap((component): Example[] => {
    const file = path.join(COMPONENTS_ROOT, component, `${component}.yaml`);
    if (!fs.existsSync(file)) return [];
    const { macro, examples = [] } = yaml.load(fs.readFileSync(file, 'utf8'));
    return examples.map(({ name, data = {}, call, content = '' }: any) => {
      // The same two templates as scripts/render-njk-examples.js.
      const use = call ? `{% call ${macro}(data) %}${content}{% endcall %}` : `{{ ${macro}(data) }}`;
      const html = env.renderString(`{% from "${component}/macro.njk" import ${macro} %}\n${use}`, { data }).trim();
      return { component, name, data, content: call ? content : undefined, html };
    });
  });
}

const wrapped = new WeakMap<object, object>();
const read = new WeakMap<object, Set<string>>();

/** Remembers which settings are read, so an option the test doesn't know about can't be missed. */
export function track(value: any): any {
  if (typeof value !== 'object' || value === null) return value;
  if (!wrapped.has(value)) {
    read.set(value, new Set());
    wrapped.set(value, new Proxy(value, {
      get(target, name) {
        if (typeof name === 'string') read.get(target)!.add(name);
        return track(Reflect.get(target, name));
      },
    }));
  }
  return wrapped.get(value);
}

/** The settings that were never read, such as "items.0.badge". */
export function unread(value: any, at = ''): string[] {
  if (typeof value !== 'object' || value === null) return [];
  const names = read.get(value) ?? new Set();
  return Object.keys(value).flatMap((name) =>
    names.has(name) ? unread(value[name], `${at}${name}.`) : [`${at}${name}`],
  );
}
