import cors from 'cors';
import express, { type Express } from 'express';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { DEFAULT_RATE_LIMITS, type RateLimits } from './middleware/rate-limit.js';
import { requestId } from './middleware/request-id.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { tasksRoutes } from './modules/tasks/tasks.routes.js';

const CLIENT_ORIGIN = 'http://localhost:4200';

export interface AppOptions {
  jwtSecret: string;
  rateLimits?: RateLimits;
}

export function createApp({ jwtSecret, rateLimits = DEFAULT_RATE_LIMITS }: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use(requestId);
  // A list makes cors check the origin; a plain string would be sent to every origin.
  app.use(cors({ origin: [CLIENT_ORIGIN] }));
  app.use(express.json());

  app.use('/api/auth', authRoutes(jwtSecret, rateLimits));
  app.use('/api/tasks', tasksRoutes(jwtSecret));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
