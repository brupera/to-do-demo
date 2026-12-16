import type { RequestHandler } from 'express';
import type { TaskDocument } from './task.model.js';
import * as tasksService from './tasks.service.js';

const toPublicTask = ({ id, title }: TaskDocument) => ({ id, title });

// The owner is always the signed-in user, never a value from the request.

export const add: RequestHandler = async (req, res) => {
  const task = await tasksService.addTask(res.locals.user.id, req.body);
  res.status(201).json({ task: toPublicTask(task) });
};

export const list: RequestHandler = async (_req, res) => {
  const tasks = await tasksService.listTasks(res.locals.user.id);
  res.json({ tasks: tasks.map(toPublicTask) });
};
