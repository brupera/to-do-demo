import bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';
import { User } from '../src/modules/auth/user.model.js';
import { ada, api, register, useDatabase, users } from './helpers.js';

const NEUTRAL = { message: 'If this email is new, your account is ready. Please sign in.' };

useDatabase();

describe('AC-1: register a new email', () => {
  it('returns 202 with the neutral message and stores a bcrypt hash', async () => {
    const res = await register(api());

    expect(res.status).toBe(202);
    expect(res.body).toEqual(NEUTRAL);

    const stored = await users().findOne({ email: ada.email });
    expect(stored).toMatchObject({ name: ada.name, email: ada.email });
    expect(stored?.createdAt).toBeInstanceOf(Date);
    expect(stored?.passwordHash).toMatch(/^\$2b\$12\$/);
    expect(await bcrypt.compare(ada.password, stored?.passwordHash)).toBe(true);
    expect(JSON.stringify(stored)).not.toContain(ada.password);
  });

  it('leaves the hash out of queries unless asked for it', async () => {
    await register(api());

    expect((await User.findOne())?.passwordHash).toBeUndefined();
    expect((await User.findOne().select('+passwordHash'))?.passwordHash).toMatch(/^\$2b\$/);
  });

  it('trims the name, and trims and lower-cases the email', async () => {
    await register(api(), { ...ada, name: '  Ada  ', email: '  ADA@Example.com ' });

    expect(await users().findOne({})).toMatchObject({ name: 'Ada', email: 'ada@example.com' });
  });
});

describe('AC-2: register a known email', () => {
  it.each(['ada@example.com', 'ADA@EXAMPLE.COM'])(
    'answers %s exactly as if it were new and changes nothing',
    async (email) => {
      const client = api();
      const first = await register(client);
      const before = await users().find().toArray();

      const second = await register(client, {
        name: 'Eve',
        email,
        password: 'your-other-password',
      });

      expect(first.status).toBe(202);
      expect(second.status).toBe(first.status);
      expect(second.text).toBe(first.text);
      expect(await users().find().toArray()).toEqual(before);
    },
  );

  it('creates one user when the same email registers twice at once', async () => {
    const client = api();
    const results = await Promise.all([register(client), register(client)]);

    expect(results.map((res) => res.status)).toEqual([202, 202]);
    expect(await users().countDocuments()).toBe(1);
  });
});

describe('AC-8: invalid registration', () => {
  const { name, email, password } = ada;

  it.each<[string, object]>([
    ['missing name', { email, password }],
    ['blank name', { ...ada, name: '   ' }],
    ['name over 100 characters', { ...ada, name: 'a'.repeat(101) }],
    ['missing email', { name, password }],
    ['invalid email', { ...ada, email: 'not-an-email' }],
    ['missing password', { name, email }],
    ['password under 8 characters', { ...ada, password: 'x'.repeat(7) }],
    ['password over 72 bytes', { ...ada, password: 'x'.repeat(73) }],
    ['password over 72 bytes in fewer characters', { ...ada, password: 'é'.repeat(37) }],
    ['unknown field', { ...ada, role: 'admin' }],
    ['object in place of a string', { ...ada, email: { $gt: '' } }],
    ['array body', [ada]],
  ])('rejects %s', async (_case, body) => {
    const res = await register(api(), body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: expect.stringMatching(/\S/) });
    expect(await users().countDocuments()).toBe(0);
  });

  it('rejects malformed JSON', async () => {
    const res = await api()
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: 'Request body is not valid JSON.' });
  });

  it('rejects a request with no body', async () => {
    const res = await api().post('/api/auth/register');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: expect.stringMatching(/\S/) });
  });

  it.each([8, 72])('accepts a password of %i characters', async (length) => {
    const res = await register(api(), { ...ada, password: 'x'.repeat(length) });

    expect(res.status).toBe(202);
    expect(await users().countDocuments()).toBe(1);
  });
});
