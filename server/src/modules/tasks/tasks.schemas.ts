import { z } from 'zod';
import { objectError } from '../../middleware/validate.js';

export const addTaskSchema = z.strictObject(
  {
    title: z
      .string('Title is required.')
      .trim()
      .min(1, 'Title is required.')
      .max(200, 'Title must be at most 200 characters.'),
  },
  { error: objectError },
);

export type AddTaskInput = z.infer<typeof addTaskSchema>;
