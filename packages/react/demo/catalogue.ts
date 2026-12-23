import type { ComponentType } from 'react';

type Entry = [path: string, title: string, description: string];

export interface Group {
  title: string;
  note: string;
  pages: Entry[];
}

export const catalogue: Group[] = [
  {
    // The same names and order as the menu on the design system's site (preview/_data/side_nav.yml).
    // A browser test compares them.
    title: 'Components',
    note: "These have the same names and order as the menu on the design system's site.",
    pages: [
      ['/action-link', 'Action link', 'a link to the main thing to do next'],
      ['/back-link', 'Back link', 'a link to the page before, in a form'],
      ['/breadcrumbs', 'Breadcrumbs', 'where the user is in a service'],
      ['/buttons', 'Buttons', 'save, continue and other things to do'],
      ['/cards', 'Cards', 'a group of things to choose from'],
      ['/checkboxes', 'Checkboxes', 'choose any number of options'],
      ['/date-input', 'Date input', 'a date the user knows, entered as day, month and year'],
      ['/details', 'Details', 'a short explanation the user can choose to open'],
      ['/error-summary', 'Error summary', 'everything that needs fixing, in a whole form'],
      ['/expander', 'Expander', 'questions and answers the user can choose to open'],
      ['/file-upload', 'File upload', 'choose or drop a file'],
      ['/footer', 'Footer', 'the bottom of every page'],
      ['/header', 'Header', 'the top of every page, and the large introduction under it'],
      ['/inset-text', 'Inset text', "text that stands out from what's around it"],
      ['/notification-banner', 'Notification banner', 'news about the service, or that something worked'],
      ['/pagination', 'Pagination', 'forwards and backwards through a series of pages'],
      ['/panel', 'Panel', "tells the user they've finished"],
      ['/radios', 'Radios', 'choose one option, with follow-up questions'],
      ['/select', 'Select', 'choose one option from a drop-down list'],
      ['/site-navigation', 'Site navigation', 'the main parts of a service'],
      ['/skip-link', 'Skip link', 'straight to the main content, for keyboard users'],
      ['/summary-list', 'Summary list', "a person's answers or details, with links to change them"],
      ['/table', 'Table', 'information to compare in rows and columns'],
      ['/tabs', 'Tabs', 'sections of content, one at a time'],
      ['/tag', 'Tag', 'the status of something'],
      ['/textarea', 'Textarea', 'more than one line of text, with a character count'],
      ['/text-input', 'Text input', 'a single line of text, such as a name or NHS number'],
      ['/warning-callout', 'Warning callouts', 'something the user must see'],
    ],
  },
  {
    title: 'Not in the live menu',
    note: "The design system has templates for these too, but the menu on its site doesn't list them yet.",
    pages: [
      ['/autocomplete', 'Autocomplete', 'type to search a long list'],
      ['/bottom-nav', 'Bottom navigation', 'the main parts of a service, on phones'],
      ['/dashboard', 'Dashboard', 'the layout of a staff service'],
      ['/date-picker', 'Date picker', 'a date chosen from a calendar, or typed'],
      ['/error-message', 'Error message', "what's wrong with an answer"],
      ['/fieldset', 'Fieldset', 'related fields, grouped under one question'],
      ['/filter', 'Filter', 'narrow down a list of results'],
      ['/hint', 'Hint', 'help with a question'],
      ['/kbd', 'Keyboard key', 'a key to press, in instructions'],
      ['/label', 'Label', 'the question or name for a box'],
      ['/phase-banner', 'Phase banner', 'says that a service is still being worked on'],
      ['/session-row', 'Session row', 'one session in a list, such as a clinic'],
      ['/step-list', 'Step list', 'things to do in order'],
      ['/summary-card', 'Summary card', 'a summary list in a card with a title'],
      ['/timeout', 'Timeout', "warns the user they're about to be logged out"],
      ['/warning-text', 'Warning text', 'a short warning in bold'],
    ],
  },
  {
    title: 'Whole pages',
    note: 'Examples of the components working together.',
    pages: [
      ['/examples/service', 'A public service', 'header, navigation, hero, bottom navigation and footer'],
      ['/examples/dashboard', 'A staff service', 'the dashboard layout'],
    ],
  },
];

const modules = import.meta.glob<ComponentType>('./pages/**/*.tsx', { eager: true, import: 'default' });
const sources = import.meta.glob<string>('./pages/**/*.tsx', { eager: true, import: 'default', query: '?raw' });

/** The page at an address, and its code. */
export function findPage(path: string) {
  const file = `./pages${path}.tsx`;
  const entry = catalogue.flatMap((group) => group.pages).find(([address]) => address === path);
  const Page = modules[file];
  return entry && Page && { title: entry[1], description: entry[2], Page, source: sources[file]! };
}
