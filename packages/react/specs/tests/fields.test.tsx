import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import {
  AutocompleteField, CheckboxesField, DateField, DatePickerField, FileTypeRule, FileUploadField, MaxLengthRule, NhswAutocomplete,
  NhswCheckboxes, NhswDateInput, NhswDatePicker, NhswField, NhswFileUpload, NhswRadios, NhswSelect, NhswTextArea,
  NhswTextInput, RadiosField, SelectField, TextAreaField, TextField, useFields, type AnyField,
} from '../../src/index.js';

const input = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const change = (action: () => void) => act(async () => action());

describe('text', () => {
  test('typing changes the field, tells the app, and does not check it', async () => {
    const field = new TextField('name', 'Name', { required: 'Enter your name' });
    const onValueChange = vi.fn();
    render(<NhswTextInput field={field} onValueChange={onValueChange} />);
    await userEvent.type(input('Name'), 'Al');
    expect(field.value).toBe('Al');
    expect(onValueChange.mock.calls).toEqual([['A'], ['Al']]);
    await userEvent.clear(input('Name'));
    expect(field.isValid).toBe(true);
  });

  test('shows changes the app makes', async () => {
    const field = new TextField('name', 'Name', { hint: 'As on your passport', value: 'A' });
    render(<NhswTextInput field={field} errorPrefix="Gwall" />);
    await change(() => {
      field.value = 'B';
      field.setError('Rhowch eich enw');
    });
    expect(input('Name').value).toBe('B');
    expect(input('Name')).toHaveProperty('ariaInvalid');
    expect(input('Name').getAttribute('aria-describedby')).toBe('name-hint name-error');
    expect(document.getElementById('name-error')!.textContent).toBe('Gwall: Rhowch eich enw');
    await change(() => field.clearError());
    expect(document.getElementById('name-error')).toBeNull();
    expect(input('Name').getAttribute('aria-describedby')).toBe('name-hint');
    expect(input('Name').hasAttribute('aria-invalid')).toBe(false);
  });

  test('a component that made the fields redraws when they change', async () => {
    function Page() {
      const { name } = useFields(() => ({ name: new TextField('name', 'Name') }));
      return <><NhswTextInput field={name} /><output>{`Hello ${name.value ?? 'you'}`}</output></>;
    }
    render(<Page />);
    await userEvent.type(input('Name'), 'Al');
    expect(screen.getByRole('status').textContent).toBe('Hello Al');
  });

  test('passes on the autocomplete purpose, name, attributes and classes', () => {
    render(
      <NhswTextInput
        field={new TextField('email', 'Email', { autoComplete: 'email', value: 'a@b.c' })}
        name="contact" type="email" data-test="yes" className="mine"
      />,
    );
    const { autocomplete, name, type, dataset, className } = input('Email') as any;
    expect([autocomplete, name, type, dataset.test, className]).toEqual(['email', 'contact', 'email', 'yes', 'nhsw-input mine']);
  });

  test('a character count needs a limit, comes after the hint and error, and counts', async () => {
    const field = new TextAreaField('why', 'Why', { hint: 'Be brief', rules: [new MaxLengthRule(5)] });
    field.setError('Wrong');
    render(<NhswTextArea field={field} showCharacterCount />);
    expect(input('Why').getAttribute('aria-describedby')).toBe('why-hint why-error why-count');
    const count = () => document.querySelector('.nhsw-character-count__status')?.textContent;
    await waitFor(() => expect(count()).toBe('You have 5 characters remaining'));
    await userEvent.type(input('Why'), 'abcdef');
    expect(field.value).toBe('abcdef');
    await waitFor(() => expect(count()).toBe('You have 1 character too many'));
  });

  test('a character count without a limit is a mistake', () => {
    vi.mocked(console.error).mockImplementation(() => {});
    expect(() => render(<NhswTextInput field={new TextField('a', 'A')} showCharacterCount />)).toThrow(/MaxLengthRule/);
    vi.mocked(console.error).mockClear();
  });
});

