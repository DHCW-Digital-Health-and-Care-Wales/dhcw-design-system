import type { AnyField } from './field.js';

/**
 * Checks every field, and the follow-up questions being asked, so all the errors show together.
 * Clears the errors of follow-up questions that aren't being asked.
 */
export function validateAll(fields: readonly AnyField[]): boolean {
  let allValid = true;
  for (const field of fields) {
    allValid = field.validate() && allValid;
    const active = field.activeFollowUps;
    allValid = validateAll(active) && allValid;
    everyField(field.followUps.filter((f) => !active.includes(f))).forEach((hidden) => hidden.clearError());
  }
  return allValid;
}

/** The fields being asked now that have an error, in order. */
export function fieldsWithErrors(fields: readonly AnyField[]): AnyField[] {
  return askedFields(fields).filter((f) => !f.isValid);
}

/** The fields and the follow-up questions being asked now, in order. */
export function askedFields(fields: readonly AnyField[]): AnyField[] {
  return fields.flatMap((f) => [f, ...askedFields(f.activeFollowUps)]);
}

/** The fields and all their follow-up questions, whether or not they're being asked. */
export function everyField(fields: readonly AnyField[]): AnyField[] {
  return fields.flatMap((f) => [f, ...everyField(f.followUps)]);
}
