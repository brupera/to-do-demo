import type { ValidatorFn } from '@angular/forms';

// The API's limits. See the spec for TODO-1.
const MAX_NAME_LENGTH = 100;
const MAX_PASSWORD_BYTES = 72;

/** Stricter than Angular's own check, which accepts addresses such as "ada@example". */
export const emailAddress: ValidatorFn = ({ value }) =>
  !value || /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim()) ? null : { email: true };

/** Ignores surrounding spaces, which the API trims before it checks the length. */
export const maxNameLength: ValidatorFn = ({ value }) =>
  value.trim().length > MAX_NAME_LENGTH ? { maxlength: true } : null;

export const maxPasswordBytes: ValidatorFn = ({ value }) =>
  new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES ? { maxBytes: true } : null;

/** For a form group with `password` and `confirm` controls. */
export const passwordsMatch: ValidatorFn = (group) =>
  group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };
