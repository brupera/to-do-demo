import type { RequestHandler } from 'express';
import { verifyToken } from '../modules/auth/token.js';
import { User } from '../modules/auth/user.model.js';

/**
 * Lets a request through only with a valid Bearer token for an existing user, kept in
 * `res.locals.user`. Routes must still check that the user may access the specific resource.
 */
export const requireAuth =
  (jwtSecret: string): RequestHandler =>
  async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
    const userId = token ? verifyToken(token, jwtSecret) : null;
    const user = userId ? await User.findById(userId) : null;
    if (!user) {
      res.status(401).json({ message: 'Please sign in.' });
      return;
    }
    res.locals.user = user;
    next();
  };
