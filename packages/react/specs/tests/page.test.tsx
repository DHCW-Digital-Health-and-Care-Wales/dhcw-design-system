import fs from 'node:fs';
import path from 'node:path';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { isValidElement, useState, type ComponentProps } from 'react';
import { describe, expect, test, vi } from 'vitest';
import * as Dhcw from '../../src/index.js';
import { designSystemExamples } from './examples.js';
import { fromExample } from './fromExample.js';

const { NhswButton, NhswCard, NhswDashboard, NhswExpander, NhswHeader, NhswHero, NhswLinkProvider, NhswSiteNavigation, NhswSkipLink, NhswTabs, NhswTimeout } = Dhcw;
const packageRoot = path.join(import.meta.dirname, '../..');

test('every link can use the app\'s router', async () => {
  const visited: string[] = [];
  const RouterLink = ({ href, ...rest }: ComponentProps<'a'>) => (
    <a {...rest} href={href} onClick={(event) => { event.preventDefault(); visited.push(href!); }} />
  );
  render(
    <NhswLinkProvider component={RouterLink}>
      <NhswCard title="Card" href="/card" />
      <NhswButton href="/start">Start</NhswButton>
      <NhswHeader serviceName="Service" />
      <Dhcw.NhswPagination next={{ href: '/2' }} />
      <Dhcw.NhswSummaryList rows={[{ key: 'Name', value: 'A', actions: [{ text: 'Change', href: '/change' }] }]} />
    </NhswLinkProvider>,
  );
  for (const link of document.querySelectorAll('a')) await userEvent.click(link);
  expect(visited).toEqual(['/card', '/start', '/', '/2', '/change']);
});

test('disabled links cannot be followed', () => {
  const onClick = vi.fn();
  render(
    <>
      <NhswButton href="/start" disabled onClick={onClick}>Start</NhswButton>
      <NhswDashboard serviceName="S" navigation={[{ links: [{ text: 'Reports', href: '/reports', disabled: true }] }]} />
    </>,
  );
  for (const text of ['Start', 'Reports']) {
    const link = screen.getByText(text).closest('a')!;
    expect([link.hasAttribute('href'), link.getAttribute('aria-disabled')]).toEqual([false, 'true']);
    link.click();
  }
  expect(onClick).not.toHaveBeenCalled();
});

test('a button only submits a form if you say so', () => {
  render(<><NhswButton>Plain</NhswButton><NhswButton type="submit" disabled>Send</NhswButton></>);
  expect(screen.getByText<HTMLButtonElement>('Plain').type).toBe('button');
  expect(screen.getByText<HTMLButtonElement>('Send')).toMatchObject({ type: 'submit', disabled: true });
});

test('the skip link moves focus to the main content and leaves the address alone', async () => {
  render(<><NhswSkipLink /><main id="maincontent">Main</main></>);
  const main = screen.getByRole('main');
  await userEvent.click(screen.getByRole('link'));
  expect(document.activeElement).toBe(main);
  expect(window.location.hash).toBe('');
  act(() => main.blur());
  expect(main.hasAttribute('tabindex')).toBe(false);
});

test('the header searches in the app, and has no search box without somewhere to search', async () => {
  const onSearch = vi.fn();
  const { rerender } = render(<NhswHeader serviceName="Service" onSearch={onSearch} />);
  await userEvent.type(screen.getByRole('searchbox'), 'flu{Enter}');
  expect(onSearch).toHaveBeenCalledExactlyOnceWith('flu');
  rerender(<NhswHeader serviceName="Service" userName="Example" />);
  expect(screen.queryByRole('searchbox')).toBeNull();
  expect(screen.queryByText('Log out')).toBeNull();
});

