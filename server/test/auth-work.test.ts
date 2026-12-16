import bcrypt from 'bcrypt';
import { describe, expect, it, vi } from 'vitest';
import { ada, api, login, register, useDatabase } from './helpers.js';

useDatabase();

describe('AC-5: the same bcrypt work for known and unknown emails', () => {
  it.each(['known', 'unknown'])('register hashes once at cost 12 for a %s email', async (kind) => {
    const client = api();
    if (kind === 'known') await register(client);
    const hash = vi.spyOn(bcrypt, 'hash');
    const compare = vi.spyOn(bcrypt, 'compare');

    await register(client);

    expect(hash).toHaveBeenCalledTimes(1);
    expect(hash.mock.calls[0]?.[1]).toBe(12);
    expect(compare).not.toHaveBeenCalled();
  });

  it.each(['known', 'unknown'])('login compares once at cost 12 for a %s email', async (kind) => {
    const client = api();
    if (kind === 'known') await register(client);
    const hash = vi.spyOn(bcrypt, 'hash');
    const compare = vi.spyOn(bcrypt, 'compare');

    await login(client, { email: ada.email, password: 'your-wrong-password' });

    expect(compare).toHaveBeenCalledTimes(1);
    expect(bcrypt.getRounds(String(compare.mock.calls[0]?.[1]))).toBe(12);
    expect(hash).not.toHaveBeenCalled();
  });
});
