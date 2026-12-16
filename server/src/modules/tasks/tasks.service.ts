import { Task, type TaskDocument } from './task.model.js';
import type { AddTaskInput } from './tasks.schemas.js';

export function addTask(userId: string, { title }: AddTaskInput): Promise<TaskDocument> {
  return Task.create({ userId, title });
}

/** Returns all of the user's tasks, newest first. */
export async function listTasks(userId: string): Promise<TaskDocument[]> {
  return Task.find({ userId }).sort({ createdAt: -1, _id: -1 });
}