test('fields that cannot be changed are shown that way, and ignore changes', () => {
  const settings = { readOnly: true };
  const options = [{ value: 'a', text: 'Option A' }];
  const text = new TextField('text', 'Text', settings);
  const select = new SelectField('select', 'Select', options, settings);
  const radios = new RadiosField('radios', 'Radios', options, settings);
  const boxes = new CheckboxesField('boxes', 'Boxes', [{ value: 'b', text: 'Option B' }], settings);
  const date = new DateField('date', 'Date', settings);
  const file = new FileUploadField('file', 'File', settings);
  const all = [text, select, radios, boxes, date, file];
  const before = all.map((f) => f.value);
  const onValueChange = vi.fn();
  render(<>{all.map((f) => <NhswField key={f.id} field={f} onValueChange={onValueChange} />)}</>);

  expect([input('Text').readOnly, input('Day').readOnly]).toEqual([true, true]);
  expect(['Select', 'Option A', 'Option B', 'File'].map((n) => input(n).disabled)).toEqual([true, true, true, true]);
  fireEvent.change(input('Text'), { target: { value: 'x' } });
  fireEvent.change(input('Select'), { target: { value: 'a' } });
  fireEvent.change(input('Day'), { target: { value: '1' } });
  fireEvent.click(input('Option A'));
  fireEvent.click(input('Option B'));
  expect(all.map((f) => f.value)).toEqual(before);
  expect(date.day).toBeNull();
  expect(onValueChange).not.toHaveBeenCalled();
});

describe('choices', () => {
  const followUp = () => new TextField('email-address', 'Email address', { required: 'Enter it' });

  test('a radio shows its follow-up only while it is chosen', async () => {
    const field = new RadiosField('contact', 'Contact', [
      { value: 'email', text: 'Email', followUps: [followUp()] }, { value: 'post', text: 'Post' },
    ]);
    render(<NhswRadios field={field} />);
    const box = document.getElementById('conditional-contact-1')!;
    const hidden = () => box.classList.contains('nhsw-radios__conditional--hidden');
    expect(hidden()).toBe(true);
    await userEvent.click(input('Email'));
    expect([field.value, hidden()]).toEqual(['email', false]);
    await userEvent.click(input('Post'));
    expect([field.value, hidden()]).toEqual(['post', true]);
    expect(input('Email').checked).toBe(false);
  });

  test('ticking an exclusive checkbox unticks the others on screen', async () => {
    const field = new CheckboxesField('q', 'Q', [
      { value: 'a', text: 'A' }, { value: 'b', text: 'B' }, { value: 'none', text: 'None', exclusive: true },
    ]);
    render(<NhswCheckboxes field={field} dividerText="neu" />);
    await userEvent.click(input('A'));
    await userEvent.click(input('B'));
    await userEvent.click(input('None'));
    expect(field.value).toEqual(['none']);
    expect([input('A').checked, input('B').checked, input('None').checked]).toEqual([false, false, true]);
    expect(document.querySelector('.nhsw-checkboxes__divider')!.textContent).toBe('neu');
  });

  test('your own markup can replace a follow-up, and follow-ups use the error prefix', async () => {
    const field = new CheckboxesField('q', 'Q', [
      { value: 'a', text: 'A', followUps: [followUp()] }, { value: 'b', text: 'B' },
    ], { value: ['a'] });
    const { rerender } = render(<NhswCheckboxes field={field} errorPrefix="Gwall" />);
    await change(() => field.followUps[0]!.validate());
    expect(document.getElementById('email-address-error')!.textContent).toBe('Gwall: Enter it');
    rerender(<NhswCheckboxes field={field} followUpContent={{ a: <p>Mine</p> }} />);
    expect(document.getElementById('conditional-q-1')!.textContent).toBe('Mine');
  });

  test('a select without an answer shows none, and choosing one changes the field', async () => {
    const field = new SelectField('q', 'Q', [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }]);
    render(<NhswSelect field={field} />);
    const select = screen.getByLabelText<HTMLSelectElement>('Q');
    expect(select.selectedIndex).toBe(-1);
    await userEvent.selectOptions(select, 'b');
    expect([field.value, select.value]).toEqual(['b', 'b']);
    await change(() => (field.value = null));
    expect(select.selectedIndex).toBe(-1);
  });
});

