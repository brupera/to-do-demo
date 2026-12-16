import mongoose, { type HydratedDocument, type InferSchemaType } from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // The length limit is in tasks.schemas.ts only. A Mongoose length error quotes the whole title,
    // and unexpected errors are logged in full.
    title: { type: String, required: true },
  },
  { timestamps: true },
);

// Matches the order in which tasks are listed.
taskSchema.index({ userId: 1, createdAt: -1, _id: -1 });

export type TaskDocument = HydratedDocument<InferSchemaType<typeof taskSchema>>;

export const Task = mongoose.model('Task', taskSchema);
