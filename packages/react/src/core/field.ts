import { needsText, type ValidationRule } from './validation.js';

/** Settings every type of field has. */
export interface FieldSettings<T> {
  /** Help for answering the question. */
  hint?: string;
  /** The name used in automatic messages, when the label is a question. */
  nameInErrors?: string;
  /** Makes the field required, with this message when it's empty. */
  required?: string;
  /** Checked in order. The first one that fails sets the error. */
  rules?: readonly ValidationRule<T>[];
  value?: T | null;
  disabled?: boolean;
  readOnly?: boolean;
}

/** Any type of field, for code that doesn't need its value. */
export type AnyField = FieldBase<any>;

/**
 * A question: its label, value, rules and error. It knows nothing about React. Components draw it, and
 * `subscribe` tells them when it changes.
 */
export abstract class FieldBase<T> {
  readonly hint?: string;
  readonly nameInErrors?: string;
  private readonly listeners = new Set<() => void>();
  private readonly _rules: ValidationRule<T>[];
  private _version = 0;
  private _value: T | null = null;
  private _error: string | null = null;
  private _requiredMessage: string | null = null;
  private _disabled: boolean;
  private _readOnly: boolean;

  constructor(
    readonly id: string,
    readonly label: string,
    settings: FieldSettings<T> = {},
  ) {
    needsText(id, 'A field id');
    needsText(label, 'A field label');
    if (/\s/.test(id)) {
      throw new Error("A field id can't contain spaces, because it's used as the HTML id.");
    }
    this.hint = settings.hint;
    this.nameInErrors = settings.nameInErrors;
    this._rules = [...(settings.rules ?? [])];
    this._disabled = settings.disabled ?? false;
    this._readOnly = settings.readOnly ?? false;
    if (settings.required !== undefined) this.require(settings.required);
  }

  get value(): T | null {
    return this._value;
  }

  set value(value: T | null) {
    this.setValue(value);
  }

  get disabled() {
    return this._disabled;
  }

  set disabled(disabled: boolean) {
    this._disabled = disabled;
    this.changed();
  }

  get readOnly() {
    return this._readOnly;
  }

  set readOnly(readOnly: boolean) {
    this._readOnly = readOnly;
    this.changed();
  }

  get cannotChange() {
    return this._disabled || this._readOnly;
  }

  get isRequired() {
    return this._requiredMessage !== null;
  }

  get rules(): readonly ValidationRule<T>[] {
    return this._rules;
  }

  get error(): string | null {
    return this._error;
  }

  get isValid() {
    return this._error === null;
  }

  /** Every question that depends on this one's answer. */
  get followUps(): readonly AnyField[] {
    return [];
  }

  /** The follow-up questions being asked now, given the answer. */
  get activeFollowUps(): readonly AnyField[] {
    return [];
  }

  require(errorMessage: string) {
    this._requiredMessage = needsText(errorMessage, 'The error message');
    this.changed();
  }

  makeOptional() {
    this._requiredMessage = null;
    this.changed();
  }

  addRule(rule: ValidationRule<T>) {
    this._rules.push(rule);
    this.changed();
  }

  /** Checks the value, sets or clears the error, and returns whether it's valid. */
  validate(): boolean {
    this._error = this.findError();
    this.changed();
    return this.isValid;
  }

  /** Shows an error from somewhere else, such as the server. */
  setError(errorMessage: string) {
    this._error = needsText(errorMessage, 'The error message');
    this.changed();
  }

  clearError() {
    this._error = null;
    this.changed();
  }

  /** Remembers the value and error. Call the function it returns to put them back. */
  remember(): () => void {
    const { _value: value, _error: error } = this;
    return () => {
      this.setValue(value);
      this._error = error;
      this.changed();
    };
  }

  /** Calls the listener after every change. Returns a function that stops it. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Goes up with every change, so a component can tell whether it's out of date. */
  get version() {
    return this._version;
  }

  protected get errorName() {
    return this.nameInErrors ?? this.label;
  }

  /** Field types override this to keep only values they can hold. */
  protected setValue(value: T | null) {
    this._value = value;
    this.changed();
  }

  protected isEmpty(): boolean {
    return this._value === null;
  }

  /** Checks a field type makes for itself, before the rules. */
  protected checkFormat(): string | null {
    return null;
  }

  protected changed() {
    this._version++;
    // A copy, because a listener can stop listening while they're being called.
    [...this.listeners].forEach((listener) => listener());
  }

  private findError(): string | null {
    if (this._disabled) return null;
    if (this.isEmpty()) return this._requiredMessage;

    const formatError = this.checkFormat();
    if (formatError !== null) return formatError;

    const context = { fieldId: this.id, label: this.errorName };
    for (const rule of this._rules) {
      const error = rule.validate(this._value!, context);
      if (error !== null) return error;
    }
    return null;
  }
}
