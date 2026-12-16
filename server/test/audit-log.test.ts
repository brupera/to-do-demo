import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ada, api, login, register, useDatabase, users } from './helpers.js';

const { email, password } = ada;
let output: string;

useDatabase();

beforeEach(() => {
  output = '';
  vi.spyOn(console, 'log').mockImplementation((line: string) => {
    output += `${line}\n`;
  });
});

const entries = () =>
  output
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));

describe('AC-11: audit log', () => {
  it('records registrations and logins under their request IDs, without sensitive values', async () => {
    const client = api();
    const created = await register(client);
    const repeated = await register(client);
    const succeeded = await login(client, { email, password });
    const failed = await login(client, { email, password: 'your-wrong-password' });

    const id = (res: { headers: Record<string, string> }) => res.headers['x-request-id'];
    const stored = await users().findOne({ email });
    const masked = 'a***@example.com';
    expect(entries()).toMatchObject([
      { event: 'registration', outcome: 'created', email: masked, requestId: id(created) },
      {
        event: 'registration',
        outcome: 'already_registered',
        email: masked,
        requestId: id(repeated),
      },
      { event: 'login_succeeded', email: masked, requestId: id(succeeded) },
      { event: 'login_failed', email: masked, requestId: id(failed) },
    ]);
    for (const secret of [
      email,
      password,
      'your-wrong-password',
      succeeded.body.token,
      stored?.passwordHash,
    ]) {
      expect(secret).toBeTruthy();
      expect(output).not.toContain(secret);
    }
  });

  it('hides the detail of an unexpected error and logs it under the request ID', async () => {
    const { default: bcrypt } = await import('bcrypt');
    vi.spyOn(bcrypt, 'hash').mockImplementation(() => {
      throw new Error(`hashing failed for ${email}`);
    });

    const res = await register(api());

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: 'Something went wrong. Please try again.' });
    expect(entries()).toMatchObject([
      { event: 'unexpected_error', requestId: res.headers['x-request-id'] },
    ]);
    expect(output).toContain('hashing failed');
    expect(output).not.toContain(email);
  });
});
