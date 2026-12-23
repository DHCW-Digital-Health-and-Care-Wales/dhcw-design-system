/** A date as text, year first, such as "2025-06-27". It has no time, so time zones can't change the day. */
export type IsoDate = string;

const isDigits = (text: string) => /^[0-9]+$/.test(text);

export function isNumberBetween(text: string | null, lowest: number, highest: number): boolean {
  return text !== null && text.length <= 2 && isDigits(text) && Number(text) >= lowest && Number(text) <= highest;
}

function daysInMonth(year: number, month: number): number {
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return month === 2 ? (isLeapYear ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** The date the 3 parts make, or null if there's no such date. */
export function makeIsoDate(day: string | null, month: string | null, year: string | null): IsoDate | null {
  if (!isNumberBetween(day, 1, 31) || !isNumberBetween(month, 1, 12)) return null;
  if (year === null || year.length !== 4 || !isDigits(year) || Number(year) < 1) return null;
  if (Number(day) > daysInMonth(Number(year), Number(month))) return null;
  return `${year}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}`;
}

/** Splits a date into its parts. Throws if it isn't a real date in the right form, because that's a mistake in the app. */
export function parseIsoDate(date: IsoDate): { day: number; month: number; year: number } {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date) ?? [];
  if (!year || !month || !day || makeIsoDate(day, month, year) === null) {
    throw new Error(`"${date}" isn't a real date in the form "2025-06-27".`);
  }
  return { day: Number(day), month: Number(month), year: Number(year) };
}
