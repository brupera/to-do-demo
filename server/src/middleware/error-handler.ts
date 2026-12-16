import type { ErrorRequestHandler, RequestHandler } from 'express';
import { log } from '../lib/logger.js';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: 'Not found.' });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const requestId = res.locals.requestId;
  const status = Number(error?.status);

  // Raised by Express and its body parser for bad requests. The error can quote the request body,
  // so only its type is logged.
  if (status >= 400 && status < 500) {
    log('warn', 'request_rejected', { requestId, status, type: error.type });
    const message =
      error.type === 'entity.parse.failed'
        ? 'Request body is not valid JSON.'
        : 'The request could not be processed.';
    res.status(status).json({ message });
    return;
  }

  log('error', 'unexpected_error', {
    requestId,
    error: error instanceof Error ? error.stack : String(error),
  });
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
};
