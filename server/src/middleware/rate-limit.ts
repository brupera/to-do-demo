import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';

/** Requests allowed per IP address in each 15-minute window. */
export interface RateLimits {
  login: number;
  register: number;
}

export const DEFAULT_RATE_LIMITS: RateLimits = { login: 10, register: 5 };

/** Each call keeps its own counts, in memory. They are not shared between servers. */
export function limitRequests(limit: number): RequestHandler {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.' },
  });
}
