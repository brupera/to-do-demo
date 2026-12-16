import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './tasks.controller.js';
import { addTaskSchema } from './tasks.schemas.js';

export function tasksRoutes(jwtSecret: string): Router {
  const router = Router();
  router.use(requireAuth(jwtSecret));
  router.post('/', validate(addTaskSchema), controller.add);
  router.get('/', controller.list);
  return router;
}
