import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import {
  DateField, NhswButton, NhswErrorSummary, NhswField, NhswFilter, NhswForm, RadiosField, SelectField, TextField, CheckboxesField,
  type AppliedFilter, type AnyField, type NhswFilterProps,
} from '../../src/index.js';

const summary = () => document.querySelector<HTMLElement>('.nhsw-error-summary');
const change = (action: () => void) => act(async () => action());

function setUp(fields: AnyField[]) {
  const [onValidSubmit, onInvalidSubmit] = [vi.fn(), vi.fn()];
  render(
    <NhswForm fields={fields} onValidSubmit={onValidSubmit} onInvalidSubmit={onInvalidSubmit}>
      <NhswErrorSummary />
      {fields.map((field) => <NhswField key={field.id} field={field} />)}
      <NhswButton type="submit">Continue</NhswButton>
    </NhswForm>,
  );
  return { onValidSubmit, onInvalidSubmit, submit: () => userEvent.click(screen.getByText('Continue')) };
}

describe('a form', () => {
  test('lists its errors, focuses the summary each time, and never while typing', async () => {
    const { submit, onValidSubmit, onInvalidSubmit } = setUp([
      new TextField('name', 'Name', { required: 'Enter your name' }),
      new TextField('town', 'Town', { required: 'Enter your town' }),
    ]);
    expect(summary()).toBeNull();
    await submit();
    expect(screen.getAllByRole('link').map((l) => [l.textContent, l.getAttribute('href')]))
      .toEqual([['Enter your name', '#name'], ['Enter your town', '#town']]);
    expect(document.activeElement).toBe(summary());

    await userEvent.type(screen.getByLabelText('Name'), 'Al');
    expect(document.activeElement).toBe(screen.getByLabelText('Name'));
    await submit();
    expect(document.activeElement).toBe(summary());
    expect(screen.getAllByRole('link')).toHaveLength(1);

    await userEvent.type(screen.getByLabelText('Town'), 'Barry{Enter}');
    expect(summary()).toBeNull();
    expect([onInvalidSubmit.mock.calls.length, onValidSubmit.mock.calls.length]).toEqual([2, 1]);
  });

  test('summary links go to the control that needs changing', async () => {
    const date = new DateField('dob', 'Date', { required: 'Enter a date' });
    date.setParts('1', '2', '84');
    const { submit } = setUp([
      date,
      new RadiosField('pick', 'Pick', [{ value: 'a', text: 'A', disabled: true }, { value: 'b', text: 'B' }], { required: 'Pick one' }),
    ]);
    await submit();
    await userEvent.click(screen.getByRole('link', { name: 'Year must include 4 numbers' }));
    expect(document.activeElement!.id).toBe('dob-year');
    await userEvent.click(screen.getByRole('link', { name: 'Pick one' }));
    expect(document.activeElement!.id).toBe('pick-2');
  });

  test('includes only the follow-up questions being asked', async () => {
    const email = new TextField('email', 'Email address', { required: 'Enter your email' });
    const contact = new RadiosField('contact', 'Contact', [
      { value: 'email', text: 'Email', followUps: [email] }, { value: 'post', text: 'Post' },
    ], { value: 'email' });
    const { submit, onValidSubmit } = setUp([contact]);
    await submit();
    expect(summary()!.textContent).toContain('Enter your email');
    await userEvent.click(screen.getByLabelText('Post'));
    expect(summary()).toBeNull();
    await submit();
    expect(onValidSubmit).toHaveBeenCalledOnce();
  });
});

test('a summary outside a form takes focus when errors first appear, unless told not to', async () => {
  const field = new TextField('name', 'Name');
  const { rerender } = render(<NhswErrorSummary fields={[field]} />);
  await change(() => field.setError('Wrong'));
  expect(document.activeElement).toBe(summary());
  await change(() => field.clearError());
  rerender(<NhswErrorSummary fields={[field]} autoFocus={false} />);
  await change(() => field.setError('Wrong'));
  expect(document.activeElement).toBe(document.body);
});

test('a summary needs fields', () => {
  vi.mocked(console.error).mockImplementation(() => {});
  expect(() => render(<NhswErrorSummary />)).toThrow(/NhswForm/);
  vi.mocked(console.error).mockClear();
});

