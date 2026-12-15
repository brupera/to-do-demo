import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { ada, api, JWT_SECRET, login, me, register, useDatabase, users } from './helpers.js';

const UNAUTHORISED = { message: 'Please sign in.' };

useDatabase();

async function signedIn() {
  const client = api();
  await register(client);
  const { body } = await login(client, { email: ada.email, password: ada.password });
  return { client, token: body.token as string, user: body.user as { id: string } };
}

describe('AC-6: /me with a valid token', () => {
  it('returns only that user, without a password hash', async () => {
    const { client, token, user } = await signedIn();
    await register(client, { ...ada, name: 'Bob', email: 'bob@example.com' });

    const res = await me(client, token);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: user.id, name: ada.name, email: ada.email } });
  });
});

describe('AC-7: /me without a valid token', () => {
  it('rejects a missing token', async () => {
    const res = await me(api());

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORISED);
  });

  it('rejects a token sent without the Bearer scheme', async () => {
    const { client, token } = await signedIn();
    const res = await client.get('/api/auth/me').set('Authorization', token);

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORISED);
  });

  it.each<[string, (id: string, token: string) => string]>([
    ['text that is not a token', () => 'nonsense'],
    [
      'an altered token',
      (_id, token) => {
        const [header, , signature] = token.split('.');
        const claims = { sub: '000000000000000000000000', exp: 9_999_999_999 };
        const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
        return [header, payload, signature].join('.');
      },
    ],
    [
      'an expired token',
      (id) => jwt.sign({}, JWT_SECRET, { subject: id, algorithm: 'HS256', expiresIn: -1 }),
    ],
    ['a token signed with another secret', (id) => jwt.sign({}, 'x'.repeat(40), { subject: id })],
    [
      'a token using another algorithm',
      (id) => jwt.sign({}, JWT_SECRET, { subject: id, algorithm: 'HS512' }),
    ],
    ['an unsigned token', (id) => jwt.sign({}, '', { subject: id, algorithm: 'none' })],
    ['a token with no user ID', () => jwt.sign({}, JWT_SECRET, { expiresIn: '1h' })],
  ])('rejects %s', async (_case, makeToken) => {
    const { client, token, user } = await signedIn();

    const res = await me(client, makeToken(user.id, token));

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORISED);
  });

  it('rejects the token of a deleted user', async () => {
    const { client, token } = await signedIn();
    await users().deleteMany({});

    const res = await me(client, token);

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORISED);
  });
});
