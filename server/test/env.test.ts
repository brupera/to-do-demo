import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

const SHORT_SECRET = 'your-short-secret';
const valid = {
  PORT: '4000',
  MONGO_URI: 'mongodb://localhost:27017/test',
  JWT_SECRET: 'your-test-secret-of-at-least-32-characters',
};

describe('AC-12: settings', () => {
  it('returns valid settings', () => {
    expect(loadEnv(valid)).toEqual({ ...valid, PORT: 4000 });
  });

  it.each([undefined, ''])('uses port 3000 when PORT is %j', (PORT) => {
    expect(loadEnv({ ...valid, PORT }).PORT).toBe(3000);
  });

  it.each(['abc', '0', '70000'])('rejects PORT %j', (PORT) => {
    expect(() => loadEnv({ ...valid, PORT })).toThrow(/PORT/);
  });

  it.each([undefined, ''])('rejects MONGO_URI %j', (MONGO_URI) => {
    expect(() => loadEnv({ ...valid, MONGO_URI })).toThrow(/MONGO_URI/);
  });

  it.each([undefined, '', 'x'.repeat(31)])('rejects JWT_SECRET %j', (JWT_SECRET) => {
    expect(() => loadEnv({ ...valid, JWT_SECRET })).toThrow(/JWT_SECRET/);
  });

  it('accepts a JWT_SECRET of exactly 32 characters', () => {
    expect(loadEnv({ ...valid, JWT_SECRET: 'x'.repeat(32) }).JWT_SECRET).toHaveLength(32);
  });

  it('names every invalid variable without showing its value', () => {
    let message = '';
    try {
      loadEnv({ PORT: '3000', JWT_SECRET: SHORT_SECRET });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain('MONGO_URI');
    expect(message).toContain('JWT_SECRET');
    expect(message).not.toContain(SHORT_SECRET);
  });
});

describe('AC-12: server startup', () => {
  const start = (settings: Record<string, string>) => {
    const inherited = { ...process.env };
    for (const name of Object.keys(valid)) delete inherited[name];
    const result = spawnSync(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
      cwd: path.resolve(import.meta.dirname, '..'),
      env: { ...inherited, ...settings },
      encoding: 'utf8',
      timeout: 60_000, // Loading the packages is slow right after an install.
    });
    return { status: result.status, output: result.stdout + result.stderr };
  };

  it('exits with an error when MONGO_URI is missing', () => {
    const { status, output } = start({ JWT_SECRET: valid.JWT_SECRET });

    expect(status).toBe(1);
    expect(output).toContain('MONGO_URI');
    expect(output).not.toContain(valid.JWT_SECRET);
  }, 70_000);

  it('exits with an error when JWT_SECRET is missing', () => {
    const { status, output } = start({ MONGO_URI: valid.MONGO_URI });

    expect(status).toBe(1);
    expect(output).toContain('JWT_SECRET');
  }, 70_000);

  it('exits with an error when JWT_SECRET is too short', () => {
    const { status, output } = start({ MONGO_URI: valid.MONGO_URI, JWT_SECRET: SHORT_SECRET });

    expect(status).toBe(1);
    expect(output).toContain('JWT_SECRET');
    expect(output).not.toContain(SHORT_SECRET);
  }, 70_000);
});
