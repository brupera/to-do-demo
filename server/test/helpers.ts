import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { createApp, type AppOptions } from '../src/app.js';

export const JWT_SECRET = 'your-test-secret-of-at-least-32-characters';
export const ada = { name: 'Ada', email: 'ada@example.com', password: 'your-password' };

/** Connects the calling test file to its own in-memory MongoDB, emptied after each test. */
export function useDatabase(): void {
  let server: MongoMemoryServer;

  // The first run on a machine downloads MongoDB, which can take several minutes.
  beforeAll(async () => {
    server = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
    await mongoose.connect(server.getUri());
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  }, 600_000);

  afterEach(async () => {
    await users().deleteMany({});
    await tasks().deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await server?.stop();
  });
}

/** The raw collections, so tests see exactly what is stored. */
export const users = () => mongoose.connection.collection('users');
export const tasks = () => mongoose.connection.collection('tasks');

/** A fresh app with its own rate-limit counts. */
export const api = (options: Partial<AppOptions> = {}) =>
  request(createApp({ jwtSecret: JWT_SECRET, ...options }));

export const register = (client: ReturnType<typeof api>, body: object = ada) =>
  client.post('/api/auth/register').send(body);

export const login = (client: ReturnType<typeof api>, body: object) =>
  client.post('/api/auth/login').send(body);

export const me = (client: ReturnType<typeof api>, token?: string) => {
  const req = client.get('/api/auth/me');
  return token === undefined ? req : req.set('Authorization', `Bearer ${token}`);
};

/** Creates a user and a token for them directly, which skips the slow password hashing. */
export async function signIn({ name, email }: { name: string; email: string } = ada) {
  const { insertedId } = await users().insertOne({ name, email, passwordHash: 'unused' });
  const userId = String(insertedId);
  const token = jwt.sign({}, JWT_SECRET, {
    subject: userId,
    algorithm: 'HS256',
    expiresIn: '1h',
  });
  return { token, userId };
}

export const addTask = (client: ReturnType<typeof api>, token: string, body: object) =>
  client.post('/api/tasks').set('Authorization', `Bearer ${token}`).send(body);

export const listTasks = (client: ReturnType<typeof api>, token: string) =>
  client.get('/api/tasks').set('Authorization', `Bearer ${token}`);
