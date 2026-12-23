import { parseIsoDate, type IsoDate } from './dates.js';

/** What a rule knows about the field it's checking. */
export interface ValidationContext {
  fieldId: string;
  /** The field's name, for use in messages. */
  label: string;
}

/** Checks a value that isn't empty. Returns the error message, or null if the value is fine. */
export interface ValidationRule<T> {
  validate(value: T, context: ValidationContext): string | null;
}

/** A file the user chose. The browser supplies these details, so check the file again on the server. */
export interface ChosenFile {
  name: string;
  /** In bytes. */
  size: number;
  type: string;
}

export function needsText(text: string, what: string): string {
  if (typeof text !== 'string' || text.trim() === '') {
    throw new Error(`${what} can't be empty.`);
  }
  return text;
}

function needsPositive(value: number, what: string): number {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${what} must be a whole number above 0.`);
  }
  return value;
}

/** The longest a text answer can be. Also sets the limit for a character count. */
export class MaxLengthRule implements ValidationRule<string> {
  constructor(
    readonly maxLength: number,
    private readonly errorMessage?: string,
  ) {
    needsPositive(maxLength, 'The longest length');
  }

  validate(value: string, { label }: ValidationContext) {
    return value.length > this.maxLength
      ? (this.errorMessage ?? `${label} must be ${this.maxLength} characters or less`)
      : null;
  }
}

export class MinLengthRule implements ValidationRule<string> {
  constructor(
    readonly minLength: number,
    private readonly errorMessage?: string,
  ) {
    needsPositive(minLength, 'The shortest length');
  }

  validate(value: string, { label }: ValidationContext) {
    return value.length < this.minLength
      ? (this.errorMessage ?? `${label} must be ${this.minLength} characters or more`)
      : null;
  }
}

/** The whole answer must match the pattern. */
export class PatternRule implements ValidationRule<string> {
  private readonly pattern: RegExp;

  constructor(
    pattern: RegExp | string,
    private readonly errorMessage: string,
  ) {
    needsText(errorMessage, 'The error message');
    const [source, flags] = typeof pattern === 'string' ? [pattern, ''] : [pattern.source, pattern.flags];
    // "g" and "y" make a RegExp remember where it got to, so the same answer could pass and then fail.
    this.pattern = new RegExp(`^(?:${source})$`, flags.replace(/[gy]/g, ''));
  }

  validate(value: string) {
    return this.pattern.test(value) ? null : this.errorMessage;
  }
}

/** Dates are text in the form "2025-06-27". Both ends are allowed. */
export class DateRangeRule implements ValidationRule<IsoDate> {
  readonly earliest?: IsoDate;
  readonly latest?: IsoDate;

  constructor(
    private readonly errorMessage: string,
    { earliest, latest }: { earliest?: IsoDate; latest?: IsoDate },
  ) {
    needsText(errorMessage, 'The error message');
    if (!earliest && !latest) {
      throw new Error('Give an earliest date, a latest date, or both.');
    }
    for (const date of [earliest, latest]) {
      if (date) parseIsoDate(date);
    }
    if (earliest && latest && earliest > latest) {
      throw new Error('The earliest date must be on or before the latest date.');
    }
    this.earliest = earliest;
    this.latest = latest;
  }

  // Dates in this form sort correctly as text.
  validate(value: IsoDate) {
    const outside = (this.earliest && value < this.earliest) || (this.latest && value > this.latest);
    return outside ? this.errorMessage : null;
  }
}

/** Checks the end of each file's name, such as ".pdf". Someone can rename a file, so check it on the server too. */
export class FileTypeRule implements ValidationRule<readonly ChosenFile[]> {
  constructor(
    private readonly errorMessage: string,
    readonly extensions: readonly string[],
  ) {
    needsText(errorMessage, 'The error message');
    if (extensions.length === 0 || extensions.some((e) => !/^\../.test(e))) {
      throw new Error('Give at least one extension, each starting with a dot, such as ".pdf".');
    }
  }

  validate(files: readonly ChosenFile[]) {
    const allowed = files.every((file) =>
      this.extensions.some((e) => file.name.toLowerCase().endsWith(e.toLowerCase())),
    );
    return allowed ? null : this.errorMessage;
  }
}

export class MaxFileSizeRule implements ValidationRule<readonly ChosenFile[]> {
  constructor(
    readonly maxBytes: number,
    private readonly errorMessage: string,
  ) {
    needsPositive(maxBytes, 'The largest size');
    needsText(errorMessage, 'The error message');
  }

  validate(files: readonly ChosenFile[]) {
    return files.every((file) => file.size <= this.maxBytes) ? null : this.errorMessage;
  }
}

/** Your own check. Return true if the value is fine. */
export class CustomRule<T> implements ValidationRule<T> {
  constructor(
    private readonly isValid: (value: T) => boolean,
    private readonly errorMessage: string,
  ) {
    needsText(errorMessage, 'The error message');
  }

  validate(value: T) {
    return this.isValid(value) ? null : this.errorMessage;
  }
}
