import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import {
  askedFields, AutocompleteField, CheckboxesField, CustomRule, DateField, DatePickerField, DateRangeRule, everyField,
  fieldsWithErrors, FileTypeRule, FileUploadField, MaxFileSizeRule, MaxLengthRule, MinLengthRule, PatternRule,
  RadiosField, SelectField, TextField, validateAll, type AnyField, type ValidationRule,
} from '../../src/core/index.js';

const errorOf = (field: AnyField) => {
  field.validate();
  return field.error;
};

const check = <T>(rule: ValidationRule<T>, value: T) => rule.validate(value, { fieldId: 'name', label: 'Name' });

test('core does not depend on React', () => {
  const folder = path.join(import.meta.dirname, '../../src/core');
  const files = fs.readdirSync(folder);
  expect(files.length).toBeGreaterThan(5);
  for (const file of files) {
    const imports = [...fs.readFileSync(path.join(folder, file), 'utf8').matchAll(/from '(.+?)'/g)].map((m) => m[1]!);
    expect(imports.filter((from) => !/^\.\/\w+\.js$/.test(from)), file).toEqual([]);
  }
});

describe('every field', () => {
  test('needs an id without spaces, and a label', () => {
    expect(() => new TextField('', 'Name')).toThrow(/id can't be empty/);
    expect(() => new TextField('full name', 'Name')).toThrow(/spaces/);
    expect(() => new TextField('name', ' ')).toThrow(/label can't be empty/);
  });

  test('is only wrong when empty if it is required', () => {
    const field = new TextField('name', 'Name', { value: '  ' });
    expect(errorOf(field)).toBeNull();
    field.require('Enter your name');
    expect(errorOf(field)).toBe('Enter your name');
    field.makeOptional();
    expect(errorOf(field)).toBeNull();
  });

  test('shows the first rule that fails, and does not check rules on an empty answer', () => {
    const field = new TextField('name', 'What is your name?', {
      nameInErrors: 'Name',
      rules: [new MinLengthRule(3), new PatternRule('[a-z]+', 'Name must only include letters')],
    });
    expect(errorOf(field)).toBeNull();
    field.value = '1';
    expect(errorOf(field)).toBe('Name must be 3 characters or more');
    field.value = '123';
    expect(errorOf(field)).toBe('Name must only include letters');
    field.addRule(new CustomRule((v) => v !== 'abc', 'Name is taken'));
    field.value = 'abc';
    expect(errorOf(field)).toBe('Name is taken');
    field.value = 'abcd';
    expect(field.validate()).toBe(true);
  });

  test('is not checked while disabled, but is while read-only', () => {
    const field = new TextField('name', 'Name', { required: 'Enter your name', disabled: true });
    expect(errorOf(field)).toBeNull();
    field.disabled = false;
    field.readOnly = true;
    expect(errorOf(field)).toBe('Enter your name');
  });

  test('tells listeners about every kind of change until they stop', () => {
    const field = new TextField('name', 'Name');
    const listener = vi.fn();
    const stop = field.subscribe(listener);
    const changes = [
      () => (field.value = 'A'), () => field.validate(), () => field.setError('Wrong'), () => field.clearError(),
      () => (field.disabled = true), () => (field.readOnly = true), () => field.require('Enter it'),
      () => field.makeOptional(), () => field.addRule(new MaxLengthRule(3)),
    ];
    changes.forEach((change, i) => {
      const before = field.version;
      change();
      expect(listener).toHaveBeenCalledTimes(i + 1);
      expect(field.version).toBeGreaterThan(before);
    });
    stop();
    field.value = 'B';
    expect(listener).toHaveBeenCalledTimes(changes.length);
  });

  test('can put back what it had before', () => {
    const autocomplete = new AutocompleteField('town', 'Town', { options: [{ value: '1', text: 'Cardiff' }] });
    autocomplete.setText('Card');
    const date = new DateField('dob', 'Date');
    date.setParts('31', '2', '2025');
    const picker = new DatePickerField('visit', 'Visit');
    picker.setText('soon');
    const checkboxes = new CheckboxesField('a', 'A', [{ value: 'x', text: 'X' }], { value: ['x'] });
    const fields = [autocomplete, date, picker, checkboxes];
    fields.forEach((f) => f.setError('Wrong'));

    const putBack = fields.map((f) => f.remember());
    autocomplete.setText('Cardiff');
    date.value = '2025-06-27';
    picker.value = '2025-06-27';
    checkboxes.value = [];
    fields.forEach((f) => f.clearError());
    putBack.forEach((put) => put());

    expect([autocomplete.text, autocomplete.value]).toEqual(['Card', null]);
    expect([date.day, date.month, date.year, date.value]).toEqual(['31', '2', '2025', null]);
    expect([picker.text, picker.value]).toEqual(['soon', null]);
    expect(checkboxes.value).toEqual(['x']);
    expect(fields.map((f) => f.error)).toEqual(['Wrong', 'Wrong', 'Wrong', 'Wrong']);
  });
});

describe('rules', () => {
  test('lengths include the limit', () => {
    expect(check(new MaxLengthRule(3), 'abc')).toBeNull();
    expect(check(new MaxLengthRule(3), 'abcd')).toBe('Name must be 3 characters or less');
    expect(check(new MaxLengthRule(3, 'Too long'), 'abcd')).toBe('Too long');
    expect(check(new MinLengthRule(3), 'abc')).toBeNull();
    expect(check(new MinLengthRule(3, 'Too short'), 'ab')).toBe('Too short');
    expect(() => new MaxLengthRule(0)).toThrow(/above 0/);
    expect(() => new MinLengthRule(1.5)).toThrow(/whole number/);
  });

  test('a pattern must match the whole answer, every time', () => {
    const rule = new PatternRule(/a|b/g, 'Wrong');
    expect([check(rule, 'a'), check(rule, 'a'), check(rule, 'b')]).toEqual([null, null, null]);
    expect([check(rule, 'ab'), check(rule, 'xb'), check(rule, 'a\n')]).toEqual(['Wrong', 'Wrong', 'Wrong']);
    expect(check(new PatternRule(/a/i, 'Wrong'), 'A')).toBeNull();
  });

  test('a date range includes both ends', () => {
    const rule = new DateRangeRule('Wrong', { earliest: '2025-01-31', latest: '2025-12-01' });
    expect(['2025-01-31', '2025-12-01', '2025-06-15'].map((d) => check(rule, d))).toEqual([null, null, null]);
    expect(['2025-01-30', '2025-12-02'].map((d) => check(rule, d))).toEqual(['Wrong', 'Wrong']);
    expect(check(new DateRangeRule('Wrong', { latest: '2025-12-01' }), '1900-01-01')).toBeNull();
    expect(() => new DateRangeRule('Wrong', {})).toThrow(/earliest date/);
    expect(() => new DateRangeRule('Wrong', { earliest: '2025-02-30' })).toThrow(/real date/);
    expect(() => new DateRangeRule('Wrong', { earliest: '2025-02-02', latest: '2025-02-01' })).toThrow(/on or before/);
  });

  test('every file must be an allowed type and size', () => {
    const file = (name: string, size = 1) => ({ name, size, type: '' });
    const type = new FileTypeRule('Wrong type', ['.pdf', '.jpg']);
    expect(check(type, [file('a.PDF'), file('b.jpg')])).toBeNull();
    expect(check(type, [file('a.pdf'), file('b.pdf.exe')])).toBe('Wrong type');
    expect(() => new FileTypeRule('Wrong', ['pdf'])).toThrow(/dot/);
    expect(() => new FileTypeRule('Wrong', [])).toThrow(/at least one/);

    const size = new MaxFileSizeRule(10, 'Too big');
    expect(check(size, [file('a', 10)])).toBeNull();
    expect(check(size, [file('a', 1), file('b', 11)])).toBe('Too big');
  });

  test('messages cannot be empty', () => {
    expect(() => new PatternRule('a', '')).toThrow(/message/);
    expect(() => new CustomRule(() => true, ' ')).toThrow(/message/);
    expect(() => new TextField('a', 'A').require('')).toThrow(/message/);
    expect(() => new TextField('a', 'A').setError('')).toThrow(/message/);
  });
});

describe('fields with options', () => {
  const options = [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }, { value: 'c', text: 'C', disabled: true }];

  test('need options with different values', () => {
    expect(() => new RadiosField('q', 'Q', [])).toThrow(/at least one/);
    expect(() => new SelectField('q', 'Q', [options[0]!, options[0]!])).toThrow(/different value/);
  });

  test('drop values that are not options, and do not count a disabled one as an answer', () => {
    const field = new SelectField('q', 'Q', options, { value: 'z', required: 'Select one' });
    expect(field.value).toBeNull();
    field.value = 'c';
    expect(errorOf(field)).toBe('Select one');
    field.value = 'b';
    expect(errorOf(field)).toBeNull();
  });

  test('an option without a value is not an answer', () => {
    const field = new SelectField('q', 'Q', [{ value: '', text: 'Choose' }, ...options], { value: '', required: 'Select one' });
    expect(errorOf(field)).toBe('Select one');
  });

  test('checkboxes keep the order of the options, and an exclusive one clears the others', () => {
    const field = new CheckboxesField('q', 'Q', [...options, { value: 'none', text: 'None', exclusive: true }], { required: 'Select one' });
    expect(errorOf(field)).toBe('Select one');
    field.setChecked('b', true);
    field.setChecked('a', true);
    field.setChecked('c', true);
    field.setChecked('z', true);
    expect(field.value).toEqual(['a', 'b']);
    field.setChecked('none', true);
    expect(field.value).toEqual(['none']);
    field.setChecked('a', true);
    expect(field.value).toEqual(['a']);
    field.setChecked('a', false);
    expect(field.value).toEqual([]);
  });
});

describe('an autocomplete', () => {
  const options = [{ value: '1', text: 'Newport' }, { value: '2', text: 'Newport' }, { value: '3', text: 'Barry' }];

  test('chooses an item when the text is exactly one item', () => {
    const field = new AutocompleteField('town', 'Town', { options, required: 'Enter a town' });
    expect(errorOf(field)).toBe('Enter a town');
    field.setText(' barry ');
    expect([field.value, errorOf(field)]).toEqual(['3', null]);
    field.setText('Newport');
    expect([field.value, errorOf(field)]).toEqual([null, 'Select an option from the list']);
    field.choose(options[1]!);
    expect([field.value, field.text]).toEqual(['2', 'Newport']);
    field.choose({ value: '9', text: 'Atlantis' });
    expect(field.value).toBe('2');
    field.value = '3';
    expect(field.text).toBe('Barry');
    field.value = '9';
    expect([field.value, field.text]).toEqual([null, null]);
  });

  test('with a search, takes the item it is given', () => {
    const field = new AutocompleteField('school', 'School', { notChosenMessage: 'Select a school' });
    field.setText('Example');
    expect(errorOf(field)).toBe('Select a school');
    field.choose({ value: 's1', text: 'Example School' });
    field.value = 's1';
    expect([field.value, field.text]).toEqual(['s1', 'Example School']);
    field.value = null;
    expect(field.text).toBeNull();
  });
});

describe('a date', () => {
  const date = (day?: string, month?: string, year?: string) => {
    const field = new DateField('dob', 'What is your date of birth?', { nameInErrors: 'Date of birth', required: 'Enter your date of birth' });
    field.setParts(day, month, year);
    return { field, result: [errorOf(field), field.invalidParts.join()] };
  };

  test.each([
    [['', '', ''], 'Enter your date of birth', 'day,month,year'],
    [['', '3', '1984'], 'Date of birth must include a day', 'day'],
    [['1', ' ', '1984'], 'Date of birth must include a month', 'month'],
    [['1', '3', ''], 'Date of birth must include a year', 'year'],
    [['', '', '1984'], 'Date of birth must include a day and month', 'day,month'],
    [['', '3', ''], 'Date of birth must include a day and year', 'day,year'],
    [['1', '', ''], 'Date of birth must include a month and year', 'month,year'],
    [['32', '3', '1984'], 'Date of birth must be a real date', 'day'],
    [['1', '13', '1984'], 'Date of birth must be a real date', 'month'],
    [['0', '0', 'abcd'], 'Date of birth must be a real date', 'day,month,year'],
    [['31', '2', '1984'], 'Date of birth must be a real date', 'day'],
    [['29', '2', '1900'], 'Date of birth must be a real date', 'day'],
    [['1', '3', '84'], 'Year must include 4 numbers', 'year'],
    [['1', '3', '0000'], 'Date of birth must be a real date', 'year'],
  ])('%j says "%s"', (parts, message, wrong) => {
    const { field, result } = date(...parts);
    expect(result).toEqual([message, wrong]);
    expect(field.value).toBeNull();
  });

  test('is text with the year first', () => {
    expect(date('5', '6', '2025').field.value).toBe('2025-06-05');
    expect(date('29', '02', '2000').field.value).toBe('2000-02-29');
    const { field } = date();
    field.value = '2025-06-05';
    expect([field.day, field.month, field.year]).toEqual(['5', '6', '2025']);
    field.value = null;
    expect([field.day, field.month, field.year]).toEqual([null, null, null]);
    expect(() => (field.value = '05/06/2025')).toThrow(/2025-06-27/);
    expect(() => (field.value = '2025-02-30')).toThrow(/real date/);
  });

  test('marks every box for an error that is about the whole date', () => {
    const { field } = date('5', '6', '2025');
    field.addRule(new DateRangeRule('Date of birth must be in the past', { latest: '2025-01-01' }));
    field.validate();
    expect(field.invalidParts).toEqual(['day', 'month', 'year']);
  });

  test('can have its own messages', () => {
    const field = new DateField('dob', 'Dyddiad', { messages: { missingDay: 'Rhaid i {label} gynnwys diwrnod' } });
    field.setParts('', '3', '1984');
    expect(errorOf(field)).toBe('Rhaid i Dyddiad gynnwys diwrnod');
  });
});

describe('a date picker', () => {
  test('reads and writes dates as text, and keeps what it cannot read', () => {
    const field = new DatePickerField('visit', 'Visit');
    for (const text of ['27-Jun-2025', '27-jun-2025']) {
      field.setText(text);
      expect([field.value, field.text, errorOf(field)]).toEqual(['2025-06-27', '27-Jun-2025', null]);
    }
    for (const text of ['31-Feb-2025', 'soon', '27-June-2025', '1-2-3-4']) {
      field.setText(text);
      expect([field.value, field.text, errorOf(field)]).toEqual([null, text, 'Visit must be a real date']);
    }
    field.setParts('5', '6', '2025');
    expect(field.text).toBe('05-Jun-2025');
    field.setText('');
    expect([field.text, errorOf(field)]).toEqual([null, null]);
  });

  test('understands Welsh and English months', () => {
    const welsh = ['Ion', 'Chw', 'Maw', 'Ebr', 'Mai', 'Meh', 'Gor', 'Awst', 'Medi', 'Hyd', 'Tach', 'Rhag'];
    const field = new DatePickerField('visit', 'Visit', { shortMonthNames: welsh, value: '2025-06-27' });
    expect(field.text).toBe('27-Meh-2025');
    field.setText('1-Dec-2025');
    expect(field.text).toBe('01-Rhag-2025');
    expect(() => new DatePickerField('visit', 'Visit', { shortMonthNames: ['Ion'] })).toThrow(/12/);
  });
});

test('files are an answer when there is at least one', () => {
  const field = new FileUploadField('letter', 'Letter', { required: 'Choose a file', value: [] });
  expect(errorOf(field)).toBe('Choose a file');
  field.value = [{ name: 'a.pdf', size: 1, type: '' }];
  expect(errorOf(field)).toBeNull();
});

test('a form checks only the follow-up questions being asked', () => {
  const email = new TextField('email', 'Email', { required: 'Enter your email' });
  const phone = new TextField('phone', 'Phone', { required: 'Enter your phone' });
  const name = new TextField('name', 'Name', { required: 'Enter your name' });
  const contact = new RadiosField('contact', 'Contact', [
    { value: 'email', text: 'Email', followUps: [email] },
    { value: 'phone', text: 'Phone', followUps: [phone] },
  ], { required: 'Choose one' });
  const fields = [contact, name];

  expect(validateAll(fields)).toBe(false);
  expect(fieldsWithErrors(fields).map((f) => f.error)).toEqual(['Choose one', 'Enter your name']);
  contact.value = 'email';
  expect(validateAll(fields)).toBe(false);
  expect(fieldsWithErrors(fields)).toEqual([email, name]);
  contact.value = 'phone';
  phone.value = '123';
  name.value = 'Example';
  expect(validateAll(fields)).toBe(true);
  expect(email.error).toBeNull();
  expect(askedFields(fields)).toEqual([contact, phone, name]);
  expect(everyField(fields)).toEqual([contact, email, phone, name]);
});
