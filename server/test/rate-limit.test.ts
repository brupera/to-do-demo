import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, login, register, useDatabase } from './helpers.js';

const LIMITED = { message: 'Too many attempts. Please try again later.' };

useDatabase();

afterEach(() => {
  vi.useRealTimers();
});

// Empty bodies get a quick 400, which still counts towards the limit.
describe('AC-10: rate limits', () => {
  it.each([
    ['login', login, 10],
    ['register', register, 5],
  ] as const)('%s returns 429 once its limit is used up', async (_name, send, limit) => {
    const client = api();
    for (let i = 0; i < limit; i++) expect((await send(client, {})).status).toBe(400);

    const res = await send(client, {});

    expect(res.status).toBe(429);
    expect(res.body).toEqual(LIMITED);
  });

  it('counts login and register separately', async () => {
    const client = api();
    for (let i = 0; i < 6; i++) await register(client, {});

    expect((await login(client, {})).status).toBe(400);
  });

  it('allows requests again after 15 minutes and not before', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    const client = api();
    for (let i = 0; i < 5; i++) await register(client, {});

    vi.advanceTimersByTime(14 * 60 * 1000);
    expect((await register(client, {})).status).toBe(429);

    vi.advanceTimersByTime(61 * 1000);
    expect((await register(client, {})).status).toBe(400);
  });

  it('can be given other limits', async () => {
    const client = api({ rateLimits: { login: 1, register: 1 } });

    expect((await login(client, {})).status).toBe(400);
    expect((await login(client, {})).status).toBe(429);
  });
});
