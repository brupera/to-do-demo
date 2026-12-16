import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { addTask, api, JWT_SECRET, listTasks, signIn, tasks, useDatabase } from './helpers.js';

const bob = { name: 'Bob', email: 'bob@example.com' };

useDatabase();

const titles = (res: { body: { tasks: { title: string }[] } }) =>
  res.body.tasks.map(({ title }) => title);

describe('AC-1: add a task', () => {
  it('saves the trimmed title under the signed-in user', async () => {
    const client = api();
    const { token, userId } = await signIn();

    const res = await addTask(client, token, { title: '  Buy milk  ' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ task: { id: expect.any(String), title: 'Buy milk' } });
    const stored = await tasks().find().toArray();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ title: 'Buy milk', createdAt: expect.any(Date) });
    expect(String(stored[0]._id)).toBe(res.body.task.id);
    expect(String(stored[0].userId)).toBe(userId);
  });
});

describe('AC-2: repeated titles', () => {
  it('saves both tasks', async () => {
    const client = api();
    const { token } = await signIn();

    const first = await addTask(client, token, { title: 'Buy milk' });
    const second = await addTask(client, token, { title: 'Buy milk' });

    expect([first.status, second.status]).toEqual([201, 201]);
    expect(second.body.task.id).not.toBe(first.body.task.id);
    expect(await tasks().countDocuments()).toBe(2);
  });
});

describe('AC-3: list tasks', () => {
  it('returns an empty list to a user with no tasks', async () => {
    const client = api();
    const { token } = await signIn();

    const res = await listTasks(client, token);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tasks: [] });
  });

  it('returns only the id and title of every task, newest first', async () => {
    const client = api();
    const { token } = await signIn();
    const added = [];
    for (const title of ['First', 'Second', 'Third']) {
      added.unshift((await addTask(client, token, { title })).body.task);
    }

    const res = await listTasks(client, token);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tasks: added });
    expect(titles(res)).toEqual(['Third', 'Second', 'First']);
  });

  it('orders by creation time, then by ID for tasks created at the same moment', async () => {
    const client = api();
    const { token, userId } = await signIn();
    const task = (id: string, title: string, createdAt: string) => ({
      _id: new mongoose.Types.ObjectId(id.repeat(24)),
      userId: new mongoose.Types.ObjectId(userId),
      title,
      createdAt: new Date(createdAt),
    });
    await tasks().insertMany([
      // Inserted lower ID first, so the order they were saved in is not the expected one.
      task('1', 'Same moment, lower ID', '2026-12-15T10:00:00Z'),
      task('3', 'Oldest, highest ID', '2026-12-14T10:00:00Z'),
      task('2', 'Same moment, higher ID', '2026-12-15T10:00:00Z'),
      task('0', 'Newest, lowest ID', '2026-12-16T10:00:00Z'),
    ]);

    expect(titles(await listTasks(client, token))).toEqual([
      'Newest, lowest ID',
      'Same moment, higher ID',
      'Same moment, lower ID',
      'Oldest, highest ID',
    ]);
  });

  it('reads the list with one query that uses the index for both the user and the order', async () => {
    const client = api();
    const { token } = await signIn();
    await addTask(client, token, { title: 'Buy milk' });
    const db = mongoose.connection.db!;

    await db.setProfilingLevel('all');
    const res = await listTasks(client, token);
    await db.setProfilingLevel('off');

    expect(titles(res)).toEqual(['Buy milk']);
    const queries = await db
      .collection('system.profile')
      .find({ ns: `${db.databaseName}.tasks` })
      .toArray();
    expect(queries).toHaveLength(1);
    expect(queries[0].planSummary).toMatch(/^IXSCAN .*userId/);
    expect(queries[0].hasSortStage).toBeUndefined();
  });
});