describe('components run by the design system\'s scripts', () => {
  test('tabs keep the selected one when React redraws them, and start again when one is added', async () => {
    const page = (count: number, more: Dhcw.TabItem[] = []) => (
      <NhswTabs items={[{ label: 'New', content: `${count} new`, count }, { label: 'Read', content: `${count} read` }, ...more]} />
    );
    const { rerender } = render(page(2));
    const selected = () => screen.getAllByRole('tab').map((t) => t.getAttribute('aria-selected'));
    await userEvent.click(screen.getAllByRole('tab')[1]!);
    rerender(page(1));
    expect(selected()).toEqual(['false', 'true']);
    expect(screen.getByText('1 read')).toBeTruthy();
    rerender(page(1, [{ label: 'Old', content: 'Old' }]));
    expect(selected()).toEqual(['true', 'false', 'false']);
    await userEvent.click(screen.getAllByRole('tab')[2]!);
    expect(selected()).toEqual(['false', 'false', 'true']);
  });

  test('an expander opens and closes once for each press', async () => {
    render(<NhswExpander heading="Opening times">9 to 5</NhswExpander>);
    const button = screen.getByRole('button');
    await userEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('expander-opening-times')!.hidden).toBe(false);
    await userEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  test('changing which navigation link is current does not redraw them, but new links do', () => {
    const items = (current: number, badge?: string) =>
      ['Home', 'Results'].map((text, i) => ({ text, href: `/${text}`, current: i === current, badge: i === 1 ? badge : undefined }));
    const { rerender } = render(<NhswSiteNavigation items={items(0)} />);
    const results = screen.getByText('Results').closest('a')!;
    rerender(<NhswSiteNavigation items={items(1)} />);
    expect(screen.getByText('Results').closest('a')).toBe(results);
    expect(results.getAttribute('aria-current')).toBe('page');
    rerender(<NhswSiteNavigation items={items(1, '3')} />);
    expect(screen.getAllByText('Results')).toHaveLength(1);
    expect(screen.getByText('3')).toBeTruthy();
  });

  test('the timeout warning counts down, tells the app when dismissed, and can be removed', async () => {
    const onDismiss = vi.fn();
    function Page() {
      const [shown, setShown] = useState(true);
      return shown && (
        <NhswTimeout title="Logging out" countdownSeconds={90} countdownText="90 seconds" onDismiss={() => { onDismiss(); setShown(false); }} />
      );
    }
    render(<Page />);
    await waitFor(() => expect(document.querySelector('[data-nhsw-timeout-countdown]')!.textContent).toMatch(/1 minute/), { timeout: 3000 });
    await userEvent.click(screen.getByText('Stay logged in'));
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(document.querySelector('dialog')).toBeNull();
  });
});

test('says so once when the design system\'s scripts are missing', async () => {
  const { NhswBehaviours } = window;
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    delete window.NhswBehaviours;
    render(<><NhswExpander heading="A" /><NhswExpander heading="B" /></>);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]![0]).toContain('nhsw-behaviours.js');
  } finally {
    window.NhswBehaviours = NhswBehaviours;
  }
});

test('a card with a stat needs somewhere to go', () => {
  vi.mocked(console.error).mockImplementation(() => {});
  expect(() => render(<NhswCard title="Results" stat="3" />)).toThrow(/href/);
  vi.mocked(console.error).mockClear();
});

test('container widths', () => {
  const { container } = render(
    <><NhswHero title="A" width="wide" /><Dhcw.NhswFooter width="page" /><NhswHeader serviceName="A" fullWidth /></>,
  );
  for (const name of ['nhsw-site-header__container--wide', 'nhsw-site-footer__container--width', 'nhsw-site-header__container--fluid']) {
    expect(container.querySelector(`.${name}`), name).not.toBeNull();
  }
});

describe('safety', () => {
  const nasty = '</script><img src=x onerror=alert(1)>';

  test('text never becomes HTML', () => {
    render(
      <>
        <NhswCard title={nasty} description={nasty} href="/a" />
        <Dhcw.NhswTable caption={nasty} head={[nasty]} rows={[[nasty]]} />
        <Dhcw.NhswFilter id="f" groups={[]} applied={[{ text: nasty, removeHref: '?' }]} />
        <Dhcw.NhswAutocomplete field={new Dhcw.AutocompleteField('town', nasty, { options: [{ value: '1', text: nasty }] })} />
      </>,
    );
    expect(document.querySelector('img')).toBeNull();
    const options = document.querySelector('script')!;
    expect(options.innerHTML).not.toContain('<');
    expect(JSON.parse(options.textContent!)[0].text).toBe(nasty);
  });

  test('attributes and classes are added to an example of every component, not replaced', () => {
    // These draw several elements at the top, or no element of their own.
    const skipped = new Set(['header']);
    const examples = new Map(designSystemExamples().map((e) => [e.component, e]));
    for (const [component, example] of examples) {
      if (skipped.has(component)) continue;
      const element = fromExample(example, example.data, example.content);
      if (!isValidElement<{ className?: string }>(element)) throw new Error(component);
      const Component = element.type as React.ComponentType<any>;
      const { container, unmount } = render(<Component {...element.props} data-mine="yes" className="mine" />);
      const mine = container.querySelectorAll('.mine[data-mine="yes"]');
      expect(mine, component).toHaveLength(1);
      expect(mine[0]!.classList.length, component).toBeGreaterThan(1);
      unmount();
    }
  });

  test('every class exists in the design system', () => {
    const css = fs.readFileSync(path.join(packageRoot, '../../preview/dist/nhsw.css'), 'utf8');
    const inCss = new Set([...css.matchAll(/\.(nhsw-[\w-]+)/g)].map((m) => m[1]));
    const inMacros = new Set(designSystemExamples().flatMap((e) =>
      [...e.html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/))));
    const folder = path.join(packageRoot, 'src/components');
    const used = new Set(fs.readdirSync(folder).flatMap((file) => {
      const source = fs.readFileSync(path.join(folder, file), 'utf8');
      return [...source.matchAll(/(?<![\w./-])nhsw-[\w-]*\w(?![\w-]*[\w.]*\.js)/g)]
        // The start of a class that ends in a variable isn't a whole class.
        .filter((m) => source.slice(m.index + m[0].length, m.index + m[0].length + 4).match(/^-{0,2}\$\{/) === null)
        .map((m) => m[0]);
    }));
    expect(used.size).toBeGreaterThan(200);
    expect([...used].filter((name) => !inCss.has(name) && !inMacros.has(name))).toEqual([]);
  });
});
