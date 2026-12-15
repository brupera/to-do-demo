import { z } from 'zod';

// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
const MAX_PASSWORD_BYTES = 72;

const email = z
  .string('Email is required.')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email.'));

const password = z
  .string('Password is required.')
  .refine(
    (value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES,
    'Password must be at most 72 bytes.',
  );

const objectError: z.core.$ZodErrorMap = (issue) =>
  issue.code === 'unrecognized_keys'
    ? 'Unknown fields are not allowed.'
    : 'Request body must be a JSON object.';

export const registerSchema = z.strictObject(
  {
    name: z
      .string('Name is required.')
      .trim()
      .min(1, 'Name is required.')
      .max(100, 'Name must be at most 100 characters.'),
    email,
    password: password.min(8, 'Password must be at least 8 characters.'),
  },
  { error: objectError },
);

export const loginSchema = z.strictObject(
  { email, password: password.min(1, 'Password is required.') },
  { error: objectError },
);

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
