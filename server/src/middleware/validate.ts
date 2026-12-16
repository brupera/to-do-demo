import type { RequestHandler } from 'express';
import type { z, ZodType } from 'zod';

/** Messages for a body that is not an object or has unknown fields, for use with `z.strictObject`. */
export const objectError: z.core.$ZodErrorMap = (issue) =>
  issue.code === 'unrecognized_keys'
    ? 'Unknown fields are not allowed.'
    : 'Request body must be a JSON object.';

/** Replaces `req.body` with the parsed value, or returns 400 with every problem found. */
export const validate =
  (schema: ZodType): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues.map((issue) => issue.message).join(' ');
      res.status(400).json({ message });
      return;
    }
    req.body = result.data;
    next();
  };
