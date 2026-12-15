import type { ValidatorFn } from '@angular/forms';

const MAX_PASSWORD_BYTES = 72; // The API's limit. See the spec for TODO-1.

/** Stricter than Angular's own check, which accepts addresses such as "ada@example". */
export const emailAddress: ValidatorFn = ({ value }) =>
  !value || /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim()) ? null : { email: true };

export const maxPasswordBytes: ValidatorFn = ({ value }) =>
  new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES ? { maxBytes: true } : null;

/** For a form group with `password` and `confirm` controls. */
export const passwordsMatch: ValidatorFn = (group) =>
  group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };
