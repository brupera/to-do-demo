import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { ada, api, JWT_SECRET, login, register, useDatabase, users } from './helpers.js';

const { email, password } = ada;

useDatabase();

describe('AC-3: log in', () => {
  it.each(['ada@example.com', ' ADA@Example.com '])('accepts %j', async (typedEmail) => {
    const client = api();
    await register(client);

    const res = await login(client, { email: typedEmail, password });

    expect(res.status).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(['token', 'user']);
    const stored = await users().findOne({ email });
    expect(res.body.user).toEqual({ id: stored?._id.toString(), name: ada.name, email });

    const { header, payload } = jwt.verify(res.body.token, JWT_SECRET, { complete: true });
    const claims = payload as jwt.JwtPayload;
    expect(header.alg).toBe('HS256');
    expect(claims.sub).toBe(res.body.user.id);
    expect((claims.exp ?? 0) - (claims.iat ?? 0)).toBe(60 * 60);
  });
});

describe('AC-4: failed login', () => {
  it('answers an unknown email and a wrong password identically', async () => {
    const client = api();
    await register(client);

    const wrongPassword = await login(client, { email, password: 'your-wrong-password' });
    const unknownEmail = await login(client, { email: 'bob@example.com', password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual({ message: 'Email or password is incorrect.' });
    expect(unknownEmail.text).toBe(wrongPassword.text);
  });

  it('does not reveal the sign-up password rule', async () => {
    expect((await login(api(), { email, password: 'x' })).status).toBe(401);
  });
});

describe('AC-8: invalid login', () => {
  it.each<[string, object]>([
    ['missing email', { password }],
    ['invalid email', { email: 'not-an-email', password }],
    ['missing password', { email }],
    ['empty password', { email, password: '' }],
    ['password over 72 bytes', { email, password: 'x'.repeat(73) }],
    ['unknown field', { email, password, admin: true }],
    ['object in place of a string', { email, password: { $ne: null } }],
  ])('rejects %s', async (_case, body) => {
    const res = await login(api(), body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: expect.stringMatching(/\S/) });
  });
});