describe('dates', () => {
  test('typing builds the date, and tells the app only when the date changes', async () => {
    const field = new DateField('dob', 'Date of birth');
    const onValueChange = vi.fn();
    render(<NhswDateInput field={field} onValueChange={onValueChange} dayLabel="Diwrnod" />);
    await userEvent.type(input('Diwrnod'), '5');
    await userEvent.type(input('Month'), '6');
    await userEvent.type(input('Year'), '2025');
    await userEvent.type(input('Year'), '{Backspace}');
    expect(onValueChange.mock.calls).toEqual([['2025-06-05'], [null]]);
    expect(input('Year').value).toBe('202');
  });

  test('a date picker follows typing and the app, and keeps the box the user is in', async () => {
    const field = new DatePickerField('visit', 'Visit', { hint: 'For example, 27-Jun-2025' });
    const onValueChange = vi.fn();
    render(<NhswDatePicker field={field} onValueChange={onValueChange} />);
    const box = input('Visit');
    await userEvent.type(box, '27-Jun-2025');
    expect(field.value).toBe('2025-06-27');
    expect(onValueChange).toHaveBeenLastCalledWith('2025-06-27');
    expect(box.value).toBe('27-Jun-2025');

    await change(() => field.setError('Wrong'));
    expect(input('Visit')).toBe(box);
    expect(box.getAttribute('aria-invalid')).toBe('true');
    expect(box.getAttribute('aria-describedby')).toBe('visit-hint visit-error');

    await change(() => {
      field.value = '2025-12-01';
      field.clearError();
      field.disabled = true;
    });
    expect([box.value, box.disabled, box.hasAttribute('aria-invalid')]).toEqual(['01-Dec-2025', true, false]);
  });

  test('a date picker with separate boxes', async () => {
    const field = new DatePickerField('visit', 'Visit', { separateBoxes: true });
    render(<NhswDatePicker field={field} />);
    await userEvent.type(input('Day'), '5');
    await userEvent.type(input('Month'), '6');
    await userEvent.type(input('Year'), '2025');
    expect(field.value).toBe('2025-06-05');
  });

  test('a date picker is drawn afresh when its label changes', () => {
    const { rerender } = render(<NhswDatePicker field={new DatePickerField('visit', 'Visit', { value: '2025-06-05' })} />);
    rerender(<NhswDatePicker field={new DatePickerField('visit', 'Ymweliad', { value: '2025-06-05' })} />);
    expect(input('Ymweliad').value).toBe('05-Jun-2025');
    expect(document.querySelectorAll('.nhsw-date-picker input')).toHaveLength(1);
  });
});

describe('autocomplete', () => {
  const towns = [{ value: '1', text: 'Cardiff' }, { value: '2', text: 'Cardigan' }];
  const listed = () => screen.queryAllByRole('option').map((o) => o.textContent);

  test('chooses with the keyboard, and typing again clears the choice', async () => {
    const field = new AutocompleteField('town', 'Town', { options: towns });
    const onValueChange = vi.fn();
    render(<NhswAutocomplete field={field} onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('combobox'), 'card');
    await waitFor(() => expect(listed()).toEqual(['Cardiff', 'Cardigan']));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect([field.value, field.text]).toEqual(['2', 'Cardigan']);
    expect(screen.getByRole<HTMLInputElement>('combobox').value).toBe('Cardigan');
    expect(onValueChange).toHaveBeenLastCalledWith('2');
    await userEvent.keyboard('{Backspace}');
    expect(field.value).toBeNull();
  });

  test('uses your search, always the newest one, and removes it afterwards', async () => {
    const names = () => Object.keys(window).filter((n) => n.startsWith('nhswSearch'));
    const field = new AutocompleteField('town', 'Town');
    const old = vi.fn(() => []);
    const { rerender, unmount } = render(<NhswAutocomplete field={field} search={old} />);
    rerender(<NhswAutocomplete field={field} search={async () => towns} />);
    await userEvent.type(screen.getByRole('combobox'), 'c');
    await waitFor(() => expect(listed()).toHaveLength(2));
    await userEvent.click(screen.getAllByRole('option')[0]!);
    expect(field.value).toBe('1');
    expect(old).not.toHaveBeenCalled();
    expect(names()).toHaveLength(1);
    unmount();
    expect(names()).toHaveLength(0);
  });

  test('two on one page do not share a search', async () => {
    const search = (text: string) => () => [{ value: text, text }];
    render(
      <>
        <NhswAutocomplete field={new AutocompleteField('one', 'One')} search={search('First')} />
        <NhswAutocomplete field={new AutocompleteField('two', 'Two')} search={search('Second')} />
      </>,
    );
    await userEvent.type(screen.getAllByRole('combobox')[0]!, 'x');
    await waitFor(() => expect(listed()).toEqual(['First']));
  });

  test('a search that fails says so', async () => {
    render(
      <NhswAutocomplete
        field={new AutocompleteField('town', 'Town')} failedText="It broke"
        search={() => Promise.reject(new Error('no'))}
      />,
    );
    await userEvent.type(screen.getByRole('combobox'), 'c');
    await waitFor(() => expect(document.querySelector('.nhsw-autocomplete')!.textContent).toContain('It broke'));
  });

  test('offers new options when they change', async () => {
    const { rerender } = render(<NhswAutocomplete field={new AutocompleteField('town', 'Town', { options: towns })} />);
    rerender(<NhswAutocomplete field={new AutocompleteField('town', 'Town', { options: [{ value: '3', text: 'Conwy' }] })} />);
    await userEvent.type(screen.getByRole('combobox'), 'c');
    await waitFor(() => expect(listed()).toEqual(['Conwy']));
  });

  test('needs somewhere to get items', () => {
    vi.mocked(console.error).mockImplementation(() => {});
    expect(() => render(<NhswAutocomplete field={new AutocompleteField('a', 'A')} />)).toThrow(/nothing to search/);
    vi.mocked(console.error).mockClear();
  });
});

