import { FieldBase, type AnyField, type FieldSettings } from './field.js';
import type { ChosenFile } from './validation.js';

const isBlank = (text: string | null) => text === null || text.trim() === '';

export interface TextFieldSettings extends FieldSettings<string> {
  /** The HTML autocomplete value, such as "name". Set it when asking for the user's own details (WCAG 1.3.5). */
  autoComplete?: string;
}

export class TextField extends FieldBase<string> {
  readonly autoComplete?: string;

  constructor(id: string, label: string, settings: TextFieldSettings = {}) {
    super(id, label, settings);
    this.autoComplete = settings.autoComplete;
    this.value = settings.value ?? null;
  }

  protected override isEmpty() {
    return isBlank(this.value);
  }
}

/** For answers of more than one line. */
export class TextAreaField extends TextField {}

/** One of the options in a select, radios or checkboxes. */
export interface FieldOption {
  value: string;
  text: string;
  hint?: string;
  disabled?: boolean;
  /** For checkboxes: choosing this clears the others, such as "None of these". */
  exclusive?: boolean;
  /** Text shown above this option, such as "or". */
  dividerBefore?: string;
  /** Questions asked only while this option is chosen. */
  followUps?: readonly AnyField[];
}

function checkOptions(options: readonly FieldOption[]): readonly FieldOption[] {
  if (options.length === 0) {
    throw new Error('A field with options needs at least one option.');
  }
  if (new Set(options.map((o) => o.value)).size !== options.length) {
    throw new Error('Each option must have a different value.');
  }
  return [...options];
}

const followUpsOf = (options: readonly FieldOption[]) => options.flatMap((o) => o.followUps ?? []);

/** A question with one answer from a list. */
export abstract class SingleChoiceField extends FieldBase<string> {
  readonly options: readonly FieldOption[];

  constructor(id: string, label: string, options: readonly FieldOption[], settings: FieldSettings<string> = {}) {
    super(id, label, settings);
    this.options = checkOptions(options);
    this.value = settings.value ?? null;
  }

  override get followUps() {
    return followUpsOf(this.options);
  }

  override get activeFollowUps() {
    return this.isAllowed(this.value) ? followUpsOf(this.options.filter((o) => o.value === this.value)) : [];
  }

  /** Whether the user can choose this value. */
  isAllowed(value: string | null): boolean {
    return this.options.some((o) => !o.disabled && o.value === value);
  }

  protected override isEmpty() {
    return !this.value || !this.isAllowed(this.value);
  }

  // Anything that isn't an option, such as a value from a web address, is dropped.
  protected override setValue(value: string | null) {
    super.setValue(this.options.some((o) => o.value === value) ? value : null);
  }
}

export class SelectField extends SingleChoiceField {}

export class RadiosField extends SingleChoiceField {}

/** A question with any number of answers from a list. The value is the ticked options' values. */
export class CheckboxesField extends FieldBase<readonly string[]> {
  readonly options: readonly FieldOption[];

  constructor(
    id: string,
    label: string,
    options: readonly FieldOption[],
    settings: FieldSettings<readonly string[]> = {},
  ) {
    super(id, label, settings);
    this.options = checkOptions(options);
    this.value = settings.value ?? [];
  }

  override get followUps() {
    return followUpsOf(this.options);
  }

  override get activeFollowUps() {
    return followUpsOf(this.options.filter((o) => this.isChecked(o.value)));
  }

  isChecked(value: string): boolean {
    return this.value?.includes(value) ?? false;
  }

  setChecked(value: string, checked: boolean) {
    const option = this.options.find((o) => o.value === value);
    if (!option || option.disabled) return;

    const others = (this.value ?? []).filter((v) => v !== value);
    if (!checked) {
      this.value = others;
    } else if (option.exclusive) {
      this.value = [value];
    } else {
      this.value = [...others.filter((v) => !this.options.some((o) => o.exclusive && o.value === v)), value];
    }
  }

  protected override isEmpty() {
    return !this.value?.length;
  }

  // Keeps known options only, in the options' order, so the value doesn't depend on the order they were ticked.
  protected override setValue(value: readonly string[] | null) {
    super.setValue(value && this.options.map((o) => o.value).filter((v) => value.includes(v)));
  }
}

export interface FileUploadFieldSettings extends FieldSettings<readonly ChosenFile[]> {
  multiple?: boolean;
}

/** Holds each file's name, size and type, not what's in it. */
export class FileUploadField extends FieldBase<readonly ChosenFile[]> {
  readonly multiple: boolean;

  constructor(id: string, label: string, settings: FileUploadFieldSettings = {}) {
    super(id, label, settings);
    this.multiple = settings.multiple ?? false;
    this.value = settings.value ?? null;
  }

  protected override isEmpty() {
    return !this.value?.length;
  }
}

export interface AutocompleteOption {
  value: string;
  text: string;
  secondaryText?: string;
}

export interface AutocompleteFieldSettings extends FieldSettings<string> {
  /** Every item, when they're all known. Leave it out to search with the component's `search` or `sourceUrl`. */
  options?: readonly AutocompleteOption[];
  /** Shown when the user typed something but didn't choose an item. */
  notChosenMessage?: string;
}

/** One item from a long list, chosen by typing. The value is the chosen item's value. */
export class AutocompleteField extends FieldBase<string> {
  readonly options?: readonly AutocompleteOption[];
  readonly notChosenMessage: string;
  private _text: string | null = null;

  constructor(id: string, label: string, settings: AutocompleteFieldSettings = {}) {
    super(id, label, settings);
    this.options = settings.options && [...settings.options];
    this.notChosenMessage = settings.notChosenMessage ?? 'Select an option from the list';
    this.value = settings.value ?? null;
  }

  /** What's in the box, whether or not it's an item. */
  get text() {
    return this._text;
  }

  /** The user typed this. If it's exactly one item's text, that item is chosen. */
  setText(text: string | null) {
    const typed = text?.trim().toLowerCase();
    const matches = this.options?.filter((o) => o.text.toLowerCase() === typed) ?? [];
    this.set(text, matches.length === 1 ? matches[0]!.value : null);
  }

  /** Chooses an item. With a search, this is also how to set a starting answer, so the box has its text. */
  choose(option: AutocompleteOption) {
    if (!this.options || this.options.some((o) => o.value === option.value && o.text === option.text)) {
      this.set(option.text, option.value);
    }
  }

  override remember() {
    const restoreError = super.remember();
    const { _text: text, value } = this;
    return () => {
      restoreError();
      this.set(text, value);
    };
  }

  protected override setValue(value: string | null) {
    if (value === null) {
      this.set(null, null);
    } else if (this.options) {
      const option = this.options.find((o) => o.value === value);
      this.set(option?.text ?? null, option?.value ?? null);
    } else {
      // There's no list to find the text in, so keep it only if the value hasn't changed.
      this.set(value === this.value ? this._text : null, value);
    }
  }

  protected override isEmpty() {
    return isBlank(this._text) && !this.value;
  }

  protected override checkFormat() {
    return this.value ? null : this.notChosenMessage;
  }

  private set(text: string | null, value: string | null) {
    this._text = text;
    super.setValue(value);
  }
}
