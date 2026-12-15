import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { log } from './lib/logger.js';

function exitWithError(error: unknown): never {
  log('error', 'startup_failed', { error: error instanceof Error ? error.message : String(error) });
  process.exit(1);
}

try {
  const env = loadEnv();
  await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  createApp({ jwtSecret: env.JWT_SECRET }).listen(env.PORT, (error) => {
    if (error) exitWithError(error);
    log('info', 'server_started', { port: env.PORT });
  });
} catch (error) {
  exitWithError(error);
}
