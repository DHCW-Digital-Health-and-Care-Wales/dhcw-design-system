import { isNumberBetween, makeIsoDate, parseIsoDate, type IsoDate } from './dates.js';
import { FieldBase, type FieldSettings } from './field.js';

export type DatePart = 'day' | 'month' | 'year';

const ALL_PARTS: readonly DatePart[] = ['day', 'month', 'year'];

/** Each message can use {label}. */
export interface DateMessages {
  missingDay: string;
  missingMonth: string;
  missingYear: string;
  missingDayAndMonth: string;
  missingDayAndYear: string;
  missingMonthAndYear: string;
  notARealDate: string;
  yearNeedsFourNumbers: string;
}

const ENGLISH_MESSAGES: DateMessages = {
  missingDay: '{label} must include a day',
  missingMonth: '{label} must include a month',
  missingYear: '{label} must include a year',
  missingDayAndMonth: '{label} must include a day and month',
  missingDayAndYear: '{label} must include a day and year',
  missingMonthAndYear: '{label} must include a month and year',
  notARealDate: '{label} must be a real date',
  yearNeedsFourNumbers: 'Year must include 4 numbers',
};

export interface DateFieldSettings extends FieldSettings<IsoDate> {
  /** Your own automatic messages, for example in Welsh. */
  messages?: Partial<DateMessages>;
  /** "bday" suggests the user's own date of birth. Set "off" for any other date. */
  autoComplete?: 'bday' | 'off';
}

type FormatProblem = { message: string; parts: readonly DatePart[] };

const clean = (text: string | null | undefined) => text?.trim() || null;

/** A date typed into day, month and year boxes. The value is null until they make a real date. */
export class DateField extends FieldBase<IsoDate> {
  readonly messages: DateMessages;
  readonly autoComplete: 'bday' | 'off';
  private _day: string | null = null;
  private _month: string | null = null;
  private _year: string | null = null;
  private formatProblem: FormatProblem | null = null;

  constructor(id: string, label: string, settings: DateFieldSettings = {}) {
    super(id, label, settings);
    this.messages = { ...ENGLISH_MESSAGES, ...settings.messages };
    this.autoComplete = settings.autoComplete ?? 'bday';
    if (settings.value) this.value = settings.value;
  }

  get day() {
    return this._day;
  }

  get month() {
    return this._month;
  }

  get year() {
    return this._year;
  }

  /** The boxes to mark as wrong. An error that isn't about one part marks them all. */
  get invalidParts(): readonly DatePart[] {
    if (this.isValid) return [];
    return this.formatProblem?.message === this.error ? this.formatProblem!.parts : ALL_PARTS;
  }

  setPart(part: DatePart, text: string | null) {
    const parts = { day: this._day, month: this._month, year: this._year, [part]: text };
    this.setParts(parts.day, parts.month, parts.year);
  }

  setParts(day?: string | null, month?: string | null, year?: string | null) {
    this._day = clean(day);
    this._month = clean(month);
    this._year = clean(year);
    super.setValue(makeIsoDate(this._day, this._month, this._year));
  }

  override remember() {
    const restoreError = super.remember();
    const { _day, _month, _year, formatProblem } = this;
    return () => {
      restoreError();
      this.setParts(_day, _month, _year);
      this.formatProblem = formatProblem;
      this.changed();
    };
  }

  protected override setValue(value: IsoDate | null) {
    const date = value === null ? null : parseIsoDate(value);
    this._day = date && String(date.day);
    this._month = date && String(date.month);
    this._year = date && String(date.year).padStart(4, '0');
    super.setValue(value);
  }

  protected override isEmpty() {
    return !this._day && !this._month && !this._year;
  }

  protected override checkFormat() {
    const problem = this.findFormatProblem();
    this.formatProblem = problem && { ...problem, message: problem.message.replaceAll('{label}', this.errorName) };
    return this.formatProblem?.message ?? null;
  }

