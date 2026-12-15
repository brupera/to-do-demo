import type { RequestHandler } from 'express';

export const requestId: RequestHandler = (_req, _res, next) => next();