describe('AC-4: tasks are private to their owner', () => {
  it('lists only the tasks of the signed-in user', async () => {
    const client = api();
    const first = await signIn();
    const second = await signIn(bob);
    await addTask(client, first.token, { title: 'Task of Ada' });
    await addTask(client, second.token, { title: 'Task of Bob' });

    expect(titles(await listTasks(client, first.token))).toEqual(['Task of Ada']);
    expect(titles(await listTasks(client, second.token))).toEqual(['Task of Bob']);
  });

  it('ignores a user ID in the address', async () => {
    const client = api();
    const first = await signIn();
    const second = await signIn(bob);
    await addTask(client, first.token, { title: 'Task of Ada' });

    const res = await listTasks(client, second.token).query({ userId: first.userId });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tasks: [] });
  });
});

describe('AC-5: no valid token', () => {
  const makeToken: Record<string, (token: string, userId: string) => string | null> = {
    missing: () => null,
    altered: (token) => {
      const [header, , signature] = token.split('.');
      const claims = { sub: '000000000000000000000000', exp: 9_999_999_999 };
      const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
      return [header, payload, signature].join('.');
    },
    expired: (_token, userId) =>
      jwt.sign({}, JWT_SECRET, { subject: userId, algorithm: 'HS256', expiresIn: -1 }),
  };

  it.each(Object.keys(makeToken))('rejects a request with a token that is %s', async (kind) => {
    const client = api();
    const { token, userId } = await signIn();
    const bad = makeToken[kind](token, userId);

    for (const req of [
      client.get('/api/tasks'),
      client.post('/api/tasks').send({ title: 'Buy milk' }),
    ]) {
      const res = await (bad === null ? req : req.set('Authorization', `Bearer ${bad}`));
      expect(res.status).toBe(401);
      expect(res.body).toEqual({ message: 'Please sign in.' });
    }
    expect(await tasks().countDocuments()).toBe(0);
  });
});

describe('AC-6: invalid tasks', () => {
  const REQUIRED = 'Title is required.';
  const TOO_LONG = 'Title must be at most 200 characters.';
  const UNKNOWN = 'Unknown fields are not allowed.';

  it.each<[string, object, string]>([
    ['no title', {}, REQUIRED],
    ['a title that is not text', { title: { $gt: '' } }, REQUIRED],
    ['an empty title', { title: '' }, REQUIRED],
    ['a blank title', { title: ' \t ' }, REQUIRED],
    ['201 characters', { title: 'x'.repeat(201) }, TOO_LONG],
    ['a user ID', { title: 'Buy milk', userId: '000000000000000000000000' }, UNKNOWN],
    ['another unknown field', { title: 'Buy milk', done: true }, UNKNOWN],
    ['a list', [{ title: 'Buy milk' }], 'Request body must be a JSON object.'],
  ])('rejects %s', async (_case, body, message) => {
    const client = api();
    const { token } = await signIn();

    const res = await addTask(client, token, body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
    expect(await tasks().countDocuments()).toBe(0);
  });

  it('accepts exactly 200 characters, not counting spaces around them', async () => {
    const client = api();
    const { token } = await signIn();

    const res = await addTask(client, token, { title: ` ${'x'.repeat(200)} ` });

    expect(res.status).toBe(201);
    expect(res.body.task.title).toBe('x'.repeat(200));
  });
});

describe('AC-7: logs and errors', () => {
  const SECRET_TITLE = 'Call the clinic about my results';

  it('never logs a title, and gives every response a request ID', async () => {
    const client = api();
    const { token } = await signIn();
    let output = '';
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      output += `${line}\n`;
    });

    const added = await addTask(client, token, { title: SECRET_TITLE });
    const refused = await addTask(client, token, { title: SECRET_TITLE, done: true });

    // Makes MongoDB itself refuse the next save.
    const db = mongoose.connection.db!;
    await db.command({ collMod: 'tasks', validator: { title: 'never this' } });
    const failed = await addTask(client, token, { title: SECRET_TITLE });
    await db.command({ collMod: 'tasks', validator: {} });

    expect([added.status, refused.status, failed.status]).toEqual([201, 400, 500]);
    expect(failed.body).toEqual({ message: 'Something went wrong. Please try again.' });
    for (const res of [added, refused, failed]) {
      expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    }
    expect(output).toContain('"event":"unexpected_error"');
    expect(output).toContain(failed.headers['x-request-id']);
    expect(output).not.toContain(SECRET_TITLE);
  });
});
