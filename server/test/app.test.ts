import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp as createAppWith } from '../src/app.js';
import { log } from '../src/lib/logger.js';
import { errorHandler, notFound } from '../src/middleware/error-handler.js';
import { requestId } from '../src/middleware/request-id.js';

const CLIENT_ORIGIN = 'http://localhost:4200';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const createApp = () => createAppWith({ jwtSecret: 'your-test-secret-of-at-least-32-characters' });

let logLines: string[];

beforeEach(() => {
  logLines = [];
  vi.spyOn(console, 'log').mockImplementation((line: string) => {
    logLines.push(line);
  });
});

describe('AC-9: CORS', () => {
  it('allows the Angular dev server', async () => {
    const res = await request(createApp()).get('/api/unknown').set('Origin', CLIENT_ORIGIN);

    expect(res.headers['access-control-allow-origin']).toBe(CLIENT_ORIGIN);
  });

  it('allows a preflight request with a JSON body and a Bearer token', async () => {
    const res = await request(createApp())
      .options('/api/auth/login')
      .set('Origin', CLIENT_ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(CLIENT_ORIGIN);
    expect(res.headers['access-control-allow-headers']).toBe('authorization,content-type');
  });

  it('gives no CORS permission to any other origin', async () => {
    const app = createApp();
    const allowed = await request(app).get('/api/unknown').set('Origin', CLIENT_ORIGIN);
    const refused = await request(app).get('/api/unknown').set('Origin', 'http://evil.example');

    expect(allowed.headers).toHaveProperty('access-control-allow-origin');
    expect(refused.headers).not.toHaveProperty('access-control-allow-origin');
  });
});

describe('AC-11: request IDs and errors', () => {
  it('gives every response its own request ID', async () => {
    const app = createApp();
    const first = await request(app).get('/api/unknown');
    const second = await request(app).get('/api/unknown');

    expect(first.headers['x-request-id']).toMatch(UUID);
    expect(second.headers['x-request-id']).toMatch(UUID);
    expect(first.headers['x-request-id']).not.toBe(second.headers['x-request-id']);
  });

  it('ignores a request ID sent by the client', async () => {
    const res = await request(createApp()).get('/api/unknown').set('X-Request-Id', 'forged');

    expect(res.headers['x-request-id']).toMatch(UUID);
  });

  it('returns 404 { message } for an unknown route', async () => {
    const res = await request(createApp()).get('/api/unknown');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Not found.' });
  });

  it('returns 400 { message } for malformed JSON without logging the body', async () => {
    const res = await request(createApp())
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"password": leaked-value}');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: 'Request body is not valid JSON.' });
    expect(res.headers['x-request-id']).toMatch(UUID);
    expect(logLines.map((line) => JSON.parse(line))).toMatchObject([
      { level: 'warn', event: 'request_rejected', requestId: res.headers['x-request-id'] },
    ]);
    expect(logLines.join('\n')).not.toContain('leaked');
  });

  it('returns 413 { message } for a body that is too large', async () => {
    const res = await request(createApp())
      .post('/api/auth/login')
      .send({ name: 'a'.repeat(200_000) });

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ message: 'The request could not be processed.' });
    expect(res.headers['x-request-id']).toMatch(UUID);
  });

  it('hides the detail of an unexpected error and logs it under the request ID', async () => {
    const app = express();
    app.use(requestId);
    app.get('/boom', () => {
      throw new Error('database exploded');
    });
    app.use(notFound, errorHandler);

    const res = await request(app).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: 'Something went wrong. Please try again.' });
    expect(res.text).not.toContain('exploded');

    const entry = logLines.map((line) => JSON.parse(line)).find((e) => e.level === 'error');
    expect(entry).toMatchObject({ requestId: res.headers['x-request-id'] });
    expect(JSON.stringify(entry)).toContain('database exploded');
  });
});

describe('AC-11: log entries', () => {
  it('writes one JSON line with the time, level, event and details', () => {
    log('info', 'example', { requestId: 'abc' });

    expect(logLines).toHaveLength(1);
    const entry = JSON.parse(logLines[0] ?? '');
    expect(entry).toMatchObject({ level: 'info', event: 'example', requestId: 'abc' });
    expect(Date.parse(entry.time)).not.toBeNaN();
  });

  it.each(["a'b@example.com", "o'brien@example.com"])('masks all of %s', (email) => {
    log('info', 'example', { email });

    expect(JSON.parse(logLines[0] ?? '').email).toBe(`${email[0]}***@example.com`);
  });

  it('masks emails wherever they appear', () => {
    log('info', 'example', { email: 'ada@example.com', note: 'duplicate key: bob@example.com' });

    expect(logLines.join('')).not.toMatch(/ada@|bob@/);
    expect(logLines.join('')).toContain('a***@example.com');
    expect(logLines.join('')).toContain('b***@example.com');
  });
});
