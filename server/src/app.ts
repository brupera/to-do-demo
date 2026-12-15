import cors from 'cors';
import express, { type Express } from 'express';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { requestId } from './middleware/request-id.js';

const CLIENT_ORIGIN = 'http://localhost:4200';

export interface AppOptions {
  jwtSecret: string;
  /** Requests allowed per IP address in each 15-minute window. */
  rateLimits?: { login: number; register: number };
}

export function createApp(_options: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use(requestId);
  // A list makes cors check the origin; a plain string would be sent to every origin.
  app.use(cors({ origin: [CLIENT_ORIGIN] }));
  app.use(express.json());

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