  private findFormatProblem(): FormatProblem | null {
    const { _day: day, _month: month, _year: year, messages } = this;
    const missing = ALL_PARTS.filter((part) => this[part] === null);
    const missingMessages: Record<string, string> = {
      day: messages.missingDay,
      month: messages.missingMonth,
      year: messages.missingYear,
      'day,month': messages.missingDayAndMonth,
      'day,year': messages.missingDayAndYear,
      'month,year': messages.missingMonthAndYear,
    };
    const missingMessage = missingMessages[missing.join()];
    if (missingMessage) return { message: missingMessage, parts: missing };

    const wrong: DatePart[] = [];
    if (!isNumberBetween(day, 1, 31)) wrong.push('day');
    if (!isNumberBetween(month, 1, 12)) wrong.push('month');
    if (!/^[0-9]+$/.test(year!)) wrong.push('year');
    if (wrong.length > 0) return { message: messages.notARealDate, parts: wrong };

    if (year!.length !== 4) return { message: messages.yearNeedsFourNumbers, parts: ['year'] };
    // There's no year 0000, so the year is the part to fix.
    if (Number(year) < 1) return { message: messages.notARealDate, parts: ['year'] };
    // Each part is in range, but the date might still not exist, such as 31 February.
    return this.value === null ? { message: messages.notARealDate, parts: ['day'] } : null;
  }
}

export const ENGLISH_SHORT_MONTHS: readonly string[] = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export interface DatePickerFieldSettings extends DateFieldSettings {
  /** Day, month and year boxes, instead of one box for the whole date. */
  separateBoxes?: boolean;
  /** All 12, from January, for example in Welsh. */
  shortMonthNames?: readonly string[];
}

/** A date chosen from a calendar, or typed in the form "27-Jun-2025". */
export class DatePickerField extends DateField {
  readonly separateBoxes: boolean;
  readonly shortMonthNames: readonly string[];
  private unreadableText: string | null = null;

  constructor(id: string, label: string, settings: DatePickerFieldSettings = {}) {
    super(id, label, settings);
    this.separateBoxes = settings.separateBoxes ?? false;
    this.shortMonthNames = settings.shortMonthNames ?? ENGLISH_SHORT_MONTHS;
    if (this.shortMonthNames.length !== 12) {
      throw new Error('Give all 12 short month names, from January.');
    }
  }

  /** What's in the single box. */
  get text(): string | null {
    if (this.unreadableText !== null || this.value === null) return this.unreadableText;
    const { day, month, year } = parseIsoDate(this.value);
    return `${String(day).padStart(2, '0')}-${this.shortMonthNames[month - 1]}-${String(year).padStart(4, '0')}`;
  }

  /** The user typed this in the single box. Text that isn't a date is kept, so they can correct it. */
  setText(text: string | null) {
    const typed = clean(text);
    const parts = typed?.split('-') ?? [];
    const month = parts.length === 3 ? this.monthNumber(parts[1]!) : 0;
    if (month > 0) {
      this.setParts(parts[0], String(month), parts[2]);
    } else {
      this.setParts();
    }
    this.unreadableText = this.value === null ? typed : null;
    this.changed();
  }

  override setParts(day?: string | null, month?: string | null, year?: string | null) {
    this.unreadableText = null;
    super.setParts(day, month, year);
  }

  override remember() {
    const restoreDate = super.remember();
    const { unreadableText } = this;
    return () => {
      restoreDate();
      this.unreadableText = unreadableText;
      this.changed();
    };
  }

  protected override setValue(value: IsoDate | null) {
    this.unreadableText = null;
    super.setValue(value);
  }

  protected override isEmpty() {
    return this.unreadableText === null && super.isEmpty();
  }

  protected override checkFormat() {
    return this.unreadableText === null
      ? super.checkFormat()
      : this.messages.notARealDate.replaceAll('{label}', this.errorName);
  }

  private monthNumber(name: string): number {
    const matches = (month: string) => month.toLowerCase() === name.toLowerCase();
    return (this.shortMonthNames.findIndex(matches) + 1) || (ENGLISH_SHORT_MONTHS.findIndex(matches) + 1);
  }
}
