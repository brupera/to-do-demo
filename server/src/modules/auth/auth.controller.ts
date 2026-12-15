import type { RequestHandler } from 'express';
import * as authService from './auth.service.js';
import { signToken } from './token.js';
import type { UserDocument } from './user.model.js';

const toPublicUser = ({ id, name, email }: UserDocument) => ({ id, name, email });

export const register: RequestHandler = async (req, res) => {
  await authService.register(req.body, res.locals.requestId);
  res.status(202).json({
    message: 'If this email is new, your account is ready. Please sign in.',
  });
};

export const login =
  (jwtSecret: string): RequestHandler =>
  async (req, res) => {
    const user = await authService.login(req.body, res.locals.requestId);
    if (!user) {
      res.status(401).json({ message: 'Email or password is incorrect.' });
      return;
    }
    res.json({ token: signToken(user.id, jwtSecret), user: toPublicUser(user) });
  };

export const me: RequestHandler = (_req, res) => {
  res.json({ user: toPublicUser(res.locals.user) });
};
