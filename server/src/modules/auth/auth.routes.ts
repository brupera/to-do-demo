import { Router } from 'express';
import { limitRequests, type RateLimits } from '../../middleware/rate-limit.js';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schemas.js';

export function authRoutes(jwtSecret: string, limits: RateLimits): Router {
  const router = Router();
  router.post(
    '/register',
    limitRequests(limits.register),
    validate(registerSchema),
    controller.register,
  );
  router.post(
    '/login',
    limitRequests(limits.login),
    validate(loginSchema),
    controller.login(jwtSecret),
  );
  router.get('/me', requireAuth(jwtSecret), controller.me);
  return router;
}
