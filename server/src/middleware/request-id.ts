import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

/** Gives each request an ID, kept in `res.locals.requestId` and sent back as `X-Request-Id`. */
export const requestId: RequestHandler = (_req, res, next) => {
  const id = randomUUID();
  res.locals.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
};