describe('file upload', () => {
  const file = (name: string) => new File(['test'], name, { type: 'application/pdf' });
  const status = () => document.querySelector('.nhsw-file-upload__status')!.textContent;

  test('names the file, gives the app the file itself, and can be cleared', async () => {
    const field = new FileUploadField('letter', 'Letter', { rules: [new FileTypeRule('Wrong', ['.pdf', '.jpg'])] });
    const onFilesChosen = vi.fn();
    render(<NhswFileUpload field={field} onFilesChosen={onFilesChosen} />);
    expect(input('Letter').accept).toBe('.pdf,.jpg');
    const chosen = file('a.pdf');
    await userEvent.upload(input('Letter'), chosen);
    expect(field.value).toEqual([{ name: 'a.pdf', size: 4, type: 'application/pdf' }]);
    expect(onFilesChosen).toHaveBeenCalledExactlyOnceWith([chosen]);
    expect(status()).toBe('a.pdf');

    const emptied = vi.spyOn(input('Letter'), 'value', 'set');
    await change(() => (field.value = null));
    expect(status()).toBe('No file chosen');
    expect(emptied).toHaveBeenCalledWith('');
  });

  test('its status is right even if the design system\'s script changed it', async () => {
    const field = new FileUploadField('letter', 'Letter');
    render(<NhswFileUpload field={field} />);
    document.querySelector('.nhsw-file-upload__status')!.textContent = 'changed.pdf';
    await userEvent.upload(input('Letter'), file('b.pdf'));
    expect(status()).toBe('b.pdf');
  });
});

test('NhswField draws every type of field, with its error', async () => {
  const options = [{ value: 'a', text: 'A' }];
  const fields: [AnyField, string][] = [
    [new TextField('f1', 'F'), 'input.nhsw-input'], [new TextAreaField('f2', 'F'), 'textarea.nhsw-textarea'],
    [new SelectField('f3', 'F', options), 'select.nhsw-select'], [new RadiosField('f4', 'F', options), '.nhsw-radios'],
    [new CheckboxesField('f5', 'F', options), '.nhsw-checkboxes'], [new DateField('f6', 'F'), '.nhsw-date-input'],
    [new DatePickerField('f7', 'F'), '.nhsw-date-picker'], [new FileUploadField('f8', 'F'), '.nhsw-file-upload'],
    [new AutocompleteField('f9', 'F', { options }), '.nhsw-autocomplete'],
  ];
  render(<>{fields.map(([field]) => <section key={field.id}><NhswField field={field} errorPrefix="Gwall" /></section>)}</>);
  await change(() => fields.forEach(([field]) => field.setError('Wrong')));
  document.querySelectorAll('section').forEach((section, i) => {
    expect(section.querySelector(fields[i]![1]), fields[i]![1]).not.toBeNull();
    expect(section.querySelector('.nhsw-error-message')!.textContent).toBe('Gwall: Wrong');
  });
});

test('a field can be swapped for another', async () => {
  const [first, second] = [new TextField('name', 'Name', { value: 'one' }), new TextField('name', 'Name', { value: 'two' })];
  function Page() {
    const [swapped, setSwapped] = useState(false);
    return <><NhswTextInput field={swapped ? second : first} /><button onClick={() => setSwapped(true)}>Swap</button></>;
  }
  render(<Page />);
  await userEvent.click(screen.getByText('Swap'));
  expect(input('Name').value).toBe('two');
  await change(() => (second.value = 'three'));
  expect(input('Name').value).toBe('three');
});