describe('a filter', () => {
  const toggle = () => screen.getByRole('button', { name: /^Filters/ });
  const isOpen = () => toggle().getAttribute('aria-expanded') === 'true';
  const makeFields = () => {
    const other = new TextField('other', 'Which other test?');
    return {
      status: new SelectField('status', 'Status', [{ value: 'draft', text: 'Draft' }, { value: 'final', text: 'Final' }], { value: 'draft' }),
      tests: new CheckboxesField('test', 'Test', [
        { value: 'ecg', text: 'ECG' }, { value: 'xray', text: 'X-ray' }, { value: 'other', text: 'Other', followUps: [other] },
      ], { value: ['ecg', 'other'] }),
      other,
    };
  };
  const props = ({ status, tests }: ReturnType<typeof makeFields>, more: Partial<NhswFilterProps> = {}): NhswFilterProps =>
    ({ id: 'f', groups: [{ fields: [tests] }, { fields: [status] }], ...more });
  const applied: AppliedFilter[] = [{ text: 'ECG', removeHref: '?status=draft' }];

  test('closing without applying puts every answer back, including follow-ups', async () => {
    const fields = makeFields();
    fields.other.value = 'Blood';
    const onValueChange = vi.fn();
    render(<NhswFilter {...props(fields)} onChange={onValueChange} />);
    await userEvent.click(toggle());
    expect(isOpen()).toBe(true);
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'final');
    await userEvent.click(screen.getByLabelText('ECG'));
    await userEvent.click(screen.getByLabelText('X-ray'));
    await userEvent.clear(screen.getByLabelText('Which other test?'));
    expect(fields.tests.value).toEqual(['xray', 'other']);
    onValueChange.mockClear();

    await userEvent.click(toggle());
    expect(isOpen()).toBe(false);
    expect([fields.status.value, fields.tests.value, fields.other.value]).toEqual(['draft', ['ecg', 'other'], 'Blood']);
    expect(screen.getByLabelText<HTMLInputElement>('ECG').checked).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>('X-ray').checked).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('applying keeps the answers, closes, and focuses the button', async () => {
    const fields = makeFields();
    const onApply = vi.fn();
    render(<NhswFilter {...props(fields, { onApply })} />);
    await userEvent.click(toggle());
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'final');
    await userEvent.click(screen.getByText('Apply filters'));
    expect(onApply).toHaveBeenCalledOnce();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(toggle());
    await userEvent.click(toggle());
    await userEvent.click(toggle());
    expect(fields.status.value).toBe('final');
  });

  test('stays open when applying finds an error', async () => {
    const fields = makeFields();
    render(<NhswFilter {...props(fields, { onApply: () => fields.status.setError('Wrong') })} />);
    await userEvent.click(toggle());
    await userEvent.click(screen.getByText('Apply filters'));
    expect(isOpen()).toBe(true);
  });

  test('takes focus when what is applied changes, but not on the first draw or from elsewhere', () => {
    const fields = makeFields();
    const page = (extra: Partial<NhswFilterProps>) => <><NhswFilter {...props(fields, extra)} /><button>Elsewhere</button></>;
    const { rerender } = render(page({ applied }));
    expect(document.activeElement).toBe(document.body);
    rerender(page({ applied: [] }));
    expect(document.activeElement).toBe(toggle());
    screen.getByText('Elsewhere').focus();
    rerender(page({ applied }));
    expect(document.activeElement).toBe(screen.getByText('Elsewhere'));
  });

  test('its links and form come back to it', () => {
    render(<NhswFilter {...props(makeFields(), { applied, clearHref: '/list?a=1#top', action: '/list' })} />);
    expect(screen.getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['?status=draft#f', '/list?a=1#f']);
    expect(document.querySelector('form')!.getAttribute('action')).toBe('/list#f');
  });

  test('its wording can be changed', () => {
    const { container } = render(
      <NhswFilter
        {...props(makeFields(), { applied, toggleText: 'Hidlyddion', countText: (n) => `${n} wedi'i osod`, removeText: 'Tynnu {filter}', clearText: 'Clirio', applyText: 'Gosod' })}
      />,
    );
    for (const words of ["Hidlyddion, 1 wedi'i osod", 'Tynnu ECG', 'Clirio', 'Gosod']) expect(container.textContent).toContain(words);
  });

  test('a group can have its own question, and columns must be 1 to 3', () => {
    const from = new DateField('from', 'From');
    render(<NhswFilter id="f" groups={[{ legend: 'Date range', fields: [from], props: { dayLabel: 'Diwrnod' } }]} />);
    expect(document.querySelector('legend')!.textContent).toBe('Date range');
    expect(screen.getByLabelText('Diwrnod')).toBeTruthy();
    vi.mocked(console.error).mockImplementation(() => {});
    expect(() => render(<NhswFilter id="g" groups={[]} maxColumns={4} />)).toThrow(/1, 2 or 3/);
    vi.mocked(console.error).mockClear();
  });
});
