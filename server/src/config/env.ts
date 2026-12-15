import { z } from 'zod';

const emptyAsMissing = (value: unknown) => (value === '' ? undefined : value);

const envSchema = z.object({
  PORT: z.preprocess(
    emptyAsMissing,
    z.coerce.number('must be a number').int().min(1).max(65535).default(3000),
  ),
  MONGO_URI: z.preprocess(emptyAsMissing, z.string('is required')),
  JWT_SECRET: z.preprocess(
    emptyAsMissing,
    z.string('is required').min(32, 'must be at least 32 characters'),
  ),
});

export type Env = z.infer<typeof envSchema>;

/** Reads and checks the settings. The error names each bad variable but never shows its value. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid settings. ${problems.join('; ')}`);
  }
  return result.data;
}
